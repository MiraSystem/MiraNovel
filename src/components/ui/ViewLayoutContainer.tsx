import React, { ReactNode } from "react";

interface ViewLayoutContainerProps {
  children: ReactNode;
  /** Optionale Header- oder Toolbar-Leiste */
  header?: ReactNode;
  /** Zusätzliche CSS-Klassen für den äußeren Container */
  className?: string;
  /** Zusätzliche CSS-Klassen für den Inhaltsbereich */
  contentClassName?: string;
  /** Ob der Inhaltsbereich vertikal scrollbar sein soll (Standard: true) */
  scrollable?: boolean;
}

/**
 * Einheitlicher Layout-Container für alle Ansichten (Verbund, Pinnwand, Gliederung, Timeline, Dashboard, etc.).
 *
 * Garantiert:
 * - Beginnt horizontal exakt am rechten Rand des Binders
 * - Identischer linker Abstand wie im Editor (px-6 = 24px)
 * - Keine unerwünschten zentrierenden Margins (kein mx-auto)
 * - Volle Nutzung der verfügbaren Bildschirmbreite mit responsivem Verhalten
 */
export const ViewLayoutContainer: React.FC<ViewLayoutContainerProps> = ({
  children,
  header,
  className = "",
  contentClassName = "",
  scrollable = true,
}) => {
  return (
    <div
      className={`flex-1 flex flex-col h-full overflow-hidden select-none bg-slate-50/50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 ${className}`}
    >
      {header && (
        <div className="h-11 border-b border-slate-200/80 dark:border-slate-800/80 px-6 flex items-center justify-between shrink-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs z-10">
          {header}
        </div>
      )}
      <div
        className={`flex-1 ${
          scrollable ? "overflow-y-auto" : "overflow-hidden"
        } px-6 py-6 w-full ${contentClassName}`}
      >
        <div className="w-full">{children}</div>
      </div>
    </div>
  );
};
