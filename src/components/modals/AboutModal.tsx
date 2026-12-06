import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, Sparkles, Target, User, X } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Liest die App-Version aus der Tauri-Laufzeit und fällt im Browser auf den
 * in den Übersetzungen hinterlegten Wert zurück.
 */
async function resolveVersion(fallback: string): Promise<string> {
  if (typeof window === "undefined" || !("__TAURI_INTERNALS__" in window)) {
    return fallback;
  }
  try {
    const { getVersion } = await import("@tauri-apps/api/app");
    const version = await getVersion();
    return version ? `v${version}` : fallback;
  } catch {
    return fallback;
  }
}

export const AboutModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { t } = useTranslation();
  const [version, setVersion] = useState(() => t("app.version", "v0.1.0"));

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    void resolveVersion(t("app.version", "v0.1.0")).then((resolved) => {
      if (!cancelled) setVersion(resolved);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, t]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 select-none"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Kopfzeile */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 id="about-modal-title" className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {t("about.title", "Über MiraNovel")}
              </h2>
              <p className="text-[11px] text-slate-500">{t("about.subtitle", "Informationen zur Anwendung")}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("about.close", "Schließen")}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Inhalt */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {/* Markenbereich */}
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center shrink-0 shadow-sm">
              <img
                src="/miranovel.png"
                alt={t("app.title", "MiraNovel")}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 leading-tight">
                  {t("app.title", "MiraNovel")}
                </h3>
                <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 text-[10px] font-semibold font-mono">
                  {version}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t("app.tagline", "Professionelles Schreibstudio für Romane & lange Texte")}
              </p>
            </div>
          </div>

          {/* Beschreibung */}
          <div className="space-y-2">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {t(
                "about.intro",
                "MiraNovel ist eine moderne Kreativ-Schreibanwendung, die Autorinnen und Autoren dabei hilft, ihre Geschichten, Ideen und Fantasie zum Leben zu erwecken."
              )}
            </p>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {t(
                "about.mission",
                "Mit Leidenschaft für Literatur, Kreativität und Einfachheit schafft MiraNovel einen inspirierenden Raum, in dem du deine Figuren entwickeln, deine Geschichten organisieren und dich auf das Wesentliche konzentrieren kannst – das Schreiben."
              )}
            </p>
          </div>

          {/* Vision */}
          <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-3.5 flex gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {t("about.visionTitle", "Unsere Vision")}
              </h4>
              <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 mt-1">
                {t(
                  "about.vision",
                  "Kreatives Schreiben intuitiver, angenehmer und für alle zugänglich zu machen."
                )}
              </p>
            </div>
          </div>

          {/* Autor & Copyright */}
          <div className="pt-1 flex items-start gap-2.5 text-[11px] text-slate-500 dark:text-slate-400">
            <User className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <p>
                {t("about.creator", "Erstellt und entwickelt von")}{" "}
                <span className="font-semibold text-slate-700 dark:text-slate-200">Kemal Akçocuk</span>
              </p>
              <p>{t("about.copyright", "© 2026 MiraNovel. Alle Rechte vorbehalten.")}</p>
            </div>
          </div>
        </div>

        {/* Fußzeile */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex items-center justify-between gap-3 shrink-0">
          <span className="flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-slate-500">
            <Sparkles className="w-3 h-3" />
            {t("about.madeWith", "Mit Leidenschaft für das Schreiben gemacht.")}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-xs transition cursor-pointer"
          >
            {t("about.close", "Schließen")}
          </button>
        </div>
      </div>
    </div>
  );
};
