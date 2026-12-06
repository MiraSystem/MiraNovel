import React from "react";

interface SettingToggleProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** Karte mit Titel, Beschreibung und Checkbox, wie in den Einstellungen üblich. */
export const SettingToggle: React.FC<SettingToggleProps> = ({ title, description, checked, onChange, disabled }) => (
  <label
    className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border ${
      disabled
        ? "opacity-50 cursor-not-allowed border-slate-100 dark:border-neutral-900"
        : "bg-slate-50 dark:bg-neutral-950/60 border-slate-200 dark:border-neutral-800 cursor-pointer"
    }`}
  >
    <div>
      <div className="font-medium text-slate-800 dark:text-neutral-200 text-xs">{title}</div>
      {description && <div className="text-[11px] text-slate-500 dark:text-neutral-500 mt-0.5">{description}</div>}
    </div>
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className="w-4 h-4 accent-amber-500 rounded cursor-pointer shrink-0"
    />
  </label>
);
