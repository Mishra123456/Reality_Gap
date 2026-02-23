import { Expectation } from "@/context/ExpectationContext";

export interface DetectedBias {
    id: string;
    label: string;
    severity: "warning" | "caution";
    shortDescription: string;
    longDescription: string;
}

/**
 * Detect biases from completed expectations using simple rule-based logic.
 * Requires at least 3 completed expectations to avoid noisy signals.
 */
export function detectBiases(expectations: Expectation[]): DetectedBias[] {
    const completed = expectations.filter((e) => e.status === "COMPLETED");
    if (completed.length < 3) return [];

    const biases: DetectedBias[] = [];

    // ── Planning Fallacy ──────────────────────────────────────────────
    // If actual > expected in more than 70% of completed expectations
    const exceededCount = completed.filter(
        (e) => e.actualValue !== undefined && e.actualValue > e.expectedValue,
    ).length;
    const exceededRate = exceededCount / completed.length;

    if (exceededRate > 0.7) {
        const pct = Math.round(exceededRate * 100);
        biases.push({
            id: "planning-fallacy",
            label: "Planning Fallacy",
            severity: "warning",
            shortDescription: `Actual exceeded expected in ${pct}% of predictions`,
            longDescription:
                `In ${exceededCount} of ${completed.length} completed expectations (${pct}%), ` +
                `the actual result was higher than what you predicted. This is a classic sign of the ` +
                `Planning Fallacy — the tendency to underestimate the time, cost, or effort needed. ` +
                `Try adding a buffer to your future estimates.`,
        });
    }

    // ── Overconfidence Bias ───────────────────────────────────────────
    // If average confidence is high (≥ 3.5 on 1-5 scale) but accuracy is low (< 60%)
    const avgConfidence =
        completed.reduce((sum, e) => sum + e.confidenceLevel, 0) / completed.length;
    const avgAccuracy =
        completed.reduce((sum, e) => sum + (e.accuracy ?? 0), 0) / completed.length;

    if (avgConfidence >= 3.5 && avgAccuracy < 60) {
        biases.push({
            id: "overconfidence",
            label: "Overconfidence Bias",
            severity: "caution",
            shortDescription: `High confidence (${avgConfidence.toFixed(1)}/5) but low accuracy (${Math.round(avgAccuracy)}%)`,
            longDescription:
                `Your average confidence level is ${avgConfidence.toFixed(1)} out of 5, but your ` +
                `actual accuracy is only ${Math.round(avgAccuracy)}%. This suggests overconfidence — ` +
                `you feel certain about outcomes that turn out differently. Consider rating your ` +
                `confidence lower, or narrowing the scope of what you predict.`,
        });
    }

    return biases;
}
