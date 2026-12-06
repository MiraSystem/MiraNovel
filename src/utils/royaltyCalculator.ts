/**
 * Royalty and print cost calculator for Amazon KDP and Kitapyurdu KDY.
 * Models official KDP print cost tiers and KDY 50% revenue share.
 * Includes strict input validation to guard against NaN and non-finite inputs.
 */

export type Currency = "EUR" | "USD" | "GBP" | "TRY";
export type InkType = "black_white" | "standard_color" | "premium_color";

export const KDP_MIN_PAGES = 24;
export const KDP_MAX_PAGES = 828;
export const KDP_MAX_PRICE = 250;
export const KDY_MIN_PRICE = 20;
export const KDY_MAX_PRICE = 2000;

export interface KdpCostConfig {
  fixedSmall: number; // For books < 108 pages
  fixedRegular: number; // Base fixed fee for >= 108 pages
  perPageRegular: number; // Cost per page for >= 108 pages
  symbol: string;
}

export const KDP_RATES: Record<"EUR" | "USD" | "GBP", Record<InkType, KdpCostConfig>> = {
  EUR: {
    black_white: { fixedSmall: 1.90, fixedRegular: 0.85, perPageRegular: 0.012, symbol: "€" },
    standard_color: { fixedSmall: 2.70, fixedRegular: 1.10, perPageRegular: 0.024, symbol: "€" },
    premium_color: { fixedSmall: 3.40, fixedRegular: 1.40, perPageRegular: 0.045, symbol: "€" },
  },
  USD: {
    black_white: { fixedSmall: 2.30, fixedRegular: 1.00, perPageRegular: 0.012, symbol: "$" },
    standard_color: { fixedSmall: 3.20, fixedRegular: 1.25, perPageRegular: 0.025, symbol: "$" },
    premium_color: { fixedSmall: 4.10, fixedRegular: 1.65, perPageRegular: 0.050, symbol: "$" },
  },
  GBP: {
    black_white: { fixedSmall: 1.70, fixedRegular: 0.70, perPageRegular: 0.010, symbol: "£" },
    standard_color: { fixedSmall: 2.45, fixedRegular: 0.95, perPageRegular: 0.021, symbol: "£" },
    premium_color: { fixedSmall: 3.05, fixedRegular: 1.25, perPageRegular: 0.038, symbol: "£" },
  },
};

export interface KdpCalculation {
  printCost: number;
  fixedFee: number;
  pageFee: number;
  minListPrice: number;
  minListPriceExpanded: number;
  royaltyPerBook: number;
  expandedRoyaltyPerBook: number;
  marginPercent: number;
  currency: "EUR" | "USD" | "GBP";
  symbol: string;
}

export interface KdyCalculation {
  royaltyPerBook: number;
  marginPercent: number;
  currency: "TRY";
  symbol: string;
}

export interface RoyaltyProjection {
  copies: number;
  kdpTotal: number;
  kdyTotal: number;
}

export interface CustomCostConfig {
  fixedBase: number;
  perPage: number;
  royaltyRatePercent: number; // e.g. 60 for 60%
}

function sanitizeNumber(val: unknown, fallback: number): number {
  if (typeof val === "number" && Number.isFinite(val)) {
    return val;
  }
  return fallback;
}

export function calculateKdpPrintCost(
  pageCount: number,
  currency: "EUR" | "USD" | "GBP" = "EUR",
  inkType: InkType = "black_white"
): number {
  const safeInput = sanitizeNumber(pageCount, KDP_MIN_PAGES);
  const safePages = Math.max(KDP_MIN_PAGES, Math.round(safeInput));
  const rates = (KDP_RATES[currency] || KDP_RATES.EUR)[inkType] || KDP_RATES.EUR.black_white;

  if (safePages < 108) return Number(rates.fixedSmall.toFixed(2));
  return Number((rates.fixedRegular + safePages * rates.perPageRegular).toFixed(2));
}

