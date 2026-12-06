/**
 * Spine width and wraparound cover calculations for Amazon KDP and Kitapyurdu KDY.
 * Incorporates strict input validation against NaN and non-finite values.
 */

export type PaperType =
  | "cream_kdp"
  | "white_kdp"
  | "color_standard"
  | "color_premium"
  | "kdy_holmen";

export interface PaperSpecification {
  id: PaperType;
  label: string;
  caliperIn: number;
  caliperMm: number;
  description: string;
}

export const PAPER_SPECIFICATIONS: Record<PaperType, PaperSpecification> = {
  cream_kdp: {
    id: "cream_kdp",
    label: "Cremefarbenes Papier (KDP 50–61 lb)",
    caliperIn: 0.0025,
    caliperMm: 0.0635,
    description: "0,0635 mm pro Buchseite – Klassischer Standard für Romane & Belletristik",
  },
  white_kdp: {
    id: "white_kdp",
    label: "Weißes Papier (KDP 50–61 lb)",
    caliperIn: 0.002252,
    caliperMm: 0.0572,
    description: "0,0572 mm pro Buchseite – Für Sachbücher, Fachliteratur und moderne Layouts",
  },
  color_standard: {
    id: "color_standard",
    label: "Standard Farbdruck (KDP)",
    caliperIn: 0.002252,
    caliperMm: 0.0572,
    description: "0,0572 mm pro Buchseite",
  },
  color_premium: {
    id: "color_premium",
    label: "Premium Farbdruck (KDP 60–71 lb)",
    caliperIn: 0.00271,
    caliperMm: 0.0688,
    description: "0,0688 mm pro Buchseite – Schweres Kunstdruckpapier für Bildbände",
  },
  kdy_holmen: {
    id: "kdy_holmen",
    label: "KDY Holmen Werkdruck (70 g/m²)",
    caliperIn: 0.002165,
    caliperMm: 0.055,
    description: "ca. 0,055 mm pro Buchseite – Türkisches Verlagspapier (Volumen 2.0)",
  },
};

export interface SpineWidthResult {
  widthPt: number;
  widthMm: number;
  widthIn: number;
  allowSpineText: boolean;
}

function sanitizeNumber(val: unknown, fallback: number): number {
  if (typeof val === "number" && Number.isFinite(val)) {
    return val;
  }
  return fallback;
}

export function calculateSpineWidth(pageCount: number, paperType: PaperType): SpineWidthResult {
  const spec = PAPER_SPECIFICATIONS[paperType] || PAPER_SPECIFICATIONS.cream_kdp;
  const safePages = Math.max(0, Math.round(sanitizeNumber(pageCount, 0)));
  const widthIn = safePages * spec.caliperIn;
  const widthPt = Number((widthIn * 72).toFixed(2));
  const widthMm = Number((widthIn * 25.4).toFixed(3));
  const allowSpineText = safePages >= 79; // KDP-Regel: Buchrückentext erfordert mindestens 79 Seiten

  return {
    widthPt,
    widthMm,
    widthIn: Number(widthIn.toFixed(4)),
    allowSpineText,
  };
}

export interface CoverDimensions {
  trimWidthMm: number;
  trimHeightMm: number;
  spineWidthMm: number;
  bleedMm: number;
  totalWidthMm: number;
  totalHeightMm: number;
  allowSpineText: boolean;
  pageCount: number;
  paperType: PaperType;
}

export function calculateCoverDimensions(
  trimWidthMm: number,
  trimHeightMm: number,
  pageCount: number,
  paperType: PaperType,
  bleedMm: number = 3.175 // 0.125 inch standard bleed
): CoverDimensions {
  const safeTrimWidth = Math.max(10, sanitizeNumber(trimWidthMm, 148));
  const safeTrimHeight = Math.max(10, sanitizeNumber(trimHeightMm, 210));
  const safeBleed = Math.max(0, sanitizeNumber(bleedMm, 3.175));
  const safePages = Math.max(0, Math.round(sanitizeNumber(pageCount, 0)));

  const spine = calculateSpineWidth(safePages, paperType);
  const totalWidthMm = Number((2 * safeTrimWidth + spine.widthMm + 2 * safeBleed).toFixed(2));
  const totalHeightMm = Number((safeTrimHeight + 2 * safeBleed).toFixed(2));

  return {
    trimWidthMm: safeTrimWidth,
    trimHeightMm: safeTrimHeight,
    spineWidthMm: Number(spine.widthMm.toFixed(2)),
    bleedMm: safeBleed,
    totalWidthMm,
    totalHeightMm,
    allowSpineText: spine.allowSpineText,
    pageCount: safePages,
    paperType,
  };
}
