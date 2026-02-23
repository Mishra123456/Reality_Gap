import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { useExpectations, Expectation } from "@/context/ExpectationContext";
import { toast } from "sonner";

interface Props {
    expectation: Expectation | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

function calculatePreviewAccuracy(expected: number, actual: number): number {
    if (expected === 0) return actual === 0 ? 100 : 0;
    const raw = 100 - Math.abs((actual - expected) / expected * 100);
    return Math.min(100, Math.max(0, Math.round(raw * 10) / 10));
}

const unitLabels: Record<string, string> = {
    days: "days",
    hours: "hours",
    currency: "$",
    score: "pts",
};

const CompleteExpectationDialog = ({ expectation, open, onOpenChange }: Props) => {
    const { completeExpectation } = useExpectations();
    const [actualValue, setActualValue] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const numericActual = Number(actualValue);
    const hasValidInput = actualValue.trim() !== "" && !isNaN(numericActual) && numericActual >= 0;
    const previewAccuracy = hasValidInput && expectation
        ? calculatePreviewAccuracy(expectation.expectedValue, numericActual)
        : null;

    async function handleConfirm() {
        if (!expectation) return;
        if (!actualValue.trim()) {
            setError("Please enter the actual value");
            return;
        }
        if (isNaN(numericActual) || numericActual < 0) {
            setError("Must be a valid positive number");
            return;
        }

        setSubmitting(true);
        try {
            await completeExpectation(expectation.id, numericActual);
            toast.success("Expectation completed!", {
                description: `Accuracy: ${previewAccuracy}%`,
            });
            setActualValue("");
            setError("");
            onOpenChange(false);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to complete expectation");
        } finally {
            setSubmitting(false);
        }
    }

    function handleOpenChange(isOpen: boolean) {
        if (!isOpen) {
            setActualValue("");
            setError("");
        }
        onOpenChange(isOpen);
    }

    if (!expectation) return null;

    const unitLabel = unitLabels[expectation.unit] || expectation.unit;

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Complete Expectation</DialogTitle>
                    <DialogDescription>
                        Enter the actual outcome to calculate your accuracy.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    {/* Expectation summary */}
                    <div className="rounded-lg bg-accent/50 p-4 space-y-1">
                        <p className="text-sm font-medium text-foreground">{expectation.title}</p>
                        <p className="text-xs text-muted-foreground">
                            Expected: <span className="font-semibold text-foreground">{expectation.expectedValue}</span> {unitLabel}
                        </p>
                    </div>

                    {/* Actual value input */}
                    <div className="space-y-1.5">
                        <label className="text-sm font-medium text-foreground">Actual Value</label>
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                value={actualValue}
                                onChange={(e) => {
                                    setActualValue(e.target.value);
                                    setError("");
                                }}
                                placeholder={`e.g., ${expectation.expectedValue}`}
                                className={`flex-1 h-10 px-3 rounded-lg border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 transition-shadow ${error ? "border-destructive" : "border-input"
                                    }`}
                                autoFocus
                            />
                            <span className="text-sm text-muted-foreground min-w-[40px]">{unitLabel}</span>
                        </div>
                        {error && <p className="text-xs text-destructive">{error}</p>}
                    </div>

                    {/* Live accuracy preview */}
                    {previewAccuracy !== null && (
                        <div className="rounded-lg border border-border p-4 text-center animate-in fade-in-0 slide-in-from-bottom-2 duration-200">
                            <p className="text-xs text-muted-foreground mb-1">Predicted Accuracy</p>
                            <p className={`text-3xl font-bold ${previewAccuracy >= 80 ? "text-success" : previewAccuracy >= 60 ? "text-foreground" : "text-warning"
                                }`}>
                                {previewAccuracy}%
                            </p>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <button
                        onClick={() => handleOpenChange(false)}
                        className="px-4 py-2 rounded-lg border border-border text-sm font-medium text-foreground hover:bg-secondary transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleConfirm}
                        disabled={!hasValidInput || submitting}
                        className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
                    >
                        {submitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <CheckCircle2 className="h-4 w-4" />
                        )}
                        {submitting ? "Completing..." : "Confirm Completion"}
                    </button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default CompleteExpectationDialog;
