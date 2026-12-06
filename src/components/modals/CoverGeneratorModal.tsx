import React, { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { X, Printer, BookMarked, AlertTriangle, CheckCircle2, Download } from "lucide-react";
import { Project } from "../../types/project";
import { PaperType, PAPER_SPECIFICATIONS, calculateCoverDimensions } from "../../utils/spineCalculator";
import { sanitizeHtml } from "../../utils/sanitizeHtml";

interface CoverGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project | null;
  initialPageCount?: number;
}

interface BookFormat {
  id: string;
  name: string;
  widthMm: number;
  heightMm: number;
}

const STANDARD_BOOK_FORMATS: BookFormat[] = [
  { id: "5x8", name: "5 × 8 Zoll (127 × 203,2 mm)", widthMm: 127, heightMm: 203.2 },
  { id: "5.25x8", name: "5,25 × 8 Zoll (133,4 × 203,2 mm)", widthMm: 133.4, heightMm: 203.2 },
  { id: "5.5x8.5", name: "5,5 × 8,5 Zoll (139,7 × 215,9 mm)", widthMm: 139.7, heightMm: 215.9 },
  { id: "6x9", name: "6 × 9 Zoll (152,4 × 228,6 mm)", widthMm: 152.4, heightMm: 228.6 },
  { id: "de_tb", name: "Deutsches Taschenbuch (125 × 190 mm)", widthMm: 125, heightMm: 190 },
  { id: "de_gross", name: "Deutsches Großformat (135 × 215 mm)", widthMm: 135, heightMm: 215 },
  { id: "a5", name: "DIN A5 (148 × 210 mm)", widthMm: 148, heightMm: 210 },
  { id: "custom", name: "Benutzerdefiniert", widthMm: 127, heightMm: 203.2 },
];

