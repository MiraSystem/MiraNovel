import React, { useEffect, useId, useState } from "react";

interface NumberFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onCommit: (value: number) => void;
  className?: string;
  inputClassName?: string;
}

/**
 * Zahlenfeld, das erst beim Verlassen oder Enter übernimmt und dann auf min/max begrenzt.
 * Vorher sprang das Feld beim Löschen sofort auf 20, man konnte keine neue Zahl eintippen.
 */
export const NumberField: React.FC<NumberFieldProps> = ({ label, value, min, max, onCommit, className, inputClassName }) => {
  const id = useId();
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number.parseFloat(draft.replace(",", "."));
    if (Number.isNaN(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    setDraft(String(clamped));
    if (clamped !== value) onCommit(clamped);
  };

  return (
    <div className={className}>
      <label htmlFor={id} className="text-[10px] text-slate-500 dark:text-slate-400 block mb-0.5">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        className={inputClassName ?? "w-full p-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"}
      />
    </div>
  );
};
