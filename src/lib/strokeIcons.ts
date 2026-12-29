export interface StrokePoint {
  x: number;
  y: number;
}

export type StrokePath = StrokePoint[];

export interface IconCatalogItem {
  id: string;
  label: string;
  emoji: string;
}

export const ICON_CATALOG: IconCatalogItem[] = [
  { id: "auto", label: "تلقائي", emoji: "✨" },
  { id: "globe", label: "خريطة / أرض", emoji: "🌍" },
  { id: "compass", label: "بوصلة", emoji: "🧭" },
  { id: "mountain", label: "تضاريس", emoji: "⛰️" },
  { id: "pyramid", label: "أهرامات", emoji: "🔺" },
  { id: "scroll", label: "تاريخ", emoji: "📜" },
  { id: "atom", label: "ذرة / علوم", emoji: "⚛️" },
  { id: "flask", label: "كيمياء", emoji: "🧪" },
  { id: "dna", label: "أحياء DNA", emoji: "🧬" },
  { id: "microscope", label: "مجهر", emoji: "🔬" },
  { id: "magnet", label: "فيزياء", emoji: "🧲" },
  { id: "planet", label: "فضاء", emoji: "🪐" },
  { id: "leaf", label: "نبات", emoji: "🌿" },
  { id: "heart", label: "قلب", emoji: "❤️" },
  { id: "triangle", label: "هندسة", emoji: "📐" },
  { id: "ruler", label: "قياس", emoji: "📏" },
  { id: "chart", label: "إحصاء", emoji: "📊" },
  { id: "calculator", label: "رياضيات", emoji: "🧮" },
  { id: "book", label: "كتاب", emoji: "📖" },
  { id: "pen", label: "قلم / نحو", emoji: "✒️" },
  { id: "chat", label: "محادثة", emoji: "💬" },
  { id: "bulb", label: "فكرة", emoji: "💡" },
  { id: "crown", label: "تاج", emoji: "👑" },
  { id: "target", label: "اختبار", emoji: "🎯" },
  { id: "scale", label: "مقارنة", emoji: "⚖️" },
  { id: "clock", label: "تسلسل", emoji: "⏱️" },
  { id: "star", label: "قاعدة", emoji: "⭐" },
  { id: "trophy", label: "تفوق", emoji: "🏆" },
  { id: "rocket", label: "انطلاق", emoji: "🚀" },
  { id: "zap", label: "تريكة / سريع", emoji: "⚡" },
  { id: "map", label: "خريطة مطوية", emoji: "🗺️" },
  { id: "flag", label: "علم / دولة", emoji: "🚩" },
  { id: "shield", label: "حماية / أمان", emoji: "🛡️" },
  { id: "award", label: "ميدالية", emoji: "🏅" },
  { id: "mosque", label: "حضارة / إسلاميات", emoji: "🕌" },
  { id: "brain", label: "تفكير / ذكاء", emoji: "🧠" },
  { id: "laptop", label: "حاسب / تكنولوجيا", emoji: "💻" },
];

function makeCircle(cx: number, cy: number, r: number, steps = 16): StrokePath {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  });
}

