import { Link, useLocation } from "react-router-dom";
import { BarChart3, Menu, X, LayoutDashboard, Plus, Lightbulb, Moon, Sun } from "lucide-react";
import { useState, useEffect } from "react";
import { useTheme } from "@/context/ThemeContext";

const mobileNavItems = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Create Expectation", path: "/create", icon: Plus },
  { label: "Insights", path: "/insights", icon: Lightbulb },
];

const AppTopbar = () => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  // Close mobile nav on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const pageTitle = (() => {
    switch (location.pathname) {
      case "/dashboard": return "Dashboard";
      case "/create": return "Create Expectation";
      case "/insights": return "Insights";
      default: return "Dashboard";
    }
  })();

  return (
    <>
      <header className="sticky top-0 z-40 flex items-center justify-between h-14 px-4 sm:px-6 border-b border-border bg-card/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            className="md:hidden p-2 -ml-1 rounded-lg hover:bg-secondary text-muted-foreground transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link to="/dashboard" className="md:hidden flex items-center gap-2">
            <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center">
              <BarChart3 className="h-4 w-4 text-primary" />
            </div>
            <span className="font-bold text-foreground text-sm">RealityGap</span>
          </Link>
          <h1 className="hidden md:block text-sm font-semibold text-foreground">{pageTitle}</h1>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Theme toggle for desktop */}
          <button
            onClick={toggleTheme}
            className="hidden md:flex p-2 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link
            to="/create"
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New</span>
          </Link>
        </div>
      </header>

      {/* Mobile nav overlay */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 top-14 z-40 bg-black/20 backdrop-blur-sm md:hidden animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-x-0 top-14 z-50 bg-card border-b border-border shadow-lg md:hidden animate-fade-in">
            <nav className="flex flex-col p-3 space-y-0.5">
              {mobileNavItems.map((item, i) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all animate-slide-in ${location.pathname === item.path
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              ))}
              {/* Mobile theme toggle */}
              <button
                onClick={() => { toggleTheme(); setMobileOpen(false); }}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-all animate-slide-in"
                style={{ animationDelay: `${mobileNavItems.length * 0.05}s` }}
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {theme === "dark" ? "Light Mode" : "Dark Mode"}
              </button>
            </nav>
          </div>
        </>
      )}
    </>
  );
};

export default AppTopbar;
