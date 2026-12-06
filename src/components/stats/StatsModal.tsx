import React, { useState, useEffect, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { HistorySummary, SprintSession } from "../../types/history";
import { projectApi } from "../../api/projectApi";
import {
  Flame,
  Play,
  Pause,
  RotateCcw,
  X,
  TrendingUp,
  Timer,
  Target,
  Edit2,
  Check,
} from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  projectPath: string;
  currentWordCount: number;
}

export const StatsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  projectPath,
  currentWordCount,
}) => {
  const { t } = useTranslation();

  const [summary, setSummary] = useState<HistorySummary | null>(null);

  // Configurable daily writing target
  const [dailyTarget, setDailyTarget] = useState<number>(() => {
    if (typeof localStorage !== "undefined") {
      const saved = localStorage.getItem("mira_novel_daily_target");
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
    }
    return 1000;
  });
  const [isEditingTarget, setIsEditingTarget] = useState(false);
  const [tempTarget, setTempTarget] = useState(String(dailyTarget));

  // Sprint timer state
  const [sprint, setSprint] = useState<SprintSession>({
    isActive: false,
    totalDurationSeconds: 15 * 60,
    remainingSeconds: 15 * 60,
    startWordCount: currentWordCount,
    currentWordCount,
  });

  // Accurate timer tracking using wall-clock end time
  const targetEndTimeRef = useRef<number | null>(null);
  const sprintRef = useRef(sprint);
  sprintRef.current = sprint;

  const currentWordCountRef = useRef(currentWordCount);
  currentWordCountRef.current = currentWordCount;

  // Escape key listener
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Load history summary
  useEffect(() => {
    if (isOpen) {
      projectApi.getHistorySummary(projectPath).then(setSummary).catch(console.error);
    }
  }, [isOpen, projectPath]);

  // Update current word count during sprint
  useEffect(() => {
    if (sprint.isActive) {
      setSprint((prev) => ({ ...prev, currentWordCount }));
    }
  }, [currentWordCount, sprint.isActive]);

  const handleSprintFinish = useCallback(
    async (_completedSprint: SprintSession) => {
      // Seit automatischer Schreibhistorie beim Speichern wird hier nicht mehr doppelt gebucht.
      // Nur Zusammenfassung neu laden.
      try {
        const updated = await projectApi.getHistorySummary(projectPath);
        setSummary(updated);
      } catch (err) {
        console.error("Failed to load history summary:", err);
      }
    },
    [projectPath]
  );

  // Accurate wall-clock sprint countdown (immune to tab throttling)
  useEffect(() => {
    if (!sprint.isActive) {
      targetEndTimeRef.current = null;
      return;
    }

    if (targetEndTimeRef.current === null) {
      targetEndTimeRef.current = Date.now() + sprint.remainingSeconds * 1000;
    }

    const intervalId = window.setInterval(() => {
      if (!targetEndTimeRef.current) return;

      const msRemaining = targetEndTimeRef.current - Date.now();
      const secondsRemaining = Math.max(0, Math.ceil(msRemaining / 1000));

      if (secondsRemaining <= 0) {
        window.clearInterval(intervalId);
        targetEndTimeRef.current = null;

        const finishedSprint = {
          ...sprintRef.current,
          isActive: false,
          remainingSeconds: 0,
          currentWordCount: currentWordCountRef.current,
        };

        setSprint(finishedSprint);
        // Execute finish side-effect outside the state updater
        handleSprintFinish(finishedSprint);
      } else {
        setSprint((prev) => ({
          ...prev,
          remainingSeconds: secondsRemaining,
          currentWordCount: currentWordCountRef.current,
        }));
      }
    }, 250);

    return () => window.clearInterval(intervalId);
  }, [sprint.isActive, handleSprintFinish]);

  const handleStartSprint = (minutes: number) => {
    const totalSec = minutes * 60;
    targetEndTimeRef.current = Date.now() + totalSec * 1000;
    setSprint({
      isActive: true,
      totalDurationSeconds: totalSec,
      remainingSeconds: totalSec,
      startWordCount: currentWordCount,
      currentWordCount,
    });
  };

  const handleResumeSprint = () => {
    targetEndTimeRef.current = Date.now() + sprint.remainingSeconds * 1000;
    setSprint((p) => ({ ...p, isActive: true }));
  };

  const handlePauseSprint = () => {
    if (targetEndTimeRef.current) {
      const remaining = Math.max(0, Math.ceil((targetEndTimeRef.current - Date.now()) / 1000));
      targetEndTimeRef.current = null;
      setSprint((p) => ({ ...p, isActive: false, remainingSeconds: remaining }));
    } else {
      setSprint((p) => ({ ...p, isActive: false }));
    }
  };

  const handleResetSprint = () => {
    targetEndTimeRef.current = null;
    setSprint((p) => ({
      ...p,
      isActive: false,
      remainingSeconds: p.totalDurationSeconds,
      startWordCount: currentWordCount,
    }));
  };

  const handleSaveDailyTarget = () => {
    const val = parseInt(tempTarget, 10);
    if (!isNaN(val) && val > 0) {
      setDailyTarget(val);
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("mira_novel_daily_target", String(val));
      }
    }
    setIsEditingTarget(false);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  if (!isOpen) return null;

  const todayWords = summary?.todayWords ?? 0;
  const progressPercent = Math.min(100, Math.round((todayWords / dailyTarget) * 100));
  // Streak defaults to 0 when no data, never an artificial 1
  const streakDays = summary?.currentStreakDays ?? 0;
  const wordsInSprint = Math.max(0, currentWordCount - sprint.startWordCount);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 select-none"
    >
      <div className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h2 id="stats-dialog-title" className="text-sm font-bold">
                {t("stats.title", "Schreibstatistik & Sprint-Timer")}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t("stats.subtitle", "Tagesziele, Produktivitätsverlauf und Pomodoro-Schreibphasen")}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t("common.close", "Schließen")}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
          {/* Top 3 KPI Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Today Written */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t("stats.todayWritten", "Heute geschrieben")}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTempTarget(String(dailyTarget));
                    setIsEditingTarget((p) => !p);
                  }}
                  className="text-slate-400 hover:text-amber-500 transition-colors"
                  title={t("stats.editTarget", "Tagesziel anpassen")}
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              </div>

              <div>
                <p className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                  {todayWords.toLocaleString("de-DE")} <span className="text-sm font-normal text-slate-400">{t("stats.words", "W.")}</span>
                </p>

                {isEditingTarget ? (
                  <div className="flex items-center gap-1.5 mt-2">
                    <input
                      type="number"
                      min="50"
                      step="100"
                      value={tempTarget}
                      onChange={(e) => setTempTarget(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSaveDailyTarget()}
                      className="w-20 px-1.5 py-0.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                    <button
                      onClick={handleSaveDailyTarget}
                      className="p-1 rounded bg-amber-500 text-white hover:bg-amber-600"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="mt-2 space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>{t("stats.goal", "Ziel: {{target}} W.", { target: dailyTarget.toLocaleString("de-DE") })}</span>
                      <span>{progressPercent}%</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-amber-500 h-full transition-all duration-300 rounded-full"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Streak Days */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex flex-col justify-between">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t("stats.currentStreak", "Aktueller Schreib-Streak")}
              </span>
              <div>
                <div className="flex items-center gap-1.5 mt-1">
                  <Flame
                    className={`w-5 h-5 ${
                      streakDays > 0 ? "text-amber-500 fill-amber-500" : "text-slate-400"
                    }`}
                  />
                  <span className="text-2xl font-bold font-mono">
                    {streakDays} {t("stats.days", "Tage")}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  {streakDays > 0
                    ? t("stats.streakActive", "Regelmäßige Schreibgewohnheit aktiv")
                    : t("stats.streakEmpty", "Schreibe heute, um den Streak zu starten")}
                </span>
              </div>
            </div>

            {/* Total Project Words */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex flex-col justify-between">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t("stats.totalWritten", "Gesamtumfang verfasst")}
              </span>
              <div>
                <p className="text-2xl font-bold font-mono text-slate-800 dark:text-slate-100">
                  {(summary?.totalWordsWritten || 0).toLocaleString("de-DE")}{" "}
                  <span className="text-sm font-normal text-slate-400">{t("stats.words", "W.")}</span>
                </p>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  {t("stats.totalDesc", "In diesem Projekt dokumentiert")}
                </span>
              </div>
            </div>
          </div>

          {/* Bar Chart: Letzte 7 Tage */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-indigo-500" />
                <span>{t("stats.historyTitle", "Produktivitätsverlauf der letzten Tage")}</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">words.jsonl</span>
            </div>

            <div className="h-32 flex items-end justify-between gap-2 p-3 bg-slate-50 dark:bg-slate-900/60 rounded-lg border border-slate-200/80 dark:border-slate-800">
              {(!summary?.records || summary.records.length === 0) ? (
                <div className="w-full text-center py-8 text-xs text-slate-400 italic">
                  {t("stats.noHistory", "Noch keine täglichen Schreibdaten vorhanden.")}
                </div>
              ) : (
                summary.records.slice(-7).map((rec) => {
                  const max = Math.max(
                    dailyTarget,
                    ...(summary?.records.map((r) => r.wordsWritten) || [dailyTarget])
                  );
                  const heightPercent = Math.max(12, Math.round((rec.wordsWritten / max) * 100));
                  const isHit = rec.wordsWritten >= dailyTarget;

                  return (
                    <div
                      key={rec.date}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                    >
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 group-hover:text-amber-500 transition-colors">
                        {rec.wordsWritten}
                      </span>
                      <div
                        className={`w-full rounded-t-sm transition-all duration-200 ${
                          isHit
                            ? "bg-emerald-500 hover:bg-emerald-400"
                            : "bg-indigo-500/80 hover:bg-indigo-500"
                        }`}
                        style={{ height: `${heightPercent}%` }}
                        title={`${rec.date}: ${rec.wordsWritten} Wörter (${rec.writingMinutes} Min)`}
                      />
                      <span className="text-[10px] text-slate-400 font-mono">
                        {rec.date.substring(5)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Schreib-Sprint / Pomodoro Box */}
          <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-50/40 dark:bg-amber-950/20 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {t("stats.sprintTitle", "Schreib-Sprint (Fokus-Timer)")}
                </span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                {t("stats.wordsInSprint", "Im Sprint geschrieben:")}{" "}
                <strong className="text-amber-600 dark:text-amber-400 font-bold font-mono">
                  {wordsInSprint}
                </strong>{" "}
                {t("stats.words", "Wörter")}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-3xl font-mono font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {formatTimer(sprint.remainingSeconds)}
              </div>

              <div className="flex items-center gap-2">
                {!sprint.isActive ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStartSprint(15)}
                      className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
                    >
                      15 Min
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartSprint(25)}
                      className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
                    >
                      25 Min (Pomodoro)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartSprint(45)}
                      className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
                    >
                      45 Min
                    </button>
                    <button
                      type="button"
                      onClick={handleResumeSprint}
                      className="px-3.5 py-1.5 text-xs bg-amber-600 hover:bg-amber-500 text-neutral-950 font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{t("stats.start", "Starten")}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handlePauseSprint}
                      className="px-3.5 py-1.5 text-xs bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-lg flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      <span>{t("stats.pause", "Pause")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetSprint}
                      aria-label={t("stats.reset", "Zurücksetzen")}
                      className="p-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
