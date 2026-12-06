import React from "react";

interface SettingsSectionProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  badge?: React.ReactNode;
  boxed?: boolean;
  children: React.ReactNode;
}

/** Abschnitt mit Icon, Überschrift, Beschreibung und optionalem Badge. */
export const SettingsSection: React.FC<SettingsSectionProps> = ({ icon, title, description, badge, boxed = true, children }) => (
  <div
    className={
      boxed
        ? "p-4 rounded-xl bg-slate-50 dark:bg-neutral-950/40 border border-slate-200 dark:border-neutral-800 space-y-3"
        : "pt-2 space-y-3"
    }
  >
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-semibold text-slate-900 dark:text-neutral-100">{title}</h3>
      </div>
      {badge}
    </div>
    <p className="text-slate-500 dark:text-neutral-400 text-[11px]">{description}</p>
    {children}
  </div>
);
