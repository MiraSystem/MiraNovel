import React, { useId } from "react";
import type { LucideIcon } from "lucide-react";
import { FIELD_INPUT_CLASS, FIELD_LABEL_CLASS } from "./researchOptions";

interface ResearchFieldProps {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  labelIcon?: LucideIcon;
  inputIcon?: LucideIcon;
  className?: string;
}

export const ResearchField: React.FC<ResearchFieldProps> = ({
  label,
  value,
  onChange,
  placeholder,
  labelIcon: LabelIcon,
  inputIcon: InputIcon,
  className,
}) => {
  const id = useId();

  return (
    <div className={className}>
      <label htmlFor={id} className={FIELD_LABEL_CLASS}>
        {LabelIcon && <LabelIcon className="w-3 h-3 text-slate-400" />}
        <span>{label}</span>
      </label>
      <div className="relative">
        {InputIcon && <InputIcon className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />}
        <input
          id={id}
          type="text"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`${FIELD_INPUT_CLASS} ${InputIcon ? "pl-8" : ""}`}
        />
      </div>
    </div>
  );
};
