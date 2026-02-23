import { useState, FormEvent } from "react";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useExpectations, ExpectationUnit } from "@/context/ExpectationContext";
import { toast } from "sonner";

const unitOptions: { value: ExpectationUnit; label: string }[] = [
  { value: "days", label: "Days" },
  { value: "hours", label: "Hours" },
  { value: "currency", label: "Currency ($)" },
  { value: "score", label: "Score" },
];

const confidenceLabels = ["Very Low", "Low", "Medium", "High", "Very High"];

interface FormErrors {
  title?: string;
  expectedValue?: string;
  unit?: string;
  expectedDate?: string;
}

const CreateExpectation = () => {
  const { addExpectation } = useExpectations();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [expectedValue, setExpectedValue] = useState("");
  const [unit, setUnit] = useState<ExpectationUnit | "">("");
  const [expectedDate, setExpectedDate] = useState("");
  const [confidence, setConfidence] = useState(3);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function validate(): FormErrors {
    const errs: FormErrors = {};
    if (!title.trim()) errs.title = "Title is required";
    if (!expectedValue.trim()) errs.expectedValue = "Expected value is required";
    else if (isNaN(Number(expectedValue)) || Number(expectedValue) < 0) errs.expectedValue = "Must be a valid positive number";
    if (!unit) errs.unit = "Please select a unit";
    if (!expectedDate) errs.expectedDate = "Please select a date";
    return errs;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await addExpectation({
        title: title.trim(),
        expectedValue: Number(expectedValue),
        unit: unit as ExpectationUnit,
        expectedDate,
        confidenceLevel: confidence,
      });

      setSubmitted(true);
      toast.success("Expectation created successfully!");
      setTimeout(() => navigate("/dashboard"), 400);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create expectation");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="rounded-xl border border-border bg-card p-6 md:p-8 animate-fade-in">
        <div className="mb-8">
          <h2 className="text-xl font-bold text-foreground">New Expectation</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Record what you expect to happen. You'll compare it to reality later.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Project will be done in 2 weeks"
              className={`w-full h-10 px-3 rounded-lg border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 transition-shadow ${errors.title ? "border-destructive" : "border-input"
                }`}
            />
            {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
          </div>

          {/* Expected Value + Unit */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Expected Value</label>
              <input
                type="text"
                value={expectedValue}
                onChange={(e) => setExpectedValue(e.target.value)}
                placeholder="e.g., 14"
                className={`w-full h-10 px-3 rounded-lg border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 transition-shadow ${errors.expectedValue ? "border-destructive" : "border-input"
                  }`}
              />
              {errors.expectedValue && <p className="text-xs text-destructive">{errors.expectedValue}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as ExpectationUnit)}
                className={`w-full h-10 px-3 rounded-lg border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring/30 transition-shadow appearance-none cursor-pointer ${errors.unit ? "border-destructive" : "border-input"
                  }`}
              >
                <option value="" disabled>Select unit</option>
                {unitOptions.map((u) => (
                  <option key={u.value} value={u.value}>{u.label}</option>
                ))}
              </select>
              {errors.unit && <p className="text-xs text-destructive">{errors.unit}</p>}
            </div>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Target Date</label>
            <input
              type="date"
              value={expectedDate}
              onChange={(e) => setExpectedDate(e.target.value)}
              className={`w-full h-10 px-3 rounded-lg border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring/30 transition-shadow ${errors.expectedDate ? "border-destructive" : "border-input"
                }`}
            />
            {errors.expectedDate && <p className="text-xs text-destructive">{errors.expectedDate}</p>}
          </div>

          {/* Confidence Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">Confidence Level</label>
              <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-accent text-accent-foreground">
                {confidence}/5 — {confidenceLabels[confidence - 1]}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={confidence}
              onChange={(e) => setConfidence(Number(e.target.value))}
              className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-primary"
              style={{
                background: `linear-gradient(to right, hsl(168 65% 38%) 0%, hsl(168 65% 38%) ${(confidence - 1) * 25}%, hsl(220 14% 96%) ${(confidence - 1) * 25}%, hsl(220 14% 96%) 100%)`,
              }}
            />
            <div className="flex justify-between text-[10px] text-muted-foreground">
              {confidenceLabels.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitted || submitting}
            className="w-full h-11 mt-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {submitted ? (
              <>
                <Check className="h-4 w-4" /> Saved!
              </>
            ) : submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              "Save Expectation"
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateExpectation;
