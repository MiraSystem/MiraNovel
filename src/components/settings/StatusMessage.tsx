import React from "react";
import { AlertCircle, Check } from "lucide-react";

export interface StatusMessageData {
  type: "success" | "error";
  text: string;
}

/** Erfolgs- oder Fehlermeldung. Text ist markier- und kopierbar (wichtig für Bugreports). */
export const StatusMessage: React.FC<{ message: StatusMessageData | null; icon?: React.ReactNode }> = ({
  message,
  icon,
}) => {
  if (!message) return null;
  const ok = message.type === "success";
  return (
    <div
      role={ok ? "status" : "alert"}
      className={`mb-4 p-3 rounded-lg text-xs flex items-start gap-2 border select-text ${
        ok
          ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
          : "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
      }`}
    >
      {icon ?? (ok ? <Check className="w-4 h-4 text-emerald-500 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />)}
      <span className="break-all">{message.text}</span>
    </div>
  );
};
