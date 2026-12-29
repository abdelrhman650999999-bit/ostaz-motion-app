// Day 19: 5 Arabic Fonts + 6 Pro Color Palettes synced across Canvas, Video, Carousel, PPTX & Student Mode

export interface StudioFontOption {
  id: string;
  label: string;
  canvasFont: string;
  pptxFont: string;
  cssVar: string;
}

export const STUDIO_FONTS: StudioFontOption[] = [
  {
    id: "cairo",
    label: "كايرو (عصري)",
    canvasFont: "Cairo, sans-serif",
    pptxFont: "Cairo",
    cssVar: "--font-cairo",
  },
  {
    id: "tajawal",
    label: "تجوال (ناعم)",
    canvasFont: "Tajawal, Cairo, sans-serif",
    pptxFont: "Tajawal",
    cssVar: "--font-tajawal",
  },
  {
    id: "amiri",
    label: "أميري (كلاسيكي)",
    canvasFont: "Amiri, Cairo, serif",
    pptxFont: "Amiri",
    cssVar: "--font-amiri",
  },
  {
    id: "almarai",
    label: "المراعي (عريض)",
    canvasFont: "Almarai, Cairo, sans-serif",
    pptxFont: "Almarai",
    cssVar: "--font-almarai",
  },
  {
    id: "changa",
    label: "شانجا (هندسي)",
    canvasFont: "Changa, Cairo, sans-serif",
    pptxFont: "Changa",
    cssVar: "--font-changa",
  },
];

export interface StudioPaletteOption {
  id: string;
  label: string;
  swatch: string;
  accent: string;
  accent2: string;
  accentHex: string;
  accent2Hex: string;
}

export const STUDIO_PALETTES: StudioPaletteOption[] = [
  {
    id: "auto",
    label: "تلقائي",
    swatch: "#f59e0b",
    accent: "#ea580c",
    accent2: "#0284c7",
    accentHex: "EA580C",
    accent2Hex: "0284C7",
  },
  {
    id: "royal",
    label: "ملكي ذهبي",
    swatch: "#eab308",
    accent: "#eab308",
    accent2: "#3b82f6",
    accentHex: "EAB308",
    accent2Hex: "3B82F6",
  },
  {
    id: "emerald",
    label: "زمردي علمي",
    swatch: "#10b981",
    accent: "#10b981",
    accent2: "#06b6d4",
    accentHex: "10B981",
    accent2Hex: "06B6D4",
  },
  {
    id: "crimson",
    label: "قرمزي حماسي",
    swatch: "#e11d48",
    accent: "#e11d48",
    accent2: "#f97316",
    accentHex: "E11D48",
    accent2Hex: "F97316",
  },
  {
    id: "violet",
    label: "بنفسجي إبداعي",
    swatch: "#8b5cf6",
    accent: "#8b5cf6",
    accent2: "#ec4899",
    accentHex: "8B5CF6",
    accent2Hex: "EC4899",
  },
  {
    id: "sand",
    label: "فيروزي دافئ",
    swatch: "#0d9488",
    accent: "#0d9488",
    accent2: "#d97706",
    accentHex: "0D9488",
    accent2Hex: "D97706",
  },
];

export interface DeckStyleConfig {
  fontId: string;
  paletteId: string;
  showSubtitles: boolean;
  enableBumpers: boolean;
  highlightSweep: boolean;
  kenBurns: boolean;
  showProgressBar: boolean;
  sfxEnabled: boolean;
}

export function getFontOption(fontId?: string): StudioFontOption {
  return STUDIO_FONTS.find((f) => f.id === fontId) || STUDIO_FONTS[0];
}

export function getPaletteOption(paletteId?: string): StudioPaletteOption {
  return STUDIO_PALETTES.find((p) => p.id === paletteId) || STUDIO_PALETTES[0];
}

/**
 * Resolves the actual next/font/google runtime CSS font-family name so HTML5 Canvas
 * renders the exact loaded webfont (Tajawal, Amiri, Almarai, Changa, Cairo).
 */
export function resolveRuntimeCanvasFont(fontId?: string): string {
  const opt = getFontOption(fontId);
  if (typeof window !== "undefined") {
    const computed = getComputedStyle(document.documentElement)
      .getPropertyValue(opt.cssVar)
      .trim();
    if (computed) {
      return `${computed}, ${opt.canvasFont}`;
    }
  }
  return opt.canvasFont;
}

export function extractDeckStyle(
  slides: Array<{ content?: Record<string, unknown> }>
): DeckStyleConfig {
  const first = slides[0]?.content?.deckStyle as
    | {
        fontId?: string;
        paletteId?: string;
        showSubtitles?: boolean;
        enableBumpers?: boolean;
        highlightSweep?: boolean;
        kenBurns?: boolean;
        showProgressBar?: boolean;
        sfxEnabled?: boolean;
      }
    | undefined;
  return {
    fontId: typeof first?.fontId === "string" ? first.fontId : "cairo",
    paletteId: typeof first?.paletteId === "string" ? first.paletteId : "auto",
    showSubtitles: Boolean(first?.showSubtitles),
    enableBumpers: first?.enableBumpers !== false,
    highlightSweep: first?.highlightSweep !== false,
    kenBurns: first?.kenBurns !== false,
    showProgressBar: first?.showProgressBar !== false,
    sfxEnabled: first?.sfxEnabled !== false,
  };
}
