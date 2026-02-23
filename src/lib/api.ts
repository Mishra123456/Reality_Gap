import { Expectation, NewExpectationData } from "@/context/ExpectationContext";

const API_BASE = "/api";

// ---------------------------------------------------------------------------
// Token helpers
// ---------------------------------------------------------------------------

function getToken(): string | null {
    return localStorage.getItem("rg-auth-token");
}

function authHeaders(): Record<string, string> {
    const token = getToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return headers;
}

async function handleResponse<T>(res: Response): Promise<T> {
    if (!res.ok) {
        const body = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(body.error || `Request failed (${res.status})`);
    }
    return res.json();
}

// ---------------------------------------------------------------------------
// Auth API
// ---------------------------------------------------------------------------

export interface AuthUser {
    id: string;
    name: string;
    email: string;
}

interface AuthResult {
    user: AuthUser;
    token: string;
}

export async function register(name: string, email: string, password: string): Promise<AuthResult> {
    const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
    });
    return handleResponse<AuthResult>(res);
}

export async function login(email: string, password: string): Promise<AuthResult> {
    const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
    });
    return handleResponse<AuthResult>(res);
}

export async function getMe(token: string): Promise<AuthUser> {
    const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    return handleResponse<AuthUser>(res);
}

// ---------------------------------------------------------------------------
// Expectations API (now with auth headers)
// ---------------------------------------------------------------------------

export async function fetchExpectations(): Promise<Expectation[]> {
    const res = await fetch(`${API_BASE}/expectations`, {
        headers: authHeaders(),
    });
    return handleResponse<Expectation[]>(res);
}

export async function createExpectationApi(data: NewExpectationData): Promise<Expectation> {
    const res = await fetch(`${API_BASE}/expectations`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    return handleResponse<Expectation>(res);
}

export async function completeExpectationApi(
    id: string,
    actualValue: number,
): Promise<Expectation> {
    const res = await fetch(`${API_BASE}/expectations/${id}/complete`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ actualValue }),
    });
    return handleResponse<Expectation>(res);
}
