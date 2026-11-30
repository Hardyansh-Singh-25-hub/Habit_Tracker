# 🌟 AI Habit Tracker v2 (Standalone Edition)

An elegant, modern habit tracking application powered by smart behavioral AI insights, glassmorphic UI, responsive layouts, 90-day activity heatmaps, interactive weekly matrices, and persistent LocalStorage with zero backend setup required.

---

## ✨ Features & Highlights

- **⚡ Zero Setup Required:** Runs out of the box with `npm run dev`. No database, no backend server, and no cloud dependencies required to begin tracking.
- **💾 Full Offline LocalStorage Persistence:** Every check-in, habit creation, modification, archive, deletion, and AI conversation is saved directly in your browser's `localStorage`.
- **✨ Simple & Aesthetic UI/UX:**
  - Aurora mesh backdrop with smooth amber accents
  - Glassmorphic card surfaces with dynamic blur and subtle border rings
  - Complete Dark Mode & Light Mode support with smooth theme transitions
  - Interactive confetti animations on habit completion and full-day clears
- **🎯 Habit Management:**
  - Create and edit custom habits with category tags, custom colors, target frequencies, and emoji icons
  - Instant search, filtering by category (Health, Fitness, Learning, Mindfulness, Productivity, etc.), and Active vs Archived tabs
  - Drag-and-drop / order management
- **📊 Rich Analytics & Visualizations:**
  - **90-Day Activity Heatmap:** GitHub-style interactive calendar heatmap tracking your consistency over time
  - **Circular Progress Rings & Orbiting Habits:** Live visual indicators of today's progress
  - **Interactive Weekly Grid:** Full 7-day matrix allowing you to toggle checkmarks for any day of the week with instant recalculation
  - **30-Day Breakdown Charts:** Monthly bar charts, category breakdown pie charts, current streak vs longest streak metrics
- **🤖 Built-in AI Behavioral Coach:**
  - **Dynamic Morning Motivation:** Greets you with your best active streak and points out pending tasks for the day
  - **Weekly Performance Digest:** Compares current week consistency vs prior week, highlights anchor habits, and provides actionable recommendations
  - **Streak Recovery Protocol:** Automatic 3-day micro-restart protocol generated whenever a streak drops
  - **Interactive AI Habit Coach Chat:** Floating assistant that analyzes your actual habits and completion history (best day of week, category performance, Atomic Habits strategies)
  - **Optional Live Gemini 2.5 Flash:** Enter your Google Gemini API key in Settings if you want live generative AI answers directly from Google AI!
- **⚙️ Data Management & Backup:**
  - One-click **Reset to Demo Data**
  - **Export Data as JSON** to backup your habit history
  - **Import JSON** to restore or migrate data across browsers
  - **Clear All Data** for a clean slate

---

## 🚀 Quick Start

### 1. Navigate to the project directory:
```bash
cd C:\Users\pc\HabitTracker-v2
```

### 2. Start the development server:
```bash
npm run dev
```

Then open your browser at `http://localhost:5173`.

### 3. Production Build:
```bash
npm run build
npm run preview
```

---

## 📁 Project Architecture

```
HabitTracker-v2/
├── public/                 # Static assets and icons
├── src/
│   ├── api/
│   │   └── axios.js        # LocalStorage persistence engine & AI analytics dispatcher
│   ├── assets/             # Vector icons and images
│   ├── components/
│   │   ├── AIChat.jsx              # Floating AI coaching assistant
│   │   ├── AIWeeklyReport.jsx      # Dynamic weekly digest card
│   │   ├── AppLayout.jsx           # Main layout scaffold
│   │   ├── CategoryPieChart.jsx    # Category breakdown chart
│   │   ├── HabitForm.jsx           # Create / Edit habit modal form
│   │   ├── HabitStatsCard.jsx      # Individual habit analytics card
│   │   ├── HabitSuggestionModal.jsx# AI habit suggestion modal
│   │   ├── HeatmapChart.jsx        # 90-day GitHub-style heatmap
│   │   ├── LoadingSpinner.jsx      # Smooth loading indicator
│   │   ├── Markdown.jsx            # Markdown & KaTeX rendering
│   │   ├── MobileNav.jsx           # Responsive mobile navigation & settings
│   │   ├── Modal.jsx               # Accessible glass modal wrapper
│   │   ├── MonthlyBarChart.jsx     # 30-day completion bar chart
│   │   ├── MorningMotivation.jsx   # Personalized AI morning greeting
│   │   ├── OrbitingHabits.jsx      # Visual orbiting rings animation
│   │   ├── ProgressRing.jsx        # SVG circular progress meter
│   │   ├── ProtectedRoute.jsx      # Route guard
│   │   ├── Sidebar.jsx             # Desktop sidebar with settings & data manager
│   │   ├── StreakRecoveryCard.jsx  # AI streak recovery card
│   │   ├── SummaryCards.jsx        # Top-level metric cards
│   │   ├── TodayHabitCard.jsx      # Interactive daily check-in card
│   │   ├── WeeklyBarChart.jsx      # Weekly completions bar chart
│   │   └── WeeklyGrid.jsx          # Interactive 7-day matrix grid
│   ├── context/
│   │   ├── AuthContext.jsx         # User authentication & profile state
│   │   └── ThemeContext.jsx        # Dark/Light theme manager
│   ├── pages/
│   │   ├── Dashboard.jsx           # Primary overview & today's habits
│   │   ├── Habits.jsx              # Complete habit management & filters
│   │   ├── Insights.jsx            # Deep AI analysis, charts & reports
│   │   ├── Landing.jsx             # Public landing & feature showcase
│   │   ├── Login.jsx               # Sign in & one-click demo login
│   │   ├── Register.jsx            # Account creation
│   │   ├── Stats.jsx               # In-depth habit statistics
│   │   └── Weekly.jsx              # Interactive weekly schedule & rate
│   ├── utils/
│   │   ├── confetti.js             # Celebration confetti triggers
│   │   ├── constants.js            # Categories, colors & icons
│   │   ├── dateHelpers.js          # Date manipulation & streak math
│   │   └── mockData.js             # Initial seed habits & 90-day sample logs
│   ├── App.jsx                     # Route declarations
│   ├── index.css                   # Tailwind v4 theme tokens & glass styles
│   └── main.jsx                    # Application entry point
├── index.html                      # HTML scaffold with Inter font
├── package.json                    # Dependencies & scripts
└── vite.config.js                  # Vite configuration
```

---

## 💡 How AI Coaching Works

1. **Default Smart Local AI Engine:**
   - Evaluates your exact habit records (e.g. Sunday vs Monday completions, category breakdowns, longest active streak, weekday vs weekend drop-off percentages).
   - Generates contextual answers, motivational recommendations, and 3-step streak recovery protocols instantly with zero network latency.

2. **Optional Live Gemini 2.5 Flash:**
   - If you want live Gemini AI responses, simply open **Settings** from the sidebar, enter your Google Gemini API key (`AIzaSy...`), and click **Save**.
   - The app will automatically connect to Gemini 2.5 Flash while keeping all your habits private and stored on your device.

---

## 🛠️ Tech Stack

- **Framework:** React 19 + Vite 8
- **Styling:** Tailwind CSS 4 with custom Aurora mesh & glassmorphism
- **Icons:** Lucide React & React Icons
- **Data Visualizations:** Recharts & custom SVG Heatmaps
- **Date Utilities:** date-fns v3
- **Animations:** CSS Keyframe meshes + canvas-confetti
