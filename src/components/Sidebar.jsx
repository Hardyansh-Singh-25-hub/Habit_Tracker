import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ListChecks,
  CalendarDays,
  Brain,
  BarChart3,
  LogOut,
  Settings,
  Sparkles,
  Sun,
  Moon,
  Key,
  RotateCcw,
  Download,
  Upload,
  Trash2,
  Check,
} from "lucide-react";
import { useState, useRef } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import Modal from "./Modal.jsx";
import api, { resetToDemoData, clearAllData, exportDataJson, importDataJson, STORAGE_KEYS } from "../api/axios.js";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/habits", label: "Habits", icon: ListChecks },
  { to: "/weekly", label: "Weekly", icon: CalendarDays },
  { to: "/insights", label: "Insights", icon: Brain },
  { to: "/stats", label: "Statistics", icon: BarChart3 },
];

export default function Sidebar() {
  const { user, logout, updateUser } = useAuth();
  const { theme, toggle } = useTheme();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [morning, setMorning] = useState(user?.morningMotivation ?? true);
  const [name, setName] = useState(user?.name || "");
  const [geminiKey, setGeminiKey] = useState(
    () => localStorage.getItem(STORAGE_KEYS.GEMINI_KEY) || ""
  );
  const [saving, setSaving] = useState(false);
  const [actionMsg, setActionMsg] = useState("");
  const fileInputRef = useRef(null);

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.put("/auth/profile", {
        name,
        morningMotivation: morning,
        geminiKey: geminiKey.trim(),
      });
      updateUser(res.data.user);
      setSettingsOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (window.confirm("Reset all habits and check-in history to demo data?")) {
      resetToDemoData();
      setActionMsg("Reset to demo data!");
      setTimeout(() => window.location.reload(), 400);
    }
  };

  const handleClear = () => {
    if (window.confirm("Are you sure you want to clear all habits and logs?")) {
      clearAllData();
      setActionMsg("All habit data cleared!");
      setTimeout(() => window.location.reload(), 400);
    }
  };

  const handleExport = () => {
    const json = exportDataJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `habit-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setActionMsg("Backup exported!");
    setTimeout(() => setActionMsg(""), 3000);
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        importDataJson(event.target.result);
        setActionMsg("Backup imported!");
        setTimeout(() => window.location.reload(), 500);
      } catch (err) {
        alert("Failed to import JSON file. Please check format.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <aside className="hidden md:flex md:flex-col w-64 fixed inset-y-0 left-0 z-30 glass border-r">
      <div className="px-6 py-5 border-b divider">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center shadow-lg shadow-brand-500/30">
            <Sparkles size={18} />
          </div>
          <div className="font-semibold text-lg tracking-tight">AI Habit Tracker</div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? "bg-gradient-to-r from-brand-500/15 to-brand-500/5 text-brand-700 dark:text-brand-300 ring-1 ring-brand-500/20 font-semibold"
                  : "text-soft hover:bg-[var(--surface-hover)]"
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t divider space-y-1">
        <button
          onClick={toggle}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-soft hover:bg-[var(--surface-hover)] transition"
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>

        <button
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-soft hover:bg-[var(--surface-hover)] transition"
          onClick={() => {
            setName(user?.name || "");
            setMorning(user?.morningMotivation ?? true);
            setGeminiKey(localStorage.getItem(STORAGE_KEYS.GEMINI_KEY) || "");
            setSettingsOpen(true);
          }}
        >
          <Settings size={18} />
          Settings
        </button>

        <div className="px-2 py-2 flex items-center gap-3">
          <div className="w-9 h-9 shrink-0 rounded-full overflow-hidden bg-gradient-to-br from-brand-500 to-brand-700 text-white font-semibold flex items-center justify-center shadow-md shadow-brand-500/30">
            {user?.avatar && /^https?:\/\//i.test(user.avatar) ? (
              <img
                src={user.avatar}
                alt={user?.name || "User avatar"}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              user?.avatar || user?.name?.charAt(0).toUpperCase() || "U"
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{user?.name || "Alex Rivera"}</div>
            <div className="text-xs text-faint truncate">{user?.email || "alex@example.com"}</div>
          </div>
          <button
            onClick={logout}
            title="Log out"
            className="p-2 rounded-lg text-soft hover:bg-[var(--surface-hover)]"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>

      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Settings & Preferences"
      >
        <div className="space-y-4">
          <div>
            <label className="label">Display name</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
            />
          </div>

          <label className="flex items-start gap-3 p-3 rounded-xl glass cursor-pointer hover:bg-[var(--surface-hover)]">
            <input
              type="checkbox"
              checked={morning}
              onChange={(e) => setMorning(e.target.checked)}
              className="mt-1 accent-brand-600"
            />
            <div>
              <div className="text-sm font-medium">Morning motivation</div>
              <div className="text-xs text-faint">
                Show a short personalized AI message every morning on the dashboard.
              </div>
            </div>
          </label>

          <div>
            <label className="label flex items-center gap-2">
              <Key size={14} className="text-brand-500" />
              <span>Gemini API Key (Optional)</span>
            </label>
            <input
              className="input text-xs font-mono"
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIzaSy... (Leave empty to use built-in smart AI coach)"
            />
            <p className="text-xs text-faint mt-1">
              The built-in intelligent coach answers offline. Add a key if you wish to use live Google Gemini 2.5 Flash API calls directly.
            </p>
          </div>

          <div className="pt-2 border-t divider">
            <div className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
              Data Management (LocalStorage)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="btn-secondary text-xs py-2 flex items-center justify-center gap-1.5"
              >
                <RotateCcw size={14} />
                Reset Demo Data
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="btn-secondary text-xs py-2 flex items-center justify-center gap-1.5"
              >
                <Download size={14} />
                Export JSON
              </button>
              <label className="btn-secondary text-xs py-2 flex items-center justify-center gap-1.5 cursor-pointer">
                <Upload size={14} />
                Import JSON
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={handleClear}
                className="btn-secondary text-xs py-2 text-rose-500 flex items-center justify-center gap-1.5 hover:bg-rose-500/10"
              >
                <Trash2 size={14} />
                Clear All
              </button>
            </div>
            {actionMsg && (
              <div className="mt-2 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <Check size={14} /> {actionMsg}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t divider">
            <button
              className="btn-secondary"
              onClick={() => setSettingsOpen(false)}
            >
              Cancel
            </button>
            <button className="btn-primary" onClick={save} disabled={saving}>
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </Modal>
    </aside>
  );
}