export function calculateKdpRoyalty(
  listPrice: number,
  pageCount: number,
  currency: "EUR" | "USD" | "GBP" = "EUR",
  inkType: InkType = "black_white"
): KdpCalculation {
  const safePagesInput = sanitizeNumber(pageCount, KDP_MIN_PAGES);
  const safePages = Math.max(KDP_MIN_PAGES, Math.min(KDP_MAX_PAGES, Math.round(safePagesInput)));
  const rates = (KDP_RATES[currency] || KDP_RATES.EUR)[inkType] || KDP_RATES.EUR.black_white;

  const isSmall = safePages < 108;
  const fixedFee = isSmall ? rates.fixedSmall : rates.fixedRegular;
  const pageFee = isSmall ? 0 : Number((safePages * rates.perPageRegular).toFixed(2));
  const printCost = Number((fixedFee + pageFee).toFixed(2));

  const minListPrice = Number((printCost / 0.60).toFixed(2));
  const minListPriceExpanded = Number((printCost / 0.40).toFixed(2));

  const validPrice = Math.max(0, sanitizeNumber(listPrice, 0));
  const royaltyPerBook = Number(Math.max(0, validPrice * 0.60 - printCost).toFixed(2));
  const expandedRoyaltyPerBook = Number(Math.max(0, validPrice * 0.40 - printCost).toFixed(2));
  const marginPercent =
    validPrice > 0 ? Number(((royaltyPerBook / validPrice) * 100).toFixed(1)) : 0;

  return {
    printCost,
    fixedFee,
    pageFee,
    minListPrice,
    minListPriceExpanded,
    royaltyPerBook,
    expandedRoyaltyPerBook,
    marginPercent,
    currency,
    symbol: rates.symbol,
  };
}

export function calculateCustomRoyalty(
  listPrice: number,
  pageCount: number,
  config: CustomCostConfig,
  symbol: string = "€"
) {
  const safePages = Math.max(1, Math.round(sanitizeNumber(pageCount, 1)));
  const fixedBase = Math.max(0, sanitizeNumber(config?.fixedBase, 1.0));
  const perPage = Math.max(0, sanitizeNumber(config?.perPage, 0.015));
  const royaltyPercent = Math.max(1, Math.min(100, sanitizeNumber(config?.royaltyRatePercent, 60)));

  const fixedFee = Number(fixedBase.toFixed(2));
  const pageFee = Number((safePages * perPage).toFixed(2));
  const printCost = Number((fixedFee + pageFee).toFixed(2));
  const rateFactor = royaltyPercent / 100;
  const minListPrice = Number((printCost / rateFactor).toFixed(2));
  const validPrice = Math.max(0, sanitizeNumber(listPrice, 0));
  const royaltyPerBook = Number(Math.max(0, validPrice * rateFactor - printCost).toFixed(2));
  const marginPercent =
    validPrice > 0 ? Number(((royaltyPerBook / validPrice) * 100).toFixed(1)) : 0;

  return {
    printCost,
    fixedFee,
    pageFee,
    minListPrice,
    royaltyPerBook,
    marginPercent,
    symbol,
  };
}

export function calculateKdyRoyalty(listPriceTry: number): KdyCalculation {
  const validPrice = Math.max(0, sanitizeNumber(listPriceTry, 0));
  return {
    royaltyPerBook: Number((validPrice * 0.50).toFixed(2)),
    marginPercent: 50.0,
    currency: "TRY",
    symbol: "₺",
  };
}

export function calculateRoyaltyProjections(
  kdpRoyaltyPerBook: number,
  kdyRoyaltyPerBook: number,
  milestones: number[] = [50, 100, 250, 500, 1000, 2500, 5000]
): RoyaltyProjection[] {
  const safeKdp = Math.max(0, sanitizeNumber(kdpRoyaltyPerBook, 0));
  const safeKdy = Math.max(0, sanitizeNumber(kdyRoyaltyPerBook, 0));

  return milestones.map((copies) => {
    const safeCopies = Math.max(0, sanitizeNumber(copies, 0));
    return {
      copies: safeCopies,
      kdpTotal: Number((safeCopies * safeKdp).toFixed(2)),
      kdyTotal: Number((safeCopies * safeKdy).toFixed(2)),
    };
  });
}