export const CoverGeneratorModal: React.FC<CoverGeneratorModalProps> = ({
  isOpen,
  onClose,
  project,
  initialPageCount = 240,
}) => {
  const { t } = useTranslation();
  const [paperType, setPaperType] = useState<PaperType>("cream_kdp");
  const [pageCount, setPageCount] = useState<number>(initialPageCount);
  const [selectedFormatId, setSelectedFormatId] = useState<string>("5x8");
  const [trimWidthMm, setTrimWidthMm] = useState<number>(127);
  const [trimHeightMm, setTrimHeightMm] = useState<number>(203.2);
  const [bleedMm, setBleedMm] = useState<number>(3.175); // KDP 1/8 inch = 3.175mm standard

  const [title, setTitle] = useState(project?.title || "Mein Buchtitel");
  const [author, setAuthor] = useState(project?.author || "Autorname");
  const [blurb, setBlurb] = useState(
    "Ein fesselnder Roman über Mut, Schicksal und die Macht der Hoffnung. Beschreibe hier den Klappentext deiner Geschichte."
  );
  const [isbn, setIsbn] = useState("978-3-16-148410-0");
  const [themeColor, setThemeColor] = useState("#1e293b");

  const handleFormatChange = (formatId: string) => {
    setSelectedFormatId(formatId);
    const found = STANDARD_BOOK_FORMATS.find((f) => f.id === formatId);
    if (found && formatId !== "custom") {
      setTrimWidthMm(found.widthMm);
      setTrimHeightMm(found.heightMm);
    }
  };

  const dimensions = useMemo(() => {
    return calculateCoverDimensions(trimWidthMm, trimHeightMm, pageCount, paperType, bleedMm);
  }, [trimWidthMm, trimHeightMm, pageCount, paperType, bleedMm]);

  if (!isOpen) return null;

  // XSS-Safe HTML generator for print & PDF
  const buildSanitizedPrintHtml = (isPdfDownload = false) => {
    const safeTitle = sanitizeHtml(title);
    const safeAuthor = sanitizeHtml(author);
    const safeBlurb = sanitizeHtml(blurb);
    const safeIsbn = sanitizeHtml(isbn);
    const safeColor = /^#[0-9a-fA-F]{6}$/.test(themeColor) ? themeColor : "#1e293b";

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Cover: ${safeTitle}</title>
  <style>
    @page {
      size: ${dimensions.totalWidthMm}mm ${dimensions.totalHeightMm}mm;
      margin: 0;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: ${safeColor};
      color: #ffffff;
      font-family: Georgia, Cambria, serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .cover-wrap {
      display: flex;
      width: ${dimensions.totalWidthMm}mm;
      height: ${dimensions.totalHeightMm}mm;
      position: relative;
    }
    .back-cover {
      width: ${trimWidthMm + bleedMm}mm;
      padding: ${bleedMm + 15}mm ${bleedMm + 15}mm ${bleedMm + 15}mm ${bleedMm + 15}mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .spine {
      width: ${dimensions.spineWidthMm}mm;
      display: flex;
      align-items: center;
      justify-content: center;
      writing-mode: vertical-rl;
      text-orientation: mixed;
      font-size: 10pt;
      font-weight: bold;
      letter-spacing: 0.15em;
      border-left: 1px dashed rgba(255,255,255,0.15);
      border-right: 1px dashed rgba(255,255,255,0.15);
    }
    .front-cover {
      width: ${trimWidthMm + bleedMm}mm;
      padding: ${bleedMm + 20}mm ${bleedMm + 15}mm ${bleedMm + 20}mm ${bleedMm + 15}mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      text-align: center;
    }
    h1 { font-size: 24pt; margin: 0 0 10px 0; font-weight: bold; line-height: 1.2; }
    h3 { font-size: 14pt; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.1em; opacity: 0.8; }
    p { font-size: 10.5pt; line-height: 1.6; margin: 0 0 12px 0; opacity: 0.95; }
    .author-name { font-size: 13pt; text-transform: uppercase; letter-spacing: 0.2em; opacity: 0.85; }
    .isbn { font-family: monospace; font-size: 9pt; opacity: 0.75; }
    .divider { width: 30mm; height: 1.5mm; background: #fbbf24; margin: 15px auto; }
  </style>
</head>
<body>
  <div class="cover-wrap">
    <div class="back-cover">
      <div>
        <h3>${t("cover.blurbTitle", "Klappentext")}</h3>
        <p>${safeBlurb}</p>
      </div>
      <div class="isbn">ISBN ${safeIsbn}</div>
    </div>
    <div class="spine">
      ${dimensions.allowSpineText ? `${safeTitle} · ${safeAuthor}` : ""}
    </div>
    <div class="front-cover">
      <div class="author-name">${safeAuthor}</div>
      <div>
        <h1>${safeTitle}</h1>
        <div class="divider"></div>
        <p style="font-style: italic; opacity: 0.8;">${t("cover.novelBadge", "Roman")}</p>
      </div>
      <div style="font-size: 9pt; opacity: 0.5;">MiraNovel</div>
    </div>
  </div>
  ${!isPdfDownload ? "<script>window.onload = () => window.print();</script>" : ""}
</body>
</html>`;
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(buildSanitizedPrintHtml(false));
    printWindow.document.close();
  };

  const handleExportPdf = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(buildSanitizedPrintHtml(true));
    printWindow.document.close();
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 250);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 flex items-center justify-center">
              <BookMarked className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2">
                <span>{t("cover.title", "Cover-Studio & Buchrückenrechner")}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                  KDP & KDY
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                {t("cover.subtitle", "Exakte Berechnung der Buchrückenbreite nach Druckerei-Vorgaben")}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-xs">
          {/* Format & Papier-Konfiguration */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t("cover.bookFormat", "Buchformat:")}
              </label>
              <select
                value={selectedFormatId}
                onChange={(e) => handleFormatChange(e.target.value)}
                className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100"
              >
                {STANDARD_BOOK_FORMATS.map((fmt) => (
                  <option key={fmt.id} value={fmt.id}>{fmt.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t("cover.pageCount", "Seitenzahl (24–828):")}
              </label>
              <input
                type="number"
                min="24"
                max="828"
                value={pageCount}
                onChange={(e) => setPageCount(Math.max(24, Math.min(828, parseInt(e.target.value) || 24)))}
                className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs text-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t("cover.paperType", "Papiersorte:")}
              </label>
              <select
                value={paperType}
                onChange={(e) => setPaperType(e.target.value as PaperType)}
                className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100"
              >
                {Object.values(PAPER_SPECIFICATIONS).map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t("cover.bleed", "Beschnitt (Bleed):")}
              </label>
              <select
                value={bleedMm}
                onChange={(e) => setBleedMm(parseFloat(e.target.value))}
                className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 font-mono"
              >
                <option value={3.175}>3,175 mm (1/8 Zoll KDP)</option>
                <option value={3.0}>3,0 mm (EU-Standard)</option>
                <option value={3.5}>3,5 mm (Hardcover)</option>
                <option value={0}>0 mm (Ohne Beschnitt)</option>
              </select>
            </div>
          </div>

          {/* Benutzerdefinierte Maße (falls gewählt) */}
          {selectedFormatId === "custom" && (
            <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t("cover.trimWidth", "Beschnittbreite (mm):")}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="100"
                  max="300"
                  value={trimWidthMm}
                  onChange={(e) => setTrimWidthMm(parseFloat(e.target.value) || 127)}
                  className="w-full px-2 py-1 rounded border text-xs bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t("cover.trimHeight", "Beschnitthöhe (mm):")}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="140"
                  max="400"
                  value={trimHeightMm}
                  onChange={(e) => setTrimHeightMm(parseFloat(e.target.value) || 203.2)}
                  className="w-full px-2 py-1 rounded border text-xs bg-white dark:bg-slate-900 font-mono"
                />
              </div>
            </div>
          )}

          {/* Titel, Autor, Farbe & ISBN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t("cover.titleAndAuthor", "Buchtitel & Autor:")}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("cover.titlePlaceholder", "Titel")}
                  className="w-1/2 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder={t("cover.authorPlaceholder", "Autor")}
                  className="w-1/2 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t("cover.colorAndIsbn", "Cover-Farbe & ISBN:")}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="w-8 h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer shrink-0"
                  title={t("cover.colorPicker", "Umschlagfarbe auswählen")}
                />
                <input
                  type="text"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="ISBN (z.B. 978-3-16-148410-0)"
                  className="flex-1 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-900 font-mono text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              {t("cover.blurbLabel", "Klappentext:")}
            </label>
            <textarea
              value={blurb}
              onChange={(e) => setBlurb(e.target.value)}
              rows={2}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100"
            />
          </div>

          {/* Kennzahlen & Richtlinien */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="text-slate-400 text-[10px] uppercase font-mono block">
                {t("cover.spineWidth", "Buchrückenbreite")}
              </span>
              <span className="text-lg font-bold font-mono text-indigo-600 dark:text-indigo-400">
                {dimensions.spineWidthMm} mm
              </span>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="text-slate-400 text-[10px] uppercase font-mono block">
                {t("cover.totalCover", "Gesamt-Umschlag (inkl. Beschnitt)")}
              </span>
              <span className="text-lg font-bold font-mono">
                {dimensions.totalWidthMm} × {dimensions.totalHeightMm} mm
              </span>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2">
              {dimensions.allowSpineText ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    {t("cover.spineTextAllowed", "Rückentext zulässig (≥ 79 S.)")}
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
                  <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                    {t("cover.spineTextTooNarrow", "Rücken zu schmal (< 79 S.)")}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Visuelle Umschlag-Vorschau */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                {t("cover.livePreview", "Live Umschlag-Vorschau")}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-medium text-xs shadow-xs transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t("cover.exportPdf", "Cover-PDF exportieren")}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs shadow-xs transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t("cover.printDirect", "Drucken")}</span>
                </button>
              </div>
            </div>

            <div
              className="w-full h-52 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-2 flex text-white font-serif overflow-hidden shadow-inner"
              style={{ backgroundColor: themeColor }}
            >
              <div className="flex-1 p-3 border-r border-dashed border-white/20 flex flex-col justify-between">
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-white/60 mb-1">
                    {t("cover.blurbTitle", "Klappentext")}
                  </div>
                  <p className="text-[10px] line-clamp-4 leading-relaxed text-white/90">{blurb}</p>
                </div>
                <div className="text-[8px] font-mono text-white/60">ISBN {isbn}</div>
              </div>

              <div
                className="flex items-center justify-center border-r border-dashed border-white/20 bg-black/20"
                style={{ width: `${Math.max(28, dimensions.spineWidthMm * 3)}px` }}
              >
                {dimensions.allowSpineText ? (
                  <span className="text-[9px] font-bold tracking-widest whitespace-nowrap [writing-mode:vertical-rl] rotate-180">
                    {title} · {author}
                  </span>
                ) : (
                  <span className="text-[8px] text-white/30 [writing-mode:vertical-rl]">[kein Text]</span>
                )}
              </div>

              <div className="flex-1 p-4 flex flex-col justify-between text-center">
                <div className="text-[10px] uppercase tracking-widest text-white/80">{author}</div>
                <div>
                  <h3 className="text-base font-bold leading-tight drop-shadow-xs">{title}</h3>
                  <div className="w-6 h-0.5 bg-amber-400 mx-auto mt-1.5" />
                </div>
                <div className="text-[9px] text-white/60">{t("cover.novelBadge", "Roman")}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
