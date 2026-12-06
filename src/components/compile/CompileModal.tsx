/**
 * CompileModal.tsx
 *
 * Zentraler Dialog zur Formatierung und zum Export des Manuskripts (Normseite,
 * Taschenbuch-Druck via Typst, EPUB 3 E-Book und Clean Markdown).
 *
 * Enthält vollständige Barrierefreiheit (Focus-Trap, Roving Tabindex, ARIA),
 * Schutz vor Datenüberschreibungen, Pfadvalidierung und sichere Fehlerbehandlung.
 */

import React, { useState, useEffect, useMemo, useRef, useId } from "react";
import { useTranslation } from "react-i18next";
import { Project, BinderNode } from "../../types/project";
import { CompileOptions, CompileResult, CompilePreset } from "../../types/compile";
import { projectApi, isTauriRuntime } from "../../api/projectApi";
import { CompilePresetSelector } from "./CompilePresetSelector";
import { CompilePreviewPane } from "./CompilePreviewPane";
import { CompileFolderPicker } from "./CompileFolderPicker";
import {
  getPresetById,
  buildFileBaseName,
  getParentDir,
  joinPath,
  normalizeDir,
  validateExportDir,
  toErrorMessage,
  CompileUiSettings,
  DEFAULT_SCENE_SEPARATOR,
  PREVIEW_CHAPTER_COUNT,
} from "./compilePresets";
import { X, Download, CheckCircle, AlertCircle, FileType, AlertTriangle, Calendar, FileText } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  projectPath?: string;
  nodes?: BinderNode[];
  activeDocBody?: string;
  activeNodeId?: string | null;
  docs?: Record<string, string>;

  // D1: Optionale Existenzprüfung vor Überschreiben
  checkFileExists?: (path: string) => Promise<boolean>;

  // D2: Gespeicherte UI-Einstellungen & Speichern-Callback
  savedSettings?: Partial<CompileUiSettings>;
  onSaveSettings?: (settings: CompileUiSettings) => void;

  // D3: Im Betriebssystem-Dateimanager anzeigen
  onRevealInFolder?: (path: string) => void;
}

const STANDARD_LANGUAGES = ["de", "en", "fr", "es", "it", "nl", "pl", "sv", "da"];