export const ICON_STROKES: Record<string, StrokePath[]> = {
  globe: [
    makeCircle(50, 50, 36, 16),
    [{ x: 14, y: 50 }, { x: 86, y: 50 }],
    [{ x: 50, y: 14 }, { x: 35, y: 32 }, { x: 35, y: 68 }, { x: 50, y: 86 }],
    [{ x: 50, y: 14 }, { x: 65, y: 32 }, { x: 65, y: 68 }, { x: 50, y: 86 }],
    [{ x: 22, y: 32 }, { x: 78, y: 32 }],
    [{ x: 22, y: 68 }, { x: 78, y: 68 }],
  ],
  compass: [
    makeCircle(50, 50, 36, 16),
    [{ x: 50, y: 20 }, { x: 60, y: 50 }, { x: 50, y: 80 }, { x: 40, y: 50 }, { x: 50, y: 20 }],
    [{ x: 42, y: 50 }, { x: 58, y: 50 }],
    [{ x: 50, y: 10 }, { x: 50, y: 16 }],
  ],
  mountain: [
    [{ x: 10, y: 78 }, { x: 42, y: 26 }, { x: 66, y: 78 }, { x: 10, y: 78 }],
    [{ x: 52, y: 56 }, { x: 70, y: 34 }, { x: 92, y: 78 }, { x: 66, y: 78 }],
    [{ x: 32, y: 42 }, { x: 42, y: 46 }, { x: 50, y: 40 }],
    makeCircle(76, 22, 7, 10),
  ],
  pyramid: [
    [{ x: 50, y: 18 }, { x: 14, y: 78 }, { x: 86, y: 78 }, { x: 50, y: 18 }],
    [{ x: 50, y: 18 }, { x: 64, y: 78 }],
    [{ x: 32, y: 48 }, { x: 72, y: 48 }],
    [{ x: 23, y: 63 }, { x: 79, y: 63 }],
  ],
  scroll: [
    [{ x: 24, y: 18 }, { x: 78, y: 18 }, { x: 78, y: 78 }, { x: 24, y: 78 }, { x: 24, y: 18 }],
    [{ x: 16, y: 24 }, { x: 24, y: 18 }, { x: 24, y: 30 }, { x: 16, y: 24 }],
    [{ x: 78, y: 72 }, { x: 86, y: 78 }, { x: 78, y: 84 }],
    [{ x: 34, y: 36 }, { x: 68, y: 36 }],
    [{ x: 34, y: 50 }, { x: 68, y: 50 }],
    [{ x: 34, y: 64 }, { x: 58, y: 64 }],
  ],
  atom: [
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      return { x: 50 + Math.cos(a) * 36, y: 50 + Math.sin(a) * 14 };
    }),
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      const rx = Math.cos(a) * 36;
      const ry = Math.sin(a) * 14;
      const ang = Math.PI / 3;
      return {
        x: 50 + rx * Math.cos(ang) - ry * Math.sin(ang),
        y: 50 + rx * Math.sin(ang) + ry * Math.cos(ang),
      };
    }),
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      const rx = Math.cos(a) * 36;
      const ry = Math.sin(a) * 14;
      const ang = -Math.PI / 3;
      return {
        x: 50 + rx * Math.cos(ang) - ry * Math.sin(ang),
        y: 50 + rx * Math.sin(ang) + ry * Math.cos(ang),
      };
    }),
  ],
  flask: [
    [{ x: 38, y: 16 }, { x: 62, y: 16 }],
    [{ x: 42, y: 16 }, { x: 42, y: 40 }, { x: 20, y: 80 }, { x: 80, y: 80 }, { x: 58, y: 40 }, { x: 58, y: 16 }],
    [{ x: 30, y: 64 }, { x: 70, y: 64 }],
    makeCircle(46, 52, 4, 8),
    makeCircle(56, 72, 3, 8),
  ],
  dna: [
    [{ x: 30, y: 14 }, { x: 70, y: 38 }, { x: 30, y: 62 }, { x: 70, y: 86 }],
    [{ x: 70, y: 14 }, { x: 30, y: 38 }, { x: 70, y: 62 }, { x: 30, y: 86 }],
    [{ x: 38, y: 20 }, { x: 62, y: 20 }],
    [{ x: 38, y: 50 }, { x: 62, y: 50 }],
    [{ x: 38, y: 80 }, { x: 62, y: 80 }],
  ],
  microscope: [
    [{ x: 24, y: 84 }, { x: 76, y: 84 }],
    [{ x: 54, y: 84 }, { x: 66, y: 62 }, { x: 66, y: 38 }, { x: 54, y: 28 }],
    [{ x: 46, y: 16 }, { x: 60, y: 24 }, { x: 44, y: 52 }, { x: 30, y: 44 }, { x: 46, y: 16 }],
    [{ x: 28, y: 64 }, { x: 56, y: 64 }],
  ],
  magnet: [
    [{ x: 24, y: 20 }, { x: 24, y: 56 }, { x: 30, y: 74 }, { x: 50, y: 82 }, { x: 70, y: 74 }, { x: 76, y: 56 }, { x: 76, y: 20 }],
    [{ x: 24, y: 20 }, { x: 38, y: 20 }, { x: 38, y: 54 }, { x: 42, y: 66 }, { x: 50, y: 68 }, { x: 58, y: 66 }, { x: 62, y: 54 }, { x: 62, y: 20 }, { x: 76, y: 20 }],
    [{ x: 24, y: 34 }, { x: 38, y: 34 }],
    [{ x: 62, y: 34 }, { x: 76, y: 34 }],
  ],
  planet: [
    makeCircle(50, 50, 24, 16),
    [{ x: 12, y: 64 }, { x: 30, y: 54 }, { x: 70, y: 42 }, { x: 88, y: 36 }, { x: 72, y: 52 }, { x: 32, y: 64 }, { x: 12, y: 64 }],
  ],
  leaf: [
    [{ x: 20, y: 80 }, { x: 22, y: 42 }, { x: 44, y: 20 }, { x: 82, y: 18 }, { x: 78, y: 56 }, { x: 56, y: 78 }, { x: 20, y: 80 }],
    [{ x: 20, y: 80 }, { x: 74, y: 26 }],
    [{ x: 40, y: 60 }, { x: 40, y: 42 }],
    [{ x: 54, y: 46 }, { x: 68, y: 46 }],
  ],
  heart: [
    [{ x: 50, y: 82 }, { x: 18, y: 52 }, { x: 16, y: 32 }, { x: 30, y: 20 }, { x: 44, y: 24 }, { x: 50, y: 34 }, { x: 56, y: 24 }, { x: 70, y: 20 }, { x: 84, y: 32 }, { x: 82, y: 52 }, { x: 50, y: 82 }],
  ],
  triangle: [
    [{ x: 18, y: 80 }, { x: 18, y: 20 }, { x: 82, y: 80 }, { x: 18, y: 80 }],
    [{ x: 18, y: 66 }, { x: 32, y: 66 }, { x: 32, y: 80 }],
    [{ x: 28, y: 70 }, { x: 28, y: 44 }, { x: 56, y: 70 }, { x: 28, y: 70 }],
  ],
  ruler: [
    [{ x: 14, y: 36 }, { x: 86, y: 36 }, { x: 86, y: 64 }, { x: 14, y: 64 }, { x: 14, y: 36 }],
    [{ x: 28, y: 36 }, { x: 28, y: 48 }],
    [{ x: 42, y: 36 }, { x: 42, y: 54 }],
    [{ x: 56, y: 36 }, { x: 56, y: 48 }],
    [{ x: 70, y: 36 }, { x: 70, y: 54 }],
  ],
  calculator: [
    [{ x: 22, y: 14 }, { x: 78, y: 14 }, { x: 78, y: 86 }, { x: 22, y: 86 }, { x: 22, y: 14 }],
    [{ x: 30, y: 24 }, { x: 70, y: 24 }, { x: 70, y: 40 }, { x: 30, y: 40 }, { x: 30, y: 24 }],
    [{ x: 32, y: 52 }, { x: 44, y: 52 }],
    [{ x: 56, y: 52 }, { x: 68, y: 52 }],
    [{ x: 32, y: 68 }, { x: 44, y: 68 }],
    [{ x: 56, y: 68 }, { x: 68, y: 68 }],
  ],
  pen: [
    [{ x: 20, y: 80 }, { x: 34, y: 76 }, { x: 80, y: 30 }, { x: 70, y: 20 }, { x: 24, y: 66 }, { x: 20, y: 80 }],
    [{ x: 62, y: 28 }, { x: 72, y: 38 }],
    [{ x: 20, y: 84 }, { x: 82, y: 84 }],
  ],
  chat: [
    [{ x: 16, y: 22 }, { x: 84, y: 22 }, { x: 84, y: 66 }, { x: 44, y: 66 }, { x: 24, y: 82 }, { x: 28, y: 66 }, { x: 16, y: 66 }, { x: 16, y: 22 }],
    [{ x: 30, y: 38 }, { x: 70, y: 38 }],
    [{ x: 30, y: 52 }, { x: 58, y: 52 }],
  ],
  bulb: [
    [
      { x: 36, y: 62 },
      { x: 26, y: 46 },
      { x: 28, y: 28 },
      { x: 40, y: 16 },
      { x: 60, y: 16 },
      { x: 72, y: 28 },
      { x: 74, y: 46 },
      { x: 64, y: 62 },
    ],
    [{ x: 38, y: 68 }, { x: 62, y: 68 }],
    [{ x: 40, y: 76 }, { x: 60, y: 76 }],
    [{ x: 44, y: 84 }, { x: 56, y: 84 }],
    [{ x: 50, y: 4 }, { x: 50, y: 10 }],
    [{ x: 14, y: 36 }, { x: 20, y: 38 }],
    [{ x: 86, y: 36 }, { x: 80, y: 38 }],
  ],
  crown: [
    [
      { x: 14, y: 74 },
      { x: 14, y: 34 },
      { x: 34, y: 52 },
      { x: 50, y: 22 },
      { x: 66, y: 52 },
      { x: 86, y: 34 },
      { x: 86, y: 74 },
      { x: 14, y: 74 },
    ],
    [{ x: 18, y: 82 }, { x: 82, y: 82 }],
  ],
  target: [
    makeCircle(50, 50, 36, 16),
    makeCircle(50, 50, 22, 12),
    makeCircle(50, 50, 8, 8),
    [{ x: 82, y: 18 }, { x: 52, y: 48 }],
  ],
  book: [
    [{ x: 14, y: 24 }, { x: 48, y: 30 }, { x: 48, y: 78 }, { x: 14, y: 72 }, { x: 14, y: 24 }],
    [{ x: 86, y: 24 }, { x: 52, y: 30 }, { x: 52, y: 78 }, { x: 86, y: 72 }, { x: 86, y: 24 }],
    [{ x: 22, y: 42 }, { x: 40, y: 45 }],
    [{ x: 22, y: 54 }, { x: 40, y: 57 }],
    [{ x: 60, y: 45 }, { x: 78, y: 42 }],
    [{ x: 60, y: 57 }, { x: 78, y: 54 }],
  ],
  scale: [
    [{ x: 50, y: 16 }, { x: 50, y: 82 }],
    [{ x: 30, y: 82 }, { x: 70, y: 82 }],
    [{ x: 18, y: 30 }, { x: 82, y: 30 }],
    [{ x: 22, y: 30 }, { x: 12, y: 56 }, { x: 32, y: 56 }, { x: 22, y: 30 }],
    [{ x: 78, y: 30 }, { x: 68, y: 56 }, { x: 88, y: 56 }, { x: 78, y: 30 }],
  ],
  clock: [
    makeCircle(50, 50, 36, 16),
    [{ x: 50, y: 50 }, { x: 50, y: 26 }],
    [{ x: 50, y: 50 }, { x: 68, y: 58 }],
  ],
  chart: [
    [{ x: 16, y: 18 }, { x: 16, y: 82 }, { x: 86, y: 82 }],
    [{ x: 26, y: 82 }, { x: 26, y: 56 }, { x: 38, y: 56 }, { x: 38, y: 82 }],
    [{ x: 46, y: 82 }, { x: 46, y: 42 }, { x: 58, y: 42 }, { x: 58, y: 82 }],
    [{ x: 66, y: 82 }, { x: 66, y: 26 }, { x: 78, y: 26 }, { x: 78, y: 82 }],
  ],
  star: [
    [
      { x: 50, y: 12 },
      { x: 61, y: 38 },
      { x: 88, y: 40 },
      { x: 67, y: 58 },
      { x: 74, y: 84 },
      { x: 50, y: 70 },
      { x: 26, y: 84 },
      { x: 33, y: 58 },
      { x: 12, y: 40 },
      { x: 39, y: 38 },
      { x: 50, y: 12 },
    ],
  ],
  trophy: [
    [{ x: 28, y: 20 }, { x: 72, y: 20 }, { x: 66, y: 54 }, { x: 50, y: 64 }, { x: 34, y: 54 }, { x: 28, y: 20 }],
    [{ x: 28, y: 26 }, { x: 14, y: 30 }, { x: 18, y: 46 }, { x: 32, y: 46 }],
    [{ x: 72, y: 26 }, { x: 86, y: 30 }, { x: 82, y: 46 }, { x: 68, y: 46 }],
    [{ x: 50, y: 64 }, { x: 50, y: 80 }],
    [{ x: 32, y: 80 }, { x: 68, y: 80 }],
  ],
  rocket: [
    [{ x: 50, y: 12 }, { x: 66, y: 34 }, { x: 64, y: 68 }, { x: 36, y: 68 }, { x: 34, y: 34 }, { x: 50, y: 12 }],
    [{ x: 34, y: 56 }, { x: 20, y: 74 }, { x: 36, y: 68 }],
    [{ x: 66, y: 56 }, { x: 80, y: 74 }, { x: 64, y: 68 }],
    makeCircle(50, 40, 7, 10),
    [{ x: 42, y: 74 }, { x: 50, y: 88 }, { x: 58, y: 74 }],
  ],
  zap: [
    [{ x: 58, y: 12 }, { x: 26, y: 54 }, { x: 50, y: 54 }, { x: 40, y: 88 }, { x: 74, y: 44 }, { x: 50, y: 44 }, { x: 58, y: 12 }],
  ],
  map: [
    [{ x: 14, y: 24 }, { x: 38, y: 16 }, { x: 62, y: 24 }, { x: 86, y: 16 }, { x: 86, y: 76 }, { x: 62, y: 84 }, { x: 38, y: 76 }, { x: 14, y: 84 }, { x: 14, y: 24 }],
    [{ x: 38, y: 16 }, { x: 38, y: 76 }],
    [{ x: 62, y: 24 }, { x: 62, y: 84 }],
  ],
  flag: [
    [{ x: 24, y: 86 }, { x: 24, y: 14 }],
    [{ x: 24, y: 18 }, { x: 78, y: 18 }, { x: 68, y: 36 }, { x: 78, y: 54 }, { x: 24, y: 54 }],
  ],
  shield: [
    [{ x: 50, y: 14 }, { x: 80, y: 26 }, { x: 76, y: 60 }, { x: 50, y: 86 }, { x: 24, y: 60 }, { x: 20, y: 26 }, { x: 50, y: 14 }],
    [{ x: 36, y: 50 }, { x: 46, y: 62 }, { x: 66, y: 38 }],
  ],
  award: [
    makeCircle(50, 38, 22, 16),
    [{ x: 38, y: 58 }, { x: 30, y: 86 }, { x: 44, y: 78 }, { x: 50, y: 86 }, { x: 50, y: 60 }],
    [{ x: 62, y: 58 }, { x: 70, y: 86 }, { x: 56, y: 78 }, { x: 50, y: 86 }],
  ],
  mosque: [
    [{ x: 18, y: 84 }, { x: 82, y: 84 }],
    [{ x: 26, y: 84 }, { x: 26, y: 54 }, { x: 74, y: 54 }, { x: 74, y: 84 }],
    [{ x: 30, y: 54 }, { x: 34, y: 36 }, { x: 50, y: 24 }, { x: 66, y: 36 }, { x: 70, y: 54 }],
    [{ x: 50, y: 24 }, { x: 50, y: 14 }],
    [{ x: 44, y: 84 }, { x: 44, y: 66 }, { x: 50, y: 60 }, { x: 56, y: 66 }, { x: 56, y: 84 }],
  ],
  brain: [
    [{ x: 50, y: 20 }, { x: 50, y: 80 }],
    [{ x: 50, y: 22 }, { x: 32, y: 22 }, { x: 20, y: 36 }, { x: 22, y: 56 }, { x: 32, y: 74 }, { x: 50, y: 78 }],
    [{ x: 50, y: 22 }, { x: 68, y: 22 }, { x: 80, y: 36 }, { x: 78, y: 56 }, { x: 68, y: 74 }, { x: 50, y: 78 }],
    [{ x: 32, y: 40 }, { x: 42, y: 46 }],
    [{ x: 68, y: 40 }, { x: 58, y: 46 }],
    [{ x: 30, y: 58 }, { x: 42, y: 62 }],
    [{ x: 70, y: 58 }, { x: 58, y: 62 }],
  ],
  laptop: [
    [{ x: 22, y: 24 }, { x: 78, y: 24 }, { x: 78, y: 64 }, { x: 22, y: 64 }, { x: 22, y: 24 }],
    [{ x: 12, y: 74 }, { x: 22, y: 64 }, { x: 78, y: 64 }, { x: 88, y: 74 }, { x: 12, y: 74 }],
  ],
};

