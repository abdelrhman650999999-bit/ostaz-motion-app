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
  {
    id: "readex",
    label: "ريديكس برو (فخم عصري)",
    canvasFont: "'Readex Pro', Cairo, sans-serif",
    pptxFont: "Readex Pro",
    cssVar: "--font-readex",
  },
  {
    id: "elmessiri",
    label: "المسيري (ملكي تاريخي)",
    canvasFont: "'El Messiri', Cairo, serif",
    pptxFont: "El Messiri",
    cssVar: "--font-elmessiri",
  },
  {
    id: "marhey",
    label: "مرحي (شبابي جذاب)",
    canvasFont: "Marhey, Cairo, sans-serif",
    pptxFont: "Marhey",
    cssVar: "--font-marhey",
  },
  {
    id: "rubik",
    label: "روبيك (إنفوجرافيك)",
    canvasFont: "Rubik, Cairo, sans-serif",
    pptxFont: "Rubik",
    cssVar: "--font-rubik",
  },
  {
    id: "alexandria",
    label: "إسكندرية (حديث)",
    canvasFont: "Alexandria, Cairo, sans-serif",
    pptxFont: "Alexandria",
    cssVar: "--font-alexandria",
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
  {
    id: "ocean",
    label: "أزرق محيطي",
    swatch: "#0284c7",
    accent: "#0284c7",
    accent2: "#38bdf8",
    accentHex: "0284C7",
    accent2Hex: "38BDF8",
  },
  {
    id: "olive",
    label: "زيتوني تاريخي",
    swatch: "#65a30d",
    accent: "#65a30d",
    accent2: "#ca8a04",
    accentHex: "65A30D",
    accent2Hex: "CA8A04",
  },
  {
    id: "amber",
    label: "عنبري فاخر",
    swatch: "#d97706",
    accent: "#d97706",
    accent2: "#b45309",
    accentHex: "D97706",
    accent2Hex: "B45309",
  },
  {
    id: "slate",
    label: "فحمي وذهبي",
    swatch: "#475569",
    accent: "#475569",
    accent2: "#f59e0b",
    accentHex: "475569",
    accent2Hex: "F59E0B",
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
