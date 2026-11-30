import { weekKeys } from "../utils/dateHelpers.js";
import { Check } from "lucide-react";

export default function WeeklyGrid({ habits, logsByHabit, days: customDays, onToggle }) {
  const days = customDays || weekKeys();
  const todayKey = new Date().toISOString().slice(0, 10);

  if (!habits.length) {
    return (
      <div className="card p-6 text-center text-muted text-sm">
        Create a habit to see your weekly grid.
      </div>
    );
  }

  return (
    <div className="card p-5 overflow-x-auto">
      <div className="min-w-[540px]">
        <div className="grid grid-cols-[200px_repeat(7,minmax(0,1fr))] gap-2 items-center mb-3">
          <div className="text-xs font-semibold text-muted uppercase tracking-wider pl-1">
            Habit
          </div>
          {days.map((d) => (
            <div
              key={d.key}
              className={`text-center text-xs font-medium py-1 rounded-lg ${
                d.key === todayKey
                  ? "bg-brand-500/10 text-brand-700 dark:text-brand-300 ring-1 ring-brand-500/20 font-bold"
                  : "text-muted"
              }`}
            >
              <div>{d.label}</div>
              <div className="text-faint text-[10px]">{d.short}</div>
            </div>
          ))}
        </div>

        {habits.map((h) => {
          const done = new Set(logsByHabit[h._id] || []);
          return (
            <div
              key={h._id}
              className="grid grid-cols-[200px_repeat(7,minmax(0,1fr))] gap-2 items-center py-2.5 border-t divider hover:bg-[var(--surface-hover)]/40 transition rounded-lg"
            >
              <div className="flex items-center gap-2.5 min-w-0 pl-1">
                <span
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 shadow-sm"
                  style={{ background: `${h.color}22`, color: h.color }}
                >
                  {h.icon}
                </span>
                <div className="truncate">
                  <div className="text-sm font-medium truncate">{h.name}</div>
                  <div className="text-[11px] text-faint truncate">{h.category}</div>
                </div>
              </div>
              {days.map((d) => {
                const isDone = done.has(d.key);
                const isFuture = d.key > todayKey;
                const isInteractive = Boolean(onToggle && !isFuture);

                return (
                  <div key={d.key} className="flex items-center justify-center">
                    <button
                      type="button"
                      disabled={isFuture || !onToggle}
                      onClick={() => onToggle && onToggle(h, d.key)}
                      title={
                        isFuture
                          ? "Cannot log future date"
                          : `${h.name} — ${d.label} (${isDone ? "Completed" : "Not completed"})`
                      }
                      className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                        isDone
                          ? "text-white shadow-md active:scale-95"
                          : isFuture
                          ? "opacity-30 cursor-not-allowed"
                          : "text-faint hover:ring-2 hover:ring-brand-500/30 active:scale-95"
                      }`}
                      style={
                        isDone
                          ? { background: h.color, boxShadow: `0 4px 12px ${h.color}55` }
                          : { background: "var(--chip-bg)" }
                      }
                    >
                      {isDone && <Check size={16} strokeWidth={3} className="animate-pop" />}
                    </button>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