export function pickIconForLayout(
  layout: string,
  subject = "",
  customIcon?: string
): string {
  if (customIcon && customIcon !== "auto" && ICON_STROKES[customIcon]) {
    return customIcon;
  }
  const s = subject.toLowerCase();
  if (layout === "cover") {
    if (s.includes("تاريخ")) return "pyramid";
    if (s.includes("دراسات") || s.includes("جغراف")) return "globe";
    if (s.includes("كيمياء")) return "flask";
    if (s.includes("أحياء") || s.includes("احياء")) return "dna";
    if (s.includes("علوم") || s.includes("فيزياء")) return "atom";
    if (s.includes("رياض") || s.includes("جبر") || s.includes("هندسة")) return "triangle";
    if (s.includes("عرب") || s.includes("انجل") || s.includes("لغة")) return "book";
    if (s.includes("حاسب") || s.includes("تكنولوجيا") || s.includes("برمج")) return "laptop";
    if (s.includes("دين") || s.includes("إسلام") || s.includes("اسلام") || s.includes("قرآن")) return "mosque";
    if (s.includes("معلومة") || s.includes("سريع") || s.includes("دقيقة")) return "zap";
    return "crown";
  }
  if (layout === "compare") return "scale";
  if (layout === "timeline") return "clock";
  if (layout === "rule") return "star";
  if (layout === "stats") return "chart";
  if (layout === "quiz") return "target";
  return "bulb";
}

