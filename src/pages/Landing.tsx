import { Link } from "react-router-dom";
import { BarChart3, ArrowRight, Target, TrendingUp, Eye, Zap } from "lucide-react";

const features = [
  {
    icon: Target,
    title: "Set Expectations",
    description: "Log what you expect to happen — deadlines, outcomes, estimates — before they occur.",
  },
  {
    icon: Eye,
    title: "Track Reality",
    description: "Record what actually happened and let RealityGap calculate the difference automatically.",
  },
  {
    icon: TrendingUp,
    title: "Spot Patterns",
    description: "Discover if you consistently overestimate, underestimate, or hit the mark over time.",
  },
  {
    icon: Zap,
    title: "Improve Accuracy",
    description: "Use data-driven insights to calibrate your judgment and make better predictions.",
  },
];

const mockChartData = [
  { month: "Jan", accuracy: 62 },
  { month: "Feb", accuracy: 58 },
  { month: "Mar", accuracy: 71 },
  { month: "Apr", accuracy: 65 },
  { month: "May", accuracy: 78 },
  { month: "Jun", accuracy: 82 },
  { month: "Jul", accuracy: 76 },
  { month: "Aug", accuracy: 85 },
];

const Landing = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between h-14 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <BarChart3 className="h-4.5 w-4.5 text-primary" />
            </div>
            <span className="text-lg font-bold tracking-tight text-foreground">RealityGap</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/login"
              className="hidden sm:inline text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              View Demo
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-all active:scale-[0.97]"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        {/* Subtle gradient backdrop */}
        <div className="absolute inset-0 bg-gradient-to-b from-accent/30 via-transparent to-transparent pointer-events-none" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-16 sm:pt-24 sm:pb-20 md:pt-32 md:pb-28">
          <div className="max-w-2xl mx-auto text-center animate-fade-in-up">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 mb-6 rounded-full bg-accent text-accent-foreground text-xs font-medium ring-1 ring-primary/10">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse-soft" />
              Personal analytics for better judgment
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground leading-[1.1]">
              Measure the Gap Between{" "}
              <span className="text-primary">Expectation</span> and{" "}
              <span className="text-primary">Reality</span>.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-muted-foreground max-w-lg mx-auto leading-relaxed">
              Track your predictions, compare them to outcomes, and build a data-driven understanding of your own accuracy over time.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-all active:scale-[0.97] shadow-sm"
              >
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-border text-foreground font-medium hover:bg-secondary transition-all active:scale-[0.97]"
              >
                View Demo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Analytics Preview */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
        <div
          className="rounded-2xl border border-border bg-card p-5 sm:p-6 md:p-8 shadow-sm animate-fade-in"
          style={{ animationDelay: "0.15s" }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Accuracy Over Time</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Your prediction accuracy trend</p>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-accent text-accent-foreground self-start sm:self-auto">
              +12% this quarter
            </span>
          </div>
          {/* Mock chart using bars */}
          <div className="flex items-end gap-2 sm:gap-3 h-40 sm:h-48">
            {mockChartData.map((d, i) => (
              <div
                key={d.month}
                className="flex-1 flex flex-col items-center gap-2 animate-fade-in"
                style={{ animationDelay: `${0.2 + i * 0.05}s` }}
              >
                <div
                  className="w-full rounded-md bg-primary/80 transition-all duration-500 hover:bg-primary cursor-default"
                  style={{ height: `${d.accuracy * 1.6}px` }}
                />
                <span className="text-[10px] text-muted-foreground font-medium">{d.month}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 sm:pb-24">
        <div className="text-center mb-10 sm:mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground">How it works</h2>
          <p className="mt-2 text-muted-foreground text-sm sm:text-base">Four simple steps to better self-awareness.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {features.map((f, i) => (
            <div
              key={f.title}
              className="rounded-xl border border-border bg-card p-5 sm:p-6 hover:shadow-md hover:border-primary/20 transition-all duration-300 animate-fade-in group"
              style={{ animationDelay: `${0.1 * (i + 1)}s` }}
            >
              <div className="h-10 w-10 rounded-lg bg-accent flex items-center justify-center mb-4 group-hover:bg-primary/10 transition-colors duration-300">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-1.5">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-primary/10 flex items-center justify-center">
              <BarChart3 className="h-3.5 w-3.5 text-primary" />
            </div>
            <span className="text-sm font-semibold text-foreground">RealityGap</span>
          </div>
          <p className="text-xs text-muted-foreground">© 2026 RealityGap. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
