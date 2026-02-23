import { useMemo } from "react";
import { TrendingUp, TrendingDown, Target, Clock, AlertTriangle, CheckCircle2, BarChart2, Minus, Plus, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { useExpectations } from "@/context/ExpectationContext";
import { detectBiases } from "@/lib/biasDetection";

const trendColors = {
  improving: "text-success",
  stable: "text-primary",
  worsening: "text-warning",
  neutral: "text-muted-foreground",
};

const trendIcons = {
  improving: TrendingUp,
  stable: Minus,
  worsening: TrendingDown,
  neutral: Minus,
};

const Insights = () => {
  const { expectations } = useExpectations();

  const completed = expectations.filter((e) => e.status === "COMPLETED");

  const insights = useMemo(() => {
    if (completed.length === 0) return [];

    const avgAccuracy =
      Math.round(
        (completed.reduce((sum, e) => sum + (e.accuracy ?? 0), 0) / completed.length) * 10,
      ) / 10;

    const overCount = completed.filter(
      (e) => e.actualValue !== undefined && e.actualValue < e.expectedValue,
    ).length;
    const underCount = completed.filter(
      (e) => e.actualValue !== undefined && e.actualValue > e.expectedValue,
    ).length;
    const closeCount = completed.filter((e) => (e.accuracy ?? 0) >= 90).length;

    const overRate = Math.round((overCount / completed.length) * 100);
    const underRate = Math.round((underCount / completed.length) * 100);

    // Best & worst category by unit
    const byUnit: Record<string, number[]> = {};
    completed.forEach((e) => {
      if (!byUnit[e.unit]) byUnit[e.unit] = [];
      byUnit[e.unit].push(e.accuracy ?? 0);
    });
    const unitAvgs = Object.entries(byUnit).map(([unit, accs]) => ({
      unit,
      avg: Math.round((accs.reduce((a, b) => a + b, 0) / accs.length) * 10) / 10,
    }));
    unitAvgs.sort((a, b) => b.avg - a.avg);
    const bestUnit = unitAvgs[0];

    // Confidence vs accuracy
    const highConf = completed.filter((e) => e.confidenceLevel >= 4);
    const highConfAvg =
      highConf.length > 0
        ? Math.round(
          (highConf.reduce((s, e) => s + (e.accuracy ?? 0), 0) / highConf.length) * 10,
        ) / 10
        : null;

    const result = [
      {
        icon: Target,
        title: "Overall Accuracy",
        description: `Across ${completed.length} completed expectations, your average accuracy is ${avgAccuracy}%.`,
        metric: `${avgAccuracy}%`,
        metricLabel: "avg accuracy",
        trend: avgAccuracy >= 75 ? "improving" : avgAccuracy >= 50 ? "stable" : "worsening",
      },
      {
        icon: TrendingUp,
        title: "Overestimation Rate",
        description: `You overestimated in ${overCount} of ${completed.length} cases (${overRate}%). Actual results were lower than expected.`,
        metric: `${overRate}%`,
        metricLabel: "overestimated",
        trend: overRate > 50 ? "worsening" : overRate > 30 ? "stable" : "improving",
      },
      {
        icon: TrendingDown,
        title: "Underestimation Rate",
        description: `You underestimated in ${underCount} of ${completed.length} cases (${underRate}%). Actual results exceeded expectations.`,
        metric: `${underRate}%`,
        metricLabel: "underestimated",
        trend: underRate > 50 ? "worsening" : underRate > 30 ? "stable" : "improving",
      },
      {
        icon: CheckCircle2,
        title: "Close Predictions",
        description: `${closeCount} of ${completed.length} predictions were within 90% accuracy — great calibration on those!`,
        metric: `${closeCount}`,
        metricLabel: "near-perfect",
        trend: closeCount > completed.length / 2 ? "improving" : "stable",
      },
    ];

    if (bestUnit && unitAvgs.length > 1) {
      result.push({
        icon: BarChart2,
        title: `Best Category: ${bestUnit.unit}`,
        description: `Your "${bestUnit.unit}" predictions average ${bestUnit.avg}% accuracy — your strongest area.`,
        metric: `${bestUnit.avg}%`,
        metricLabel: `${bestUnit.unit} accuracy`,
        trend: "improving",
      });
    }

    if (highConfAvg !== null) {
      result.push({
        icon: AlertTriangle,
        title: "High Confidence Accuracy",
        description: `When you rate confidence 4 or 5, your actual accuracy is ${highConfAvg}%. ${highConfAvg < avgAccuracy
          ? "Overconfidence may be a pattern."
          : "Your confidence is well-calibrated."
          }`,
        metric: `${highConfAvg}%`,
        metricLabel: "at high confidence",
        trend: highConfAvg >= avgAccuracy ? "improving" : "worsening",
      });
    }

    return result;
  }, [completed]);

  const detectedBiases = useMemo(() => detectBiases(expectations), [expectations]);

  // Empty state
  if (completed.length === 0) {
    return (
      <div className="max-w-4xl space-y-6">
        <div>
          <h2 className="text-xl font-bold text-foreground">Insights</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Patterns and observations from your prediction history.
          </p>
        </div>
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="h-14 w-14 rounded-2xl bg-accent flex items-center justify-center mb-5">
            <BarChart2 className="h-7 w-7 text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Not enough data yet</h3>
          <p className="text-sm text-muted-foreground max-w-sm mb-5">
            Complete at least one expectation to start seeing insights about your prediction patterns.
          </p>
          <Link
            to="/create"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="h-4 w-4" />
            Create Expectation
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Insights</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Patterns and observations from your {completed.length} completed prediction{completed.length !== 1 ? "s" : ""}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Detected Biases */}
        {detectedBiases.length > 0 && detectedBiases.map((bias) => (
          <div
            key={bias.id}
            className={`sm:col-span-2 rounded-xl border p-5 ${bias.severity === "warning"
              ? "border-amber-500/30 bg-amber-500/5"
              : "border-orange-500/30 bg-orange-500/5"
              }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 ${bias.severity === "warning" ? "bg-amber-500/15" : "bg-orange-500/15"
                  }`}
              >
                <ShieldAlert
                  className={`h-4.5 w-4.5 ${bias.severity === "warning" ? "text-amber-500" : "text-orange-500"
                    }`}
                />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-sm font-semibold text-foreground">{bias.label}</h3>
                  <span
                    className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${bias.severity === "warning"
                      ? "bg-amber-500/20 text-amber-600"
                      : "bg-orange-500/20 text-orange-600"
                      }`}
                  >
                    {bias.severity}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{bias.longDescription}</p>
              </div>
            </div>
          </div>
        ))}
        {insights.map((insight, i) => {
          const TrendIcon = trendIcons[insight.trend as keyof typeof trendIcons] || Minus;
          return (
            <div
              key={i}
              className="rounded-xl border border-border bg-card p-5 hover:shadow-md hover:border-primary/15 transition-all duration-300 animate-fade-in"
              style={{ animationDelay: `${i * 0.06}s` }}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="h-9 w-9 rounded-lg bg-accent flex items-center justify-center">
                  <insight.icon className="h-4.5 w-4.5 text-primary" />
                </div>
                <div className="text-right">
                  <span className="text-2xl font-bold text-foreground">{insight.metric}</span>
                  <p className="text-[10px] text-muted-foreground">{insight.metricLabel}</p>
                </div>
              </div>
              <h3 className="text-sm font-semibold text-foreground mb-1.5">{insight.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                {insight.description}
              </p>
              <div
                className={`flex items-center gap-1 text-xs font-medium ${trendColors[insight.trend as keyof typeof trendColors] || trendColors.neutral
                  }`}
              >
                <TrendIcon className="h-3 w-3" />
                {insight.trend === "improving"
                  ? "Improving"
                  : insight.trend === "worsening"
                    ? "Needs attention"
                    : "Stable"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Insights;