export function drawProgressiveStrokeIcon(
  ctx: CanvasRenderingContext2D,
  iconKey: string,
  x: number,
  y: number,
  size: number,
  progress: number,
  strokeColor: string,
  lineWidth = 4
): { tipX: number; tipY: number } | null {
  const paths = ICON_STROKES[iconKey] || ICON_STROKES.bulb;
  const clamped = Math.max(0, Math.min(1, progress));
  if (clamped <= 0) return null;

  const scale = size / 100;
  let totalSegments = 0;
  for (const p of paths) totalSegments += Math.max(0, p.length - 1);
  if (totalSegments === 0) return null;

  const targetSeg = clamped * totalSegments;
  let drawn = 0;
  let tipX = x + 50 * scale;
  let tipY = y + 50 * scale;

  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const path of paths) {
    if (drawn >= targetSeg) break;
    ctx.beginPath();
    for (let i = 0; i < path.length - 1; i++) {
      const p0 = path[i];
      const p1 = path[i + 1];
      const x0 = x + p0.x * scale;
      const y0 = y + p0.y * scale;
      const x1 = x + p1.x * scale;
      const y1 = y + p1.y * scale;
      if (i === 0) ctx.moveTo(x0, y0);

      if (drawn + 1 <= targetSeg) {
        ctx.lineTo(x1, y1);
        tipX = x1;
        tipY = y1;
        drawn += 1;
      } else {
        const frac = Math.max(0, targetSeg - drawn);
        const mx = x0 + (x1 - x0) * frac;
        const my = y0 + (y1 - y0) * frac;
        ctx.lineTo(mx, my);
        tipX = mx;
        tipY = my;
        drawn = targetSeg;
        break;
      }
    }
    ctx.stroke();
  }

  ctx.restore();
  return { tipX, tipY };
}
