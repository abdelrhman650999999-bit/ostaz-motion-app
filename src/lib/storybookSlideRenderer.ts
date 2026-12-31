import { CanvasSlide } from "@/components/WhiteboardCanvas";
import { formatScientificText } from "@/lib/formulaFormatter";
import { pickLuxuryScene, renderLuxuryScenePNG } from "@/lib/luxuryArtEngine";

export interface StorybookThemeSpec {
  id: string;
  isLight: boolean;
  bg1: string;
  bg2: string;
  glow1: string;
  glow2: string;
  cardBg: string;
  cardBorder: string;
  cardShadow: string;
  ink: string;
  subInk: string;
  accent: string;
  accent2: string;
  accents: string[];
  badgeText: string;
}

const STORYBOOK_THEMES: Record<string, StorybookThemeSpec> = {
  royal: {
    id: "royal",
    isLight: false,
    bg1: "#090F1F",
    bg2: "#13203E",
    glow1: "#F59E0B",
    glow2: "#38BDF8",
    cardBg: "rgba(23, 37, 74, 0.90)",
    cardBorder: "rgba(251, 191, 36, 0.42)",
    cardShadow: "rgba(2, 6, 23, 0.55)",
    ink: "#FFFFFF",
    subInk: "#CBD5E1",
    accent: "#F59E0B",
    accent2: "#38BDF8",
    accents: ["#F59E0B", "#38BDF8", "#10B981", "#A855F7", "#F97316"],
    badgeText: "#0F172A",
  },
  modern: {
    id: "modern",
    isLight: true,
    bg1: "#FAF7F2",
    bg2: "#EFF6FF",
    glow1: "#3B82F6",
    glow2: "#F97316",
    cardBg: "rgba(255, 255, 255, 0.94)",
    cardBorder: "rgba(15, 23, 42, 0.1)",
    cardShadow: "rgba(15, 23, 42, 0.12)",
    ink: "#0F172A",
    subInk: "#475569",
    accent: "#2563EB",
    accent2: "#F97316",
    accents: ["#2563EB", "#F97316", "#059669", "#7C3AED", "#E11D48"],
    badgeText: "#FFFFFF",
  },
  academic: {
    id: "academic",
    isLight: false,
    bg1: "#05221A",
    bg2: "#0B3A2C",
    glow1: "#10B981",
    glow2: "#FBBF24",
    cardBg: "rgba(8, 42, 32, 0.86)",
    cardBorder: "rgba(52, 211, 153, 0.28)",
    cardShadow: "rgba(2, 18, 12, 0.55)",
    ink: "#FEFCE8",
    subInk: "#A7F3D0",
    accent: "#FBBF24",
    accent2: "#34D399",
    accents: ["#FBBF24", "#34D399", "#38BDF8", "#FB923C", "#A78BFA"],
    badgeText: "#05221A",
  },
  cyber: {
    id: "cyber",
    isLight: false,
    bg1: "#0B0820",
    bg2: "#1B1145",
    glow1: "#22D3EE",
    glow2: "#E879F9",
    cardBg: "rgba(22, 16, 56, 0.84)",
    cardBorder: "rgba(34, 211, 238, 0.34)",
    cardShadow: "rgba(5, 3, 20, 0.6)",
    ink: "#F8FAFC",
    subInk: "#C4B5FD",
    accent: "#22D3EE",
    accent2: "#E879F9",
    accents: ["#22D3EE", "#E879F9", "#A855F7", "#FACC15", "#34D399"],
    badgeText: "#0B0820",
  },
  sunset: {
    id: "sunset",
    isLight: true,
    bg1: "#FFFBF5",
    bg2: "#FEF3C7",
    glow1: "#F97316",
    glow2: "#0D9488",
    cardBg: "rgba(255, 255, 255, 0.95)",
    cardBorder: "rgba(234, 88, 12, 0.16)",
    cardShadow: "rgba(180, 83, 9, 0.12)",
    ink: "#1E1B4B",
    subInk: "#57534E",
    accent: "#EA580C",
    accent2: "#0D9488",
    accents: ["#EA580C", "#0D9488", "#D97706", "#2563EB", "#DB2777"],
    badgeText: "#FFFFFF",
  },
  pharaonic: {
    id: "pharaonic",
    isLight: false,
    bg1: "#0A1733",
    bg2: "#162C56",
    glow1: "#EAB308",
    glow2: "#06B6D4",
    cardBg: "rgba(14, 30, 62, 0.88)",
    cardBorder: "rgba(234, 179, 8, 0.42)",
    cardShadow: "rgba(3, 8, 22, 0.6)",
    ink: "#FEF9C3",
    subInk: "#BAE6FD",
    accent: "#EAB308",
    accent2: "#06B6D4",
    accents: ["#EAB308", "#06B6D4", "#F59E0B", "#38BDF8", "#F97316"],
    badgeText: "#0A1733",
  },
};

function resolveTheme(themeId?: string): StorybookThemeSpec {
  const key = (themeId || "royal").toLowerCase();
  if (STORYBOOK_THEMES[key]) return STORYBOOK_THEMES[key];
  if (key.includes("light") || key.includes("white") || key.includes("paper")) return STORYBOOK_THEMES.modern;
  if (key.includes("green") || key.includes("emerald") || key.includes("chalk")) return STORYBOOK_THEMES.academic;
  if (key.includes("neon") || key.includes("purple") || key.includes("violet")) return STORYBOOK_THEMES.cyber;
  if (key.includes("warm") || key.includes("orange") || key.includes("pop")) return STORYBOOK_THEMES.sunset;
  if (key.includes("gold") || key.includes("egypt")) return STORYBOOK_THEMES.pharaonic;
  return STORYBOOK_THEMES.royal;
}

function loadImageAsync(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function wrapArabicLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length + 4) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 3 ? `${last.slice(0, -1)}…` : `${last}…`;
  }
  return lines;
}

function drawAutoFitArabicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: {
    fontFamily: string;
    maxSize: number;
    minSize: number;
    maxLines: number;
    color: string;
    align?: CanvasTextAlign;
    weight?: string;
    shadow?: boolean;
    highlightColor?: string;
  }
) {
  const clean = formatScientificText(text || "").trim();
  if (!clean) return;
  const weight = opts.weight || "800";
  const align = opts.align || "right";

  let chosenSize = opts.minSize;
  let chosenLines: string[] = [clean];

  for (let size = opts.maxSize; size >= opts.minSize; size -= 2) {
    ctx.font = `${weight} ${size}px ${opts.fontFamily}`;
    const lines = wrapArabicLines(ctx, clean, w, opts.maxLines);
    const lineHeight = size * 1.35;
    const totalH = lines.length * lineHeight;
    const widest = lines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);
    if (totalH <= h && widest <= w + 6) {
      chosenSize = size;
      chosenLines = lines;
      break;
    }
    chosenSize = size;
    chosenLines = lines;
  }

  ctx.save();
  ctx.direction = "rtl";
  ctx.font = `${weight} ${chosenSize}px ${opts.fontFamily}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  if (opts.shadow) {
    ctx.shadowColor = "rgba(2, 6, 23, 0.5)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
  }

  const lineHeight = chosenSize * 1.35;
  const totalH = chosenLines.length * lineHeight;
  const startY = y + (h - totalH) / 2 + lineHeight / 2;
  const anchorX = align === "right" ? x + w : align === "left" ? x : x + w / 2;

  const hlColor = opts.highlightColor || "";
  for (let i = 0; i < chosenLines.length; i++) {
    const line = chosenLines[i];
    const ly = startY + i * lineHeight;
    if (hlColor && i === 0 && align === "right" && line.includes(":")) {
      const colonIdx = line.indexOf(":");
      if (colonIdx > 1 && colonIdx < 34) {
        const lead = line.slice(0, colonIdx + 1);
        const rest = line.slice(colonIdx + 1);
        ctx.font = `900 ${chosenSize}px ${opts.fontFamily}`;
        ctx.fillStyle = hlColor;
        ctx.fillText(lead, anchorX, ly);
        const leadW = ctx.measureText(lead).width;
        ctx.font = `${weight} ${chosenSize}px ${opts.fontFamily}`;
        ctx.fillStyle = opts.color;
        ctx.fillText(rest, anchorX - leadW, ly);
        continue;
      }
    }
    ctx.fillStyle = opts.color;
    ctx.fillText(line, anchorX, ly);
  }
  ctx.restore();
}

function drawDesignerCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: StorybookThemeSpec,
  opts?: {
    accentColor?: string;
    fill?: string;
    radius?: number;
    accentSide?: "right" | "top" | "none";
  }
) {
  const radius = opts?.radius ?? 24;
  const accent = opts?.accentColor || theme.accent;
  const accentSide = opts?.accentSide ?? "right";

  ctx.save();
  ctx.shadowColor = theme.cardShadow;
  ctx.shadowBlur = theme.isLight ? 28 : 26;
  ctx.shadowOffsetY = theme.isLight ? 12 : 10;

  drawRoundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = opts?.fill || theme.cardBg;
  ctx.fill();

  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.lineWidth = theme.isLight ? 1.8 : 1.5;
  ctx.strokeStyle = theme.cardBorder;
  ctx.stroke();

  // Subtle top glossy light catch + Apple VisionOS specular top-edge rim
  const sheen = ctx.createLinearGradient(x, y, x, y + Math.min(84, h * 0.44));
  sheen.addColorStop(0, theme.isLight ? "rgba(255, 255, 255, 0.84)" : "rgba(255, 255, 255, 0.12)");
  sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  drawRoundRect(ctx, x + 2, y + 2, w - 4, Math.min(84, h * 0.44), radius);
  ctx.fillStyle = sheen;
  ctx.fill();

  const rimGrad = ctx.createLinearGradient(x + 24, y, x + w - 24, y);
  rimGrad.addColorStop(0, "rgba(255,255,255,0)");
  rimGrad.addColorStop(0.5, theme.isLight ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.34)");
  rimGrad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + Math.min(radius + 10, w * 0.2), y + 1.5);
  ctx.lineTo(x + w - Math.min(radius + 10, w * 0.2), y + 1.5);
  ctx.stroke();

  if (accentSide === "right") {
    drawRoundRect(ctx, x + w - 8, y + 18, 5, h - 36, 3);
    ctx.fillStyle = accent;
    ctx.fill();
  } else if (accentSide === "top") {
    drawRoundRect(ctx, x + 26, y + 2, w - 52, 5.5, 3);
    ctx.fillStyle = accent;
    ctx.fill();
  }

  ctx.restore();
}

function drawDesignerBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  theme: StorybookThemeSpec,
  idx: number
) {
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, theme.bg1);
  grad.addColorStop(1, theme.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Luxury top editorial studio ribbon across full width
  const topRibbon = ctx.createLinearGradient(0, 0, W, 0);
  topRibbon.addColorStop(0, theme.accent2);
  topRibbon.addColorStop(0.5, theme.accent);
  topRibbon.addColorStop(1, theme.accent2);
  ctx.fillStyle = topRibbon;
  ctx.fillRect(0, 0, W, 8);

  // Soft studio ambient color orbs (modern Canva Pro / Gamma aesthetic)
  const orb1X = idx % 2 === 0 ? W * 0.14 : W * 0.86;
  const orb1 = ctx.createRadialGradient(orb1X, H * 0.22, 20, orb1X, H * 0.22, 460);
  orb1.addColorStop(0, `${theme.glow1}${theme.isLight ? "22" : "2c"}`);
  orb1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, W, H);

  const orb2X = idx % 2 === 0 ? W * 0.84 : W * 0.18;
  const orb2 = ctx.createRadialGradient(orb2X, H * 0.82, 20, orb2X, H * 0.82, 480);
  orb2.addColorStop(0, `${theme.glow2}${theme.isLight ? "1e" : "26"}`);
  orb2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative geometric accent rings (clean modern infographic feel)
  ctx.save();
  ctx.strokeStyle = theme.isLight ? "rgba(15, 23, 42, 0.05)" : "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W * 0.08, H * 0.14, 150, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W * 0.08, H * 0.14, 210, 0, Math.PI * 2);
  ctx.stroke();

  // Bespoke Signature Architectural Art per Theme
  if (theme.id === "pharaonic") {
    // Golden geometric heritage border strip + subtle desert pyramid horizon silhouette
    ctx.strokeStyle = "rgba(234, 179, 8, 0.22)";
    ctx.lineWidth = 2;
    for (let dx = 40; dx < W - 40; dx += 48) {
      ctx.beginPath();
      ctx.moveTo(dx, 18);
      ctx.lineTo(dx + 14, 10);
      ctx.lineTo(dx + 28, 18);
      ctx.lineTo(dx + 14, 26);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(234, 179, 8, 0.055)";
    ctx.beginPath();
    ctx.moveTo(40, H);
    ctx.lineTo(220, H - 220);
    ctx.lineTo(400, H);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(290, H);
    ctx.lineTo(420, H - 150);
    ctx.lineTo(550, H);
    ctx.closePath();
    ctx.fill();
  } else if (theme.id === "cyber") {
    // Futuristic 3D perspective neon cyber grid + hex accents
    ctx.strokeStyle = "rgba(34, 211, 238, 0.1)";
    ctx.lineWidth = 1.2;
    for (let y = H * 0.62; y < H; y += 34) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    for (let x = -200; x <= W + 200; x += 140) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + (x - W / 2) * 0.35, H * 0.62);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
  } else if (theme.id === "academic") {
    // Subtle 8-point Andalusian geometric star lattice in bottom-left
    ctx.strokeStyle = "rgba(251, 191, 36, 0.12)";
    ctx.lineWidth = 1.6;
    const sx = 140;
    const sy = H - 140;
    for (let rot = 0; rot < 2; rot++) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate((rot * Math.PI) / 4);
      ctx.strokeRect(-72, -72, 144, 144);
      ctx.restore();
    }
  } else if (theme.isLight) {
    // Editorial Canva Pro / Kurzgesagt layered soft waves + floating capsules
    ctx.fillStyle = `${theme.glow1}12`;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.84);
    ctx.bezierCurveTo(W * 0.25, H * 0.72, W * 0.55, H * 0.96, W, H * 0.78);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = `${theme.glow2}28`;
    ctx.lineWidth = 3;
    drawRoundRect(ctx, W - 210, 44, 130, 32, 16);
    ctx.stroke();
  } else {
    // Royal Cinema architectural gold radial arcs
    ctx.strokeStyle = "rgba(251, 191, 36, 0.1)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(W * 0.92, H * 0.12, 260, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W * 0.92, H * 0.12, 340, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle modern dot grid accent in top-left corner
  ctx.fillStyle = theme.isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.08)";
  for (let gx = 0; gx < 6; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      ctx.beginPath();
      ctx.arc(54 + gx * 22, 48 + gy * 22, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function extractStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object") {
        const o = item as Record<string, unknown>;
        const k = String(o.title || o.label || o.year || "").trim();
        const v = String(o.text || o.desc || o.description || o.value || "").trim();
        return k && v ? `${k}: ${v}` : v || k;
      }
      return String(item || "").trim();
    })
    .filter(Boolean);
}

/**
 * v122 Designer Studio PRO Slide Renderer (1600x900 HD)
 * 6 Distinct Luxury Themes (Light Magazine, Sunset Pop, Royal Cinema, Cyber Neon, Emerald Academic, Pharaonic Gold)
 * + Bento Grids, Vertical Infographic Pillars, Connected Bezier Mindmaps, Visual Milestone Timelines,
 *   Kahoot-Style 2x2 Quiz Arenas, VS Compare Medallions, Spotlight Rules & Gradient Bar Charts.
 */
export async function renderStorybookSlideHD(params: {
  slide: CanvasSlide;
  idx: number;
  totalSlides: number;
  lessonTitle: string;
  subject: string;
  grade: string;
  brandName: string;
  fontFamily?: string;
  themeId?: string;
  fallbackSceneBgUrl?: string;
}): Promise<string> {
  const {
    slide,
    idx,
    totalSlides,
    lessonTitle,
    subject,
    grade,
    brandName,
    fontFamily = "Cairo, Tajawal, sans-serif",
    themeId = "royal",
    fallbackSceneBgUrl = "",
  } = params;

  if (typeof document === "undefined") return "";
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {
    // ignore font ready timeout
  }

  const W = 1600;
  const H = 900;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const baseTheme = resolveTheme(themeId);
  const c = (slide.content || {}) as Record<string, unknown>;
  const ownSceneBgUrl =
    typeof c.sceneBgUrl === "string" && c.sceneBgUrl.startsWith("data:image")
      ? c.sceneBgUrl
      : "";
  const sceneBgUrl =
    ownSceneBgUrl ||
    (fallbackSceneBgUrl && fallbackSceneBgUrl.startsWith("data:image")
      ? fallbackSceneBgUrl
      : "");

  const isCover = slide.layout === "cover";
  const isFullWidthLayout =
    slide.layout === "compare" ||
    slide.layout === "table" ||
    slide.layout === "chart" ||
    slide.layout === "mindmap" ||
    slide.layout === "bilingual" ||
    slide.layout === "timeline" ||
    slide.layout === "quiz" ||
    slide.layout === "stats";

  // 1. BACKGROUND + 3D ARTWORK OR DESIGNER STUDIO STAGE
  const bgImg = sceneBgUrl ? await loadImageAsync(sceneBgUrl) : null;
  const hasReal3D = Boolean(bgImg);

  // When a real 3D photo is full-bleed on a light theme, keep cards bright crisp glass or dark cinema veil
  const activeTheme: StorybookThemeSpec = hasReal3D && baseTheme.isLight
    ? {
        ...baseTheme,
        ink: "#0F172A",
        subInk: "#334155",
        cardBg: "rgba(255, 255, 255, 0.93)",
      }
    : baseTheme;

  if (bgImg) {
    const scale = Math.max(W / bgImg.width, H / bgImg.height);
    const dw = bgImg.width * scale;
    const dh = bgImg.height * scale;
    ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);

    if (isCover) {
      const covScrim = ctx.createLinearGradient(0, 0, 0, H);
      covScrim.addColorStop(0, "rgba(6, 11, 25, 0.14)");
      covScrim.addColorStop(0.46, "rgba(6, 11, 25, 0.44)");
      covScrim.addColorStop(1, "rgba(6, 11, 25, 0.94)");
      ctx.fillStyle = covScrim;
      ctx.fillRect(0, 0, W, H);

      const rtlScrim = ctx.createLinearGradient(0, 0, W, 0);
      rtlScrim.addColorStop(0, "rgba(6, 11, 25, 0.02)");
      rtlScrim.addColorStop(0.52, "rgba(6, 11, 25, 0.30)");
      rtlScrim.addColorStop(1, "rgba(6, 11, 25, 0.72)");
      ctx.fillStyle = rtlScrim;
      ctx.fillRect(0, 0, W, H);
    } else if (isFullWidthLayout) {
      if (baseTheme.isLight) {
        const lightWash = ctx.createLinearGradient(0, 0, W, H);
        lightWash.addColorStop(0, "rgba(250, 247, 242, 0.86)");
        lightWash.addColorStop(1, "rgba(250, 247, 242, 0.93)");
        ctx.fillStyle = lightWash;
        ctx.fillRect(0, 0, W, H);
      } else {
        const fullScrim = ctx.createLinearGradient(0, 0, 0, H);
        fullScrim.addColorStop(0, "rgba(7, 12, 26, 0.82)");
        fullScrim.addColorStop(0.5, "rgba(7, 12, 26, 0.70)");
        fullScrim.addColorStop(1, "rgba(7, 12, 26, 0.88)");
        ctx.fillStyle = fullScrim;
        ctx.fillRect(0, 0, W, H);
      }
    } else {
      // v124 Apple Keynote 3D Floating Diorama Stage
      ctx.fillStyle = baseTheme.isLight ? "rgba(250, 247, 242, 0.90)" : "rgba(7, 12, 26, 0.86)";
      ctx.fillRect(0, 0, W, H);
      drawDesignerBackdrop(ctx, W, H, activeTheme, idx);

      const fx = 62;
      const fy = 128;
      const fw = 532;
      const fh = 636;
      const fr = 32;

      ctx.save();
      ctx.shadowColor = baseTheme.isLight ? "rgba(180, 83, 9, 0.16)" : "rgba(0, 0, 0, 0.65)";
      ctx.shadowBlur = baseTheme.isLight ? 34 : 42;
      ctx.shadowOffsetY = 16;
      drawRoundRect(ctx, fx, fy, fw, fh, fr);
      ctx.fillStyle = baseTheme.isLight ? "#FFFFFF" : "#090F1E";
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundRect(ctx, fx, fy, fw, fh, fr);
      ctx.clip();
      const fScale = Math.max(fw / bgImg.width, fh / bgImg.height);
      const fdw = bgImg.width * fScale;
      const fdh = bgImg.height * fScale;
      ctx.drawImage(bgImg, fx + (fw - fdw) / 2, fy + (fh - fdh) / 2, fdw, fdh);

      const footGrad = ctx.createLinearGradient(fx, fy + fh - 120, fx, fy + fh);
      footGrad.addColorStop(0, baseTheme.isLight ? "rgba(255, 251, 245, 0)" : "rgba(7, 12, 26, 0)");
      footGrad.addColorStop(1, baseTheme.isLight ? "rgba(30, 27, 75, 0.58)" : "rgba(7, 12, 26, 0.78)");
      ctx.fillStyle = footGrad;
      ctx.fillRect(fx, fy + fh - 120, fw, 120);

      const glare = ctx.createLinearGradient(fx, fy, fx + fw * 0.65, fy + fh * 0.4);
      glare.addColorStop(0, "rgba(255, 255, 255, 0.16)");
      glare.addColorStop(0.5, "rgba(255, 255, 255, 0.03)");
      glare.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = glare;
      ctx.fillRect(fx, fy, fw, fh);
      ctx.restore();

      ctx.save();
      drawRoundRect(ctx, fx, fy, fw, fh, fr);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = `${activeTheme.accent}aa`;
      ctx.stroke();

      const tagLabel = `✦  رسمة توضيحية للشرح`;
      ctx.font = `800 18px ${fontFamily}`;
      const tagW = Math.min(fw - 48, ctx.measureText(tagLabel).width + 38);
      drawRoundRect(ctx, fx + fw - tagW - 22, fy + fh - 56, tagW, 36, 18);
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `${activeTheme.accent}bb`;
      ctx.stroke();
      ctx.fillStyle = "#FEF08A";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(tagLabel, fx + fw - 40, fy + fh - 38);
      ctx.restore();
    }
  } else {
    drawDesignerBackdrop(ctx, W, H, activeTheme, idx);
    // For non-full-width slides WITHOUT 3D art, render a sleek floating editorial art card on cover only;
    // on content slides use full-width Bento Grids / Vertical Pillars so it looks like a $1,000 agency deck!
    if (isCover) {
      const sceneId = pickLuxuryScene(
        slide.title || lessonTitle,
        slide.subtitle || "",
        subject,
        "cover",
        idx
      );
      const artData = renderLuxuryScenePNG(
        sceneId,
        {
          isDark: !activeTheme.isLight,
          cardBg: activeTheme.isLight ? "FFFFFF" : "0F172A",
          cardAlt: activeTheme.isLight ? "F1F5F9" : "1E293B",
          accent: activeTheme.accent.replace("#", ""),
          accent2: activeTheme.accent2.replace("#", ""),
        },
        subject || "درس مرئي",
        false
      );
      const artImg = await loadImageAsync(artData);
      if (artImg) {
        ctx.save();
        ctx.shadowColor = activeTheme.cardShadow;
        ctx.shadowBlur = 36;
        drawRoundRect(ctx, 84, 150, 480, 560, 34);
        ctx.fillStyle = activeTheme.cardBg;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = activeTheme.accent;
        ctx.stroke();
        ctx.clip();
        ctx.drawImage(artImg, 84, 150, 480, 560);
        ctx.restore();
      }
    }
  }

  const titleStr = formatScientificText(slide.title || lessonTitle || `شريحة ${idx + 1}`);
  const subStr = formatScientificText(slide.subtitle || "");
  const metaPill = [subject, grade].filter(Boolean).join("  •  ");

  // =========================================================================
  // COVER SLIDE — Magazine / Cinema Hero
  // =========================================================================
  if (isCover) {
    const coverTextColor = hasReal3D ? "#FFFFFF" : activeTheme.ink;
    const coverSubColor = hasReal3D ? "#E2E8F0" : activeTheme.subInk;
    const coverRight = W - 90;
    const coverBoxX = hasReal3D ? 140 : 620;
    const coverBoxW = coverRight - coverBoxX;

    if (metaPill) {
      ctx.save();
      ctx.font = `800 22px ${fontFamily}`;
      ctx.direction = "rtl";
      const pw = Math.min(540, ctx.measureText(metaPill).width + 58);
      drawRoundRect(ctx, coverRight - pw, hasReal3D ? 72 : 165, pw, 50, 25);
      ctx.fillStyle = activeTheme.accent;
      ctx.fill();
      ctx.fillStyle = activeTheme.badgeText;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(metaPill, coverRight - 28, hasReal3D ? 97 : 190);
      ctx.restore();
    }

    const titleTop = hasReal3D ? 440 : 255;
    drawRoundRect(ctx, coverRight - 130, titleTop - 22, 130, 7, 4);
    ctx.fillStyle = activeTheme.accent;
    ctx.fill();

    drawAutoFitArabicText(ctx, titleStr, coverBoxX, titleTop, coverBoxW, 210, {
      fontFamily,
      maxSize: 74,
      minSize: 38,
      maxLines: 3,
      color: coverTextColor,
      align: "right",
      weight: "900",
      shadow: hasReal3D || !activeTheme.isLight,
    });

    if (subStr) {
      drawAutoFitArabicText(ctx, subStr, coverBoxX, titleTop + 216, coverBoxW, 92, {
        fontFamily,
        maxSize: 32,
        minSize: 20,
        maxLines: 2,
        color: coverSubColor,
        align: "right",
        weight: "700",
      });
    }

    // Bottom luxury info bar (Brand + Slide Count Pill)
    ctx.save();
    ctx.font = `800 22px ${fontFamily}`;
    ctx.direction = "rtl";
    const infoTxt = `✦  ${brandName || "أستاذ موشن PRO"}   |   ${totalSlides} شريحة تفاعلية`;
    const iw = Math.min(620, ctx.measureText(infoTxt).width + 52);
    drawRoundRect(ctx, coverRight - iw, H - 94, iw, 52, 26);
    ctx.fillStyle = hasReal3D ? "rgba(15, 23, 42, 0.78)" : `${activeTheme.accent}1f`;
    ctx.fill();
    ctx.strokeStyle = `${activeTheme.accent}80`;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = hasReal3D ? "#FEF08A" : activeTheme.accent;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(infoTxt, coverRight - 26, H - 68);
    ctx.restore();

    return canvas.toDataURL("image/jpeg", 0.92);
  }

  // =========================================================================
  // CONTENT SLIDE — Clean Editorial Header
  // =========================================================================
  // Use full-width Bento/Infographic stage whenever layout is wide OR no 3D photo on left!
  const useSplitStage = hasReal3D && !isFullWidthLayout;
  const contentX = useSplitStage ? 640 : 84;
  const contentW = useSplitStage ? W - 714 : W - 168;

  if (metaPill) {
    ctx.save();
    ctx.font = `800 19px ${fontFamily}`;
    ctx.direction = "rtl";
    const mw = Math.min(460, ctx.measureText(metaPill).width + 36);
    drawRoundRect(ctx, contentX + contentW - mw, 42, mw, 36, 18);
    ctx.fillStyle = `${activeTheme.accent}26`;
    ctx.fill();
    ctx.strokeStyle = `${activeTheme.accent}70`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = activeTheme.accent;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(metaPill, contentX + contentW - 18, 60);
    ctx.restore();
  }

  drawAutoFitArabicText(ctx, titleStr, contentX, 88, contentW, subStr ? 80 : 94, {
    fontFamily,
    maxSize: 48,
    minSize: 26,
    maxLines: 2,
    color: activeTheme.ink,
    align: "right",
    weight: "900",
    shadow: !activeTheme.isLight,
  });

  if (subStr) {
    drawAutoFitArabicText(ctx, subStr, contentX, 170, contentW, 44, {
      fontFamily,
      maxSize: 24,
      minSize: 16,
      maxLines: 1,
      color: activeTheme.subInk,
      align: "right",
      weight: "700",
    });
  }

  const lineY = subStr ? 222 : 192;
  const barGrad = ctx.createLinearGradient(contentX + contentW, lineY, contentX + contentW - 150, lineY);
  barGrad.addColorStop(0, activeTheme.accent);
  barGrad.addColorStop(1, activeTheme.accent2);
  drawRoundRect(ctx, contentX + contentW - 150, lineY, 150, 5.5, 3);
  ctx.fillStyle = barGrad;
  ctx.fill();

  const bodyTop = lineY + 28;
  const bodyBottom = H - 70;
  const availH = bodyBottom - bodyTop;

  // =========================================================================
  // LAYOUT 1: COMPARE (Side-by-side Cards + Glowing Central VS Medallion!)
  // =========================================================================
  if (slide.layout === "compare") {
    const leftTitle = String(c.leftTitle || "الجانب الأول");
    const rightTitle = String(c.rightTitle || "الجانب الثاني");
    const leftItems = extractStringArray(c.leftItems);
    const rightItems = extractStringArray(c.rightItems);
    const colGap = 54;
    const colW = (contentW - colGap) / 2;

    const cols = [
      { x: contentX + colW + colGap, title: leftTitle, items: leftItems, accent: activeTheme.accent },
      { x: contentX, title: rightTitle, items: rightItems, accent: activeTheme.accent2 },
    ];

    for (const col of cols) {
      drawDesignerCard(ctx, col.x, bodyTop, colW, availH, activeTheme, {
        accentColor: col.accent,
        accentSide: "top",
        radius: 26,
      });

      drawAutoFitArabicText(ctx, col.title, col.x + 30, bodyTop + 26, colW - 60, 58, {
        fontFamily,
        maxSize: 32,
        minSize: 20,
        maxLines: 1,
        color: col.accent,
        align: "right",
        weight: "900",
      });

      ctx.fillStyle = activeTheme.isLight ? "rgba(15,23,42,0.08)" : "rgba(255,255,255,0.1)";
      ctx.fillRect(col.x + 30, bodyTop + 94, colW - 60, 1.5);

      const items = col.items.length ? col.items.slice(0, 5) : ["—"];
      const listAreaH = availH - 124;
      const itemGap = 14;
      const rowH = Math.min(104, (listAreaH - itemGap * (items.length - 1)) / items.length);
      const totalUsedH = items.length * rowH + (items.length - 1) * itemGap;
      const startListY = bodyTop + 108 + Math.max(0, (listAreaH - totalUsedH) / 2);

      items.forEach((it, i) => {
        const iy = startListY + i * (rowH + itemGap);
        ctx.save();
        drawRoundRect(ctx, col.x + 24, iy, colW - 48, rowH, 16);
        ctx.fillStyle = activeTheme.isLight ? "rgba(15, 23, 42, 0.03)" : "rgba(255, 255, 255, 0.045)";
        ctx.fill();
        ctx.fillStyle = col.accent;
        ctx.beginPath();
        ctx.arc(col.x + colW - 44, iy + rowH / 2, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawAutoFitArabicText(ctx, it, col.x + 36, iy + 6, colW - 96, rowH - 12, {
          fontFamily,
          maxSize: 26,
          minSize: 17,
          maxLines: 2,
          color: activeTheme.ink,
          align: "right",
          weight: "800",
          highlightColor: col.accent,
        });
      });
    }

    // Glowing VS medallion in the center between both cards!
    const vsX = contentX + colW + colGap / 2;
    const vsY = bodyTop + availH / 2;
    ctx.save();
    ctx.shadowColor = activeTheme.cardShadow;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(vsX, vsY, 36, 0, Math.PI * 2);
    const vsGrad = ctx.createLinearGradient(vsX - 36, vsY - 36, vsX + 36, vsY + 36);
    vsGrad.addColorStop(0, activeTheme.accent);
    vsGrad.addColorStop(1, activeTheme.accent2);
    ctx.fillStyle = vsGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = activeTheme.isLight ? "#FFFFFF" : "#0F172A";
    ctx.stroke();
    ctx.restore();
    drawAutoFitArabicText(ctx, "VS", vsX - 30, vsY - 22, 60, 44, {
      fontFamily,
      maxSize: 24,
      minSize: 16,
      maxLines: 1,
      color: "#FFFFFF",
      align: "center",
      weight: "900",
    });

  // =========================================================================
  // LAYOUT 2: GOLDEN RULE (Spotlight Hero Box + Quote Watermark + Example)
  // =========================================================================
  } else if (slide.layout === "rule") {
    const rawRule = String(c.rule || c.formula || "").trim();
    const notesText = String(slide.speaker_notes || "").trim();
    const ruleText = rawRule && rawRule !== subStr ? rawRule : notesText || subStr || titleStr;
    const exampleText = String(c.example || c.note || "").trim();

    const ruleH = exampleText ? availH * 0.56 : Math.min(availH * 0.72, 370);
    const ruleY = exampleText ? bodyTop : bodyTop + Math.max(0, (availH - ruleH) / 2);

    drawDesignerCard(ctx, contentX, ruleY, contentW, ruleH, activeTheme, {
      accentColor: activeTheme.accent,
      accentSide: "top",
      radius: 28,
    });

    // Decorative giant quote watermark
    ctx.save();
    ctx.font = `900 130px ${fontFamily}`;
    ctx.fillStyle = `${activeTheme.accent}22`;
    ctx.fillText("❝", contentX + 36, ruleY + 115);
    ctx.restore();

    // Floating Golden Rule pill badge
    const rbW = 220;
    drawRoundRect(ctx, contentX + contentW - rbW - 32, ruleY - 20, rbW, 40, 20);
    ctx.fillStyle = activeTheme.accent;
    ctx.fill();
    drawAutoFitArabicText(ctx, "★  القاعدة الذهبية", contentX + contentW - rbW - 32, ruleY - 20, rbW, 40, {
      fontFamily,
      maxSize: 20,
      minSize: 14,
      maxLines: 1,
      color: activeTheme.badgeText,
      align: "center",
      weight: "900",
    });

    drawAutoFitArabicText(ctx, ruleText, contentX + 44, ruleY + 34, contentW - 88, ruleH - 64, {
      fontFamily,
      maxSize: 36,
      minSize: 22,
      maxLines: 4,
      color: activeTheme.ink,
      align: "right",
      weight: "900",
    });

    if (exampleText) {
      const exY = ruleY + ruleH + 24;
      const exH = availH - ruleH - 24;
      drawDesignerCard(ctx, contentX, exY, contentW, exH, activeTheme, {
        accentColor: activeTheme.accent2,
        accentSide: "right",
        radius: 22,
      });
      drawAutoFitArabicText(ctx, `💡 مثال تطبيقي:  ${exampleText}`, contentX + 36, exY + 16, contentW - 76, exH - 32, {
        fontFamily,
        maxSize: 26,
        minSize: 18,
        maxLines: 3,
        color: activeTheme.ink,
        align: "right",
        weight: "700",
      });
    }

  // =========================================================================
  // LAYOUT 3: VISUAL CONNECTED TIMELINE (Glowing Spine + Milestone Nodes!)
  // =========================================================================
  } else if (slide.layout === "timeline") {
    const rawSteps = extractStringArray(c.steps || c.events || c.bullets || c.items).slice(0, 4);
    const steps = rawSteps.length ? rawSteps : [subStr || titleStr];
    const spineY = bodyTop + 62;

    // Horizontal glowing milestone spine
    ctx.save();
    const spineGrad = ctx.createLinearGradient(contentX + contentW, spineY, contentX, spineY);
    spineGrad.addColorStop(0, activeTheme.accent);
    spineGrad.addColorStop(1, activeTheme.accent2);
    ctx.strokeStyle = spineGrad;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(contentX + 70, spineY);
    ctx.lineTo(contentX + contentW - 70, spineY);
    ctx.stroke();
    ctx.restore();

    const gap = 24;
    const cardW = (contentW - gap * (steps.length - 1)) / steps.length;
    const cardY = spineY + 52;
    const cardH = Math.min(360, availH - 120);

    steps.forEach((step, i) => {
      const col = activeTheme.accents[i % activeTheme.accents.length];
      const cxCard = contentX + (steps.length - 1 - i) * (cardW + gap);
      const nodeX = cxCard + cardW / 2;

      // Vertical connector stem
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(nodeX, spineY + 26);
      ctx.lineTo(nodeX, cardY);
      ctx.stroke();

      // Glowing milestone circle node
      ctx.shadowColor = `${col}80`;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(nodeX, spineY, 28, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = activeTheme.isLight ? "#FFFFFF" : activeTheme.bg1;
      ctx.stroke();
      ctx.restore();

      drawAutoFitArabicText(ctx, String(i + 1).padStart(2, "0"), nodeX - 24, spineY - 18, 48, 36, {
        fontFamily,
        maxSize: 22,
        minSize: 14,
        maxLines: 1,
        color: "#FFFFFF",
        align: "center",
        weight: "900",
      });

      drawDesignerCard(ctx, cxCard, cardY, cardW, cardH, activeTheme, {
        accentColor: col,
        accentSide: "top",
        radius: 22,
      });

      drawAutoFitArabicText(ctx, step, cxCard + 26, cardY + 28, cardW - 52, cardH - 56, {
        fontFamily,
        maxSize: 30,
        minSize: 18,
        maxLines: 5,
        color: activeTheme.ink,
        align: "center",
        weight: "800",
        highlightColor: col,
      });
    });

  // =========================================================================
  // LAYOUT 4: MODERN TABLE
  // =========================================================================
  } else if (slide.layout === "table") {
    const rowsRaw = Array.isArray(c.tableRows) ? (c.tableRows as unknown[][]) : [];
    const rows = rowsRaw.length
      ? rowsRaw.slice(0, 6).map((r) => (Array.isArray(r) ? r.map((x) => String(x || "")) : [String(r)]))
      : [["البند", "التفاصيل"], [titleStr, subStr || "—"]];
    const colCount = Math.max(2, rows[0].length);
    const colW = contentW / colCount;
    const rowH = Math.min(88, availH / rows.length);

    drawDesignerCard(ctx, contentX, bodyTop, contentW, rowH * rows.length, activeTheme, {
      accentSide: "none",
      radius: 22,
    });

    rows.forEach((row, ri) => {
      const ry = bodyTop + ri * rowH;
      if (ri === 0) {
        ctx.save();
        drawRoundRect(ctx, contentX, ry, contentW, rowH, 18);
        ctx.fillStyle = activeTheme.accent;
        ctx.fill();
        ctx.restore();
      } else if (ri % 2 === 0) {
        ctx.fillStyle = activeTheme.isLight ? "rgba(15,23,42,0.035)" : "rgba(255,255,255,0.04)";
        ctx.fillRect(contentX, ry, contentW, rowH);
      }
      if (ri > 0) {
        ctx.fillStyle = activeTheme.isLight ? "rgba(15,23,42,0.08)" : "rgba(255,255,255,0.08)";
        ctx.fillRect(contentX + 16, ry, contentW - 32, 1);
      }
      row.slice(0, colCount).forEach((cell, ci) => {
        const cx = contentX + (colCount - 1 - ci) * colW;
        drawAutoFitArabicText(ctx, cell, cx + 14, ry + 8, colW - 28, rowH - 16, {
          fontFamily,
          maxSize: ri === 0 ? 25 : 22,
          minSize: 15,
          maxLines: 2,
          color: ri === 0 ? activeTheme.badgeText : activeTheme.ink,
          align: "center",
          weight: ri === 0 ? "900" : "700",
        });
      });
    });

  // =========================================================================
  // LAYOUT 5: KAHOOT / ARENA 2x2 QUIZ
  // =========================================================================
  } else if (slide.layout === "quiz") {
    const q = String(c.quizQ || titleStr);
    const opts = extractStringArray(c.quizOpts).slice(0, 4);
    const qH = 148;
    drawDesignerCard(ctx, contentX, bodyTop, contentW, qH, activeTheme, {
      accentColor: activeTheme.accent,
      accentSide: "top",
      radius: 26,
    });
    drawAutoFitArabicText(ctx, `❓  ${q}`, contentX + 36, bodyTop + 18, contentW - 72, qH - 36, {
      fontFamily,
      maxSize: 32,
      minSize: 20,
      maxLines: 3,
      color: activeTheme.ink,
      align: "center",
      weight: "900",
    });

    const letters = ["أ", "ب", "ج", "د"];
    const optColors = ["#F59E0B", "#0284C7", "#059669", "#7C3AED"];
    const optTop = bodyTop + qH + 26;
    const gapX = 24;
    const gapY = 20;
    const cardW = (contentW - gapX) / 2;
    const cardH = Math.min(165, (availH - qH - 26 - gapY) / 2);

    opts.forEach((o, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const ox = contentX + (col === 0 ? cardW + gapX : 0);
      const oy = optTop + row * (cardH + gapY);
      const oc = optColors[i % optColors.length];

      drawDesignerCard(ctx, ox, oy, cardW, cardH, activeTheme, {
        accentColor: oc,
        accentSide: "right",
        radius: 22,
      });

      drawRoundRect(ctx, ox + cardW - 76, oy + (cardH - 54) / 2, 54, 54, 16);
      ctx.fillStyle = oc;
      ctx.fill();
      drawAutoFitArabicText(ctx, letters[i] || String(i + 1), ox + cardW - 76, oy + (cardH - 54) / 2, 54, 54, {
        fontFamily,
        maxSize: 28,
        minSize: 18,
        maxLines: 1,
        color: "#FFFFFF",
        align: "center",
        weight: "900",
      });
      drawAutoFitArabicText(ctx, o, ox + 26, oy + 12, cardW - 120, cardH - 24, {
        fontFamily,
        maxSize: 26,
        minSize: 17,
        maxLines: 3,
        color: activeTheme.ink,
        align: "right",
        weight: "800",
      });
    });

  // =========================================================================
  // LAYOUT 6: BILINGUAL (Centered Modern Split Cards)
  // =========================================================================
  } else if (slide.layout === "bilingual") {
    const arTitle = String(c.arTitle || titleStr);
    const enTitle = String(c.enTitle || "English Concept");
    const arText = String(c.arText || slide.speaker_notes || subStr || titleStr);
    const enText = String(c.enText || "Key Terminology");
    const gap = 36;
    const colW = (contentW - gap) / 2;
    const cardH = Math.min(availH, arText.length < 90 && enText.length < 90 ? 370 : availH);
    const cardY = bodyTop + Math.max(0, (availH - cardH) / 2);

    drawDesignerCard(ctx, contentX + colW + gap, cardY, colW, cardH, activeTheme, {
      accentColor: activeTheme.accent,
      accentSide: "top",
      radius: 26,
    });
    drawAutoFitArabicText(ctx, arTitle, contentX + colW + gap + 32, cardY + 34, colW - 64, 72, {
      fontFamily,
      maxSize: 34,
      minSize: 22,
      maxLines: 2,
      color: activeTheme.accent,
      align: "right",
      weight: "900",
    });
    ctx.fillStyle = activeTheme.isLight ? "rgba(15,23,42,0.08)" : "rgba(255,255,255,0.1)";
    ctx.fillRect(contentX + colW + gap + 32, cardY + 116, colW - 64, 1.5);
    drawAutoFitArabicText(ctx, arText, contentX + colW + gap + 32, cardY + 132, colW - 64, cardH - 160, {
      fontFamily,
      maxSize: 32,
      minSize: 18,
      maxLines: 5,
      color: activeTheme.ink,
      align: "right",
      weight: "800",
    });

    drawDesignerCard(ctx, contentX, cardY, colW, cardH, activeTheme, {
      accentColor: activeTheme.accent2,
      accentSide: "top",
      radius: 26,
    });
    drawAutoFitArabicText(ctx, enTitle, contentX + 32, cardY + 34, colW - 64, 72, {
      fontFamily,
      maxSize: 32,
      minSize: 20,
      maxLines: 2,
      color: activeTheme.accent2,
      align: "left",
      weight: "900",
    });
    ctx.fillStyle = activeTheme.isLight ? "rgba(15,23,42,0.08)" : "rgba(255,255,255,0.1)";
    ctx.fillRect(contentX + 32, cardY + 116, colW - 64, 1.5);
    drawAutoFitArabicText(ctx, enText, contentX + 32, cardY + 132, colW - 64, cardH - 160, {
      fontFamily,
      maxSize: 30,
      minSize: 18,
      maxLines: 5,
      color: activeTheme.ink,
      align: "left",
      weight: "700",
    });

  // =========================================================================
  // LAYOUT 7: REAL GRADIENT BAR CHART
  // =========================================================================
  } else if (slide.layout === "chart") {
    const rawData = Array.isArray(c.chartData)
      ? (c.chartData as Array<{ label?: string; value?: number }>)
      : [];
    const data = rawData.length
      ? rawData.slice(0, 6).map((d, i) => ({
          label: String(d.label || `عنصر ${i + 1}`),
          value: Number(d.value) || 0,
        }))
      : [
          { label: "آسيا", value: 60 },
          { label: "أفريقيا", value: 18 },
          { label: "أوروبا", value: 10 },
          { label: "الأمريكتان", value: 12 },
        ];
    const maxVal = Math.max(1, ...data.map((d) => Math.abs(d.value)));

    drawDesignerCard(ctx, contentX, bodyTop, contentW, availH, activeTheme, {
      accentColor: activeTheme.accent,
      accentSide: "top",
      radius: 26,
    });

    const padInner = 40;
    const rowGap = 18;
    const rowH = Math.min(82, (availH - padInner * 2 - rowGap * (data.length - 1)) / data.length);
    const labelW = 280;
    const valW = 130;
    const trackW = contentW - padInner * 2 - labelW - valW - 36;

    data.forEach((d, i) => {
      const ry = bodyTop + padInner + i * (rowH + rowGap);
      const trackX = contentX + padInner + valW + 16;
      const barH = Math.min(40, rowH - 18);
      const barY = ry + (rowH - barH) / 2;
      const col = activeTheme.accents[i % activeTheme.accents.length];

      drawAutoFitArabicText(ctx, d.label, contentX + contentW - padInner - labelW, ry, labelW, rowH, {
        fontFamily,
        maxSize: 25,
        minSize: 16,
        maxLines: 1,
        color: activeTheme.ink,
        align: "right",
        weight: "800",
      });

      drawRoundRect(ctx, trackX, barY, trackW, barH, barH / 2);
      ctx.fillStyle = activeTheme.isLight ? "rgba(15,23,42,0.08)" : "rgba(255,255,255,0.09)";
      ctx.fill();

      const ratio = Math.max(0.06, Math.abs(d.value) / maxVal);
      const bw = Math.max(barH, trackW * ratio);
      drawRoundRect(ctx, trackX + trackW - bw, barY, bw, barH, barH / 2);
      ctx.fillStyle = col;
      ctx.fill();

      drawAutoFitArabicText(ctx, String(d.value), contentX + padInner, ry, valW, rowH, {
        fontFamily,
        maxSize: 26,
        minSize: 17,
        maxLines: 1,
        color: col,
        align: "center",
        weight: "900",
      });
    });

  // =========================================================================
  // LAYOUT 8: TRUE CONNECTED BEZIER MINDMAP (Hub + Glowing Curved Branches!)
  // =========================================================================
  } else if (slide.layout === "mindmap") {
    const center = String(c.center || titleStr);
    const branches = extractStringArray(c.branches).slice(0, 6);
    const hubW = Math.min(540, contentW * 0.48);
    const hubH = 96;
    const hubX = W / 2 - hubW / 2;
    const hubY = bodyTop + 6;

    const gapX = 64;
    const gapY = 22;
    const cardW = (contentW - gapX) / 2;
    const rowsCount = Math.max(1, Math.ceil(branches.length / 2));
    const cardH = Math.min(130, (availH - hubH - 64 - gapY * (rowsCount - 1)) / rowsCount);

    // Draw glowing Bezier branches FIRST (behind cards)
    branches.forEach((_, i) => {
      const colIdx = i % 2;
      const rowIdx = Math.floor(i / 2);
      const bx = contentX + (colIdx === 0 ? cardW + gapX : 0);
      const by = bodyTop + hubH + 54 + rowIdx * (cardH + gapY);
      const targetX = colIdx === 0 ? bx : bx + cardW;
      const targetY = by + cardH / 2;
      const col = activeTheme.accents[i % activeTheme.accents.length];

      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(W / 2, hubY + hubH);
      ctx.bezierCurveTo(W / 2, targetY, targetX, hubY + hubH + 20, targetX, targetY);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(targetX, targetY, 7, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.restore();
    });

    // Central Glowing Hub Pill
    ctx.save();
    ctx.shadowColor = `${activeTheme.accent}66`;
    ctx.shadowBlur = 26;
    drawRoundRect(ctx, hubX, hubY, hubW, hubH, 48);
    const hubGrad = ctx.createLinearGradient(hubX, hubY, hubX + hubW, hubY + hubH);
    hubGrad.addColorStop(0, activeTheme.accent);
    hubGrad.addColorStop(1, activeTheme.accent2);
    ctx.fillStyle = hubGrad;
    ctx.fill();
    ctx.restore();

    drawAutoFitArabicText(ctx, center, hubX + 28, hubY + 10, hubW - 56, hubH - 20, {
      fontFamily,
      maxSize: 32,
      minSize: 20,
      maxLines: 2,
      color: "#FFFFFF",
      align: "center",
      weight: "900",
    });

    branches.forEach((br, i) => {
      const colIdx = i % 2;
      const rowIdx = Math.floor(i / 2);
      const bx = contentX + (colIdx === 0 ? cardW + gapX : 0);
      const by = bodyTop + hubH + 54 + rowIdx * (cardH + gapY);
      const col = activeTheme.accents[i % activeTheme.accents.length];

      drawDesignerCard(ctx, bx, by, cardW, cardH, activeTheme, {
        accentColor: col,
        accentSide: "right",
        radius: 20,
      });
      drawAutoFitArabicText(ctx, br, bx + 26, by + 12, cardW - 56, cardH - 24, {
        fontFamily,
        maxSize: 26,
        minSize: 17,
        maxLines: 3,
        color: activeTheme.ink,
        align: "right",
        weight: "800",
      });
    });

  // =========================================================================
  // LAYOUT 9: KPI STATS CARDS
  // =========================================================================
  } else if (slide.layout === "stats") {
    const statsRaw = Array.isArray(c.stats) ? (c.stats as Record<string, unknown>[]) : [];
    const items = statsRaw.length ? statsRaw.slice(0, 4) : [{ value: "100%", label: titleStr }];
    const parsedNums = items.map((st) => {
      const rawVal = String(st.value || "").trim();
      if (/\d\s*[-–—]\s*\d/.test(rawVal)) return 0; // skip year ranges like 1950-2025
      const norm = rawVal
        .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
        .replace(/,/g, "");
      const m = norm.match(/\d+(\.\d+)?/);
      return m ? parseFloat(m[0]) : 0;
    });
    const maxNum = Math.max(0, ...parsedNums);
    const gap = 26;
    const cardW = (contentW - gap * (items.length - 1)) / items.length;
    items.forEach((st, i) => {
      const sx = contentX + (items.length - 1 - i) * (cardW + gap);
      const col = activeTheme.accents[i % activeTheme.accents.length];
      const cardY = bodyTop + 34;
      const cardH = availH - 68;
      drawDesignerCard(ctx, sx, cardY, cardW, cardH, activeTheme, {
        accentColor: col,
        accentSide: "top",
        radius: 26,
      });
      // Soft Apple Keynote hero numeral glow halo + sleek accent divider
      ctx.save();
      const halo = ctx.createRadialGradient(
        sx + cardW / 2,
        cardY + 115,
        12,
        sx + cardW / 2,
        cardY + 115,
        Math.min(130, cardW * 0.45)
      );
      halo.addColorStop(0, `${col}${activeTheme.isLight ? "1c" : "2e"}`);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(sx + 8, cardY + 14, cardW - 16, 200);
      ctx.restore();

      drawAutoFitArabicText(ctx, String(st.value || "—"), sx + 20, cardY + 66, cardW - 40, 124, {
        fontFamily,
        maxSize: 68,
        minSize: 32,
        maxLines: 1,
        color: col,
        align: "center",
        weight: "900",
      });

      ctx.save();
      ctx.fillStyle = `${col}55`;
      drawRoundRect(ctx, sx + cardW / 2 - 28, cardY + 200, 56, 4, 2);
      ctx.fill();
      ctx.restore();

      drawAutoFitArabicText(ctx, String(st.label || ""), sx + 24, cardY + 216, cardW - 48, cardH - 274, {
        fontFamily,
        maxSize: 25,
        minSize: 16,
        maxLines: 3,
        color: activeTheme.ink,
        align: "center",
        weight: "700",
      });

      // Data-Driven Proportional Mini-Bar Visual Meter (Bloomberg/McKinsey style)
      if (maxNum > 0 && parsedNums[i] > 0) {
        const ratio = Math.max(0.18, Math.min(1, parsedNums[i] / maxNum));
        const barW = cardW - 64;
        const barX = sx + 32;
        const barY = cardY + cardH - 34;
        ctx.save();
        ctx.fillStyle = activeTheme.isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.10)";
        drawRoundRect(ctx, barX, barY, barW, 10, 5);
        ctx.fill();
        ctx.fillStyle = col;
        drawRoundRect(ctx, barX + barW * (1 - ratio), barY, barW * ratio, 10, 5);
        ctx.fill();
        ctx.restore();
      }
    });

  // =========================================================================
  // LAYOUT 10: BULLETS — Smart Bento Grid (4 pts) / Vertical Pillars (3 pts) / Split Stack
  // =========================================================================
  } else {
    let bullets = extractStringArray(c.bullets || c.items || c.points || c.steps).slice(0, 5);
    if (bullets.length <= 1 && slide.speaker_notes && slide.speaker_notes.trim().length > 24) {
      const extra = slide.speaker_notes
        .split(/[.،!\n]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 10 && !bullets.includes(s));
      bullets = [...bullets, ...extra].slice(0, 4);
    }
    const list = bullets.length ? bullets : [subStr || titleStr];

    if (!useSplitStage && list.length === 3) {
      // 3 TALL VERTICAL INFOGRAPHIC PILLARS WITH FLOATING TOP MEDALLIONS!
      const gap = 28;
      const colW = (contentW - gap * 2) / 3;
      const cardY = bodyTop + 34;
      const cardH = Math.min(440, availH - 46);

      list.forEach((b, i) => {
        const col = activeTheme.accents[i % activeTheme.accents.length];
        const px = contentX + (2 - i) * (colW + gap);
        drawDesignerCard(ctx, px, cardY, colW, cardH, activeTheme, {
          accentColor: col,
          accentSide: "top",
          radius: 26,
        });

        // Floating glowing circle badge straddling top edge
        ctx.save();
        ctx.shadowColor = `${col}66`;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(px + colW / 2, cardY, 34, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = activeTheme.isLight ? "#FFFFFF" : activeTheme.bg1;
        ctx.stroke();
        ctx.restore();

        drawAutoFitArabicText(ctx, String(i + 1).padStart(2, "0"), px + colW / 2 - 26, cardY - 22, 52, 44, {
          fontFamily,
          maxSize: 24,
          minSize: 16,
          maxLines: 1,
          color: "#FFFFFF",
          align: "center",
          weight: "900",
        });

        drawAutoFitArabicText(ctx, b, px + 28, cardY + 56, colW - 56, cardH - 84, {
          fontFamily,
          maxSize: 28,
          minSize: 18,
          maxLines: 6,
          color: activeTheme.ink,
          align: "center",
          weight: "800",
        });
      });
    } else if (!useSplitStage && list.length === 4) {
      // 2x2 LUXURY BENTO GRID WITH GIANT WATERMARK NUMBERS!
      const gapX = 26;
      const gapY = 24;
      const cardW = (contentW - gapX) / 2;
      const cardH = Math.min(240, (availH - gapY) / 2);
      const startY = bodyTop + Math.max(0, (availH - (cardH * 2 + gapY)) / 2);

      list.forEach((b, i) => {
        const colIdx = i % 2;
        const rowIdx = Math.floor(i / 2);
        const bx = contentX + (colIdx === 0 ? cardW + gapX : 0);
        const by = startY + rowIdx * (cardH + gapY);
        const col = activeTheme.accents[i % activeTheme.accents.length];

        drawDesignerCard(ctx, bx, by, cardW, cardH, activeTheme, {
          accentColor: col,
          accentSide: "right",
          radius: 24,
        });

        // Subtle giant watermark number on left side of bento card
        ctx.save();
        ctx.font = `900 96px ${fontFamily}`;
        ctx.fillStyle = `${col}1c`;
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillText(String(i + 1).padStart(2, "0"), bx + 24, by + cardH - 10);
        ctx.restore();

        // Crisp pill badge on top-right
        drawRoundRect(ctx, bx + cardW - 74, by + 22, 48, 36, 12);
        ctx.fillStyle = col;
        ctx.fill();
        drawAutoFitArabicText(ctx, String(i + 1).padStart(2, "0"), bx + cardW - 74, by + 22, 48, 36, {
          fontFamily,
          maxSize: 19,
          minSize: 14,
          maxLines: 1,
          color: "#FFFFFF",
          align: "center",
          weight: "900",
        });

        drawAutoFitArabicText(ctx, b, bx + 30, by + 68, cardW - 60, cardH - 86, {
          fontFamily,
          maxSize: 27,
          minSize: 17,
          maxLines: 4,
          color: activeTheme.ink,
          highlightColor: col,
          align: "right",
          weight: "800",
        });
      });
    } else {
      // SPLIT-STAGE CINEMA STACK (or 1-2 / 5 bullets)
      const rowGap = 16;
      const maxCardH = list.length <= 2 ? 158 : 118;
      const rowH = Math.min(maxCardH, (availH - rowGap * (list.length - 1)) / list.length);
      const totalStackH = list.length * rowH + (list.length - 1) * rowGap;
      const startStackY = bodyTop + Math.max(0, (availH - totalStackH) / 2);

      list.forEach((b, i) => {
        const by = startStackY + i * (rowH + rowGap);
        const col = activeTheme.accents[i % activeTheme.accents.length];
        drawDesignerCard(ctx, contentX, by, contentW, rowH, activeTheme, {
          accentColor: col,
          accentSide: "right",
          radius: 20,
        });

        const numStr = String(i + 1).padStart(2, "0");
        drawRoundRect(ctx, contentX + contentW - 76, by + (rowH - 46) / 2, 48, 46, 14);
        ctx.fillStyle = col;
        ctx.fill();
        drawAutoFitArabicText(ctx, numStr, contentX + contentW - 76, by + (rowH - 46) / 2, 48, 46, {
          fontFamily,
          maxSize: 22,
          minSize: 15,
          maxLines: 1,
          color: "#FFFFFF",
          align: "center",
          weight: "900",
        });

        drawAutoFitArabicText(ctx, b, contentX + 26, by + 10, contentW - 122, rowH - 20, {
          fontFamily,
          maxSize: 27,
          minSize: 17,
          maxLines: 3,
          color: activeTheme.ink,
          highlightColor: col,
          align: "right",
          weight: "800",
        });
      });
    }
  }

  // =========================================================================
  // MINIMALIST EDITORIAL FOOTER + THIN PROGRESS BAR
  // =========================================================================
  ctx.save();
  const prog = Math.max(0.04, Math.min(1, (idx + 1) / Math.max(1, totalSlides)));
  ctx.fillStyle = activeTheme.isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.1)";
  ctx.fillRect(0, H - 6, W, 6);
  const pGrad = ctx.createLinearGradient(W, 0, 0, 0);
  pGrad.addColorStop(0, activeTheme.accent);
  pGrad.addColorStop(1, activeTheme.accent2);
  ctx.fillStyle = pGrad;
  ctx.fillRect(W - W * prog, H - 6, W * prog, 6);

  ctx.font = `800 18px ${fontFamily}`;
  ctx.direction = "rtl";
  ctx.fillStyle = activeTheme.subInk;
  ctx.textAlign = "right";
  ctx.fillText(brandName || "أستاذ موشن PRO", W - 74, H - 28);

  ctx.direction = "ltr";
  ctx.textAlign = "left";
  ctx.fillStyle = activeTheme.accent;
  ctx.fillText(
    `${String(idx + 1).padStart(2, "0")} / ${String(Math.max(1, totalSlides)).padStart(2, "0")}`,
    74,
    H - 28
  );
  ctx.restore();

  return canvas.toDataURL("image/jpeg", 0.92);
}
