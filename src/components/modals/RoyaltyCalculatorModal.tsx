import React, { useState, useMemo, useEffect } from "react";
import { X, Calculator, Coins, AlertTriangle, BarChart3, HelpCircle, Sliders, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  InkType,
  calculateKdpRoyalty,
  calculateKdyRoyalty,
  calculateRoyaltyProjections,
  calculateCustomRoyalty,
  KDP_MIN_PAGES,
  KDP_MAX_PAGES,
  KDP_MAX_PRICE,
  KDY_MIN_PRICE,
  KDY_MAX_PRICE,
} from "../../utils/royaltyCalculator";

interface RoyaltyCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPageCount?: number;
}

export const RoyaltyCalculatorModal: React.FC<RoyaltyCalculatorModalProps> = ({
  isOpen,
  onClose,
  initialPageCount = 240,
}) => {
  const { t } = useTranslation();

  const [pageCount, setPageCount] = useState<number>(initialPageCount);
  const [currency, setCurrency] = useState<"EUR" | "USD">("EUR");
  const [inkType, setInkType] = useState<InkType>("black_white");
  const [kdpListPrice, setKdpListPrice] = useState<number>(9.99);
  const [kdyListPrice, setKdyListPrice] = useState<number>(140);

  // Model settings
  const [kdpDistributionModel, setKdpDistributionModel] = useState<"standard" | "expanded">("standard");
  const [showCustomPod, setShowCustomPod] = useState<boolean>(false);
  const [customFixedFee, setCustomFixedFee] = useState<number>(1.20);
  const [customPerPageFee, setCustomPerPageFee] = useState<number>(0.015);
  const [customRoyaltyPercent, setCustomRoyaltyPercent] = useState<number>(60);
  const [showFormulaDetails, setShowFormulaDetails] = useState<boolean>(true);

  // Handle ESC key to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Validations
  const safePages = Math.max(KDP_MIN_PAGES, Math.min(KDP_MAX_PAGES, pageCount || KDP_MIN_PAGES));
  const isPageCountOutOfRange = pageCount < KDP_MIN_PAGES || pageCount > KDP_MAX_PAGES;

  const kdp = useMemo(
    () => calculateKdpRoyalty(kdpListPrice, safePages, currency, inkType),
    [kdpListPrice, safePages, currency, inkType]
  );

  const activeKdpMinPrice = kdpDistributionModel === "standard" ? kdp.minListPrice : kdp.minListPriceExpanded;
  const activeKdpRoyalty = kdpDistributionModel === "standard" ? kdp.royaltyPerBook : kdp.expandedRoyaltyPerBook;
  const activeKdpMargin = kdpListPrice > 0 ? Number(((activeKdpRoyalty / kdpListPrice) * 100).toFixed(1)) : 0;

  const isKdpPriceTooLow = kdpListPrice < activeKdpMinPrice;
  const isKdpPriceTooHigh = kdpListPrice > KDP_MAX_PRICE;

  const kdy = useMemo(() => calculateKdyRoyalty(kdyListPrice), [kdyListPrice]);
  const isKdyPriceTooLow = kdyListPrice < KDY_MIN_PRICE;
  const isKdyPriceTooHigh = kdyListPrice > KDY_MAX_PRICE;

  const customPod = useMemo(() => {
    return calculateCustomRoyalty(
      kdpListPrice,
      safePages,
      {
        fixedBase: customFixedFee,
        perPage: customPerPageFee,
        royaltyRatePercent: customRoyaltyPercent,
      },
      currency === "EUR" ? "€" : "$"
    );
  }, [kdpListPrice, safePages, customFixedFee, customPerPageFee, customRoyaltyPercent, currency]);

  const projections = useMemo(
    () => calculateRoyaltyProjections(activeKdpRoyalty, kdy.royaltyPerBook),
    [activeKdpRoyalty, kdy.royaltyPerBook]
  );

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="royalty-calc-title"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h2 id="royalty-calc-title" className="text-sm font-bold flex items-center gap-2">
                <span>{t("royaltyModal.title", "Tantiemen- & Druckkostenrechner")}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 font-medium">
                  {t("royaltyModal.badge", "KDP & KDY Kalkulation")}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                {t(
                  "royaltyModal.subtitle",
                  "Transparente Druckkostenkalkulation, Margenanalyse und Erlösprognosen für Self-Publisher"
                )}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t("common.close", "Schließen")}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">
          {/* Eingaben: Buchdaten & Währung */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-indigo-500" />
              <span>{t("royaltyModal.projectSpecs", "Manuskript-Spezifikationen")}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  {t("royaltyModal.pageCount", "Buchblock Seitenzahl")}:
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={KDP_MIN_PAGES}
                    max={KDP_MAX_PAGES}
                    value={pageCount}
                    onChange={(e) => setPageCount(parseInt(e.target.value) || 0)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border bg-white dark:bg-slate-900 font-mono text-xs ${
                      isPageCountOutOfRange
                        ? "border-rose-400 focus:ring-rose-500"
                        : "border-slate-200 dark:border-slate-700"
                    }`}
                  />
                  <span className="absolute right-2.5 top-1.5 text-[10px] text-slate-400 font-mono pointer-events-none">
                    {t("royaltyModal.pages", "S.")}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px]">
                  <span className="text-slate-400 font-mono">
                    {t("royaltyModal.limits", "Min: {{min}} / Max: {{max}}", { min: KDP_MIN_PAGES, max: KDP_MAX_PAGES })}
                  </span>
                  {isPageCountOutOfRange && (
                    <span className="text-rose-500 font-medium">
                      {pageCount < KDP_MIN_PAGES
                        ? t("royaltyModal.minPagesWarn", "Min. 24 Seiten!")
                        : t("royaltyModal.maxPagesWarn", "Max. 828 Seiten!")}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  {t("royaltyModal.inkType", "Druckart & Papier (KDP)")}:
                </label>
                <select
                  value={inkType}
                  onChange={(e) => setInkType(e.target.value as InkType)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                >
                  <option value="black_white">{t("royaltyModal.inkBw", "Schwarz-Weiß (Standard)")}</option>
                  <option value="standard_color">{t("royaltyModal.inkStdColor", "Standard Farbdruck")}</option>
                  <option value="premium_color">{t("royaltyModal.inkPremColor", "Premium Farbdruck")}</option>
                </select>
                <p className="mt-1 text-[10px] text-slate-400">
                  {inkType === "black_white"
                    ? t("royaltyModal.inkBwNote", "Creme/Weiß 50-61g, ideal für Romane")
                    : t("royaltyModal.inkColorNote", "Ideal für Sachbücher, Kochbücher & Bildbände")}
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  {t("royaltyModal.currency", "Währung:")}:
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrency("EUR")}
                    className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                      currency === "EUR"
                        ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400"
                        : "border-slate-200 dark:border-slate-700 text-slate-400 hover:border-slate-400"
                    }`}
                  >
                    EUR (€)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrency("USD")}
                    className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                      currency === "USD"
                        ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400"
                        : "border-slate-200 dark:border-slate-700 text-slate-400 hover:border-slate-400"
                    }`}
                  >
                    USD ($)
                  </button>
                </div>
                <p className="mt-1 text-[10px] text-slate-400">
                  {currency === "EUR"
                    ? t("royaltyModal.vatEurNotice", "Amazon DE / Amazon EU (inkl. MwSt)")
                    : t("royaltyModal.vatUsdNotice", "Amazon US / International (netto)")}
                </p>
              </div>
            </div>
          </div>

          {/* Gegenüberstellung KDP vs KDY */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Amazon KDP Card */}
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-amber-500" />
                    <span>Amazon KDP Taschenbuch</span>
                  </span>
                  {/* Distribution model switch */}
                  <div className="flex gap-1 text-[10px] bg-slate-100 dark:bg-slate-800 p-0.5 rounded-md font-medium">
                    <button
                      type="button"
                      onClick={() => setKdpDistributionModel("standard")}
                      className={`px-2 py-0.5 rounded transition-colors ${
                        kdpDistributionModel === "standard"
                          ? "bg-amber-500 text-white font-bold"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {t("royaltyModal.modelStandard", "60% Standard")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setKdpDistributionModel("expanded")}
                      className={`px-2 py-0.5 rounded transition-colors ${
                        kdpDistributionModel === "expanded"
                          ? "bg-amber-500 text-white font-bold"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {t("royaltyModal.modelExpanded", "40% Erweitert")}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-slate-600 dark:text-slate-400 font-medium">
                      {t("royaltyModal.listPrice", "Verkaufspreis")} ({kdp.symbol}):
                    </label>
                    <div className="text-[10px] text-slate-400">
                      {kdpDistributionModel === "standard"
                        ? t("royaltyModal.standardDistributionNote", "Amazon-Marktplatzverkauf (60%)")
                        : t("royaltyModal.expandedDistributionNote", "Buchhandelsvertrieb (40%)")}
                    </div>
                  </div>
                  <input
                    type="number"
                    step="0.50"
                    min="0"
                    max={KDP_MAX_PRICE}
                    value={kdpListPrice}
                    onChange={(e) => setKdpListPrice(parseFloat(e.target.value) || 0)}
                    className={`w-28 px-2 py-1 text-right font-mono font-bold rounded border ${
                      isKdpPriceTooLow
                        ? "border-rose-400 bg-rose-50 dark:bg-rose-950/40 text-rose-600"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    }`}
                  />
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                  <div className="flex justify-between text-slate-500">
                    <span>{t("royaltyModal.printCostPerBook", "Druckkosten pro Buch")}:</span>
                    <span className="font-mono text-rose-500 font-semibold">
                      {kdp.printCost.toFixed(2)} {kdp.symbol}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>{t("royaltyModal.minListPrice", "Mindestpreis (Kostendeckung)")}:</span>
                    <span className="font-mono font-semibold">
                      {activeKdpMinPrice.toFixed(2)} {kdp.symbol}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold pt-1 border-t border-slate-100 dark:border-slate-800">
                    <span>{t("royaltyModal.royaltyPerCopy", "Tantieme pro Exemplar")}:</span>
                    <span className="font-mono text-sm">
                      {activeKdpRoyalty.toFixed(2)} {kdp.symbol} ({activeKdpMargin}%)
                    </span>
                  </div>
                </div>
              </div>

              {/* Status alerts */}
              {isKdpPriceTooLow && (
                <div className="p-2.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[11px] flex items-start gap-1.5 mt-2 border border-rose-500/20">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">{t("royaltyModal.priceBelowMin", "Verkaufspreis unzureichend!")}</span>
                    <p className="text-[10px] mt-0.5">
                      {t(
                        "royaltyModal.priceBelowMinDesc",
                        "Der Mindestpreis muss {{min}} {{symbol}} betragen, um die Druckkosten zu decken.",
                        { min: activeKdpMinPrice.toFixed(2), symbol: kdp.symbol }
                      )}
                    </p>
                  </div>
                </div>
              )}
              {isKdpPriceTooHigh && (
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[11px] flex items-center gap-1.5 mt-2 border border-amber-500/20">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {t(
                      "royaltyModal.priceTooHigh",
                      "Verkaufspreis übersteigt das übliche KDP-Limit von {{max}} {{symbol}}.",
                      { max: KDP_MAX_PRICE, symbol: kdp.symbol }
                    )}
                  </span>
                </div>
              )}
            </div>

            {/* Kitapyurdu KDY Card */}
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-emerald-500" />
                    <span>Kitapyurdu KDY (PoD)</span>
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-mono font-medium">
                    50% Modell
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-slate-600 dark:text-slate-400 font-medium">
                      {t("royaltyModal.listPriceTry", "Verkaufspreis (₺ TRY)")}:
                    </label>
                    <div className="text-[10px] text-slate-400">
                      {t("royaltyModal.kdyNote", "Direktverkauf über Kitapyurdu Türkei")}
                    </div>
                  </div>
                  <input
                    type="number"
                    step="5"
                    min="0"
                    max={KDY_MAX_PRICE}
                    value={kdyListPrice}
                    onChange={(e) => setKdyListPrice(parseFloat(e.target.value) || 0)}
                    className={`w-28 px-2 py-1 text-right font-mono font-bold rounded border ${
                      isKdyPriceTooLow
                        ? "border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-600"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    }`}
                  />
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                  <div className="flex justify-between text-slate-500">
                    <span>{t("royaltyModal.printCost", "Druckkosten")}:</span>
                    <span className="font-mono text-emerald-500 font-semibold">
                      {t("royaltyModal.includedInShare", "Im 50%-Anteil inkludiert")}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>{t("royaltyModal.revenueShare", "Umsatzbeteiligung")}:</span>
                    <span className="font-mono font-semibold">50 % vom Netto-Listenpreis</span>
                  </div>
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold pt-1 border-t border-slate-100 dark:border-slate-800">
                    <span>{t("royaltyModal.royaltyPerCopy", "Tantieme pro Exemplar")}:</span>
                    <span className="font-mono text-sm">{kdy.royaltyPerBook.toFixed(2)} ₺ (50%)</span>
                  </div>
                </div>
              </div>

              {/* Status alerts */}
              {isKdyPriceTooLow && (
                <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[11px] flex items-start gap-1.5 mt-2 border border-amber-500/20">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">{t("royaltyModal.kdyPriceLow", "Preis unter KDY-Mindestpreis")}</span>
                    <p className="text-[10px] mt-0.5">
                      {t("royaltyModal.kdyMinDesc", "Üblicher Mindestpreis für PoD-Taschenbücher liegt bei min. 20 ₺.")}
                    </p>
                  </div>
                </div>
              )}
              {isKdyPriceTooHigh && (
                <div className="p-2 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[11px] flex items-center gap-1.5 mt-2 border border-rose-500/20">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{t("royaltyModal.kdyPriceHigh", "Verkaufspreis übersteigt 2.000 ₺.")}</span>
                </div>
              )}
            </div>
          </div>

          {/* Konfigurierbarer individueller Druckkostenrechner (BoD, epubli, Eigenverlag) */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowCustomPod((prev) => !prev)}
              className="w-full p-3.5 bg-slate-50 dark:bg-slate-950 flex items-center justify-between text-left hover:bg-slate-100/60 dark:hover:bg-slate-900/60 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-500" />
                <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                  {t(
                    "royaltyModal.customPodTitle",
                    "Individuelles Druck- & Tantiemenmodell (BoD, epubli, Eigenverlag, Druckerei)"
                  )}
                </span>
              </div>
              <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                {showCustomPod ? t("common.hide", "Einklappen") : t("common.configure", "Konfigurieren")}
              </span>
            </button>

            {showCustomPod && (
              <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      {t("royaltyModal.customFixedFee", "Grundgebühr pro Exemplar")} ({currency === "EUR" ? "€" : "$"}):
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="0"
                      value={customFixedFee}
                      onChange={(e) => setCustomFixedFee(Math.max(0, parseFloat(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      {t("royaltyModal.customPerPage", "Druckkosten pro Seite")} ({currency === "EUR" ? "€" : "$"}):
                    </label>
                    <input
                      type="number"
                      step="0.001"
                      min="0"
                      value={customPerPageFee}
                      onChange={(e) => setCustomPerPageFee(Math.max(0, parseFloat(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      {t("royaltyModal.customRoyaltyRate", "Autorenanteil am Ladenpreis (%)")}:
                    </label>
                    <input
                      type="number"
                      step="5"
                      min="1"
                      max="100"
                      value={customRoyaltyPercent}
                      onChange={(e) => setCustomRoyaltyPercent(Math.min(100, Math.max(1, parseInt(e.target.value) || 1)))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/50 flex flex-wrap items-center justify-between gap-3 text-[11px]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span className="text-slate-600 dark:text-slate-300">
                      {t("royaltyModal.customPrintResult", "Kalkulierte Druckkosten")}:{" "}
                      <strong className="text-rose-500 font-mono">
                        {customPod.printCost.toFixed(2)} {customPod.symbol}
                      </strong>
                    </span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    {t("royaltyModal.customMinPrice", "Mindest-Ladenpreis")}:{" "}
                    <strong className="text-slate-800 dark:text-slate-100 font-mono">
                      {customPod.minListPrice.toFixed(2)} {customPod.symbol}
                    </strong>
                  </div>
                  <div className="text-emerald-600 dark:text-emerald-400 font-bold">
                    {t("royaltyModal.customNetRoyalty", "Netto-Tantieme")}:{" "}
                    <span className="font-mono">
                      {customPod.royaltyPerBook.toFixed(2)} {customPod.symbol} ({customPod.marginPercent}%)
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Berechnungsgrundlagen & Formeln */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowFormulaDetails((prev) => !prev)}
              className="w-full p-3.5 bg-slate-50 dark:bg-slate-950 flex items-center justify-between text-left hover:bg-slate-100/60 dark:hover:bg-slate-900/60 transition-colors"
            >
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-amber-500" />
                <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                  {t("royaltyModal.formulaTitle", "Transparente Berechnungsgrundlagen & Marktplatzregeln")}
                </span>
              </div>
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
                {showFormulaDetails ? t("common.hide", "Einklappen") : t("common.show", "Anzeigen")}
              </span>
            </button>

            {showFormulaDetails && (
              <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-3 text-[11px] text-slate-600 dark:text-slate-400">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <span className="font-bold text-slate-700 dark:text-slate-200 block">
                      {t("royaltyModal.kdpFormulaHeading", "1. Amazon KDP Formel:")}
                    </span>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 font-mono text-[10px] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                      Tantieme = (Listenpreis × {kdpDistributionModel === "standard" ? "0.60" : "0.40"}) - Druckkosten
                    </div>
                    <div className="space-y-1 text-[10px]">
                      <p>
                        • {t("royaltyModal.breakdownFixed", "Fixkosten")}:{" "}
                        <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                          {kdp.fixedFee.toFixed(2)} {kdp.symbol}
                        </span>
                      </p>
                      <p>
                        • {t("royaltyModal.breakdownPage", "Seitenkosten")}:{" "}
                        <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                          {safePages} S. ×{" "}
                          {currency === "EUR"
                            ? inkType === "black_white"
                              ? "0.012 €"
                              : inkType === "standard_color"
                              ? "0.024 €"
                              : "0.045 €"
                            : inkType === "black_white"
                            ? "0.012 $"
                            : inkType === "standard_color"
                            ? "0.025 $"
                            : "0.050 $"}{" "}
                          = {kdp.pageFee.toFixed(2)} {kdp.symbol}
                        </span>
                      </p>
                      <p>
                        • {t("royaltyModal.breakdownTotal", "Gesamte Druckkosten")}:{" "}
                        <span className="font-mono font-bold text-rose-500">
                          {kdp.printCost.toFixed(2)} {kdp.symbol}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="font-bold text-slate-700 dark:text-slate-200 block">
                      {t("royaltyModal.rulesHeading", "2. Marktplatz-Besonderheiten:")}
                    </span>
                    <ul className="list-disc list-inside space-y-1 text-[10px]">
                      <li>
                        {t(
                          "royaltyModal.vatNotice",
                          "Deutschland/EU: Buchpreisbindung & 7% ermäßigter Steuersatz für Druckerzeugnisse."
                        )}
                      </li>
                      <li>
                        {t(
                          "royaltyModal.kdpThresholdNotice",
                          "KDP-Seitenlimit: Mindestens 24 Seiten bis maximal 828 Seiten (Softcover)."
                        )}
                      </li>
                      <li>
                        {t(
                          "royaltyModal.kdyNoticeText",
                          "KDY Türkei übernimmt den Druck komplett und vergütet 50% des Netto-Listenpreises."
                        )}
                      </li>
                      <li>
                        {t(
                          "royaltyModal.payoutCycle",
                          "Auszahlungszyklus: In der Regel 60 Tage nach Ende des jeweiligen Verkaufsmonats."
                        )}
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Verkaufsprojektionen */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-indigo-500" />
              <span>{t("royaltyModal.projectionsTitle", "Verkaufsprojektionen & Gesamterlös")}</span>
            </h3>
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left font-mono text-[11px]">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">{t("royaltyModal.soldCopies", "Verkaufte Exemplare")}</th>
                    <th className="py-2.5 px-3 text-right">
                      KDP Erlös ({kdp.symbol}) [{kdpDistributionModel === "standard" ? "60%" : "40%"}]
                    </th>
                    <th className="py-2.5 px-3 text-right">KDY Erlös (₺) [50%]</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {projections.map((p) => (
                    <tr key={p.copies} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-2 px-3 font-semibold text-slate-700 dark:text-slate-300">
                        {p.copies.toLocaleString("de-DE")} {t("royaltyModal.booksUnit", "Bücher")}
                      </td>
                      <td className="py-2 px-3 text-right text-emerald-600 dark:text-emerald-400 font-bold">
                        {p.kdpTotal.toLocaleString("de-DE", { minimumFractionDigits: 2 })} {kdp.symbol}
                      </td>
                      <td className="py-2 px-3 text-right text-indigo-600 dark:text-indigo-400 font-bold">
                        {p.kdyTotal.toLocaleString("de-DE", { minimumFractionDigits: 2 })} ₺
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
