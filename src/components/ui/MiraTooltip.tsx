import React, { useState, useRef, useEffect, useCallback, useId } from "react";
import { createPortal } from "react-dom";
import { calculateTooltipCoords, TooltipPlacement, TooltipCoords } from "./tooltipUtils";

export interface MiraTooltipProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  shortcut?: string;
  placement?: TooltipPlacement;
  delay?: number;
  disabled?: boolean;
  maxWidth?: number;
  children: React.ReactElement;
  className?: string;
}

export const MiraTooltip: React.FC<MiraTooltipProps> = ({
  title,
  description,
  shortcut,
  placement = "top",
  delay = 500,
  disabled = false,
  maxWidth = 280,
  children,
  className = "",
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);
  const timerRef = useRef<number | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const tooltipId = useId();

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hide = useCallback(() => {
    clearTimer();
    setIsVisible(false);
  }, [clearTimer]);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current || !tooltipRef.current) return;
    const trig = triggerRef.current.getBoundingClientRect();
    const tip = tooltipRef.current.getBoundingClientRect();
    const res = calculateTooltipCoords(trig, tip, placement, window.innerWidth, window.innerHeight);
    setCoords(res);
  }, [placement]);

  const show = useCallback(() => {
    if (disabled || !title) return;
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      setIsVisible(true);
    }, delay);
  }, [clearTimer, delay, disabled, title]);

  // Position update on visibility change & global event handling
  useEffect(() => {
    if (!isVisible) return;
    updatePosition();

    const handleScrollOrResize = () => hide();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") hide();
    };
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        tooltipRef.current &&
        !tooltipRef.current.contains(target)
      ) {
        hide();
      }
    };

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, [isVisible, updatePosition, hide]);

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  const childElement = children as React.ReactElement<Record<string, unknown>>;
  const childProps = childElement.props || {};
  const isChildDisabled = Boolean(childProps.disabled);

  // Type-safe ref merger
  const setTriggerRef = useCallback(
    (node: HTMLElement | null) => {
      triggerRef.current = node;

      const existingRef = (childElement as unknown as { ref?: React.Ref<HTMLElement> }).ref;
      if (typeof existingRef === "function") {
        existingRef(node);
      } else if (existingRef && typeof existingRef === "object" && "current" in existingRef) {
        (existingRef as React.MutableRefObject<HTMLElement | null>).current = node;
      }
    },
    [childElement]
  );

  const handleMouseEnter = (e: React.MouseEvent) => {
    if ("pointerType" in e.nativeEvent && (e.nativeEvent as PointerEvent).pointerType === "touch") return;
    show();
    if (typeof childProps.onMouseEnter === "function") {
      (childProps.onMouseEnter as (e: React.MouseEvent) => void)(e);
    }
  };

  const handleMouseLeave = (e: React.MouseEvent) => {
    hide();
    if (typeof childProps.onMouseLeave === "function") {
      (childProps.onMouseLeave as (e: React.MouseEvent) => void)(e);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    hide();
    if (typeof childProps.onClick === "function") {
      (childProps.onClick as (e: React.MouseEvent) => void)(e);
    }
  };

  const handleFocus = (e: React.FocusEvent) => {
    show();
    if (typeof childProps.onFocus === "function") {
      (childProps.onFocus as (e: React.FocusEvent) => void)(e);
    }
  };

  const handleBlur = (e: React.FocusEvent) => {
    hide();
    if (typeof childProps.onBlur === "function") {
      (childProps.onBlur as (e: React.FocusEvent) => void)(e);
    }
  };

  // If child is natively disabled, browsers do not fire mouse events on it.
  // We wrap it in a span so tooltips work even when buttons/inputs are disabled!
  let triggerNode: React.ReactElement;
  if (isChildDisabled) {
    triggerNode = (
      <span
        ref={setTriggerRef}
        className="inline-flex cursor-not-allowed"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        aria-describedby={isVisible ? tooltipId : undefined}
      >
        {React.cloneElement(childElement, {
          style: {
            ...((childProps.style as React.CSSProperties) || {}),
            pointerEvents: "none",
          },
        })}
      </span>
    );
  } else {
    triggerNode = React.cloneElement(childElement, {
      ref: setTriggerRef,
      onMouseEnter: handleMouseEnter,
      onMouseLeave: handleMouseLeave,
      onClick: handleClick,
      onFocus: handleFocus,
      onBlur: handleBlur,
      "aria-describedby": isVisible ? tooltipId : undefined,
    });
  }

  return (
    <>
      {triggerNode}
      {isVisible &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={tooltipRef}
            id={tooltipId}
            role="tooltip"
            style={{
              top: coords ? `${coords.top}px` : "-9999px",
              left: coords ? `${coords.left}px` : "-9999px",
              maxWidth: `${maxWidth}px`,
            }}
            className={`fixed z-60 pointer-events-none select-none px-2.5 py-1.5 rounded-md text-xs bg-slate-900 text-slate-100 dark:bg-slate-100 dark:text-slate-900 shadow-xl border border-slate-700/60 dark:border-slate-300/60 animate-in fade-in zoom-in-95 duration-150 ${className}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-[12px] leading-tight text-white dark:text-slate-900">
                {title}
              </span>
              {shortcut && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-slate-800 text-slate-300 dark:bg-slate-200 dark:text-slate-800 shrink-0 font-medium border border-slate-700 dark:border-slate-300">
                  {shortcut}
                </span>
              )}
            </div>
            {description && (
              <p className="mt-1 text-[11px] text-slate-300 dark:text-slate-600 leading-snug">
                {description}
              </p>
            )}
          </div>,
          document.body
        )}
    </>
  );
};