export const CompileModal: React.FC<Props> = ({
  isOpen,
  onClose,
  project,
  projectPath,
  nodes,
  activeDocBody,
  activeNodeId,
  docs,
  checkFileExists,
  savedSettings,
  onSaveSettings,
  onRevealInFolder,
}) => {
  const { t, i18n } = useTranslation();

  // Generierte IDs für Barrierefreiheit
  const modalTitleId = useId();
  const modalSubtitleId = useId();
  const titleFieldId = useId();
  const subtitleFieldId = useId();
  const authorFieldId = useId();
  const languageFieldId = useId();
  const yearFieldId = useId();
  const sceneSeparatorFieldId = useId();
  const appendDateFieldId = useId();
  const filterIncludedFieldId = useId();

  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusedElementRef = useRef<HTMLElement | null>(null);

  // B3: Vorherigen isOpen-Zustand merken (Reset nur beim Übergang false -> true)
  const prevIsOpenRef = useRef(false);

  const [options, setOptions] = useState<CompileOptions>(() => {
    const initialPreset = savedSettings?.preset || "normseite";
    const presetDef = getPresetById(initialPreset);
    return {
      format: presetDef.format,
      preset: initialPreset,
      metadata: {
        title: project?.title || "",
        subtitle: project?.subtitle || "",
        author: project?.author || "",
        language: project?.settings?.defaultLanguage || "de",
        year: new Date().getFullYear().toString(),
      },
      filter_included_only: savedSettings?.filterIncludedOnly ?? true,
      excluded_node_ids: [],
      scene_separator: savedSettings?.sceneSeparator ?? DEFAULT_SCENE_SEPARATOR,
    };
  });

  // B7: Ohne projectPath ist der Default-Pfad leer (kein relatives "export")
  const [exportDir, setExportDir] = useState<string>(() => {
    if (savedSettings?.exportDir !== undefined) return savedSettings.exportDir;
    return projectPath ? normalizeDir(`${projectPath}/export`) : "";
  });

  const [customExtension, setCustomExtension] = useState<string>(() => {
    return savedSettings?.extension || getPresetById("normseite").defaultExtension;
  });

  // D1: Checkbox "Datum an Dateinamen anhängen"
  const [appendDate, setAppendDate] = useState<boolean>(() => {
    return savedSettings?.appendDate ?? false;
  });

  // Beta-Leser-Paket Optionen
  const [isBetaPackage, setIsBetaPackage] = useState(false);
  const [betaReaderName, setBetaReaderName] = useState("");

  const [previewResult, setPreviewResult] = useState<CompileResult | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [compiling, setCompiling] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exportedPath, setExportedPath] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  // B3 & D2: Initialisierung NUR beim Öffnen des Modals (nicht bei Re-Renders mit neuem project-Objekt)
  useEffect(() => {
    const wasOpen = prevIsOpenRef.current;
    prevIsOpenRef.current = isOpen;

    if (isOpen && !wasOpen) {
      const initialPreset = savedSettings?.preset || "normseite";
      const presetDef = getPresetById(initialPreset);
      const initialExtension = savedSettings?.extension || presetDef.defaultExtension;
      const initialExportDir =
        savedSettings?.exportDir !== undefined
          ? savedSettings.exportDir
          : projectPath
          ? normalizeDir(`${projectPath}/export`)
          : "";
      const initialSceneSeparator =
        savedSettings?.sceneSeparator ?? DEFAULT_SCENE_SEPARATOR;
      const initialFilterIncluded =
        savedSettings?.filterIncludedOnly ?? true;
      const initialAppendDate = savedSettings?.appendDate ?? false;

      setOptions({
        format: presetDef.format,
        preset: initialPreset,
        metadata: {
          title: project?.title || "",
          subtitle: project?.subtitle || "",
          author: project?.author || "", // B4: Kein deutsches "Autor" als Fallback!
          language: project?.settings?.defaultLanguage || "de",
          year: new Date().getFullYear().toString(),
        },
        filter_included_only: initialFilterIncluded,
        excluded_node_ids: [],
        scene_separator: initialSceneSeparator,
      });

      setExportDir(initialExportDir);
      setCustomExtension(initialExtension);
      setAppendDate(initialAppendDate);
      setSuccessMsg(null);
      setErrorMsg(null);
      setExportedPath(null);
    }
  }, [isOpen, project, projectPath, savedSettings]);

  // A1: Fokus-Verwaltung beim Öffnen und Schließen
  useEffect(() => {
    if (isOpen) {
      previousFocusedElementRef.current = document.activeElement as HTMLElement | null;
      const timer = setTimeout(() => {
        const firstPresetRadio = modalRef.current?.querySelector<HTMLElement>(
          'button[role="radio"][aria-checked="true"], button[role="radio"]'
        );
        if (firstPresetRadio) {
          firstPresetRadio.focus();
        } else {
          modalRef.current?.focus();
        }
      }, 50);
      return () => clearTimeout(timer);
    } else {
      previousFocusedElementRef.current?.focus();
    }
  }, [isOpen]);

  // C2: Preset bestimmt Format automatisch
  const handlePresetChange = (preset: CompilePreset) => {
    const def = getPresetById(preset);
    setCustomExtension(def.defaultExtension);
    setOptions((p) => ({ ...p, preset, format: def.format }));
  };

  const mergedDocs = useMemo(() => {
    const base: Record<string, string> = { ...(docs || {}) };
    if (activeNodeId && activeDocBody !== undefined) {
      base[activeNodeId] = activeDocBody;
    }
    return base;
  }, [docs, activeNodeId, activeDocBody]);

  // Asynchrone Vorschau mit Request-Tracking und D4-Fehlerbehandlung
  useEffect(() => {
    if (!isOpen) return;

    let isCurrent = true;
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setPreviewError(null);

    const timer = setTimeout(async () => {
      try {
        const res = await projectApi.previewCompile(
          projectPath || "",
          options,
          PREVIEW_CHAPTER_COUNT,
          nodes,
          mergedDocs
        );
        if (isCurrent && reqId === requestIdRef.current) {
          setPreviewResult(res);
        }
      } catch (err: unknown) {
        if (isCurrent && reqId === requestIdRef.current) {
          // D4: Verständliche Fehlermeldungen für Vorschau
          const msg = toErrorMessage(
            err,
            t,
            "compile.previewError",
            "Fehler bei der Vorschau-Erstellung"
          );
          setPreviewError(msg);
        }
      } finally {
        if (isCurrent && reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }, 200);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [isOpen, options, projectPath, nodes, mergedDocs, t]);

  // Berechnungen für Dateinamen und Pfade
  const currentDef = getPresetById(options.preset);
  const activeExtension = isBetaPackage
    ? "zip"
    : currentDef.allowedExtensions.includes(customExtension)
    ? customExtension
    : currentDef.defaultExtension;

  // C4 & D1: Dateiname mit Datumssuffix und UTF-8-Bereinigung
  const outputBaseName = useMemo(() => {
    return buildFileBaseName(options.metadata.title, { appendDate });
  }, [options.metadata.title, appendDate]);

  // C1: Zielpfad wird zentral berechnet
  const outputPath = useMemo(() => {
    return joinPath(exportDir, `${outputBaseName}.${activeExtension}`);
  }, [exportDir, outputBaseName, activeExtension]);

  // Der Zielordner ist ein optionaler Startordner für den nativen Dateidialog.
  const dirValidationError = useMemo(() => {
    return exportDir.trim() ? validateExportDir(exportDir) : null;
  }, [exportDir]);

  // B4: Validierung von Titel, Sprache und Autor
  const isTitleEmpty = !options.metadata.title.trim();
  const isAuthorEmpty = !options.metadata.author.trim();
  const requiresLanguage = Boolean(currentDef.requiresLanguage || options.format === "epub3");
  const isLanguageEmpty = requiresLanguage && !options.metadata.language.trim();

  // Blockier-Grund für den Export
  const blockingReason = useMemo(() => {
    if (isTitleEmpty) {
      return t("compile.titleRequired", "Buchtitel ist erforderlich.");
    }
    if (isLanguageEmpty) {
      return t("compile.languageRequired", "Sprache ist für E-Books (EPUB) erforderlich.");
    }
    return null;
  }, [isTitleEmpty, isLanguageEmpty, t]);

  const canExport = !blockingReason && !compiling;

  // D5: Sprachen-Liste mit DisplayNames
  const availableLanguages = useMemo(() => {
    const current = options.metadata.language?.trim();
    if (current && !STANDARD_LANGUAGES.includes(current)) {
      return [...STANDARD_LANGUAGES, current];
    }
    return STANDARD_LANGUAGES;
  }, [options.metadata.language]);

  const getLanguageLabel = (code: string) => {
    try {
      const dn = new Intl.DisplayNames([i18n.language || "de"], { type: "language" });
      const name = dn.of(code);
      return name ? `${name} (${code})` : code;
    } catch {
      return code;
    }
  };

  // A1: Focus-Trap und Tastatur-Handling
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      if (!compiling) {
        e.preventDefault();
        onClose();
      }
      return;
    }

    if (e.key === "Tab") {
      if (!modalRef.current) return;
      const focusable = modalRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      const visible = Array.from(focusable).filter(
        (el) => el.offsetParent !== null && getComputedStyle(el).display !== "none"
      );
      if (visible.length === 0) return;

      const first = visible[0];
      const last = visible[visible.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first || document.activeElement === modalRef.current) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  };

  const handleExport = async () => {
    if (!canExport) return;

    const fileNameWithExt = `${outputBaseName}.${activeExtension}`;
    const nativeEnvironment = isTauriRuntime();
    let finalPath = outputPath;

    setSuccessMsg(null);
    setErrorMsg(null);
    setExportedPath(null);

    if (nativeEnvironment) {
      setCompiling(true);
      try {
        const picked = await projectApi.pickExportFile(
          t("compile.saveDialogTitle", "Manuskript exportieren"),
          fileNameWithExt,
          exportDir.trim() && !dirValidationError ? exportDir : undefined,
          activeExtension
        );

        // Abbruch: Es wird keine Datei angelegt und keine Kompilierung gestartet.
        if (!picked) {
          setCompiling(false);
          return;
        }

        if (validateExportDir(picked)) {
          setErrorMsg(
            t(
              "compile.exportDirRelative",
              "Der Pfad muss absolut sein (z. B. /home/... oder C:\\...)."
            )
          );
          setCompiling(false);
          return;
        }

        finalPath = picked;
      } catch (err: unknown) {
        setErrorMsg(
          toErrorMessage(err, t, "compile.exportError", "Fehler beim Exportieren")
        );
        setCompiling(false);
        return;
      }
    } else {
      // Browser-Fallback: Es gibt keinen nativen Dateidialog, der Download
      // übernimmt der Browser. Eine vorherige Pfadvalidierung ist hier nicht möglich.
      if (checkFileExists) {
        try {
          const exists = await checkFileExists(outputPath);
          if (exists) {
            const confirmed = window.confirm(
              t(
                "compile.confirmOverwrite",
                "„{{file}}“ existiert bereits in diesem Ordner. Überschreiben?",
                { file: fileNameWithExt }
              )
            );
            if (!confirmed) return;
          }
        } catch {
          // Falls checkFileExists fehlschlägt, Export dennoch fortsetzen
        }
      }
      setCompiling(true);
    }

    // B4: Getrimmte Metadaten für den Export
    const sanitizedOptions: CompileOptions = {
      ...options,
      metadata: {
        ...options.metadata,
        title: options.metadata.title.trim(),
        subtitle: options.metadata.subtitle?.trim() || undefined,
        author: options.metadata.author.trim(),
        language: options.metadata.language.trim(),
        year: options.metadata.year?.trim() || undefined,
      },
      scene_separator: options.scene_separator,
    };

    try {
      if (isBetaPackage) {
        const betaRes = await projectApi.exportBetaPackage(
          projectPath || "",
          sanitizedOptions,
          finalPath,
          betaReaderName.trim() || undefined
        );
        setExportedPath(finalPath);
        setSuccessMsg(
          t(
            "compile.betaExportSuccess",
            "Beta-Leser-Paket erfolgreich erstellt: {{chapters}} Kapitel ({{path}})",
            { chapters: betaRes.chapters, path: finalPath }
          )
        );
      } else {
        await projectApi.compileProject(
          projectPath || "",
          sanitizedOptions,
          finalPath,
          nodes,
          mergedDocs
        );

        setExportedPath(finalPath);
        setSuccessMsg(
          t("compile.exportSuccess", "Erfolgreich exportiert nach {{path}}", {
            path: finalPath,
          })
        );
      }

      const savedDir = nativeEnvironment
        ? getParentDir(finalPath) || exportDir
        : exportDir;
      if (nativeEnvironment && savedDir !== exportDir) {
        setExportDir(savedDir);
      }

      // D2: Einstellungen NUR bei erfolgreichem Export sichern
      if (onSaveSettings) {
        onSaveSettings({
          preset: options.preset,
          extension: activeExtension,
          exportDir: savedDir,
          sceneSeparator: options.scene_separator,
          filterIncludedOnly: options.filter_included_only,
          appendDate,
        });
      }
    } catch (err: unknown) {
      // D4: Verständliche Fehlermeldungen beim Export
      const msg = toErrorMessage(err, t, "compile.exportError", "Fehler beim Exportieren");
      setErrorMsg(msg);
    } finally {
      setCompiling(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onKeyDown={handleKeyDown}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={modalTitleId}
        aria-describedby={modalSubtitleId}
        tabIndex={-1}
        className="bg-card text-card-foreground border border-border shadow-2xl rounded-xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden focus:outline-none"
      >
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between bg-muted/40">
          <div>
            <h2 id={modalTitleId} className="text-base font-semibold">
              {t("compile.modalTitle", "Projekt kompilieren & exportieren")}
            </h2>
            <p id={modalSubtitleId} className="text-xs text-muted-foreground">
              {t(
                "compile.modalSubtitle",
                "Formatiere und exportiere dein Manuskript für Verlag, Druck oder E-Book"
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={compiling}
            aria-label={t("common.close", "Schließen")}
            className="p-1 rounded-md text-muted-foreground hover:bg-muted cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Inhalt */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Options Column */}
          <div className="md:col-span-6 p-5 overflow-y-auto space-y-4 border-r border-border">
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
                {t("compile.formatAndPreset", "Ausgabeformat & Preset")}
              </label>
              <CompilePresetSelector
                preset={options.preset}
                onChange={handlePresetChange}
              />
            </div>

            {/* A1: Typst-Format-Unterscheidung als barrierefreies fieldset */}
            {options.preset === "paperback_kdp" && (
              <fieldset className="p-2.5 bg-muted/30 border border-border/60 rounded-lg space-y-1.5">
                <legend className="flex items-center space-x-1.5 text-xs font-semibold text-foreground px-1">
                  <FileType className="w-3.5 h-3.5 text-primary" />
                  <span>{t("compile.outputFileFormat", "Dateiausgabe-Typ")}</span>
                </legend>
                <div className="flex items-center space-x-4 text-xs pt-0.5">
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="typst_format"
                      value="pdf"
                      checked={activeExtension === "pdf"}
                      onChange={() => setCustomExtension("pdf")}
                      className="text-primary focus:ring-primary"
                    />
                    <span>{t("compile.formatPdf", "PDF-Druckausgabe (.pdf)")}</span>
                  </label>
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="typst_format"
                      value="typ"
                      checked={activeExtension === "typ"}
                      onChange={() => setCustomExtension("typ")}
                      className="text-primary focus:ring-primary"
                    />
                    <span>{t("compile.formatTypst", "Typst-Quelltext (.typ)")}</span>
                  </label>
                </div>
              </fieldset>
            )}

            {/* RTF Format Info */}
            {options.preset === "rtf_manuscript" && (
              <div className="p-2.5 bg-muted/30 border border-border/60 rounded-lg flex items-start space-x-2 text-xs text-muted-foreground">
                <FileText className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-foreground block mb-0.5">
                    {t("compile.rtfFormatNoticeTitle", "RTF-Normseitenformat")}
                  </span>
                  <span>
                    {t(
                      "compile.rtfFormatNoticeDesc",
                      "Exportiert im universellen Rich Text Format (.rtf) mit Standard-Absatzeinzügen, Blocksatz und Seitennummerierung. Kompatibel mit Microsoft Word, LibreOffice, Papyrus Autor und Scrivener."
                    )}
                  </span>
                </div>
              </div>
            )}

            {/* D5: Vollständige Metadaten */}
            <div className="space-y-3 pt-2 border-t border-border/60">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                {t("compile.metadata", "Metadaten")}
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={titleFieldId}
                    className="text-[11px] text-muted-foreground block"
                  >
                    {t("compile.bookTitle", "Buchtitel")} *
                  </label>
                  <input
                    id={titleFieldId}
                    type="text"
                    required
                    aria-required="true"
                    aria-invalid={isTitleEmpty}
                    value={options.metadata.title}
                    onChange={(e) =>
                      setOptions((p) => ({
                        ...p,
                        metadata: { ...p.metadata, title: e.target.value },
                      }))
                    }
                    className={`w-full mt-1 px-2.5 py-1.5 text-xs bg-muted/40 border rounded-md focus:ring-1 focus:ring-primary text-foreground ${
                      isTitleEmpty ? "border-destructive ring-1 ring-destructive/40" : "border-border"
                    }`}
                  />
                </div>
                <div>
                  <label
                    htmlFor={subtitleFieldId}
                    className="text-[11px] text-muted-foreground block"
                  >
                    {t("compile.subtitle", "Untertitel")}
                  </label>
                  <input
                    id={subtitleFieldId}
                    type="text"
                    value={options.metadata.subtitle || ""}
                    onChange={(e) =>
                      setOptions((p) => ({
                        ...p,
                        metadata: { ...p.metadata, subtitle: e.target.value },
                      }))
                    }
                    className="w-full mt-1 px-2.5 py-1.5 text-xs bg-muted/40 border border-border rounded-md focus:ring-1 focus:ring-primary text-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label
                    htmlFor={authorFieldId}
                    className="text-[11px] text-muted-foreground block"
                  >
                    {t("compile.author", "Autor:in")}
                  </label>
                  <input
                    id={authorFieldId}
                    type="text"
                    value={options.metadata.author}
                    onChange={(e) =>
                      setOptions((p) => ({
                        ...p,
                        metadata: { ...p.metadata, author: e.target.value },
                      }))
                    }
                    placeholder={t("compile.authorPlaceholder", "z. B. Max Mustermann")}
                    className="w-full mt-1 px-2.5 py-1.5 text-xs bg-muted/40 border border-border rounded-md focus:ring-1 focus:ring-primary text-foreground"
                  />
                </div>

                <div className="col-span-1">
                  <label
                    htmlFor={languageFieldId}
                    className="text-[11px] text-muted-foreground block"
                  >
                    {t("compile.language", "Sprache")} {requiresLanguage && "*"}
                  </label>
                  <select
                    id={languageFieldId}
                    required={requiresLanguage}
                    aria-required={requiresLanguage}
                    aria-invalid={isLanguageEmpty}
                    value={options.metadata.language}
                    onChange={(e) =>
                      setOptions((p) => ({
                        ...p,
                        metadata: { ...p.metadata, language: e.target.value },
                      }))
                    }
                    className={`w-full mt-1 px-2.5 py-1.5 text-xs bg-muted/40 border rounded-md focus:ring-1 focus:ring-primary text-foreground ${
                      isLanguageEmpty ? "border-destructive ring-1 ring-destructive/40" : "border-border"
                    }`}
                  >
                    {availableLanguages.map((code) => (
                      <option key={code} value={code}>
                        {getLanguageLabel(code)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-1">
                  <label
                    htmlFor={yearFieldId}
                    className="text-[11px] text-muted-foreground block"
                  >
                    {t("compile.year", "Jahr")}
                  </label>
                  <input
                    id={yearFieldId}
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={options.metadata.year || ""}
                    onChange={(e) =>
                      setOptions((p) => ({
                        ...p,
                        metadata: { ...p.metadata, year: e.target.value },
                      }))
                    }
                    placeholder={new Date().getFullYear().toString()}
                    className="w-full mt-1 px-2.5 py-1.5 text-xs bg-muted/40 border border-border rounded-md focus:ring-1 focus:ring-primary text-foreground text-center"
                  />
                </div>
              </div>

              {/* B4: Nicht-blockierende Autoren-Warnung */}
              {isAuthorEmpty && (
                <div className="p-2 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-md text-[11px] flex items-center space-x-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {t(
                      "compile.authorMissingWarning",
                      "Ohne Autor:in bleibt das Feld in den Metadaten leer."
                    )}
                  </span>
                </div>
              )}
            </div>

            {/* Layout & Sektionen */}
            <div className="space-y-2.5 pt-2 border-t border-border/60">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                {t("compile.layoutAndSections", "Layout & Sektionen")}
              </label>
              <div className="flex items-center space-x-3">
                <label
                  htmlFor={sceneSeparatorFieldId}
                  className="text-xs text-muted-foreground"
                >
                  {t("compile.sceneSeparator", "Szenentrenner")}:
                </label>
                <input
                  id={sceneSeparatorFieldId}
                  type="text"
                  value={options.scene_separator}
                  onChange={(e) =>
                    setOptions((p) => ({ ...p, scene_separator: e.target.value }))
                  }
                  className="w-24 px-2 py-1 text-xs font-mono text-center bg-muted/40 border border-border rounded-md text-foreground"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={filterIncludedFieldId}
                  className="flex items-center space-x-2 text-xs cursor-pointer"
                >
                  <input
                    id={filterIncludedFieldId}
                    type="checkbox"
                    checked={options.filter_included_only}
                    onChange={(e) =>
                      setOptions((p) => ({
                        ...p,
                        filter_included_only: e.target.checked,
                      }))
                    }
                    className="rounded border-border text-primary focus:ring-primary"
                  />
                  <span>
                    {t(
                      "compile.onlyIncludedInCompile",
                      "Nur Binder-Dokumente mit gesetztem „In Compile“-Häkchen"
                    )}
                  </span>
                </label>

                {/* D1: Checkbox "Datum an Dateinamen anhängen" */}
                <label
                  htmlFor={appendDateFieldId}
                  className="flex items-center space-x-2 text-xs cursor-pointer"
                >
                  <input
                    id={appendDateFieldId}
                    type="checkbox"
                    checked={appendDate}
                    onChange={(e) => setAppendDate(e.target.checked)}
                    className="rounded border-border text-primary focus:ring-primary"
                  />
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-3 h-3 text-muted-foreground" />
                    <span>{t("compile.appendDate", "Datum an Dateinamen anhängen")}</span>
                  </div>
                </label>

                {/* Stufe 3: Beta-Leser-Paket erstellen */}
                <div className="p-3 bg-muted/40 border border-border/80 rounded-lg space-y-2 mt-2">
                  <label className="flex items-center space-x-2 text-xs cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={isBetaPackage}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setIsBetaPackage(checked);
                        if (checked && options.preset !== "ebook_epub" && options.preset !== "normseite") {
                          handlePresetChange("ebook_epub");
                        }
                      }}
                      className="rounded border-border text-primary focus:ring-primary"
                    />
                    <span>{t("compile.betaPackage", "Beta-Leser-Paket erstellen (.zip)")}</span>
                  </label>
                  {isBetaPackage && (
                    <div className="pt-1.5 space-y-1.5 animate-in fade-in duration-150">
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {t(
                          "compile.betaPackageDesc",
                          "Erzeugt ein ZIP-Paket mit dem Manuskript (EPUB/DOCX), LIESMICH.txt, feedback.md und Manifest."
                        )}
                      </p>
                      <div>
                        <label className="text-[11px] text-muted-foreground block">
                          {t("compile.betaReaderName", "Name des Beta-Lesers (optional)")}
                        </label>
                        <input
                          type="text"
                          value={betaReaderName}
                          onChange={(e) => setBetaReaderName(e.target.value)}
                          placeholder="z. B. Erika Musterleserin"
                          className="w-full mt-0.5 px-2.5 py-1 text-xs bg-background border border-border rounded-md text-foreground"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Folder Picker */}
            <CompileFolderPicker
              exportDir={exportDir}
              onChangeExportDir={setExportDir}
              outputPath={outputPath}
              extension={activeExtension}
              projectPath={projectPath}
              validationError={dirValidationError}
            />

            {/* A1: Barrierefreier Erfolgs- und Fehlerbereich */}
            <div aria-live="polite" className="space-y-2">
              {successMsg && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-md text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                  {/* D3: "Im Ordner zeigen" Button */}
                  {onRevealInFolder && exportedPath && (
                    <button
                      type="button"
                      onClick={() => onRevealInFolder(exportedPath)}
                      className="px-2.5 py-1 text-[11px] font-medium rounded border border-emerald-500/30 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 transition-colors cursor-pointer shrink-0"
                    >
                      {t("compile.revealInFolder", "Im Ordner zeigen")}
                    </button>
                  )}
                </div>
              )}
              {errorMsg && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-md text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>
          </div>

          {/* Preview Column */}
          <div className="md:col-span-6 h-full overflow-hidden">
            <CompilePreviewPane
              result={previewResult}
              loading={loading}
              preset={options.preset}
              error={previewError}
              chapterCount={PREVIEW_CHAPTER_COUNT}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-border bg-muted/40 flex items-center justify-between">
          {/* V4: Linker Bereich: Blockiergrund in Rot oder Zieldateiname */}
          <div className="text-xs truncate max-w-md">
            {blockingReason ? (
              <span className="text-destructive font-medium flex items-center space-x-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 inline mr-1" />
                <span>{blockingReason}</span>
              </span>
            ) : (
              <span className="font-mono text-muted-foreground truncate select-all">
                {outputBaseName}.{activeExtension}
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={compiling}
              className="px-3 py-1.5 text-xs rounded-md border border-border hover:bg-muted cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t("project.cancel", "Abbrechen")}
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={!canExport}
              title={blockingReason || (compiling ? t("compile.exporting", "Exportiere...") : undefined)}
              className="px-4 py-1.5 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 flex items-center space-x-1.5 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {compiling
                  ? t("compile.exporting", "Exportiere...")
                  : t("compile.exportNow", "Jetzt exportieren")}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
