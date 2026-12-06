import React, { useEffect, useState } from "react";
import splashImg from "../../src-tauri/icons/MiraNovel.jpg";

interface SplashScreenProps {
  onFinish: () => void;
  durationMs?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onFinish,
  durationMs = 5000,
}) => {
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const startTime = Date.now();
    const intervalTime = 40;

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setProgress(pct);

      if (elapsed >= durationMs - 400 && !isFadingOut) {
        setIsFadingOut(true);
      }

      if (elapsed >= durationMs) {
        clearInterval(timer);
        onFinish();
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [durationMs, onFinish, isFadingOut]);

  return (
    <div
      className={`fixed inset-0 z-[99999] flex flex-col justify-between select-none bg-black text-white overflow-hidden transition-opacity duration-400 ease-in-out ${
        isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Hintergrundbild genau ins Fenster eingepasst */}
      <img
        src={splashImg}
        alt="MiraNovel Splash Screen"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Dezenter Schatten-/Verlauf-Overlay für optimale Lesbarkeit */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40 pointer-events-none" />

      {/* Oberer Bereich / Subtiler Header */}
      <div className="relative z-10 p-6 flex justify-between items-center">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-xs text-slate-200">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>MiraNovel Studio v0.1.0</span>
        </div>
      </div>

      {/* Unterer Bereich: Credits & Progressbar */}
      <div className="relative z-10 w-full px-8 pb-8 flex flex-col items-center">
        {/* Credits Badge */}
        <div className="mb-5 px-5 py-2 rounded-full bg-black/60 backdrop-blur-md border border-white/15 shadow-xl text-center">
          <p className="text-xs text-slate-300">
            Idee, Konzept & Software-Architektur:{" "}
            <span className="font-semibold text-amber-300">Kemal Akçocuk</span>
          </p>
        </div>

        {/* Status & Prozentanzeige */}
        <div className="w-full max-w-xl flex items-center justify-between text-xs text-slate-300 mb-2 font-mono drop-shadow">
          <span className="text-[12px] tracking-wide">Studio wird geladen...</span>
          <span className="text-[12px] font-semibold text-amber-400">{progress}%</span>
        </div>

        {/* Progressbar (5 Sekunden) */}
        <div className="w-full max-w-xl bg-slate-900/80 rounded-full h-2.5 overflow-hidden p-[1px] border border-white/20 shadow-2xl backdrop-blur-sm">
          <div
            className="bg-gradient-to-r from-amber-400 via-indigo-400 to-purple-500 h-full rounded-full transition-all duration-75 ease-out shadow-[0_0_12px_rgba(99,102,241,0.6)]"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="mt-3 text-[11px] text-slate-400 drop-shadow">
          © {new Date().getFullYear()} MiraSystems. Alle Rechte vorbehalten.
        </p>
      </div>
    </div>
  );
};
