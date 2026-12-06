import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Editor } from "@tiptap/react";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading1,
  Heading2,
  Quote,
  Pilcrow,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Maximize2,
  ScrollText,
  ChevronDown,
  Square,
  Columns2,
  Rows2,
  Sparkles,
  Play,
  Pause,
  Square as StopSquare,
} from "lucide-react";
import { projectApi } from "../api/projectApi";
import { FontPicker } from "./font/FontPicker";
import { DEFAULT_SYSTEM_FONTS } from "../utils/fontUtils";
import { IconButton } from "./ui/IconButton";
import { MiraTooltip } from "./ui/MiraTooltip";
import { AppSettings } from "../types/settings";
import { isAiConfigured } from "../services/aiService";
import { useTtsPlayer } from "../hooks/useTtsPlayer";

export type SplitMode = "none" | "vertical" | "horizontal";

interface EditorToolbarProps {
  editor: Editor | null;
  isCompositionMode: boolean;
  onToggleComposition: () => void;
  isTypewriterMode: boolean;
  onToggleTypewriter: () => void;
  currentFont?: string;
  onChangeFont?: (font: string) => void;
  splitMode?: SplitMode;
  onChangeSplitMode?: (mode: SplitMode) => void;
  settings?: AppSettings;
  onOpenAiAssistant?: () => void;
}

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  editor,
  isCompositionMode,
  onToggleComposition,
  isTypewriterMode,
  onToggleTypewriter,
  currentFont = "Georgia",
  onChangeFont,
  splitMode = "none",
  onChangeSplitMode,
  settings,
  onOpenAiAssistant,
}) => {
  const { t } = useTranslation();
  const ttsPlayer = useTtsPlayer();
  const [fonts, setFonts] = useState<string[]>(DEFAULT_SYSTEM_FONTS);
  const [, setTick] = useState(0);
  const [isParagraphMenuOpen, setIsParagraphMenuOpen] = useState(false);
  const [menuCoords, setMenuCoords] = useState<{ top: number; left: number } | null>(null);
  const paragraphMenuRef = useRef<HTMLDivElement>(null);
  const paragraphTriggerRef = useRef<HTMLButtonElement>(null);

  const updateMenuPosition = useCallback(() => {
    if (!paragraphTriggerRef.current) return;
    const rect = paragraphTriggerRef.current.getBoundingClientRect();
    const menuWidth = 192; // w-48 = 12rem = 192px
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 8));
    const top = rect.bottom + 6;
    setMenuCoords({ top, left });
  }, []);

  const handleTtsPlay = () => {
    if (!editor) return;
    if (ttsPlayer.isPaused) {
      ttsPlayer.resume();
      return;
    }
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to, " ");
    const textToSpeak = selectedText.trim() || editor.getText();
    ttsPlayer.play(textToSpeak);
  };

  const handleTtsPause = () => {
    ttsPlayer.pause();
  };

  const handleTtsStop = () => {
    ttsPlayer.stop();
  };

  // Toolbar aktualisieren bei Cursor- und Transaktionsänderungen
  useEffect(() => {
    if (!editor) return;

    const handleUpdate = () => {
      setTick((prev) => prev + 1);
    };

    editor.on("transaction", handleUpdate);
    editor.on("selectionUpdate", handleUpdate);

    return () => {
      editor.off("transaction", handleUpdate);
      editor.off("selectionUpdate", handleUpdate);
    };
  }, [editor]);

  // Absatz-Dropdown schließen bei Klick außerhalb oder Escape
  useEffect(() => {
    if (!isParagraphMenuOpen) return;
    updateMenuPosition();

    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        paragraphMenuRef.current &&
        !paragraphMenuRef.current.contains(target) &&
        paragraphTriggerRef.current &&
        !paragraphTriggerRef.current.contains(target)
      ) {
        setIsParagraphMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsParagraphMenuOpen(false);
      }
    };

    const handleScrollOrResize = () => {
      setIsParagraphMenuOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isParagraphMenuOpen, updateMenuPosition]);

  // Systemschriften laden
  useEffect(() => {
    let active = true;
    projectApi
      .getSystemFonts()
      .then((sysFonts) => {
        if (active && sysFonts && sysFonts.length > 0) {
          setFonts(sysFonts);
        }
      })
      .catch((err) => {
        console.warn("[EditorToolbar] getSystemFonts fehlgeschlagen:", err);
        if (active) {
          setFonts(DEFAULT_SYSTEM_FONTS);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (!editor) return null;

  // Formatierungsstatus & Ausführbarkeit ermitteln
  const canBold = editor.can().chain().focus().toggleBold().run();
  const canItalic = editor.can().chain().focus().toggleItalic().run();
  const canUnderline = editor.can().chain().focus().toggleUnderline().run();
  const canStrike = editor.can().chain().focus().toggleStrike().run();
  const canBulletList = editor.can().chain().focus().toggleBulletList().run();
  const canOrderedList = editor.can().chain().focus().toggleOrderedList().run();
  const canAlignLeft = editor.can().chain().focus().setTextAlign("left").run();
  const canAlignCenter = editor.can().chain().focus().setTextAlign("center").run();
  const canAlignRight = editor.can().chain().focus().setTextAlign("right").run();
  const canAlignJustify = editor.can().chain().focus().setTextAlign("justify").run();

  // Aktiver Absatzstil für das Absatz-Dropdown
  const isH1Active = editor.isActive("heading", { level: 1 });
  const isH2Active = editor.isActive("heading", { level: 2 });
  const isQuoteActive = editor.isActive("blockquote");

  const currentParagraphLabel = isH1Active
    ? t("editor.heading1", "Überschrift 1")
    : isH2Active
    ? t("editor.heading2", "Überschrift 2")
    : isQuoteActive
    ? t("editor.quote", "Blockzitat")
    : t("editor.paragraph", "Absatz");

  const CurrentParagraphIcon = isH1Active
    ? Heading1
    : isH2Active
    ? Heading2
    : isQuoteActive
    ? Quote
    : Pilcrow;

  return (
    <div className="h-11 border-b border-slate-200/80 dark:border-slate-800/80 px-6 flex items-center justify-between select-none bg-slate-50/70 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 shrink-0 gap-3 z-20">
      {/* Linker Bereich: Formatierungs-Gruppen */}
      <div className="flex items-center gap-1.5 overflow-x-auto min-w-0 py-0.5">
        {/* GRUPPE 1: [Textstil] (Fett, Kursiv, Unterstrichen, Durchgestrichen) */}
        <div className="flex items-center gap-1 shrink-0">
          <IconButton
            icon={Bold}
            label={t("tooltip.bold.title")}
            description={t("tooltip.bold.description")}
            shortcut="Strg+B"
            size="md"
            iconStrokeWidth={1.75}
            active={editor.isActive("bold")}
            disabled={!canBold}
            onClick={() => {
              if (canBold) editor.chain().focus().toggleBold().run();
            }}
          />

          <IconButton
            icon={Italic}
            label={t("tooltip.italic.title")}
            description={t("tooltip.italic.description")}
            shortcut="Strg+I"
            size="md"
            iconStrokeWidth={1.75}
            active={editor.isActive("italic")}
            disabled={!canItalic}
            onClick={() => {
              if (canItalic) editor.chain().focus().toggleItalic().run();
            }}
          />

          <IconButton
            icon={UnderlineIcon}
            label={t("tooltip.underline.title")}
            description={t("tooltip.underline.description")}
            shortcut="Strg+U"
            size="md"
            iconStrokeWidth={1.75}
            active={editor.isActive("underline")}
            disabled={!canUnderline}
            onClick={() => {
              if (canUnderline) editor.chain().focus().toggleUnderline().run();
            }}
          />

          <IconButton
            icon={Strikethrough}
            label={t("tooltip.strike.title")}
            description={t("tooltip.strike.description")}
            size="md"
            iconStrokeWidth={1.75}
            active={editor.isActive("strike")}
            disabled={!canStrike}
            onClick={() => {
              if (canStrike) editor.chain().focus().toggleStrike().run();
            }}
          />
        </div>

        {/* Dezente vertikale Trennlinie */}
        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700/80 mx-1 shrink-0" />

        {/* GRUPPE 2: [Absatz-Dropdown] (Normal, Überschrift 1, Überschrift 2, Zitat) */}
        <div className="relative shrink-0">
          <MiraTooltip
            title={t("tooltip.paragraphDropdown.title", "Absatzformatierung")}
            description={t("tooltip.paragraphDropdown.description")}
            placement="bottom"
            delay={400}
            disabled={isParagraphMenuOpen}
          >
            <button
              ref={paragraphTriggerRef}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                updateMenuPosition();
                setIsParagraphMenuOpen((prev) => !prev);
              }}
              aria-haspopup="menu"
              aria-expanded={isParagraphMenuOpen}
              className={`h-9 px-2.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-all duration-150 cursor-pointer active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/70 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 ${
                isH1Active || isH2Active || isQuoteActive
                  ? "bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 border-indigo-200/80 dark:border-indigo-800/80 font-semibold"
                  : "border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-500/10 dark:hover:bg-white/10"
              }`}
            >
              <CurrentParagraphIcon className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" strokeWidth={1.75} />
              <span className="truncate max-w-[100px]">{currentParagraphLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
          </MiraTooltip>

          {/* Dropdown-Menü Optionen via Portal außerhalb des scrollbaren Containers */}
          {isParagraphMenuOpen &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                ref={paragraphMenuRef}
                role="menu"
                aria-label={t("editor.style", "Absatzstil")}
                style={{
                  position: "fixed",
                  top: menuCoords ? `${menuCoords.top}px` : "-9999px",
                  left: menuCoords ? `${menuCoords.left}px` : "-9999px",
                }}
                className="w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-1 z-70 animate-in fade-in zoom-in-95 duration-100"
              >
                <button
                  type="button"
                  role="menuitem"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    editor.chain().focus().setParagraph().run();
                    setIsParagraphMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs text-left transition-colors cursor-pointer ${
                    !isH1Active && !isH2Active && !isQuoteActive
                      ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-semibold"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <Pilcrow className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>{t("editor.paragraph", "Normaler Text")}</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    editor.chain().focus().toggleHeading({ level: 1 }).run();
                    setIsParagraphMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition-colors cursor-pointer ${
                    isH1Active
                      ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-semibold"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Heading1 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>{t("editor.heading1", "Überschrift 1")}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">Strg+Alt+1</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    editor.chain().focus().toggleHeading({ level: 2 }).run();
                    setIsParagraphMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition-colors cursor-pointer ${
                    isH2Active
                      ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-semibold"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Heading2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>{t("editor.heading2", "Überschrift 2")}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">Strg+Alt+2</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    editor.chain().focus().toggleBlockquote().run();
                    setIsParagraphMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs text-left transition-colors cursor-pointer ${
                    isQuoteActive
                      ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-semibold"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <Quote className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>{t("editor.quote", "Blockzitat")}</span>
                </button>
              </div>,
              document.body
            )}
        </div>

        {/* Dezente vertikale Trennlinie */}
        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700/80 mx-1 shrink-0" />

        {/* GRUPPE 3: [Listen] (Aufzählungsliste, Nummerierte Liste) */}
        <div className="flex items-center gap-1 shrink-0">
          <IconButton
            icon={List}
            label={t("tooltip.bulletList.title")}
            description={t("tooltip.bulletList.description")}
            size="md"
            iconStrokeWidth={1.75}
            active={editor.isActive("bulletList")}
            disabled={!canBulletList}
            onClick={() => {
              if (canBulletList) editor.chain().focus().toggleBulletList().run();
            }}
          />

          <IconButton
            icon={ListOrdered}
            label={t("tooltip.orderedList.title", "Nummerierte Liste")}
            description={t("tooltip.orderedList.description")}
            size="md"
            iconStrokeWidth={1.75}
            active={editor.isActive("orderedList")}
            disabled={!canOrderedList}
            onClick={() => {
              if (canOrderedList) editor.chain().focus().toggleOrderedList().run();
            }}
          />
        </div>

        {/* Dezente vertikale Trennlinie */}
        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700/80 mx-1 shrink-0" />

        {/* GRUPPE 4: [Ausrichtung] (Links, Zentriert, Rechts, Blocksatz) */}
        <div className="flex items-center gap-1 shrink-0">
          <IconButton
            icon={AlignLeft}
            label={t("tooltip.alignLeft.title")}
            description={t("tooltip.alignLeft.description")}
            size="md"
            iconStrokeWidth={1.75}
            active={editor.isActive({ textAlign: "left" })}
            disabled={!canAlignLeft}
            onClick={() => {
              if (canAlignLeft) editor.chain().focus().setTextAlign("left").run();
            }}
          />

          <IconButton
            icon={AlignCenter}
            label={t("tooltip.alignCenter.title")}
            description={t("tooltip.alignCenter.description")}
            size="md"
            iconStrokeWidth={1.75}
            active={editor.isActive({ textAlign: "center" })}
            disabled={!canAlignCenter}
            onClick={() => {
              if (canAlignCenter) editor.chain().focus().setTextAlign("center").run();
            }}
          />

          <IconButton
            icon={AlignRight}
            label={t("tooltip.alignRight.title")}
            description={t("tooltip.alignRight.description")}
            size="md"
            iconStrokeWidth={1.75}
            active={editor.isActive({ textAlign: "right" })}
            disabled={!canAlignRight}
            onClick={() => {
              if (canAlignRight) editor.chain().focus().setTextAlign("right").run();
            }}
          />

          <IconButton
            icon={AlignJustify}
            label={t("tooltip.alignJustify.title")}
            description={t("tooltip.alignJustify.description")}
            size="md"
            iconStrokeWidth={1.75}
            active={editor.isActive({ textAlign: "justify" })}
            disabled={!canAlignJustify}
            onClick={() => {
              if (canAlignJustify) editor.chain().focus().setTextAlign("justify").run();
            }}
          />
        </div>

        {/* Dezente vertikale Trennlinie */}
        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700/80 mx-1 shrink-0" />

        {/* GRUPPE 5: [Schriftart] */}
        <div className="flex items-center shrink-0">
          <FontPicker
            currentFont={currentFont}
            fonts={fonts}
            onChangeFont={onChangeFont}
          />
        </div>

        {/* GRUPPE 6: [KI-Assistent] - Nur wenn KI verbunden ist */}
        {isAiConfigured(settings?.ai) && (
          <>
            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700/80 mx-1 shrink-0" />
            <div className="flex items-center shrink-0">
              <MiraTooltip
                title={t("editor.ai.assistant", "KI-Assistent")}
                description={t(
                  "editor.ai.tooltipDesc",
                  "Text fortsetzen, polieren, kürzen oder Anweisungen an die verbundene KI senden"
                )}
                shortcut="Ctrl+J"
                placement="bottom"
                delay={300}
              >
                <button
                  type="button"
                  onClick={onOpenAiAssistant}
                  className="h-8 px-2.5 rounded-lg flex items-center gap-1.5 bg-gradient-to-r from-amber-500/10 to-orange-500/10 hover:from-amber-500/20 hover:to-orange-500/20 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-medium text-xs shadow-2xs transition-all active:scale-95 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                  <span className="font-semibold">KI-Assistent</span>
                </button>
              </MiraTooltip>
            </div>
          </>
        )}
      </div>

      {/* Rechter Bereich: Schreibmaschine, Fokusmodus & View-Switcher Segmented Control */}
      <div className="flex items-center gap-2 shrink-0 ml-auto pl-2">
        {/* Text-to-Speech (TTS) Steuerung: Start, Pause, Stop */}
        <div className="flex items-center gap-0.5 p-0.5 bg-slate-200/60 dark:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-700/80">
          {!ttsPlayer.isPlaying ? (
            <MiraTooltip
              title={ttsPlayer.isPaused ? t("tts.resume", "Vorlesen fortsetzen") : t("tts.play", "Text vorlesen (Start)")}
              description={t("tts.playDesc", "Liest den markierten Text oder das Dokument ab Cursorposition vor")}
              placement="bottom"
              delay={300}
            >
              <button
                type="button"
                onClick={handleTtsPlay}
                aria-label={t("tts.play", "Vorlesen starten")}
                className="w-8 h-8 rounded-md flex items-center justify-center text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
              </button>
            </MiraTooltip>
          ) : (
            <MiraTooltip
              title={t("tts.pause", "Vorlesen pausieren (Pause)")}
              description={t("tts.pauseDesc", "Hält die Sprachausgabe vorübergehend an")}
              placement="bottom"
              delay={300}
            >
              <button
                type="button"
                onClick={handleTtsPause}
                aria-label={t("tts.pause", "Pausieren")}
                className="w-8 h-8 rounded-md flex items-center justify-center text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer animate-pulse"
              >
                <Pause className="w-4 h-4 fill-current" />
              </button>
            </MiraTooltip>
          )}

          <MiraTooltip
            title={t("tts.stop", "Vorlesen stoppen (Stop)")}
            description={t("tts.stopDesc", "Bricht die Sprachausgabe ab")}
            placement="bottom"
            delay={300}
          >
            <button
              type="button"
              onClick={handleTtsStop}
              disabled={ttsPlayer.status === "idle"}
              aria-label={t("tts.stop", "Stoppen")}
              className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
                ttsPlayer.status !== "idle"
                  ? "text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  : "text-slate-400 dark:text-slate-600 opacity-40 cursor-not-allowed"
              }`}
            >
              <StopSquare className="w-3.5 h-3.5 fill-current" />
            </button>
          </MiraTooltip>
        </div>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700/80 mx-0.5 shrink-0" />

        {/* Schreibmaschinen-Modus (mit ScrollText-Icon, 18px) */}
        <IconButton
          icon={ScrollText}
          label={t("tooltip.typewriter.title")}
          description={t("tooltip.typewriter.description")}
          size="md"
          iconStrokeWidth={1.75}
          active={isTypewriterMode}
          onClick={onToggleTypewriter}
        />

        {/* Fokus- & Vollbildmodus */}
        <IconButton
          icon={Maximize2}
          label={t("tooltip.composition.title")}
          description={t("tooltip.composition.description")}
          shortcut="F11"
          size="md"
          iconStrokeWidth={1.75}
          active={isCompositionMode}
          onClick={onToggleComposition}
        />

        {/* View-Switcher als integrierte Segmented Control */}
        {onChangeSplitMode && (
          <>
            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700/80 mx-0.5 shrink-0" />

            <div
              role="radiogroup"
              aria-label={t("views.singleWindow", "Ansichtsaufteilung")}
              className="flex items-center p-0.5 bg-slate-200/60 dark:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-700/80 gap-0.5"
            >
              <MiraTooltip
                title={t("views.singleWindow", "Einzelfenster")}
                description={t("tooltip.viewSingle.description")}
                placement="bottom"
                delay={400}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={splitMode === "none"}
                  aria-label={t("views.singleWindow", "Einzelfenster")}
                  onClick={() => onChangeSplitMode("none")}
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 ${
                    splitMode === "none"
                      ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs font-semibold"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-300/40 dark:hover:bg-slate-700/40"
                  }`}
                >
                  <Square className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </MiraTooltip>

              <MiraTooltip
                title={t("views.splitVertical", "Vertikal teilen (Nebeneinander)")}
                description={t("tooltip.viewSplitVertical.description")}
                placement="bottom"
                delay={400}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={splitMode === "vertical"}
                  aria-label={t("views.splitVertical", "Vertikal teilen (Nebeneinander)")}
                  onClick={() => onChangeSplitMode("vertical")}
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 ${
                    splitMode === "vertical"
                      ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs font-semibold"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-300/40 dark:hover:bg-slate-700/40"
                  }`}
                >
                  <Columns2 className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </MiraTooltip>

              <MiraTooltip
                title={t("views.splitHorizontal", "Horizontal teilen (Übereinander)")}
                description={t("tooltip.viewSplitHorizontal.description")}
                placement="bottom"
                delay={400}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={splitMode === "horizontal"}
                  aria-label={t("views.splitHorizontal", "Horizontal teilen (Übereinander)")}
                  onClick={() => onChangeSplitMode("horizontal")}
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 ${
                    splitMode === "horizontal"
                      ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs font-semibold"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-300/40 dark:hover:bg-slate-700/40"
                  }`}
                >
                  <Rows2 className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </MiraTooltip>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
