# 🎯 RealityGap

**Track your predictions. Measure reality. Improve your judgment.**

RealityGap is a full-stack web application that helps you quantify the gap between what you *expect* to happen and what *actually* happens — turning everyday predictions into data-driven self-improvement.

---

## ✨ Features

### Core
- **Create Expectations** — Log predictions with expected values, units (days/hours/currency/score), confidence levels (1–5), and target dates
- **Complete & Compare** — Record actual outcomes and get instant accuracy scores
- **Multi-User Auth** — JWT-based authentication with bcrypt password hashing; each user sees only their own data

### Analytics Dashboard
- **6 Metric Cards** — Total, active, completed, avg accuracy, over/under rates
- **5 Interactive Charts** (Recharts):
  - Accuracy Over Time (area chart)
  - Estimation Breakdown (donut pie)
  - Expected vs Actual (grouped bar)
  - Confidence vs Accuracy (golden gradient bar)
  - Accuracy Distribution (purple histogram)
- **Bias Detection** — Automatic detection of Planning Fallacy & Overconfidence patterns
- **Performance Comparison** — Older vs recent predictions with delta arrows
- **Overdue Alerts** — Banner highlighting active expectations past their date

### Insights Page
- AI-generated trend analysis
- Category-level accuracy breakdowns
- Actionable improvement suggestions

### UX Polish
- 🌙 **Dark/Light Mode** with system preference detection
- 🔍 **Search & Filter** — by title, status, or unit
- 📥 **CSV Export** — download all data with one click
- 📱 **Fully Responsive** — mobile drawer nav, adaptive layouts
- ✨ **Animations** — stagger fade-ins, hover effects, micro-interactions

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18 + TypeScript, Vite, Tailwind CSS, Recharts, Lucide Icons |
| **Backend** | Node.js, Express, better-sqlite3 |
| **Auth** | JWT (jsonwebtoken) + bcryptjs |
| **State** | React Context API |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm

### Installation

```bash
# Clone the repo
git clone https://github.com/Mishra123456/Reality_Gap.git
cd Reality_Gap

# Install frontend dependencies
npm install

# Install backend dependencies
cd server
npm install
cd ..
```

### Running Locally

```bash
# Terminal 1 — Start the backend API (port 3001)
cd server
node index.js

# Terminal 2 — Start the frontend dev server (port 8080)
npx vite --port 8080
```

Open [http://localhost:8080](http://localhost:8080) in your browser.

---

## 📁 Project Structure

```
reality-gap-ui-main/
├── server/                  # Backend API
│   ├── index.js             # Express server + routes
│   ├── db.js                # SQLite schema + migrations
│   ├── auth.js              # JWT middleware
│   └── package.json
├── src/                     # Frontend (React + TypeScript)
│   ├── context/
│   │   ├── AuthContext.tsx       # Authentication state
│   │   ├── ExpectationContext.tsx # Expectations CRUD state
│   │   └── ThemeContext.tsx      # Dark/light mode
│   ├── pages/
│   │   ├── Landing.tsx          # Marketing landing page
│   │   ├── LoginPage.tsx        # Register/Login
│   │   ├── Dashboard.tsx        # Main analytics dashboard
│   │   ├── CreateExpectation.tsx # New prediction form
│   │   ├── Insights.tsx         # Trend analysis
│   │   └── NotFound.tsx         # 404 page
│   ├── components/
│   │   ├── AppLayout.tsx        # Sidebar + topbar wrapper
│   │   ├── AppSidebar.tsx       # Navigation sidebar
│   │   ├── AppTopbar.tsx        # Top navigation bar
│   │   └── CompleteExpectationDialog.tsx
│   ├── lib/
│   │   ├── api.ts               # API client with auth headers
│   │   ├── biasDetection.ts     # Cognitive bias algorithms
│   │   └── exportCsv.ts         # CSV export utility
│   ├── App.tsx                  # Root with routing + providers
│   └── index.css                # Design tokens + dark mode
├── package.json
├── vite.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

---

## 📸 Screenshots

| Landing Page | Dashboard |
|:---:|:---:|
| Clean hero with animated chart preview | Metrics, charts, bias detection, comparison view |

| Login | Dark Mode |
|:---:|:---:|
| Register/Sign-in with password toggle | Full dark theme with system preference detection |

---

## 📄 License

MIT © [Mishra123456](https://github.com/Mishra123456)
