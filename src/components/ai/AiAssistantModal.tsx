import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Sparkles,
  X,
  Send,
  Loader2,
  Check,
  Copy,
  RotateCcw,
  PenTool,
  Scissors,
  Maximize2,
  BookOpen,
  CheckCheck,
  AlertCircle,
  CornerDownLeft,
} from "lucide-react";
import { AppSettings } from "../../types/settings";
import {
  isAiConfigured,
  getAiConnectionSummary,
  AI_QUICK_ACTIONS,
  AiQuickAction,
  generateAiText,
} from "../../services/aiService";

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedText: string;
  surroundingContext?: string;
  settings?: AppSettings;
  onApplyResult: (resultText: string, replaceSelection: boolean) => void;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  selectedText,
  surroundingContext,
  settings,
  onApplyResult,
}) => {
  const { t } = useTranslation();
  const [customPrompt, setCustomPrompt] = useState("");
  const [activeActionId, setActiveActionId] = useState<string | null>(null);
  const [resultText, setResultText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const ai = settings?.ai;
  const configured = isAiConfigured(ai);
  const { providerName, modelName } = getAiConnectionSummary(ai);

  const handleCancel = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsLoading(false);
  };

  // Fokus auf Input wenn Modal geöffnet wird
  useEffect(() => {
    if (isOpen) {
      setError(null);
      setCopied(false);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    } else {
      handleCancel();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRunAction = async (action: AiQuickAction) => {
    if (!ai) return;
    setActiveActionId(action.id);
    setError(null);
    setIsLoading(true);

    const prompt = action.buildPrompt(selectedText, surroundingContext);
    executeAiCall(prompt);
  };

  const handleRunCustomPrompt = () => {
    if (!ai || !customPrompt.trim()) return;
    setActiveActionId("custom");
    setError(null);
    setIsLoading(true);

    const prompt = `Anweisung des Autors: ${customPrompt.trim()}

${selectedText ? `AUSGEWÄHLTER TEXT:\n"${selectedText}"\n\n` : ""}
Führe die Anweisung direkt und im besten literarischen Stil aus.`;

    executeAiCall(prompt);
  };

  const executeAiCall = async (prompt: string) => {
    if (!ai) return;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const generated = await generateAiText({
        prompt,
        selection: selectedText,
        context: surroundingContext,
        ai,
        signal: controller.signal,
      });
      setResultText(generated);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!resultText) return;
    navigator.clipboard.writeText(resultText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApply = () => {
    if (!resultText) return;
    onApplyResult(resultText, Boolean(selectedText && selectedText.trim().length > 0));
    onClose();
  };

  const renderActionIcon = (iconName: string) => {
    switch (iconName) {
      case "PenTool":
        return <PenTool className="w-3.5 h-3.5" />;
      case "Sparkles":
        return <Sparkles className="w-3.5 h-3.5" />;
      case "Scissors":
        return <Scissors className="w-3.5 h-3.5" />;
      case "Maximize2":
        return <Maximize2 className="w-3.5 h-3.5" />;
      case "BookOpen":
        return <BookOpen className="w-3.5 h-3.5" />;
      case "CheckCheck":
        return <CheckCheck className="w-3.5 h-3.5" />;
      default:
        return <Sparkles className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-neutral-100">
                  {t("editor.ai.title", "KI-Lektoratsassistent")}
                </h3>
                {configured && (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>
                      {providerName} ({modelName})
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Text-Auswahl Kontextanzeige */}
          {selectedText ? (
            <div className="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 text-xs">
              <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider block mb-1">
                {t("editor.ai.selection", "Ausgewählter Text")}:
              </span>
              <p className="text-slate-700 dark:text-slate-300 italic line-clamp-3 font-serif">
                "{selectedText}"
              </p>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/15 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <PenTool className="w-3.5 h-3.5 shrink-0" />
              <span>
                {t(
                  "editor.ai.noSelectionHint",
                  "Kein Text markiert. Die KI setzt an der aktuellen Cursorposition der Szene an."
                )}
              </span>
            </div>
          )}

          {/* Schnellaktionen */}
          <div>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2 block">
              {t("editor.ai.quickActions", "Schnellaktionen:")}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AI_QUICK_ACTIONS.map((action) => {
                const isSelected = activeActionId === action.id && isLoading;
                return (
                  <button
                    key={action.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleRunAction(action)}
                    className={`flex items-start gap-2 p-2.5 rounded-xl border text-left transition cursor-pointer disabled:opacity-60 ${
                      isSelected
                        ? "bg-amber-500/10 border-amber-500/40 text-amber-700 dark:text-amber-300"
                        : "bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-amber-500/50 hover:bg-amber-500/5 text-slate-700 dark:text-slate-200 shadow-2xs"
                    }`}
                  >
                    <div className="mt-0.5 text-amber-500">
                      {isSelected ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        renderActionIcon(action.icon)
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-semibold leading-tight">{action.label}</div>
                      <div className="text-[10px] text-slate-400 leading-tight mt-0.5 line-clamp-1">
                        {action.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Eigene Eingabe / Freier Prompt */}
          <div className="pt-2">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5 block">
              {t("editor.ai.customPrompt", "Oder eigene Anweisung eingeben:")}
            </label>
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleRunCustomPrompt();
                  }
                }}
                disabled={isLoading}
                placeholder={t(
                  "editor.ai.customPlaceholder",
                  "z. B. 'Lass den Dialog sarkastischer klingen' oder 'Füge Geräusche des Gewitters ein'..."
                )}
                className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-slate-900 dark:text-neutral-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
              />
              <button
                type="button"
                disabled={isLoading || !customPrompt.trim()}
                onClick={handleRunCustomPrompt}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-neutral-950 font-semibold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50 shrink-0"
              >
                {isLoading && activeActionId === "custom" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{t("common.send", "Generieren")}</span>
              </button>
            </div>
          </div>

          {/* Fehleranzeige */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-semibold">{t("common.error", "Fehler")}: </span>
                {error}
              </div>
            </div>
          )}

          {/* Ergebnisbereich */}
          {(resultText || isLoading) && (
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  {t("editor.ai.result", "KI-Vorschlag:")}
                </span>
                {resultText && (
                  <span className="text-[11px] text-slate-400 font-normal">
                    {resultText.split(/\s+/).filter(Boolean).length} Wörter
                  </span>
                )}
              </div>

              <div className="relative p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 min-h-[100px] max-h-[240px] overflow-y-auto leading-relaxed font-serif whitespace-pre-wrap">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-6 gap-2 text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
                    <span>{t("editor.ai.generating", "KI formuliert Vorschlag...")}</span>
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="mt-2 px-2.5 py-1 text-[11px] rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition cursor-pointer"
                    >
                      {t("common.cancel", "Abbrechen")}
                    </button>
                  </div>
                ) : (
                  resultText
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2">
            {resultText && (
              <>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? "Kopiert!" : "Kopieren"}</span>
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    if (activeActionId === "custom") handleRunCustomPrompt();
                    else {
                      const a = AI_QUICK_ACTIONS.find((x) => x.id === activeActionId);
                      if (a) handleRunAction(a);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t("common.retry", "Neu generieren")}</span>
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs transition cursor-pointer"
            >
              {t("common.close", "Schließen")}
            </button>

            {resultText && (
              <button
                type="button"
                onClick={handleApply}
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-neutral-950 font-semibold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <CornerDownLeft className="w-3.5 h-3.5" />
                <span>
                  {selectedText
                    ? t("editor.ai.replaceSelection", "Auswahl ersetzen")
                    : t("editor.ai.insertAtCursor", "Am Cursor einfügen")}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
