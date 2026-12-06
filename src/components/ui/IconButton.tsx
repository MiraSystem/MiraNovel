import React, { forwardRef } from "react";
import { MiraTooltip } from "./MiraTooltip";

export type IconButtonSize = "sm" | "md" | "lg";
export type IconButtonVariant = "default" | "ghost";

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Das Icon als Komponente (z. B. Lucide-Icon) oder als gerendertes ReactNode */
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }> | React.ReactNode;
  /** Beschriftung für den Tooltip und das Barrierefreiheits-Attribut aria-label */
  label: string;
  /** Optionale Kurzbeschreibung für den Tooltip */
  description?: string;
  /** Tastenkürzel für den Tooltip (z. B. "Strg+B") */
  shortcut?: string;
  /** Ob der Button aktuell ausgewählt/aktiv ist (z. B. Fett formatierter Text) */
  active?: boolean;
  /** Button-Größe: "sm" (32px), "md" (36px, Formatleiste), "lg" (40px, Kopfleiste) */
  size?: IconButtonSize;
  /** Visuelle Variante: "default" (mit feiner Kontur) oder "ghost" (ohne Kontur) */
  variant?: IconButtonVariant;
  /** Strichstärke des Icons (Standard: 1.75) */
  iconStrokeWidth?: number;
  /** Tooltip-Verzögerung in Millisekunden (Standard: 400ms) */
  tooltipDelay?: number;
  /** Tooltip-Platzierung (Standard: "bottom") */
  tooltipPlacement?: "top" | "bottom" | "left" | "right";
  /** Tooltip komplett deaktivieren */
  disableTooltip?: boolean;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      icon,
      label,
      description,
      shortcut,
      active = false,
      size = "md",
      variant = "default",
      iconStrokeWidth = 1.75,
      tooltipDelay = 400,
      tooltipPlacement = "bottom",
      disableTooltip = false,
      disabled = false,
      className = "",
      onClick,
      type = "button",
      ...rest
    },
    ref
  ) => {
    // Größenmaße: sm (32px), md (36px für Formatleiste), lg (40px für Kopfleiste)
    const sizeClasses: Record<IconButtonSize, string> = {
      sm: "w-8 h-8 p-1.5",
      md: "w-9 h-9 p-2",
      lg: "w-10 h-10 p-2.5",
    };

    const iconSizeClasses: Record<IconButtonSize, string> = {
      sm: "w-4 h-4",
      md: "w-[18px] h-[18px]",
      lg: "w-5 h-5",
    };

    // Styling nach Aktivierungszustand
    const stateClasses = active
      ? "bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 border-indigo-200/80 dark:border-indigo-800/80 font-semibold shadow-2xs"
      : variant === "default"
      ? "border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-500/10 dark:hover:bg-white/10"
      : "border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-500/10 dark:hover:bg-white/10";

    const baseClasses =
      "inline-flex items-center justify-center rounded-lg border text-sm font-medium transition-all duration-150 ease-in-out select-none cursor-pointer " +
      "active:scale-[0.94] " +
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/70 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 " +
      "disabled:opacity-35 disabled:cursor-not-allowed disabled:pointer-events-none disabled:active:scale-100";

    // Rendern des Icons
    const renderIcon = () => {
      if (React.isValidElement(icon)) {
        return icon;
      }
      if (typeof icon === "function" || (typeof icon === "object" && icon !== null)) {
        const IconComponent = icon as React.ComponentType<{ className?: string; strokeWidth?: number }>;
        return <IconComponent className={iconSizeClasses[size]} strokeWidth={iconStrokeWidth} />;
      }
      return null;
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLButtonElement>) => {
      // Verhindert Fokusverlust des Editors beim Klick auf Toolbar-Schaltflächen
      e.preventDefault();
      if (rest.onMouseDown) {
        rest.onMouseDown(e);
      }
    };

    const buttonElement = (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        onClick={onClick}
        onMouseDown={handleMouseDown}
        aria-label={label}
        aria-pressed={active}
        className={`${baseClasses} ${sizeClasses[size]} ${stateClasses} ${className}`}
        {...rest}
      >
        {renderIcon()}
      </button>
    );

    if (disableTooltip || disabled) {
      return buttonElement;
    }

    return (
      <MiraTooltip
        title={label}
        description={description}
        shortcut={shortcut}
        placement={tooltipPlacement}
        delay={tooltipDelay}
      >
        {buttonElement}
      </MiraTooltip>
    );
  }
);

IconButton.displayName = "IconButton";
