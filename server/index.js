import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import db from "./db.js";
import { generateToken, authenticateToken } from "./auth.js";

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function calculateAccuracy(expected, actual) {
    if (expected === 0) return actual === 0 ? 100 : 0;
    const raw = 100 - Math.abs(((actual - expected) / expected) * 100);
    return Math.min(100, Math.max(0, Math.round(raw * 10) / 10));
}

// ---------------------------------------------------------------------------
// AUTH ROUTES (public)
// ---------------------------------------------------------------------------

app.post("/api/auth/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const errors = [];
        if (!name || typeof name !== "string" || !name.trim()) errors.push("name is required");
        if (!email || typeof email !== "string" || !email.includes("@")) errors.push("valid email is required");
        if (!password || password.length < 6) errors.push("password must be at least 6 characters");

        if (errors.length > 0) {
            return res.status(400).json({ error: errors.join("; ") });
        }

        // Check if email already exists
        const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email.toLowerCase().trim());
        if (existing) {
            return res.status(409).json({ error: "Email already registered" });
        }

        const id = uuidv4();
        const passwordHash = await bcrypt.hash(password, 10);
        const createdAt = new Date().toISOString();

        db.prepare(
            `INSERT INTO users (id, name, email, passwordHash, createdAt) VALUES (?, ?, ?, ?, ?)`
        ).run(id, name.trim(), email.toLowerCase().trim(), passwordHash, createdAt);

        const user = { id, name: name.trim(), email: email.toLowerCase().trim() };
        const token = generateToken(user);

        res.status(201).json({ user, token });
    } catch (err) {
        console.error("POST /api/auth/register error:", err);
        res.status(500).json({ error: "Failed to register" });
    }
});

app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: "Email and password are required" });
        }

        const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email.toLowerCase().trim());
        if (!user) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        const token = generateToken({ id: user.id, email: user.email });
        res.json({
            user: { id: user.id, name: user.name, email: user.email },
            token,
        });
    } catch (err) {
        console.error("POST /api/auth/login error:", err);
        res.status(500).json({ error: "Failed to login" });
    }
});

app.get("/api/auth/me", authenticateToken, (req, res) => {
    const user = db.prepare("SELECT id, name, email, createdAt FROM users WHERE id = ?").get(req.user.id);
    if (!user) {
        return res.status(404).json({ error: "User not found" });
    }
    res.json(user);
});

// ---------------------------------------------------------------------------
// PROTECTED ROUTES — all expectations endpoints require authentication
// ---------------------------------------------------------------------------

// GET /api/expectations
app.get("/api/expectations", authenticateToken, (_req, res) => {
    try {
        const rows = db.prepare(
            "SELECT * FROM expectations WHERE userId = ? ORDER BY createdAt DESC"
        ).all(_req.user.id);
        res.json(rows);
    } catch (err) {
        console.error("GET /api/expectations error:", err);
        res.status(500).json({ error: "Failed to fetch expectations" });
    }
});

// POST /api/expectations
app.post("/api/expectations", authenticateToken, (req, res) => {
    try {
        const { title, expectedValue, unit, expectedDate, confidenceLevel } = req.body;

        const errors = [];
        if (!title || typeof title !== "string" || !title.trim()) errors.push("title is required");
        if (expectedValue === undefined || expectedValue === null || isNaN(Number(expectedValue)))
            errors.push("expectedValue must be a number");
        if (!["days", "hours", "currency", "score"].includes(unit))
            errors.push("unit must be one of: days, hours, currency, score");
        if (!expectedDate) errors.push("expectedDate is required");
        if (!confidenceLevel || confidenceLevel < 1 || confidenceLevel > 5)
            errors.push("confidenceLevel must be between 1 and 5");

        if (errors.length > 0) {
            return res.status(400).json({ error: errors.join("; ") });
        }

        const id = uuidv4();
        const createdAt = new Date().toISOString();

        db.prepare(`
      INSERT INTO expectations (id, title, expectedValue, unit, expectedDate, confidenceLevel, status, createdAt, userId)
      VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
    `).run(id, title.trim(), Number(expectedValue), unit, expectedDate, confidenceLevel, createdAt, req.user.id);

        const created = db.prepare("SELECT * FROM expectations WHERE id = ?").get(id);
        res.status(201).json(created);
    } catch (err) {
        console.error("POST /api/expectations error:", err);
        res.status(500).json({ error: "Failed to create expectation" });
    }
});

// POST /api/expectations/:id/complete
app.post("/api/expectations/:id/complete", authenticateToken, (req, res) => {
    try {
        const { id } = req.params;
        const { actualValue } = req.body;

        const exp = db.prepare("SELECT * FROM expectations WHERE id = ? AND userId = ?").get(id, req.user.id);
        if (!exp) {
            return res.status(404).json({ error: "Expectation not found" });
        }
        if (exp.status === "COMPLETED") {
            return res.status(400).json({ error: "Expectation is already completed" });
        }

        if (actualValue === undefined || actualValue === null || isNaN(Number(actualValue))) {
            return res.status(400).json({ error: "actualValue must be a number" });
        }

        const numActual = Number(actualValue);
        const accuracy = calculateAccuracy(exp.expectedValue, numActual);

        db.prepare(`
      UPDATE expectations
      SET status = 'COMPLETED', actualValue = ?, accuracy = ?
      WHERE id = ?
    `).run(numActual, accuracy, id);

        const updated = db.prepare("SELECT * FROM expectations WHERE id = ?").get(id);
        res.json(updated);
    } catch (err) {
        console.error("POST /api/expectations/:id/complete error:", err);
        res.status(500).json({ error: "Failed to complete expectation" });
    }
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
    console.log(`✓ RealityGap API running on http://localhost:${PORT}`);
});
