import { useState, useMemo } from "react";
import {
  Target, Hash, CheckCircle2, Clock, Plus, ArrowUpRight, ArrowDownRight,
  Loader2, AlertCircle, TrendingUp, TrendingDown, Minus, ShieldAlert,
  Search, Download, Filter, Bell, ArrowUp, ArrowDown,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useExpectations, Expectation } from "@/context/ExpectationContext";
import CompleteExpectationDialog from "@/components/CompleteExpectationDialog";
import { detectBiases } from "@/lib/biasDetection";
import { exportExpectationsCsv } from "@/lib/exportCsv";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";

const unitLabels: Record<string, string> = {
  days: "days",
  hours: "hrs",
  currency: "$",
  score: "pts",
};

const PIE_COLORS = ["hsl(168, 65%, 38%)", "hsl(220, 80%, 56%)", "hsl(45, 90%, 55%)"];

const Dashboard = () => {
  const { expectations, loading, error } = useExpectations();
  const [completingExp, setCompletingExp] = useState<Expectation | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "COMPLETED">("ALL");
  const [unitFilter, setUnitFilter] = useState<string>("ALL");

  const completed = useMemo(
    () => expectations.filter((e) => e.status === "COMPLETED"),
    [expectations],
  );

  const stats = useMemo(() => {
    const total = expectations.length;
    const active = expectations.filter((e) => e.status === "ACTIVE");
    const avgAccuracy =
      completed.length > 0
        ? Math.round(
          (completed.reduce((sum, e) => sum + (e.accuracy ?? 0), 0) / completed.length) * 10,
        ) / 10
        : null;
    const overCount = completed.filter(
      (e) => e.actualValue !== undefined && e.actualValue < e.expectedValue,
    ).length;
    const underCount = completed.filter(
      (e) => e.actualValue !== undefined && e.actualValue > e.expectedValue,
    ).length;
    const exactCount = completed.length - overCount - underCount;

    return {
      total,
      completedCount: completed.length,
      activeCount: active.length,
      avgAccuracy,
      overCount,
      underCount,
      exactCount,
      overRate: completed.length > 0 ? Math.round((overCount / completed.length) * 100) : null,
      underRate: completed.length > 0 ? Math.round((underCount / completed.length) * 100) : null,
    };
  }, [expectations, completed]);

  // Accuracy over time data (ordered by completion/creation date)
  const accuracyOverTime = useMemo(() => {
    if (completed.length === 0) return [];
    const sorted = [...completed].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    return sorted.map((exp, idx) => ({
      name: `#${idx + 1}`,
      accuracy: exp.accuracy ?? 0,
      title: exp.title,
    }));
  }, [completed]);

  // Pie data
  const pieData = useMemo(() => {
    if (completed.length === 0) return [];
    return [
      { name: "Overestimated", value: stats.overCount },
      { name: "Underestimated", value: stats.underCount },
      { name: "Exact", value: stats.exactCount },
    ].filter((d) => d.value > 0);
  }, [completed, stats]);

  // Expected vs Actual comparison data
  const expectedVsActual = useMemo(() => {
    if (completed.length === 0) return [];
    const sorted = [...completed].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    return sorted.map((exp, idx) => ({
      name: exp.title.length > 12 ? exp.title.slice(0, 12) + "…" : exp.title,
      expected: exp.expectedValue,
      actual: exp.actualValue ?? 0,
      fullTitle: exp.title,
    }));
  }, [completed]);

  // Confidence vs Accuracy data
  const confidenceVsAccuracy = useMemo(() => {
    if (completed.length === 0) return [];
    const buckets: Record<number, { total: number; count: number }> = {};
    for (const e of completed) {
      if (!buckets[e.confidenceLevel]) buckets[e.confidenceLevel] = { total: 0, count: 0 };
      buckets[e.confidenceLevel].total += e.accuracy ?? 0;
      buckets[e.confidenceLevel].count += 1;
    }
    return [1, 2, 3, 4, 5]
      .filter((lvl) => buckets[lvl])
      .map((lvl) => ({
        confidence: `${lvl}/5`,
        accuracy: Math.round(buckets[lvl].total / buckets[lvl].count),
        count: buckets[lvl].count,
      }));
  }, [completed]);

  // Accuracy Distribution (histogram buckets)
  const accuracyDistribution = useMemo(() => {
    if (completed.length === 0) return [];
    const ranges = [
      { label: "0-20%", min: 0, max: 20 },
      { label: "21-40%", min: 21, max: 40 },
      { label: "41-60%", min: 41, max: 60 },
      { label: "61-80%", min: 61, max: 80 },
      { label: "81-100%", min: 81, max: 100 },
    ];
    return ranges.map((r) => ({
      range: r.label,
      count: completed.filter((e) => {
        const acc = e.accuracy ?? 0;
        return acc >= r.min && acc <= r.max;
      }).length,
    }));
  }, [completed]);

  // Insight summaries
  const insightSummaries = useMemo(() => {
    if (completed.length === 0) return [];
    const summaries: string[] = [];

    if (stats.avgAccuracy !== null) {
      summaries.push(
        stats.avgAccuracy >= 80
          ? `Your average accuracy is ${stats.avgAccuracy}% — you're an excellent predictor.`
          : stats.avgAccuracy >= 60
            ? `Your average accuracy is ${stats.avgAccuracy}% — room to improve, but solid overall.`
            : `Your average accuracy is ${stats.avgAccuracy}% — try narrowing the scope of your predictions.`,
      );
    }

    if (stats.overRate !== null && stats.overRate > stats.underRate!) {
      summaries.push(
        `You tend to overestimate (${stats.overRate}% of predictions). Consider being more conservative.`,
      );
    } else if (stats.underRate !== null && stats.underRate > stats.overRate!) {
      summaries.push(
        `You tend to underestimate (${stats.underRate}% of predictions). You may be too cautious.`,
      );
    }

    if (accuracyOverTime.length >= 3) {
      const recent = accuracyOverTime.slice(-3);
      const recentAvg = Math.round(recent.reduce((s, d) => s + d.accuracy, 0) / recent.length);
      if (stats.avgAccuracy !== null && recentAvg > stats.avgAccuracy + 5) {
        summaries.push(`Your recent predictions are trending upward — ${recentAvg}% accuracy in the last 3.`);
      } else if (stats.avgAccuracy !== null && recentAvg < stats.avgAccuracy - 5) {
        summaries.push(`Your recent accuracy has dipped to ${recentAvg}% — consider re-calibrating.`);
      }
    }

    return summaries;
  }, [completed, stats, accuracyOverTime]);

  // Overdue expectations
  const overdueExpectations = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return expectations.filter((e) => e.status === "ACTIVE" && e.expectedDate < today);
  }, [expectations]);

  // Comparison view: older half vs recent half
  const comparison = useMemo(() => {
    if (completed.length < 4) return null;
    const sorted = [...completed].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    const mid = Math.floor(sorted.length / 2);
    const older = sorted.slice(0, mid);
    const recent = sorted.slice(mid);

    const avg = (arr: typeof completed) =>
      arr.length ? Math.round(arr.reduce((s, e) => s + (e.accuracy ?? 0), 0) / arr.length) : 0;
    const overRate = (arr: typeof completed) => {
      if (!arr.length) return 0;
      return Math.round(
        (arr.filter((e) => e.actualValue !== undefined && e.actualValue < e.expectedValue).length / arr.length) * 100,
      );
    };
    const underRate = (arr: typeof completed) => {
      if (!arr.length) return 0;
      return Math.round(
        (arr.filter((e) => e.actualValue !== undefined && e.actualValue > e.expectedValue).length / arr.length) * 100,
      );
    };

    return {
      olderCount: older.length,
      recentCount: recent.length,
      olderAccuracy: avg(older),
      recentAccuracy: avg(recent),
      olderOverRate: overRate(older),
      recentOverRate: overRate(recent),
      olderUnderRate: underRate(older),
      recentUnderRate: underRate(recent),
    };
  }, [completed]);

  const detectedBiases = useMemo(() => detectBiases(expectations), [expectations]);

  const metrics = [
    {
      label: "Average Accuracy",
      value: stats.avgAccuracy !== null ? `${stats.avgAccuracy}%` : "—",
      icon: Target,
      trend: null as string | null,
    },
    {
      label: "Overestimation Rate",
      value: stats.overRate !== null ? `${stats.overRate}%` : "—",
      icon: TrendingUp,
      trend: stats.overRate !== null && stats.overRate > 50 ? "high" : null,
    },
    {
      label: "Underestimation Rate",
      value: stats.underRate !== null ? `${stats.underRate}%` : "—",
      icon: TrendingDown,
      trend: stats.underRate !== null && stats.underRate > 50 ? "high" : null,
    },
    {
      label: "Total",
      value: String(stats.total),
      icon: Hash,
      trend: null,
    },
    {
      label: "Completed",
      value: String(stats.completedCount),
      icon: CheckCircle2,
      trend: null,
    },
    {
      label: "Active",
      value: String(stats.activeCount),
      icon: Clock,
      trend: null,
    },
  ];

  function formatValue(exp: Expectation, value: number): string {
    if (exp.unit === "currency") return `$${value}`;
    return `${value} ${unitLabels[exp.unit] || exp.unit}`;
  }

  // Loading state
  if (loading) {
    return (
      <div className="max-w-6xl flex flex-col items-center justify-center py-24 text-center">
        <Loader2 className="h-8 w-8 text-primary animate-spin mb-4" />
        <p className="text-sm text-muted-foreground">Loading expectations...</p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="max-w-6xl flex flex-col items-center justify-center py-24 text-center">
        <div className="h-14 w-14 rounded-2xl bg-destructive/10 flex items-center justify-center mb-5">
          <AlertCircle className="h-7 w-7 text-destructive" />
        </div>
        <h2 className="text-lg font-bold text-foreground mb-2">Something went wrong</h2>
        <p className="text-sm text-muted-foreground max-w-sm mb-5">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Retry
        </button>
      </div>
    );
  }

  // Empty state
  if (expectations.length === 0) {
    return (
      <div className="max-w-6xl flex flex-col items-center justify-center py-24 text-center">
        <div className="h-16 w-16 rounded-2xl bg-accent flex items-center justify-center mb-6">
          <Target className="h-8 w-8 text-primary" />
        </div>
        <h2 className="text-xl font-bold text-foreground mb-2">No expectations yet</h2>
        <p className="text-sm text-muted-foreground max-w-sm mb-6">
          Create your first expectation to start tracking how your predictions compare to reality.
        </p>
        <Link
          to="/create"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity"
        >
          <Plus className="h-4 w-4" />
          Create Expectation
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {metrics.map((m, i) => (
          <div
            key={m.label}
            className="rounded-xl border border-border bg-card p-4 hover:shadow-sm hover:border-primary/15 transition-all duration-300 animate-fade-in"
            style={{ animationDelay: `${i * 0.06}s` }}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-medium text-muted-foreground leading-tight">{m.label}</span>
              <m.icon className="h-3.5 w-3.5 text-muted-foreground/60 flex-shrink-0" />
            </div>
            <div className="flex items-end gap-1.5">
              <span className="text-xl font-bold text-foreground">{m.value}</span>
              {m.trend === "high" && (
                <span className="text-[10px] text-warning font-medium mb-0.5">high</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Overdue Alert Banner */}
      {overdueExpectations.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 flex items-start gap-3">
          <div className="h-8 w-8 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Bell className="h-4 w-4 text-amber-500" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-foreground">
              {overdueExpectations.length} Overdue Expectation{overdueExpectations.length > 1 ? "s" : ""}
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              {overdueExpectations.map((e) => e.title).join(", ")}
              {" — "}
              {overdueExpectations.length === 1 ? "this prediction" : "these predictions"} passed {overdueExpectations.length === 1 ? "its" : "their"} expected date. Complete {overdueExpectations.length === 1 ? "it" : "them"} to track your accuracy.
            </p>
          </div>
        </div>
      )}

      {/* Bias Warning Badges */}
      {detectedBiases.length > 0 && (
        <div className="space-y-3">
          {detectedBiases.map((bias) => (
            <div
              key={bias.id}
              className={`rounded-xl border p-4 flex items-start gap-3 ${bias.severity === "warning"
                ? "border-amber-500/30 bg-amber-500/5"
                : "border-orange-500/30 bg-orange-500/5"
                }`}
            >
              <div
                className={`h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 ${bias.severity === "warning" ? "bg-amber-500/15" : "bg-orange-500/15"
                  }`}
              >
                <ShieldAlert
                  className={`h-4.5 w-4.5 ${bias.severity === "warning" ? "text-amber-500" : "text-orange-500"
                    }`}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="text-sm font-semibold text-foreground">{bias.label}</h4>
                  <span
                    className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${bias.severity === "warning"
                      ? "bg-amber-500/20 text-amber-600"
                      : "bg-orange-500/20 text-orange-600"
                      }`}
                  >
                    {bias.severity}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {bias.longDescription}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Charts Row — only when there is completed data */}
      {completed.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Accuracy Over Time — takes 2 cols */}
          <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-1">Accuracy Over Time</h3>
            <p className="text-xs text-muted-foreground mb-4">
              How your prediction accuracy evolves across completed expectations.
            </p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={accuracyOverTime} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="accuracyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(168, 65%, 38%)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(168, 65%, 38%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 20%)" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "hsl(220, 10%, 55%)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: "hsl(220, 10%, 55%)" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "hsl(220, 20%, 14%)",
                      border: "1px solid hsl(220, 14%, 22%)",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "hsl(220, 10%, 85%)",
                    }}
                    formatter={(value: number) => [`${value}%`, "Accuracy"]}
                    labelFormatter={(_, payload) => {
                      if (payload && payload.length > 0) {
                        return (payload[0].payload as { title: string }).title;
                      }
                      return "";
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="accuracy"
                    stroke="hsl(168, 65%, 38%)"
                    strokeWidth={2}
                    fill="url(#accuracyGrad)"
                    dot={{ r: 4, fill: "hsl(168, 65%, 38%)", stroke: "hsl(220, 20%, 14%)", strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Estimation Breakdown Pie */}
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-1">Estimation Breakdown</h3>
            <p className="text-xs text-muted-foreground mb-2">
              Over vs. under vs. exact predictions.
            </p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="45%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    iconSize={8}
                    formatter={(value) => (
                      <span style={{ color: "hsl(220, 10%, 65%)", fontSize: "11px" }}>{value}</span>
                    )}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "hsl(220, 20%, 14%)",
                      border: "1px solid hsl(220, 14%, 22%)",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "hsl(220, 10%, 85%)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Second Charts Row */}
      {completed.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Expected vs Actual */}
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-1">Expected vs Actual</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Side-by-side comparison of what you predicted vs what happened.
            </p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expectedVsActual} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 20%)" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: "hsl(220, 10%, 55%)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "hsl(220, 10%, 55%)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "hsl(220, 20%, 14%)",
                      border: "1px solid hsl(220, 14%, 22%)",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "hsl(220, 10%, 85%)",
                    }}
                    labelFormatter={(_, payload) => {
                      if (payload && payload.length > 0) {
                        return (payload[0].payload as { fullTitle: string }).fullTitle;
                      }
                      return "";
                    }}
                  />
                  <Bar dataKey="expected" fill="hsl(220, 80%, 56%)" radius={[4, 4, 0, 0]} name="Expected" />
                  <Bar dataKey="actual" fill="hsl(168, 65%, 38%)" radius={[4, 4, 0, 0]} name="Actual" />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    iconType="circle"
                    iconSize={8}
                    formatter={(value) => (
                      <span style={{ color: "hsl(220, 10%, 65%)", fontSize: "11px" }}>{value}</span>
                    )}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Confidence vs Accuracy */}
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-1">Confidence vs Accuracy</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Average accuracy at each confidence level.
            </p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={confidenceVsAccuracy} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 20%)" />
                  <XAxis
                    dataKey="confidence"
                    tick={{ fontSize: 11, fill: "hsl(220, 10%, 55%)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: "hsl(220, 10%, 55%)" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "hsl(220, 20%, 14%)",
                      border: "1px solid hsl(220, 14%, 22%)",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "hsl(220, 10%, 85%)",
                    }}
                    formatter={(value: number, name: string) => {
                      if (name === "accuracy") return [`${value}%`, "Avg Accuracy"];
                      return [value, name];
                    }}
                  />
                  <defs>
                    <linearGradient id="confGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(45, 90%, 55%)" />
                      <stop offset="100%" stopColor="hsl(38, 80%, 45%)" />
                    </linearGradient>
                  </defs>
                  <Bar dataKey="accuracy" fill="url(#confGrad)" radius={[6, 6, 0, 0]} name="accuracy" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Third Chart Row */}
      {completed.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Accuracy Distribution */}
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-1">Accuracy Distribution</h3>
            <p className="text-xs text-muted-foreground mb-4">
              How your predictions cluster across accuracy ranges.
            </p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={accuracyDistribution} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 20%)" />
                  <XAxis
                    dataKey="range"
                    tick={{ fontSize: 11, fill: "hsl(220, 10%, 55%)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "hsl(220, 10%, 55%)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "hsl(220, 20%, 14%)",
                      border: "1px solid hsl(220, 14%, 22%)",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "hsl(220, 10%, 85%)",
                    }}
                    formatter={(value: number) => [value, "Predictions"]}
                  />
                  <defs>
                    <linearGradient id="distGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(262, 60%, 55%)" />
                      <stop offset="100%" stopColor="hsl(262, 50%, 40%)" />
                    </linearGradient>
                  </defs>
                  <Bar dataKey="count" fill="url(#distGrad)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Accuracy by Unit — Spacer for symmetry if only one chart */}
          <div className="rounded-xl border border-border bg-card p-5 flex flex-col justify-center items-center text-center">
            <div className="h-12 w-12 rounded-xl bg-accent flex items-center justify-center mb-3">
              <Target className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-sm font-semibold text-foreground mb-1">
              {completed.length} Predictions Tracked
            </h3>
            <p className="text-xs text-muted-foreground max-w-[200px] leading-relaxed">
              Complete more expectations to unlock deeper insights and richer analytics.
            </p>
          </div>
        </div>
      )}

      {/* Insight Summaries */}
      {insightSummaries.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-2.5">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Minus className="h-4 w-4 text-primary" />
            Key Insights
          </h3>
          {insightSummaries.map((text, i) => (
            <p key={i} className="text-xs text-muted-foreground leading-relaxed pl-6">
              • {text}
            </p>
          ))}
        </div>
      )}

      {/* Comparison View: Older vs Recent */}
      {comparison && (
        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="text-sm font-semibold text-foreground mb-1">Performance Comparison</h3>
          <p className="text-xs text-muted-foreground mb-4">
            Older {comparison.olderCount} predictions vs. recent {comparison.recentCount} — are you improving?
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Accuracy */}
            <div className="rounded-lg border border-border p-4 text-center">
              <p className="text-[11px] font-medium text-muted-foreground mb-2">Avg Accuracy</p>
              <div className="flex items-center justify-center gap-3">
                <span className="text-lg font-bold text-muted-foreground/70">{comparison.olderAccuracy}%</span>
                <span className="text-muted-foreground">→</span>
                <span className="text-lg font-bold text-foreground">{comparison.recentAccuracy}%</span>
              </div>
              {comparison.recentAccuracy !== comparison.olderAccuracy && (
                <div className={`flex items-center justify-center gap-1 mt-1.5 text-xs font-medium ${comparison.recentAccuracy > comparison.olderAccuracy ? "text-emerald-500" : "text-amber-500"
                  }`}>
                  {comparison.recentAccuracy > comparison.olderAccuracy ? (
                    <><ArrowUp className="h-3 w-3" /> +{comparison.recentAccuracy - comparison.olderAccuracy}%</>
                  ) : (
                    <><ArrowDown className="h-3 w-3" /> {comparison.recentAccuracy - comparison.olderAccuracy}%</>
                  )}
                </div>
              )}
            </div>
            {/* Overestimation Rate */}
            <div className="rounded-lg border border-border p-4 text-center">
              <p className="text-[11px] font-medium text-muted-foreground mb-2">Overestimation</p>
              <div className="flex items-center justify-center gap-3">
                <span className="text-lg font-bold text-muted-foreground/70">{comparison.olderOverRate}%</span>
                <span className="text-muted-foreground">→</span>
                <span className="text-lg font-bold text-foreground">{comparison.recentOverRate}%</span>
              </div>
              {comparison.recentOverRate !== comparison.olderOverRate && (
                <div className={`flex items-center justify-center gap-1 mt-1.5 text-xs font-medium ${comparison.recentOverRate < comparison.olderOverRate ? "text-emerald-500" : "text-amber-500"
                  }`}>
                  {comparison.recentOverRate < comparison.olderOverRate ? (
                    <><ArrowDown className="h-3 w-3" /> Improved</>
                  ) : (
                    <><ArrowUp className="h-3 w-3" /> Higher</>
                  )}
                </div>
              )}
            </div>
            {/* Underestimation Rate */}
            <div className="rounded-lg border border-border p-4 text-center">
              <p className="text-[11px] font-medium text-muted-foreground mb-2">Underestimation</p>
              <div className="flex items-center justify-center gap-3">
                <span className="text-lg font-bold text-muted-foreground/70">{comparison.olderUnderRate}%</span>
                <span className="text-muted-foreground">→</span>
                <span className="text-lg font-bold text-foreground">{comparison.recentUnderRate}%</span>
              </div>
              {comparison.recentUnderRate !== comparison.olderUnderRate && (
                <div className={`flex items-center justify-center gap-1 mt-1.5 text-xs font-medium ${comparison.recentUnderRate < comparison.olderUnderRate ? "text-emerald-500" : "text-amber-500"
                  }`}>
                  {comparison.recentUnderRate < comparison.olderUnderRate ? (
                    <><ArrowDown className="h-3 w-3" /> Improved</>
                  ) : (
                    <><ArrowUp className="h-3 w-3" /> Higher</>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Header with search, filters, and actions */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <h3 className="text-sm font-semibold text-foreground">All Expectations</h3>
        <div className="flex flex-1 flex-wrap items-center gap-2 sm:ml-auto">
          {/* Search */}
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by title…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-border bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 transition"
            />
          </div>
          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "COMPLETED")}
            className="h-9 px-3 rounded-lg border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 transition cursor-pointer"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
          </select>
          {/* Unit filter */}
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 transition cursor-pointer"
          >
            <option value="ALL">All Units</option>
            <option value="days">Days</option>
            <option value="hours">Hours</option>
            <option value="currency">Currency</option>
            <option value="score">Score</option>
          </select>
          {/* CSV Export */}
          <button
            onClick={() => exportExpectationsCsv(expectations)}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-border bg-card text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            title="Export to CSV"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>
          {/* New */}
          <Link
            to="/create"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </Link>
        </div>
      </div>

      {/* Expectations Table */}
      <div className="rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left font-medium text-muted-foreground px-6 py-3">Title</th>
                <th className="text-left font-medium text-muted-foreground px-4 py-3">Expected</th>
                <th className="text-left font-medium text-muted-foreground px-4 py-3">Date</th>
                <th className="text-left font-medium text-muted-foreground px-4 py-3 text-center">Confidence</th>
                <th className="text-left font-medium text-muted-foreground px-4 py-3">Status</th>
                <th className="text-left font-medium text-muted-foreground px-4 py-3">Actual</th>
                <th className="text-left font-medium text-muted-foreground px-4 py-3">Accuracy</th>
                <th className="text-right font-medium text-muted-foreground px-6 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {expectations
                .filter((exp) => {
                  if (search && !exp.title.toLowerCase().includes(search.toLowerCase())) return false;
                  if (statusFilter !== "ALL" && exp.status !== statusFilter) return false;
                  if (unitFilter !== "ALL" && exp.unit !== unitFilter) return false;
                  return true;
                })
                .map((exp) => (
                  <tr
                    key={exp.id}
                    className="border-b border-border last:border-0 hover:bg-secondary/50 transition-colors"
                  >
                    <td className="px-6 py-3.5 font-medium text-foreground max-w-[200px] truncate">
                      {exp.title}
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground whitespace-nowrap">
                      {formatValue(exp, exp.expectedValue)}
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground whitespace-nowrap">
                      {exp.expectedDate}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-accent text-accent-foreground">
                        {exp.confidenceLevel}/5
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${exp.status === "ACTIVE"
                          ? "bg-emerald-500/10 text-emerald-600"
                          : "bg-primary/10 text-primary"
                          }`}
                      >
                        {exp.status === "COMPLETED" && <CheckCircle2 className="h-3 w-3" />}
                        {exp.status === "ACTIVE" && <Clock className="h-3 w-3" />}
                        {exp.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground whitespace-nowrap">
                      {exp.actualValue !== undefined ? formatValue(exp, exp.actualValue) : "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      {exp.accuracy !== undefined ? (
                        <span
                          className={`font-medium ${exp.accuracy >= 80
                            ? "text-success"
                            : exp.accuracy >= 60
                              ? "text-foreground"
                              : "text-warning"
                            }`}
                        >
                          {exp.accuracy}%
                          {exp.actualValue !== undefined && (
                            <span className="ml-1">
                              {exp.actualValue > exp.expectedValue ? (
                                <ArrowUpRight className="inline h-3 w-3" />
                              ) : exp.actualValue < exp.expectedValue ? (
                                <ArrowDownRight className="inline h-3 w-3" />
                              ) : null}
                            </span>
                          )}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {exp.status === "ACTIVE" ? (
                        <button
                          onClick={() => setCompletingExp(exp)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition-opacity"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Complete
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground">Locked</span>
                      )}
                    </td>
                  </tr>
                ))}
              {expectations.filter((exp) => {
                if (search && !exp.title.toLowerCase().includes(search.toLowerCase())) return false;
                if (statusFilter !== "ALL" && exp.status !== statusFilter) return false;
                if (unitFilter !== "ALL" && exp.unit !== unitFilter) return false;
                return true;
              }).length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-6 py-10 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Filter className="h-5 w-5 text-muted-foreground/50" />
                        <p className="text-sm text-muted-foreground">No expectations match your filters.</p>
                        {(search || statusFilter !== "ALL" || unitFilter !== "ALL") && (
                          <button
                            onClick={() => { setSearch(""); setStatusFilter("ALL"); setUnitFilter("ALL"); }}
                            className="text-xs text-primary hover:underline"
                          >
                            Clear filters
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complete Dialog */}
      <CompleteExpectationDialog
        expectation={completingExp}
        open={completingExp !== null}
        onOpenChange={(open) => {
          if (!open) setCompletingExp(null);
        }}
      />
    </div>
  );
};

export default Dashboard;
