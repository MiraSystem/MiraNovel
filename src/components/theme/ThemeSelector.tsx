import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Check, Sun, Moon, Eye, ShieldCheck } from "lucide-react";
import {
  THEME_FAMILIES,
  CLASSIC_THEMES,
  getFamilyId,
  getThemeMode,
  ThemeId,
  ThemeColorPalette,
} from "../../themes";

interface ThemeSelectorProps {
  currentTheme: string;
  onSelectTheme: (themeId: string) => void;
  showPreviewText?: boolean;
}

function getLuminance(hex: string): number {
  try {
    const clean = hex.replace("#", "");
    const parts = clean.length === 3
      ? clean.split("").map((c) => parseInt(c + c, 16) / 255)
      : clean.match(/.{2}/g)?.map((x) => parseInt(x, 16) / 255) || [0, 0, 0];
    const [r, g, b] = parts.map((c) =>
      c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  } catch {
    return 0.5;
  }
}

export function getContrastRatio(hex1: string, hex2: string): number {
  try {
    const l1 = getLuminance(hex1);
    const l2 = getLuminance(hex2);
    const bright = Math.max(l1, l2);
    const dark = Math.min(l1, l2);
    return Number(((bright + 0.05) / (dark + 0.05)).toFixed(1));
  } catch {
    return 7.0;
  }
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  currentTheme,
  onSelectTheme,
  showPreviewText = true,
}) => {
  const { t } = useTranslation();
  const currentFamilyId = getFamilyId(currentTheme);
  const currentMode = getThemeMode(currentTheme);

  const handleSelectFamily = (familyId: string) => {
    onSelectTheme(`${familyId}-${currentMode}`);
  };

  const handleSelectMode = (mode: "light" | "dark") => {
    if (currentFamilyId) {
      onSelectTheme(`${currentFamilyId}-${mode}`);
    } else {
      onSelectTheme(mode === "dark" ? "dark" : "light");
    }
  };

  // Find active palette
  const activePalette: ThemeColorPalette = useMemo(() => {
    const classic = CLASSIC_THEMES.find((ct) => ct.id === currentTheme);
    if (classic) return classic.palette;

    const family = THEME_FAMILIES.find((f) => f.id === currentFamilyId);
    if (family) return family[currentMode];

    // Default fallback
    return {
      surface: currentMode === "dark" ? "#1e293b" : "#ffffff",
      panel: currentMode === "dark" ? "#0f172a" : "#f8fafc",
      paper: currentMode === "dark" ? "#0f172a" : "#ffffff",
      textPrimary: currentMode === "dark" ? "#f8fafc" : "#0f172a",
      textSecondary: currentMode === "dark" ? "#94a3b8" : "#64748b",
      accent: "#f59e0b",
      selection: "#fef3c7",
      hover: "#f1f5f9",
      border: "#e2e8f0",
      input: "#ffffff",
    };
  }, [currentTheme, currentFamilyId, currentMode]);

  const contrastRatio = useMemo(() => {
    return getContrastRatio(activePalette.paper || activePalette.surface, activePalette.textPrimary);
  }, [activePalette]);

  return (
    <div className="space-y-5">
      {/* 1. Modus Umschalter (Hell / Dunkel) */}
      <div className="flex items-center justify-between">
        <div>
          <span className="font-semibold text-slate-800 dark:text-neutral-200 text-xs block mb-0.5">
            {t("themes.mode", "Farbmodus")}
          </span>
          <p className="text-[11px] text-slate-500 dark:text-neutral-400">
            {t("themes.modeDesc", "Wechsle zwischen hellem Tagmodus und augenschonendem Nachtmodus.")}
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-neutral-800 p-0.5 bg-slate-100 dark:bg-neutral-900">
          <button
            type="button"
            onClick={() => handleSelectMode("light")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium text-xs transition cursor-pointer ${
              currentMode === "light"
                ? "bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-xs font-semibold"
                : "text-slate-600 dark:text-neutral-400 hover:text-slate-900"
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-500" />
            <span>{t("themes.light", "Hell")}</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectMode("dark")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium text-xs transition cursor-pointer ${
              currentMode === "dark"
                ? "bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-xs font-semibold"
                : "text-slate-600 dark:text-neutral-400 hover:text-slate-900"
            }`}
          >
            <Moon className="w-3.5 h-3.5 text-indigo-400" />
            <span>{t("themes.dark", "Dunkel")}</span>
          </button>
        </div>
      </div>

      {/* 2. Live-Vorschau mit echtem Beispieltext & Kontrastprüfung */}
      {showPreviewText && (
        <div className="rounded-xl border border-slate-200 dark:border-neutral-800 overflow-hidden shadow-xs">
          <div className="p-3 bg-slate-50 dark:bg-neutral-950 flex items-center justify-between border-b border-slate-200 dark:border-neutral-800">
            <span className="text-xs font-bold text-slate-700 dark:text-neutral-300 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-amber-500" />
              <span>{t("themes.livePreview", "Echtzeit-Manuskriptvorschau")}</span>
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-medium border flex items-center gap-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                <ShieldCheck className="w-3 h-3" />
                <span>
                  {contrastRatio}:1 (
                  {contrastRatio >= 7.0
                    ? t("themes.wcagAaa", "WCAG AAA Exzellent")
                    : contrastRatio >= 4.5
                    ? t("themes.wcagAa", "WCAG AA Sehr gut")
                    : t("themes.wcagReduced", "Sanfter Kontrast")}
                  )
                </span>
              </span>
            </div>
          </div>

          <div
            className="p-5 font-serif transition-colors duration-200"
            style={{
              backgroundColor: activePalette.paper || activePalette.surface,
              color: activePalette.textPrimary,
            }}
          >
            <h4
              className="text-base font-bold mb-2 transition-colors duration-200"
              style={{ color: activePalette.accent }}
            >
              Kapitel 1: Der Schatten über der Stadt
            </h4>
            <p className="text-xs leading-relaxed transition-colors duration-200">
              Die alte Eiche am Waldrand knarrte leise im kühlen Abendwind. Julian schlug sein
              abgegriffenes Notizbuch auf, tauchte die Feder in das dunkle Tintenfass und hielt kurz inne.
              <span
                className="px-1 py-0.5 rounded mx-1 text-[11px] font-sans font-semibold"
                style={{
                  backgroundColor: activePalette.accent + "25",
                  color: activePalette.accent,
                }}
              >
                »Manche Geheimnisse ruhen nicht in der Erde, sondern in den Herzen derer, die sie hüten.«
              </span>
              In der Ferne läuteten die Glocken der Kathedrale zur neunten Stunde.
            </p>
          </div>
        </div>
      )}

      {/* 3. Theme-Familien */}
      <div>
        <h4 className="font-semibold text-slate-800 dark:text-neutral-200 text-xs mb-1">
          {t("themes.familiesTitle", "Abgestimmte Farbwelten (Hell & Dunkel)")}
        </h4>
        <p className="text-[11px] text-slate-400 mb-2.5">
          {t("themes.familiesDesc", "Harmonische Paletten für lange Schreibsessions mit adaptiven Kontrasten.")}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" role="radiogroup" aria-label="Theme Families">
          {THEME_FAMILIES.map((family) => {
            const isSelected = currentFamilyId === family.id;
            const palette = family[currentMode];
            return (
              <button
                key={family.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectFamily(family.id)}
                className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? "ring-2 ring-amber-500 border-amber-500 bg-amber-50/50 dark:bg-amber-950/40 shadow-xs"
                    : "border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900/60"
                }`}
              >
                <div className="h-8 w-full rounded-lg border border-slate-200 dark:border-neutral-700 flex overflow-hidden mb-2">
                  <div className="w-1/3 h-full" style={{ backgroundColor: palette.panel }} />
                  <div className="w-1/3 h-full" style={{ backgroundColor: palette.surface }} />
                  <div className="w-1/3 h-full" style={{ backgroundColor: palette.accent }} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-slate-800 dark:text-neutral-200">
                    {family.name}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Klassische & Spezial-Themes */}
      <div>
        <h4 className="font-semibold text-slate-800 dark:text-neutral-200 text-xs mb-1">
          {t("themes.classicTitle", "Klassische Autoren-Themes")}
        </h4>
        <p className="text-[11px] text-slate-400 mb-2.5">
          {t("themes.classicDesc", "Eigenständige Farbpaletten für besondere Stimmungen (z. B. Sepia, Obsidian, Nord).")}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label="Classic Themes">
          {CLASSIC_THEMES.map((theme) => {
            const isSelected = currentTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectTheme(theme.id as ThemeId)}
                className={`p-3 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                  isSelected
                    ? "ring-2 ring-amber-500 border-amber-500 bg-amber-50/50 dark:bg-amber-950/40 shadow-xs"
                    : "border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900/60"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 shadow-2xs"
                    style={{
                      backgroundColor: theme.palette.surface,
                      borderColor: theme.palette.border,
                    }}
                  >
                    {isSelected && <Check className="w-4 h-4 text-amber-500" />}
                  </div>
                  <div>
                    <div className="font-semibold text-xs text-slate-800 dark:text-neutral-200">
                      {theme.name}
                    </div>
                    <div className="text-[10px] text-slate-400">{theme.desc}</div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
