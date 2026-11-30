import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ListChecks,
  CalendarDays,
  Brain,
  BarChart3,
  Sparkles,
  LogOut,
  Sun,
  Moon,
  Settings,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import Modal from "./Modal.jsx";
import api, { resetToDemoData, clearAllData, STORAGE_KEYS } from "../api/axios.js";

export default function MobileNav() {
  const { user, logout, updateUser } = useAuth();
  const { theme, toggle } = useTheme();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [morning, setMorning] = useState(user?.morningMotivation ?? true);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.put("/auth/profile", {
        name,
        morningMotivation: morning,
      });
      updateUser(res.data.user);
      setSettingsOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="md:hidden sticky top-0 z-20 glass border-b divider px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center shadow-md shadow-brand-500/30">
            <Sparkles size={16} />
          </div>
          <div className="font-semibold text-sm">AI Habit Tracker</div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={toggle}
            className="p-2 rounded-lg text-soft hover:bg-[var(--surface-hover)]"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            onClick={() => {
              setName(user?.name || "");
              setMorning(user?.morningMotivation ?? true);
              setSettingsOpen(true);
            }}
            className="p-2 rounded-lg text-soft hover:bg-[var(--surface-hover)]"
            aria-label="Settings"
          >
            <Settings size={16} />
          </button>
          <button
            onClick={logout}
            className="p-2 rounded-lg text-soft hover:bg-[var(--surface-hover)]"
            title="Log out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 glass border-t divider flex justify-around py-2">
        {[
          { to: "/dashboard", label: "Home", icon: LayoutDashboard },
          { to: "/habits", label: "Habits", icon: ListChecks },
          { to: "/weekly", label: "Weekly", icon: CalendarDays },
          { to: "/insights", label: "Insights", icon: Brain },
          { to: "/stats", label: "Stats", icon: BarChart3 },
        ].map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-lg text-xs font-medium ${
                isActive
                  ? "text-brand-700 dark:text-brand-300 font-semibold"
                  : "text-faint"
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Settings"
      >
        <div className="space-y-4">
          <div>
            <label className="label">Display name</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <label className="flex items-start gap-3 p-3 rounded-xl glass cursor-pointer">
            <input
              type="checkbox"
              checked={morning}
              onChange={(e) => setMorning(e.target.checked)}
              className="mt-1 accent-brand-600"
            />
            <div>
              <div className="text-sm font-medium">Morning motivation</div>
              <div className="text-xs text-faint">
                Personalized AI greeting on dashboard.
              </div>
            </div>
          </label>

          <div className="pt-2 border-t divider flex gap-2">
            <button
              type="button"
              onClick={() => {
                resetToDemoData();
                window.location.reload();
              }}
              className="btn-secondary text-xs flex-1 py-2"
            >
              Reset Data
            </button>
            <button
              type="button"
              onClick={() => {
                clearAllData();
                window.location.reload();
              }}
              className="btn-secondary text-xs flex-1 py-2 text-rose-500"
            >
              Clear All
            </button>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t divider">
            <button
              className="btn-secondary"
              onClick={() => setSettingsOpen(false)}
            >
              Cancel
            </button>
            <button className="btn-primary" onClick={save} disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
