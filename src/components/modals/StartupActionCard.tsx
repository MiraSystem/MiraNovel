import React from "react";
import type { LucideIcon } from "lucide-react";

interface StartupActionCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  onClick: () => void;
  disabled?: boolean;
  hoverBorderClass: string;
  iconClass: string;
}

export const StartupActionCard: React.FC<StartupActionCardProps> = ({
  icon: Icon,
  title,
  description,
  onClick,
  disabled,
  hoverBorderClass,
  iconClass,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={`flex flex-col items-start p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 ${hoverBorderClass} bg-slate-50/70 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 transition-all text-left cursor-pointer group hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none`}
  >
    <div className={`p-2 rounded-lg ${iconClass} mb-2 group-hover:scale-110 transition-transform`}>
      <Icon className="w-4 h-4" />
    </div>
    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{title}</span>
    <span className="text-[11px] text-slate-500 leading-tight mt-0.5">{description}</span>
  </button>
);
