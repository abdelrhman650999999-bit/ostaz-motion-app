import { CanvasSlide } from "@/components/WhiteboardCanvas";
import { formatScientificText } from "@/lib/formulaFormatter";
import { getFontOption, getPaletteOption } from "@/lib/studioThemes";
import {
  ICON_STROKES,
  drawProgressiveStrokeIcon,
  pickIconForLayout,
} from "@/lib/strokeIcons";

interface PptxPalette {
  bg: string;
  bgDeep: string;
  ink: string;
  sub: string;
  accent: string;
  accent2: string;
  cardBg: string;
  cardAlt: string;
  cardBorder: string;
  isDark: boolean;
  jewels: string[];
}

function getPptxPalette(surface: string, paletteId?: string): PptxPalette {
  let base: PptxPalette;
  if (surface === "chalkboard") {
    base = {
      bg: "0E2E1F",
      bgDeep: "071B12",
      ink: "FEFCE8",
      sub: "A7F3D0",
      accent: "FBBF24",
      accent2: "38BDF8",
      cardBg: "0B2318",
      cardAlt: "133827",
      cardBorder: "34D399",
      isDark: true,
      jewels: ["FBBF24", "38BDF8", "34D399", "C084FC", "FB7185", "FB923C"],
    };
  } else if (surface === "cinema") {
    base = {
      bg: "0B1120",
      bgDeep: "060A14",
      ink: "F8FAFC",
      sub: "FCD34D",
      accent: "F59E0B",
      accent2: "38BDF8",
      cardBg: "131F38",
      cardAlt: "1B2B4B",
      cardBorder: "334155",
      isDark: true,
      jewels: ["F59E0B", "38BDF8", "10B981", "A855F7", "EC4899", "F97316"],
    };
  } else {
    base = {
      bg: "F8FAFC",
      bgDeep: "EEF2FF",
      ink: "0F172A",
      sub: "475569",
      accent: "EA580C",
      accent2: "0284C7",
      cardBg: "FFFFFF",
      cardAlt: "F1F5F9",
      cardBorder: "CBD5E1",
      isDark: false,
      jewels: ["EA580C", "0284C7", "059669", "7C3AED", "DB2777", "D97706"],
    };
  }

  if (paletteId && paletteId !== "auto") {
    const opt = getPaletteOption(paletteId);
    base.accent = opt.accentHex;
    base.accent2 = opt.accent2Hex;
    base.jewels = [
      opt.accentHex,
      opt.accent2Hex,
      base.isDark ? "34D399" : "059669",
      base.isDark ? "C084FC" : "7C3AED",
      base.isDark ? "F472B6" : "DB2777",
      base.isDark ? "FBBF24" : "D97706",
    ];
  }
  return base;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r},${g},${b},${alpha})`;
}

/**
 * Generates a rich, high-resolution luxury backdrop PNG (1280x720) with
 * multi-stop radial spotlights, subtle dot grid, diagonal silk light beams,
 * and corner geometric filigree frames. Cached once per export for zero lag.
 */
function renderLuxuryBackdropPNG(pal: PptxPalette, isCover: boolean): string {
  if (typeof document === "undefined") return "";
  try {
    const w = 1280;
    const h = 720;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    // Base rich gradient
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, `#${pal.bg}`);
    bgGrad.addColorStop(1, `#${pal.bgDeep}`);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Ambient radial spotlight (top-right warm accent)
    const glow1 = ctx.createRadialGradient(
      w * 0.85,
      h * 0.14,
      20,
      w * 0.85,
      h * 0.14,
      isCover ? 680 : 540
    );
    glow1.addColorStop(0, hexToRgba(pal.accent, pal.isDark ? (isCover ? 0.30 : 0.18) : 0.14));
    glow1.addColorStop(1, hexToRgba(pal.accent, 0));
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, w, h);

    // Secondary radial spotlight (bottom-left cool accent2)
    const glow2 = ctx.createRadialGradient(
      w * 0.15,
      h * 0.84,
      20,
      w * 0.15,
      h * 0.84,
      isCover ? 620 : 500
    );
    glow2.addColorStop(0, hexToRgba(pal.accent2, pal.isDark ? (isCover ? 0.28 : 0.16) : 0.13));
    glow2.addColorStop(1, hexToRgba(pal.accent2, 0));
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, w, h);

    // Subtle diagonal glass light beams
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(-0.32);
    const beam = ctx.createLinearGradient(-w, -80, w, 80);
    beam.addColorStop(0, hexToRgba(pal.accent, 0));
    beam.addColorStop(0.5, hexToRgba(pal.isDark ? "FFFFFF" : pal.accent, pal.isDark ? 0.045 : 0.05));
    beam.addColorStop(1, hexToRgba(pal.accent2, 0));
    ctx.fillStyle = beam;
    ctx.fillRect(-w, -90, w * 2, 110);
    ctx.fillRect(-w, 120, w * 2, 55);
    ctx.restore();

    // Architectural dot grid pattern
    ctx.fillStyle = pal.isDark ? "rgba(255,255,255,0.055)" : "rgba(15,23,42,0.055)";
    const step = 44;
    for (let gx = 28; gx < w; gx += step) {
      for (let gy = 28; gy < h; gy += step) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Decorative corner concentric arcs
    ctx.strokeStyle = hexToRgba(pal.accent, pal.isDark ? 0.16 : 0.14);
    ctx.lineWidth = 1.5;
    for (let r = 80; r <= 200; r += 40) {
      ctx.beginPath();
      ctx.arc(w, 0, r, Math.PI * 0.5, Math.PI);
      ctx.stroke();
    }
    ctx.strokeStyle = hexToRgba(pal.accent2, pal.isDark ? 0.15 : 0.13);
    for (let r = 80; r <= 180; r += 40) {
      ctx.beginPath();
      ctx.arc(0, h, r, -Math.PI * 0.5, 0);
      ctx.stroke();
    }

    // Luxury border frame on cover slide
    if (isCover) {
      ctx.strokeStyle = hexToRgba(pal.accent, 0.55);
      ctx.lineWidth = 3;
      ctx.strokeRect(26, 26, w - 52, h - 52);

      ctx.strokeStyle = hexToRgba(pal.accent2, 0.35);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(38, 38, w - 76, h - 76);

      // Corner accent brackets
      const bLen = 46;
      ctx.strokeStyle = `#${pal.accent}`;
      ctx.lineWidth = 5;
      const corners = [
        [26, 26, 1, 1],
        [w - 26, 26, -1, 1],
        [26, h - 26, 1, -1],
        [w - 26, h - 26, -1, -1],
      ];
      corners.forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * bLen);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * bLen, cy);
        ctx.stroke();
      });

      // Soft golden bokeh sparkles
      const dots = [
        [160, 120, 4], [240, 210, 2.5], [1080, 150, 4.5],
        [1140, 560, 3.5], [960, 610, 2.5], [320, 600, 3.5],
      ];
      dots.forEach(([dx, dy, dr], idx) => {
        ctx.fillStyle = hexToRgba(idx % 2 === 0 ? pal.accent : pal.accent2, 0.55);
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    return canvas.toDataURL("image/png");
  } catch {
    return "";
  }
}

/**
 * Matches each slide's Arabic/English topic keywords to an expressive vector icon
 * from ICON_STROKES so every slide gets meaningful, varied visual artwork.
 */
function pickSmartSlideIcon(
  sl: CanvasSlide,
  subject: string,
  slideIdx: number
): string {
  const c = sl.content || {};
  const customIcon = typeof c.icon === "string" ? c.icon : undefined;
  if (customIcon && customIcon !== "auto" && ICON_STROKES[customIcon]) {
    return customIcon;
  }

  const hay = `${sl.title || ""} ${sl.subtitle || ""} ${subject || ""}`.toLowerCase();

  const rules: Array<[string[], string]> = [
    [["هرم", "أهرام", "فرعون", "فراعنة", "تاريخ", "حضارة", "مصر القديمة"], "pyramid"],
    [["خريطة", "قارة", "قارات", "عالم", "موقع", "جغرافي", "دراسات", "أرض", "مناخ"], "globe"],
    [["جبل", "جبال", "هضبة", "هضاب", "تضاريس", "سطح", "بركان"], "mountain"],
    [["نهر", "أنهار", "بحر", "محيط", "ماء", "مياه", "سهل", "سهول", "ساحل"], "wave"],
    [["شمس", "حرارة", "طاقة", "ضوء", "فلك", "كوكب", "فضاء"], "sun"],
    [["كيمياء", "تفاعل", "معمل", "محلول", "مادة", "مركب", "حمض"], "flask"],
    [["ذرة", "فيزياء", "كهرباء", "مغناطيس", "نووي", "إلكترون", "علوم"], "atom"],
    [["أحياء", "احياء", "خلية", "وراثة", "جين", "حمض نووي", "dna"], "dna"],
    [["قلب", "دم", "دورة دموية", "صحة", "طب", "جسم"], "heart"],
    [["نبات", "بيئة", "زراعة", "غابة", "شجرة", "بناء ضوئي"], "leaf"],
    [["مثلث", "هندسة", "زاوية", "مساحة", "محيط", "رياضيات", "جبر"], "triangle"],
    [["دماغ", "عقل", "تفكير", "ذكاء", "ذاكرة", "فهم"], "brain"],
    [["كتاب", "قراءة", "نحو", "أدب", "لغة", "عربي", "قصة", "مراجعة"], "book"],
    [["مسجد", "إسلام", "اسلام", "قرآن", "دين", "فقه", "سيرة"], "mosque"],
    [["كمبيوتر", "حاسب", "برمجة", "تكنولوجيا", "إنترنت", "تطبيق"], "laptop"],
    [["صاروخ", "انطلاق", "تقدم", "نجاح", "طموح", "إنجاز"], "rocket"],
    [["مقارنة", "فرق", "مقابل", "بين", "تشابه", "اختلاف"], "scale"],
    [["زمن", "تطور", "مراحل", "عصر", "قرن", "تسلسل", "سنة", "عام"], "clock"],
    [["قاعدة", "قانون", "نظرية", "مهم", "خلاصة", "انتبه", "ذهبي"], "star"],
    [["رسم", "إحصاء", "نسبة", "أرقام", "مؤشر", "نمو", "تعداد"], "chart"],
    [["سؤال", "اختبار", "امتحان", "تدريب", "تقييم", "اختر"], "target"],
    [["تاج", "ملك", "سلطان", "خليفة", "قيادة", "حكم", "دولة"], "crown"],
    [["درع", "حرب", "معركة", "جيش", "دفاع", "حماية", "أمن"], "shield"],
    [["سريع", "ملخص", "نقطة", "معلومة", "ملاحظة"], "zap"],
  ];

  for (const [keywords, iconKey] of rules) {
    if (ICON_STROKES[iconKey] && keywords.some((kw) => hay.includes(kw))) {
      return iconKey;
    }
  }

  const fallbackPool = ["bulb", "compass", "book", "star", "rocket", "globe", "brain", "trophy"];
  const picked = pickIconForLayout(sl.layout, subject);
  if (picked === "bulb" && slideIdx > 0) {
    const varied = fallbackPool[slideIdx % fallbackPool.length];
    if (ICON_STROKES[varied]) return varied;
  }
  return picked;
}

function getLayoutBadgeLabel(layout: string, subject: string): string {
  switch (layout) {
    case "cover":
      return subject || "عرض تقديمي فاخر";
    case "bullets":
      return "نقاط محورية";
    case "timeline":
      return "تسلسل المراحل";
    case "rule":
      return "القاعدة الذهبية";
    case "quiz":
      return "اختبر فهمك";
    case "endscreen":
      return "الخطوة التالية";
    default:
      return subject || "ملخص مرئي";
  }
}

/**
 * Renders a vibrant, glowing 460x460 editorial illustration medallion PNG
 * using the matched hand-drawn vector icon, orbital rings, radial glow,
 * sparkles, and a styled bottom Arabic badge pill.
 */
function renderSlideIllustrationPNG(
  iconKey: string,
  pal: PptxPalette,
  primaryHex: string,
  secondaryHex: string,
  badgeLabel: string
): string {
  if (typeof document === "undefined") return "";
  try {
    const size = 460;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    const cx = size / 2;
    const cy = size / 2 - 14;

    // Rounded glassmorphic art card container
    const pad = 16;
    const r = 38;
    const cw = size - pad * 2;
    const ch = size - pad * 2;

    const drawRoundRect = (x: number, y: number, w: number, h: number, rad: number) => {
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
    };

    // Card fill with rich subtle gradient
    drawRoundRect(pad, pad, cw, ch, r);
    const cardGrad = ctx.createLinearGradient(pad, pad, pad + cw, pad + ch);
    if (pal.isDark) {
      cardGrad.addColorStop(0, hexToRgba(pal.cardAlt, 0.92));
      cardGrad.addColorStop(1, hexToRgba(pal.cardBg, 0.96));
    } else {
      cardGrad.addColorStop(0, "#FFFFFF");
      cardGrad.addColorStop(1, hexToRgba(primaryHex, 0.08));
    }
    ctx.fillStyle = cardGrad;
    ctx.fill();

    // Glowing gradient border
    const borderGrad = ctx.createLinearGradient(pad, pad, pad + cw, pad + ch);
    borderGrad.addColorStop(0, `#${primaryHex}`);
    borderGrad.addColorStop(1, `#${secondaryHex}`);
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Soft radial aura halo behind icon
    const halo = ctx.createRadialGradient(cx, cy, 18, cx, cy, 155);
    halo.addColorStop(0, hexToRgba(primaryHex, pal.isDark ? 0.36 : 0.22));
    halo.addColorStop(0.6, hexToRgba(secondaryHex, pal.isDark ? 0.14 : 0.09));
    halo.addColorStop(1, hexToRgba(primaryHex, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, 155, 0, Math.PI * 2);
    ctx.fill();

    // Outer dashed orbital ring
    ctx.save();
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = hexToRgba(primaryHex, pal.isDark ? 0.45 : 0.38);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 132, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner solid orbital ring
    ctx.strokeStyle = hexToRgba(secondaryHex, pal.isDark ? 0.4 : 0.32);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 106, 0, Math.PI * 2);
    ctx.stroke();

    // Orbital satellite dots
    const satellites = [
      { ang: -0.65, rad: 132, sz: 7, col: primaryHex },
      { ang: 2.35, rad: 132, sz: 6, col: secondaryHex },
      { ang: 0.75, rad: 106, sz: 5, col: primaryHex },
      { ang: -2.4, rad: 106, sz: 4.5, col: secondaryHex },
    ];
    satellites.forEach((sat) => {
      const sx = cx + Math.cos(sat.ang) * sat.rad;
      const sy = cy + Math.sin(sat.ang) * sat.rad;
      ctx.fillStyle = `#${sat.col}`;
      ctx.beginPath();
      ctx.arc(sx, sy, sat.sz, 0, Math.PI * 2);
      ctx.fill();
    });

    // Sparkle 4-point stars
    const drawSparkle = (sx: number, sy: number, s: number, col: string) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(sx, sy - s);
      ctx.quadraticCurveTo(sx, sy, sx + s, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + s);
      ctx.quadraticCurveTo(sx, sy, sx - s, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy - s);
      ctx.fill();
    };
    drawSparkle(cx - 115, cy - 110, 12, `#${primaryHex}`);
    drawSparkle(cx + 118, cy - 92, 9, `#${secondaryHex}`);
    drawSparkle(cx + 112, cy + 95, 11, `#${primaryHex}`);

    // Draw the vector illustration in 3 rich layered passes (glow -> main -> sheen)
    const iconSize = 186;
    const ix = cx - iconSize / 2;
    const iy = cy - iconSize / 2;

    // Pass 1: Soft neon glow
    ctx.save();
    ctx.shadowColor = `#${primaryHex}`;
    ctx.shadowBlur = 24;
    drawProgressiveStrokeIcon(ctx, iconKey, ix, iy, iconSize, 1, `#${primaryHex}`, 10);
    ctx.restore();

    // Pass 2: Main vibrant color stroke
    drawProgressiveStrokeIcon(ctx, iconKey, ix, iy, iconSize, 1, `#${primaryHex}`, 7);

    // Pass 3: Bright inner highlight sheen
    drawProgressiveStrokeIcon(
      ctx,
      iconKey,
      ix,
      iy,
      iconSize,
      1,
      pal.isDark ? "#FFFFFF" : `#${secondaryHex}`,
      2.6
    );

    // Bottom decorative ribbon pill
    if (badgeLabel) {
      const pillW = 240;
      const pillH = 44;
      const px = cx - pillW / 2;
      const py = size - pad - 60;
      drawRoundRect(px, py, pillW, pillH, 22);
      const pillGrad = ctx.createLinearGradient(px, py, px + pillW, py);
      pillGrad.addColorStop(0, `#${primaryHex}`);
      pillGrad.addColorStop(1, `#${secondaryHex}`);
      ctx.fillStyle = pillGrad;
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 20px 'Cairo', 'Tajawal', 'Arial', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(badgeLabel.slice(0, 22), cx, py + pillH / 2 + 1);
    }

    return canvas.toDataURL("image/png");
  } catch {
    return "";
  }
}

function normalizeTimelineStep(
  raw: unknown
): { year: string; text: string } {
  if (typeof raw === "string") {
    return { year: "", text: raw };
  }
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    const year = String(obj.year || obj.date || obj.phase || obj.label || "").trim();
    const text = String(obj.text || obj.desc || obj.description || obj.title || "").trim();
    if (year && text) return { year, text };
    return { year: "", text: text || year || "" };
  }
  return { year: "", text: String(raw || "") };
}

export async function exportLessonToPPTX(params: {
  lessonTitle: string;
  subject: string;
  grade: string;
  surface: string;
  brandName: string;
  slides: CanvasSlide[];
  fontId?: string;
  paletteId?: string;
}): Promise<void> {
  const {
    lessonTitle,
    subject,
    grade,
    surface,
    brandName,
    slides,
    fontId,
    paletteId,
  } = params;
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";
  pptx.rtlMode = true;
  pptx.author = brandName || "أستاذ موشن PRO";
  pptx.title = lessonTitle;

  const pal = getPptxPalette(surface, paletteId);
  const fontFace = getFontOption(fontId).pptxFont;

  // Render & cache luxury multi-stop canvas backdrops once per deck
  const contentBackdrop = renderLuxuryBackdropPNG(pal, false);
  const coverBackdrop = renderLuxuryBackdropPNG(pal, true);

  slides.forEach((sl, idx) => {
    const slide = pptx.addSlide();
    const isCover = sl.layout === "cover";
    const bgData = isCover ? coverBackdrop : contentBackdrop;

    if (bgData) {
      slide.background = { data: bgData };
    } else {
      slide.background = { color: pal.bg };
    }

    if (sl.speaker_notes?.trim()) {
      slide.addNotes(sl.speaker_notes.trim());
    }

    const c = sl.content || {};
    const imgData =
      typeof c.imageDataUrl === "string" && c.imageDataUrl.startsWith("data:image")
        ? c.imageDataUrl
        : "";

    const slideAccent = pal.jewels[idx % pal.jewels.length];
    const slideAccent2 = pal.jewels[(idx + 1) % pal.jewels.length];
    const iconKey = pickSmartSlideIcon(sl, subject, idx);

    // Top broadcast progress bar (on all non-cover slides)
    if (!isCover) {
      const progressW = Math.max(0.5, ((idx + 1) / Math.max(1, slides.length)) * 13.33);
      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 13.33,
        h: 0.09,
        fill: { color: pal.cardAlt },
        line: { color: pal.cardAlt, width: 0 },
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: 13.33 - progressW,
        y: 0,
        w: progressW,
        h: 0.09,
        fill: { color: slideAccent },
        line: { color: slideAccent, width: 0 },
      });

      // Top-right subject pill badge
      const topLabel = subject || brandName || "أستاذ موشن PRO";
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 9.6,
        y: 0.22,
        w: 3.25,
        h: 0.36,
        fill: { color: pal.cardAlt },
        line: { color: slideAccent, width: 1 },
      });
      slide.addText(topLabel, {
        x: 9.7,
        y: 0.24,
        w: 3.05,
        h: 0.32,
        fontSize: 11,
        bold: true,
        color: slideAccent,
        fontFace,
        align: "center",
        rtlMode: true,
      });

      // Top-left slide counter pill
      const numStr = `${String(idx + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.5,
        y: 0.22,
        w: 1.35,
        h: 0.36,
        fill: { color: slideAccent },
        line: { color: slideAccent, width: 0 },
      });
      slide.addText(numStr, {
        x: 0.5,
        y: 0.24,
        w: 1.35,
        h: 0.32,
        fontSize: 11,
        bold: true,
        color: pal.isDark ? "0B1120" : "FFFFFF",
        fontFace,
        align: "center",
      });
    }

    if (isCover) {
      // === LUXURY ILLUSTRATED COVER SLIDE ===
      const heroArt =
        imgData ||
        renderSlideIllustrationPNG(
          iconKey,
          pal,
          pal.accent,
          pal.accent2,
          getLayoutBadgeLabel("cover", subject)
        );

      if (heroArt) {
        slide.addImage({
          data: heroArt,
          x: 0.85,
          y: 1.55,
          w: 4.2,
          h: 4.2,
          sizing: { type: "contain", w: 4.2, h: 4.2 },
        });
      }

      const rightX = heroArt ? 5.35 : 1.0;
      const rightW = heroArt ? 7.2 : 11.3;
      const alignDir = heroArt ? "right" : "center";

      // Subject + Grade Golden Pill
      const coverMeta =
        [subject, grade].filter(Boolean).join("  •  ") ||
        brandName ||
        "أستاذ موشن PRO";
      slide.addShape(pptx.ShapeType.roundRect, {
        x: heroArt ? 7.45 : 4.15,
        y: 1.35,
        w: 5.1,
        h: 0.54,
        fill: { color: pal.accent },
        line: { color: pal.accent, width: 0 },
      });
      slide.addText(`✦  ${coverMeta}`, {
        x: heroArt ? 7.55 : 4.25,
        y: 1.38,
        w: 4.9,
        h: 0.48,
        fontSize: 14,
        bold: true,
        color: pal.isDark ? "0B1120" : "FFFFFF",
        fontFace,
        align: "center",
        rtlMode: true,
      });

      // Main Hero Title
      slide.addText(formatScientificText(sl.title || lessonTitle), {
        x: rightX,
        y: 2.15,
        w: rightW,
        h: 1.85,
        fontSize: 38,
        bold: true,
        color: pal.ink,
        fontFace,
        align: alignDir,
        valign: "middle",
        rtlMode: true,
      });

      // Dual-color luxury divider bar
      slide.addShape(pptx.ShapeType.rect, {
        x: heroArt ? 9.55 : 4.9,
        y: 4.15,
        w: 3.0,
        h: 0.1,
        fill: { color: pal.accent },
        line: { color: pal.accent, width: 0 },
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: heroArt ? 8.15 : 3.5,
        y: 4.15,
        w: 1.25,
        h: 0.1,
        fill: { color: pal.accent2 },
        line: { color: pal.accent2, width: 0 },
      });

      // Subtitle
      slide.addText(
        formatScientificText(sl.subtitle || `${subject} • ${grade}`),
        {
          x: rightX,
          y: 4.42,
          w: rightW,
          h: 0.85,
          fontSize: 20,
          bold: true,
          color: pal.sub,
          fontFace,
          align: alignDir,
          rtlMode: true,
        }
      );

      // Instructor / Brand signature pill
      slide.addShape(pptx.ShapeType.roundRect, {
        x: heroArt ? 8.35 : 4.5,
        y: 5.55,
        w: 4.2,
        h: 0.52,
        fill: { color: pal.cardBg },
        line: { color: pal.accent2, width: 1.5 },
      });
      slide.addText(`إعداد: ${brandName || "أستاذ موشن PRO"}`, {
        x: heroArt ? 8.45 : 4.6,
        y: 5.58,
        w: 4.0,
        h: 0.46,
        fontSize: 14,
        bold: true,
        color: pal.ink,
        fontFace,
        align: "center",
        rtlMode: true,
      });
    } else {
      // === CONTENT SLIDE HEADER ===
      // Right vertical accent bar beside slide title
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 12.72,
        y: 0.78,
        w: 0.12,
        h: sl.subtitle ? 1.05 : 0.72,
        fill: { color: slideAccent },
        line: { color: slideAccent, width: 0 },
      });

      slide.addText(formatScientificText(sl.title || ""), {
        x: 0.65,
        y: 0.74,
        w: 11.9,
        h: 0.72,
        fontSize: 29,
        bold: true,
        color: pal.ink,
        fontFace,
        align: "right",
        rtlMode: true,
      });

      if (sl.subtitle) {
        slide.addText(formatScientificText(sl.subtitle), {
          x: 0.65,
          y: 1.44,
          w: 11.9,
          h: 0.42,
          fontSize: 15,
          bold: true,
          color: pal.sub,
          fontFace,
          align: "right",
          rtlMode: true,
        });
      }

      // Dual-tone title underline
      const lineY = sl.subtitle ? 1.92 : 1.58;
      slide.addShape(pptx.ShapeType.rect, {
        x: 10.35,
        y: lineY,
        w: 2.2,
        h: 0.06,
        fill: { color: slideAccent },
        line: { color: slideAccent, width: 0 },
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: 9.25,
        y: lineY,
        w: 0.95,
        h: 0.06,
        fill: { color: slideAccent2 },
        line: { color: slideAccent2, width: 0 },
      });

      // Layouts that feature an expressive visual panel on the left
      const supportsVisualPanel =
        sl.layout === "bullets" ||
        sl.layout === "timeline" ||
        sl.layout === "rule" ||
        sl.layout === "quiz";

      const generatedArt =
        !imgData && supportsVisualPanel
          ? renderSlideIllustrationPNG(
              iconKey,
              pal,
              slideAccent,
              slideAccent2,
              getLayoutBadgeLabel(sl.layout, subject)
            )
          : "";

      const panelVisual = imgData || generatedArt;
      const bodyW = panelVisual ? 7.75 : 12.1;
      const bodyX = panelVisual ? 5.05 : 0.65;
      const contentTop = sl.subtitle ? 2.12 : 1.9;

      if (sl.layout === "bullets") {
        const bullets = Array.isArray(c.bullets) ? (c.bullets as string[]) : [];
        const visible = bullets.slice(0, 6);
        const count = Math.max(1, visible.length);
        const availH = 6.62 - contentTop;
        const stepH = Math.min(0.86, availH / count);
        const cardH = Math.max(0.58, stepH - 0.12);

        visible.forEach((b, i) => {
          const rowColor = pal.jewels[i % pal.jewels.length];
          const ry = contentTop + i * stepH;

          // Elevated card
          slide.addShape(pptx.ShapeType.roundRect, {
            x: bodyX,
            y: ry,
            w: bodyW,
            h: cardH,
            fill: { color: pal.cardBg },
            line: { color: rowColor, width: 1.4 },
          });

          // Bold colored right stripe
          slide.addShape(pptx.ShapeType.rect, {
            x: bodyX + bodyW - 0.14,
            y: ry + 0.08,
            w: 0.1,
            h: cardH - 0.16,
            fill: { color: rowColor },
            line: { color: rowColor, width: 0 },
          });

          // Circular numbered jewel badge
          const badgeSz = Math.min(0.46, cardH - 0.14);
          slide.addShape(pptx.ShapeType.ellipse, {
            x: bodyX + bodyW - 0.24 - badgeSz,
            y: ry + (cardH - badgeSz) / 2,
            w: badgeSz,
            h: badgeSz,
            fill: { color: rowColor },
            line: { color: rowColor, width: 0 },
          });
          slide.addText(String(i + 1), {
            x: bodyX + bodyW - 0.24 - badgeSz,
            y: ry + (cardH - badgeSz) / 2,
            w: badgeSz,
            h: badgeSz,
            fontSize: 13,
            bold: true,
            color: pal.isDark ? "0B1120" : "FFFFFF",
            fontFace,
            align: "center",
            valign: "middle",
          });

          slide.addText(formatScientificText(b), {
            x: bodyX + 0.16,
            y: ry + 0.05,
            w: bodyW - 0.96,
            h: cardH - 0.1,
            fontSize: count >= 5 ? 15 : 17,
            bold: true,
            color: pal.ink,
            fontFace,
            align: "right",
            valign: "middle",
            rtlMode: true,
          });
        });
      } else if (sl.layout === "compare") {
        const rightTitle = formatScientificText(String(c.rightTitle || "أولاً"));
        const leftTitle = formatScientificText(String(c.leftTitle || "ثانياً"));
        const rightItems = Array.isArray(c.rightItems) ? (c.rightItems as string[]) : [];
        const leftItems = Array.isArray(c.leftItems) ? (c.leftItems as string[]) : [];

        // Right comparison card
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 6.95,
          y: contentTop,
          w: 5.85,
          h: 4.55,
          fill: { color: pal.cardBg },
          line: { color: pal.accent, width: 2 },
        });
        // Solid colored header banner (Right)
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 7.05,
          y: contentTop + 0.1,
          w: 5.65,
          h: 0.62,
          fill: { color: pal.accent },
          line: { color: pal.accent, width: 0 },
        });
        slide.addText(rightTitle, {
          x: 7.15,
          y: contentTop + 0.12,
          w: 5.45,
          h: 0.58,
          fontSize: 19,
          bold: true,
          color: pal.isDark ? "0B1120" : "FFFFFF",
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });
        slide.addText(
          rightItems.map((it) => `◆  ${formatScientificText(it)}`).join("\n\n"),
          {
            x: 7.15,
            y: contentTop + 0.88,
            w: 5.45,
            h: 3.45,
            fontSize: 15,
            bold: true,
            color: pal.ink,
            fontFace,
            align: "right",
            valign: "top",
            rtlMode: true,
          }
        );

        // Left comparison card
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.55,
          y: contentTop,
          w: 5.85,
          h: 4.55,
          fill: { color: pal.cardBg },
          line: { color: pal.accent2, width: 2 },
        });
        // Solid colored header banner (Left)
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: contentTop + 0.1,
          w: 5.65,
          h: 0.62,
          fill: { color: pal.accent2 },
          line: { color: pal.accent2, width: 0 },
        });
        slide.addText(leftTitle, {
          x: 0.75,
          y: contentTop + 0.12,
          w: 5.45,
          h: 0.58,
          fontSize: 19,
          bold: true,
          color: pal.isDark ? "0B1120" : "FFFFFF",
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });
        slide.addText(
          leftItems.map((it) => `◆  ${formatScientificText(it)}`).join("\n\n"),
          {
            x: 0.75,
            y: contentTop + 0.88,
            w: 5.45,
            h: 3.45,
            fontSize: 15,
            bold: true,
            color: pal.ink,
            fontFace,
            align: "right",
            valign: "top",
            rtlMode: true,
          }
        );

        // Glowing center VS badge
        slide.addShape(pptx.ShapeType.ellipse, {
          x: 6.27,
          y: contentTop + 1.85,
          w: 0.8,
          h: 0.8,
          fill: { color: pal.bg },
          line: { color: pal.accent, width: 2.5 },
        });
        slide.addText("VS", {
          x: 6.27,
          y: contentTop + 1.85,
          w: 0.8,
          h: 0.8,
          fontSize: 16,
          bold: true,
          color: pal.accent,
          fontFace: "Arial",
          align: "center",
          valign: "middle",
        });
      } else if (sl.layout === "timeline") {
        const rawSteps = Array.isArray(c.steps) ? (c.steps as unknown[]) : [];
        const steps = rawSteps.slice(0, 5).map(normalizeTimelineStep);
        const count = Math.max(1, steps.length);
        const availH = 6.62 - contentTop;
        const stepH = Math.min(0.92, availH / count);
        const cardH = Math.max(0.64, stepH - 0.14);

        // Continuous vertical timeline spine on the right
        const spineX = bodyX + bodyW - 0.3;
        if (count > 1) {
          slide.addShape(pptx.ShapeType.rect, {
            x: spineX,
            y: contentTop + cardH / 2,
            w: 0.06,
            h: (count - 1) * stepH,
            fill: { color: slideAccent },
            line: { color: slideAccent, width: 0 },
          });
        }

        steps.forEach((st, i) => {
          const nodeColor = pal.jewels[i % pal.jewels.length];
          const ry = contentTop + i * stepH;

          // Milestone node circle
          const nodeSz = 0.5;
          slide.addShape(pptx.ShapeType.ellipse, {
            x: spineX - nodeSz / 2 + 0.03,
            y: ry + (cardH - nodeSz) / 2,
            w: nodeSz,
            h: nodeSz,
            fill: { color: nodeColor },
            line: { color: pal.bg, width: 2 },
          });
          slide.addText(String(i + 1), {
            x: spineX - nodeSz / 2 + 0.03,
            y: ry + (cardH - nodeSz) / 2,
            w: nodeSz,
            h: nodeSz,
            fontSize: 14,
            bold: true,
            color: pal.isDark ? "0B1120" : "FFFFFF",
            fontFace,
            align: "center",
            valign: "middle",
          });

          // Horizontal connector tick
          slide.addShape(pptx.ShapeType.rect, {
            x: bodyX + bodyW - 0.78,
            y: ry + cardH / 2 - 0.02,
            w: 0.24,
            h: 0.04,
            fill: { color: nodeColor },
            line: { color: nodeColor, width: 0 },
          });

          // Step card
          const sCardW = bodyW - 0.8;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: bodyX,
            y: ry,
            w: sCardW,
            h: cardH,
            fill: { color: pal.cardBg },
            line: { color: nodeColor, width: 1.5 },
          });

          const displayLine = st.year
            ? `${formatScientificText(st.year)}  —  ${formatScientificText(st.text)}`
            : formatScientificText(st.text);

          slide.addText(displayLine, {
            x: bodyX + 0.16,
            y: ry + 0.05,
            w: sCardW - 0.32,
            h: cardH - 0.1,
            fontSize: count >= 5 ? 15 : 16,
            bold: true,
            color: pal.ink,
            fontFace,
            align: "right",
            valign: "middle",
            rtlMode: true,
          });
        });
      } else if (sl.layout === "rule") {
        // Golden ribbon header pill
        slide.addShape(pptx.ShapeType.roundRect, {
          x: bodyX + bodyW - 3.1,
          y: contentTop,
          w: 3.1,
          h: 0.48,
          fill: { color: pal.accent },
          line: { color: pal.accent, width: 0 },
        });
        slide.addText("★  القاعدة الذهبية", {
          x: bodyX + bodyW - 3.05,
          y: contentTop + 0.02,
          w: 3.0,
          h: 0.44,
          fontSize: 15,
          bold: true,
          color: pal.isDark ? "0B1120" : "FFFFFF",
          fontFace,
          align: "center",
          rtlMode: true,
        });

        // Double-bordered formula showcase card
        slide.addShape(pptx.ShapeType.roundRect, {
          x: bodyX,
          y: contentTop + 0.62,
          w: bodyW,
          h: 2.35,
          fill: { color: pal.cardBg },
          line: { color: pal.accent, width: 2.8 },
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: bodyX + 0.1,
          y: contentTop + 0.72,
          w: bodyW - 0.2,
          h: 2.15,
          fill: { color: pal.cardAlt },
          line: { color: pal.accent2, width: 1 },
        });

        const formulaText = formatScientificText(
          String(c.formula || c.ruleMain || sl.title).replace(
            /\\frac\{([^}]+)\}\{([^}]+)\}/g,
            "($1 ÷ $2)"
          )
        );
        slide.addText(formulaText, {
          x: bodyX + 0.25,
          y: contentTop + 0.85,
          w: bodyW - 0.5,
          h: 1.9,
          fontSize: 26,
          bold: true,
          color: pal.accent,
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });

        const exText = formatScientificText(String(c.example || c.ruleSub || ""));
        if (exText) {
          slide.addShape(pptx.ShapeType.roundRect, {
            x: bodyX,
            y: contentTop + 3.18,
            w: bodyW,
            h: 1.15,
            fill: { color: pal.cardBg },
            line: { color: pal.accent2, width: 1.8 },
          });
          slide.addText(`💡 مثال تطبيقي:  ${exText}`, {
            x: bodyX + 0.22,
            y: contentTop + 3.24,
            w: bodyW - 0.44,
            h: 1.03,
            fontSize: 17,
            bold: true,
            color: pal.ink,
            fontFace,
            align: "right",
            valign: "middle",
            rtlMode: true,
          });
        }
      } else if (sl.layout === "mindmap") {
        const centerTopic = formatScientificText(
          String(c.centerTopic || sl.title || "الفكرة الرئيسية")
        );
        const branches = Array.isArray(c.branches)
          ? (c.branches as string[]).filter((b) => b.trim()).slice(0, 6)
          : [];

        const hubX = 4.92;
        const hubY = 3.72;
        const hubW = 3.5;
        const hubH = 1.12;
        const hubMidY = hubY + hubH / 2;

        // Draw crisp orthogonal connector spokes FIRST (behind cards)
        branches.forEach((_, i) => {
          const isRight = i % 2 === 0;
          const row = Math.floor(i / 2);
          const colColor = pal.jewels[i % pal.jewels.length];
          const by = 2.28 + row * 1.48;
          const bMidY = by + 0.48;

          if (isRight) {
            const spineX = 8.74;
            // Hub to spine
            slide.addShape(pptx.ShapeType.rect, {
              x: hubX + hubW,
              y: hubMidY - 0.025,
              w: spineX - (hubX + hubW),
              h: 0.05,
              fill: { color: colColor },
              line: { color: colColor, width: 0 },
            });
            // Vertical elbow along spine
            const topY = Math.min(hubMidY, bMidY);
            const vH = Math.max(0.05, Math.abs(hubMidY - bMidY));
            slide.addShape(pptx.ShapeType.rect, {
              x: spineX - 0.025,
              y: topY,
              w: 0.05,
              h: vH,
              fill: { color: colColor },
              line: { color: colColor, width: 0 },
            });
            // Spine to right branch card
            slide.addShape(pptx.ShapeType.rect, {
              x: spineX,
              y: bMidY - 0.025,
              w: 9.15 - spineX,
              h: 0.05,
              fill: { color: colColor },
              line: { color: colColor, width: 0 },
            });
          } else {
            const spineX = 4.58;
            // Hub to spine
            slide.addShape(pptx.ShapeType.rect, {
              x: spineX,
              y: hubMidY - 0.025,
              w: hubX - spineX,
              h: 0.05,
              fill: { color: colColor },
              line: { color: colColor, width: 0 },
            });
            // Vertical elbow
            const topY = Math.min(hubMidY, bMidY);
            const vH = Math.max(0.05, Math.abs(hubMidY - bMidY));
            slide.addShape(pptx.ShapeType.rect, {
              x: spineX - 0.025,
              y: topY,
              w: 0.05,
              h: vH,
              fill: { color: colColor },
              line: { color: colColor, width: 0 },
            });
            // Spine to left branch card
            slide.addShape(pptx.ShapeType.rect, {
              x: 4.18,
              y: bMidY - 0.025,
              w: spineX - 4.18,
              h: 0.05,
              fill: { color: colColor },
              line: { color: colColor, width: 0 },
            });
          }
        });

        // Glowing central hub halo + main card
        slide.addShape(pptx.ShapeType.roundRect, {
          x: hubX - 0.08,
          y: hubY - 0.08,
          w: hubW + 0.16,
          h: hubH + 0.16,
          fill: { color: pal.cardAlt },
          line: { color: pal.accent2, width: 1.5 },
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: hubX,
          y: hubY,
          w: hubW,
          h: hubH,
          fill: { color: pal.accent },
          line: { color: "FFFFFF", width: 2 },
        });
        slide.addText(centerTopic, {
          x: hubX + 0.1,
          y: hubY + 0.08,
          w: hubW - 0.2,
          h: hubH - 0.16,
          fontSize: 19,
          bold: true,
          color: pal.isDark ? "0B1120" : "FFFFFF",
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });

        // Color-coded branch cards
        branches.forEach((br, i) => {
          const isRight = i % 2 === 0;
          const row = Math.floor(i / 2);
          const bx = isRight ? 9.15 : 0.68;
          const by = 2.28 + row * 1.48;
          const colColor = pal.jewels[i % pal.jewels.length];

          slide.addShape(pptx.ShapeType.roundRect, {
            x: bx,
            y: by,
            w: 3.5,
            h: 0.96,
            fill: { color: pal.cardBg },
            line: { color: colColor, width: 2 },
          });
          slide.addShape(pptx.ShapeType.rect, {
            x: isRight ? bx + 3.36 : bx + 0.04,
            y: by + 0.1,
            w: 0.1,
            h: 0.76,
            fill: { color: colColor },
            line: { color: colColor, width: 0 },
          });
          slide.addText(formatScientificText(br), {
            x: bx + 0.18,
            y: by + 0.08,
            w: 3.14,
            h: 0.8,
            fontSize: 15,
            bold: true,
            color: pal.ink,
            fontFace,
            align: "center",
            valign: "middle",
            rtlMode: true,
          });
        });
      } else if (sl.layout === "bilingual") {
        const arText = formatScientificText(String(c.arText || ""));
        const enText = String(c.enText || "");
        const arNote = formatScientificText(String(c.arNote || ""));
        const enNote = String(c.enNote || "");

        // Arabic Card (Right)
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 6.95,
          y: contentTop + 0.1,
          w: 5.85,
          h: 4.35,
          fill: { color: pal.cardBg },
          line: { color: pal.accent, width: 2 },
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 7.05,
          y: contentTop + 0.2,
          w: 5.65,
          h: 0.56,
          fill: { color: pal.accent },
          line: { color: pal.accent, width: 0 },
        });
        slide.addText("العربية", {
          x: 7.15,
          y: contentTop + 0.22,
          w: 5.45,
          h: 0.52,
          fontSize: 17,
          bold: true,
          color: pal.isDark ? "0B1120" : "FFFFFF",
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });
        slide.addText(`${arText}${arNote ? `\n\n${arNote}` : ""}`, {
          x: 7.15,
          y: contentTop + 0.95,
          w: 5.45,
          h: 3.2,
          fontSize: 21,
          bold: true,
          color: pal.ink,
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });

        // English Card (Left)
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.55,
          y: contentTop + 0.1,
          w: 5.85,
          h: 4.35,
          fill: { color: pal.cardBg },
          line: { color: pal.accent2, width: 2 },
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: contentTop + 0.2,
          w: 5.65,
          h: 0.56,
          fill: { color: pal.accent2 },
          line: { color: pal.accent2, width: 0 },
        });
        slide.addText("English", {
          x: 0.75,
          y: contentTop + 0.22,
          w: 5.45,
          h: 0.52,
          fontSize: 17,
          bold: true,
          color: pal.isDark ? "0B1120" : "FFFFFF",
          fontFace: "Arial",
          align: "center",
          valign: "middle",
        });
        slide.addText(`${enText}${enNote ? `\n\n${enNote}` : ""}`, {
          x: 0.75,
          y: contentTop + 0.95,
          w: 5.45,
          h: 3.2,
          fontSize: 20,
          bold: true,
          color: pal.ink,
          fontFace: "Arial",
          align: "center",
          valign: "middle",
        });

        // Center translation emblem
        slide.addShape(pptx.ShapeType.ellipse, {
          x: 6.3,
          y: contentTop + 1.9,
          w: 0.75,
          h: 0.75,
          fill: { color: pal.bg },
          line: { color: pal.accent, width: 2 },
        });
        slide.addText("⇄", {
          x: 6.3,
          y: contentTop + 1.9,
          w: 0.75,
          h: 0.75,
          fontSize: 20,
          bold: true,
          color: pal.accent,
          fontFace: "Arial",
          align: "center",
          valign: "middle",
        });
      } else if (sl.layout === "chart") {
        const items =
          Array.isArray(c.chartData) && c.chartData.length > 0
            ? (c.chartData as Array<{ label: string; value: number }>)
            : [
                { label: "مصر", value: 85 },
                { label: "السعودية", value: 72 },
                { label: "المغرب", value: 64 },
                { label: "الإمارات", value: 91 },
              ];
        const maxVal = Math.max(1, ...items.map((it) => Number(it.value) || 0));
        const count = Math.min(6, items.length);

        // Elevated chart frame
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: contentTop,
          w: 12.05,
          h: 4.55,
          fill: { color: pal.cardBg },
          line: { color: pal.cardBorder, width: 1.5 },
        });

        const baseY = contentTop + 3.85;
        const maxH = 2.95;

        // Subtle horizontal gridlines
        for (let g = 0; g <= 3; g++) {
          const gy = baseY - (g / 3) * maxH;
          slide.addShape(pptx.ShapeType.rect, {
            x: 1.0,
            y: gy,
            w: 11.35,
            h: 0.015,
            fill: { color: pal.cardBorder },
            line: { color: pal.cardBorder, width: 0 },
          });
        }

        const gap = 0.32;
        const totalW = 10.6;
        const barW = Math.min(1.5, (totalW - gap * (count - 1)) / count);
        const startX = (13.33 - (barW * count + gap * (count - 1))) / 2;

        items.slice(0, count).forEach((it, bIdx) => {
          const val = Math.max(0, Number(it.value) || 0);
          const bh = Math.max(0.3, (val / maxVal) * maxH);
          const bx = startX + bIdx * (barW + gap);
          const barCol = pal.jewels[bIdx % pal.jewels.length];

          slide.addShape(pptx.ShapeType.roundRect, {
            x: bx,
            y: baseY - bh,
            w: barW,
            h: bh,
            fill: { color: barCol },
            line: { color: barCol, width: 0 },
          });

          // Floating value pill above bar
          slide.addShape(pptx.ShapeType.roundRect, {
            x: bx + barW * 0.12,
            y: baseY - bh - 0.44,
            w: barW * 0.76,
            h: 0.36,
            fill: { color: pal.cardAlt },
            line: { color: barCol, width: 1.2 },
          });
          slide.addText(String(val), {
            x: bx + barW * 0.12,
            y: baseY - bh - 0.44,
            w: barW * 0.76,
            h: 0.36,
            fontSize: 13,
            bold: true,
            color: barCol,
            fontFace,
            align: "center",
            valign: "middle",
          });

          slide.addText(String(it.label || ""), {
            x: bx - 0.12,
            y: baseY + 0.1,
            w: barW + 0.24,
            h: 0.45,
            fontSize: 14,
            bold: true,
            color: pal.ink,
            fontFace,
            align: "center",
            rtlMode: true,
          });
        });
      } else if (sl.layout === "table") {
        const rows =
          Array.isArray(c.tableRows) && c.tableRows.length > 0
            ? (c.tableRows as string[][])
            : [
                ["وجه المقارنة", "أمريكا الشمالية", "أمريكا الجنوبية"],
                ["الجبال", "روكي والأبالاش", "الأنديز"],
                ["السهول", "المسيسيبي", "الأمازون ولابلاتا"],
              ];
        const tableRows = rows.slice(0, 6).map((row, rIdx) => {
          const reversed = [...row].reverse();
          return reversed.map((cell, cIdx) => {
            const isHeader = rIdx === 0;
            const isRightCol = cIdx === reversed.length - 1;
            return {
              text: formatScientificText(String(cell || "")),
              options: {
                fill: {
                  color: isHeader
                    ? slideAccent
                    : rIdx % 2 === 1
                    ? pal.cardBg
                    : pal.cardAlt,
                },
                color: isHeader
                  ? pal.isDark
                    ? "0B1120"
                    : "FFFFFF"
                  : isRightCol
                  ? slideAccent
                  : pal.ink,
                bold: isHeader || isRightCol,
                fontSize: isHeader ? 16 : 14,
                fontFace,
                align: "center" as const,
                valign: "middle" as const,
              },
            };
          });
        });

        slide.addTable(tableRows, {
          x: 0.65,
          y: contentTop + 0.08,
          w: 12.05,
          h: 4.35,
          border: { pt: 1.2, color: slideAccent },
        });
      } else if (sl.layout === "endscreen") {
        const nextLbl = String(c.nextLabel || "الفيديو التالي الموصى به");
        const plLbl = String(c.playlistLabel || "قائمة تشغيل الوحدة الكاملة");

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 6.95,
          y: contentTop + 0.15,
          w: 5.75,
          h: 2.55,
          fill: { color: pal.cardBg },
          line: { color: pal.accent, width: 2.5, dashType: "dash" },
        });
        slide.addText(`▶  ${nextLbl}`, {
          x: 7.15,
          y: contentTop + 0.9,
          w: 5.35,
          h: 1.0,
          fontSize: 20,
          bold: true,
          color: pal.accent,
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: contentTop + 0.15,
          w: 5.75,
          h: 2.55,
          fill: { color: pal.cardBg },
          line: { color: pal.accent2, width: 2.5, dashType: "dash" },
        });
        slide.addText(`📚  ${plLbl}`, {
          x: 0.85,
          y: contentTop + 0.9,
          w: 5.35,
          h: 1.0,
          fontSize: 20,
          bold: true,
          color: pal.accent2,
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 2.9,
          y: contentTop + 3.15,
          w: 7.5,
          h: 0.9,
          fill: { color: "EF4444" },
          line: { color: "FFFFFF", width: 1.5 },
        });
        slide.addText(`🔔  اشترك في قناة ${brandName || "أستاذ موشن PRO"}`, {
          x: 3.05,
          y: contentTop + 3.2,
          w: 7.2,
          h: 0.8,
          fontSize: 20,
          bold: true,
          color: "FFFFFF",
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });
      } else if (sl.layout === "stats") {
        const stats = Array.isArray(c.stats)
          ? (c.stats as Array<{ value: string; label: string }>)
          : [];
        const visibleStats = stats.slice(0, 4);
        const cols = Math.max(1, visibleStats.length);
        const gap = 0.32;
        const w = (12.05 - (cols - 1) * gap) / cols;

        visibleStats.forEach((st, i) => {
          const x = 12.7 - (i + 1) * w - i * gap;
          const kpiColor = pal.jewels[i % pal.jewels.length];

          // Hero KPI Card
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: contentTop + 0.2,
            w,
            h: 3.9,
            fill: { color: pal.cardBg },
            line: { color: kpiColor, width: 2 },
          });
          // Thick top jewel accent bar
          slide.addShape(pptx.ShapeType.roundRect, {
            x: x + 0.12,
            y: contentTop + 0.28,
            w: w - 0.24,
            h: 0.16,
            fill: { color: kpiColor },
            line: { color: kpiColor, width: 0 },
          });
          // Circular badge indicator
          slide.addShape(pptx.ShapeType.ellipse, {
            x: x + w / 2 - 0.28,
            y: contentTop + 0.65,
            w: 0.56,
            h: 0.56,
            fill: { color: pal.cardAlt },
            line: { color: kpiColor, width: 1.8 },
          });
          slide.addText(String(i + 1), {
            x: x + w / 2 - 0.28,
            y: contentTop + 0.65,
            w: 0.56,
            h: 0.56,
            fontSize: 15,
            bold: true,
            color: kpiColor,
            fontFace,
            align: "center",
            valign: "middle",
          });

          // Giant KPI figure
          slide.addText(formatScientificText(st.value), {
            x: x + 0.1,
            y: contentTop + 1.38,
            w: w - 0.2,
            h: 1.15,
            fontSize: cols >= 4 ? 28 : 36,
            bold: true,
            color: kpiColor,
            fontFace,
            align: "center",
            valign: "middle",
          });

          // Subtle center divider
          slide.addShape(pptx.ShapeType.rect, {
            x: x + w * 0.25,
            y: contentTop + 2.65,
            w: w * 0.5,
            h: 0.04,
            fill: { color: kpiColor },
            line: { color: kpiColor, width: 0 },
          });

          // KPI label
          slide.addText(formatScientificText(st.label), {
            x: x + 0.16,
            y: contentTop + 2.82,
            w: w - 0.32,
            h: 1.1,
            fontSize: cols >= 4 ? 14 : 17,
            bold: true,
            color: pal.ink,
            fontFace,
            align: "center",
            valign: "top",
            rtlMode: true,
          });
        });
      } else if (sl.layout === "quiz") {
        const qText = formatScientificText(String(c.quizQ || ""));
        const opts = Array.isArray(c.quizOpts) ? (c.quizOpts as string[]) : [];
        const correct = Number(c.quizCorrect ?? 0);

        // Elevated Question Banner
        slide.addShape(pptx.ShapeType.roundRect, {
          x: bodyX,
          y: contentTop,
          w: bodyW,
          h: 0.92,
          fill: { color: pal.cardAlt },
          line: { color: pal.accent, width: 1.8 },
        });
        slide.addText(`❓  ${qText}`, {
          x: bodyX + 0.18,
          y: contentTop + 0.06,
          w: bodyW - 0.36,
          h: 0.8,
          fontSize: 19,
          bold: true,
          color: pal.ink,
          fontFace,
          align: "right",
          valign: "middle",
          rtlMode: true,
        });

        const visibleOpts = opts.slice(0, 4);
        const optStep = visibleOpts.length > 3 ? 0.84 : 1.0;
        const optH = visibleOpts.length > 3 ? 0.72 : 0.84;
        const optLetters = ["أ", "ب", "ج", "د"];

        visibleOpts.forEach((opt, i) => {
          const isRight = i === correct;
          const oy = contentTop + 1.1 + i * optStep;
          const badgeCol = isRight ? "10B981" : pal.jewels[i % pal.jewels.length];

          slide.addShape(pptx.ShapeType.roundRect, {
            x: bodyX,
            y: oy,
            w: bodyW,
            h: optH,
            fill: { color: isRight ? "065F46" : pal.cardBg },
            line: { color: isRight ? "10B981" : badgeCol, width: isRight ? 2.4 : 1.3 },
          });

          // Circular option letter badge
          const bSz = 0.46;
          slide.addShape(pptx.ShapeType.ellipse, {
            x: bodyX + bodyW - 0.16 - bSz,
            y: oy + (optH - bSz) / 2,
            w: bSz,
            h: bSz,
            fill: { color: badgeCol },
            line: { color: badgeCol, width: 0 },
          });
          slide.addText(isRight ? "✓" : optLetters[i] || String(i + 1), {
            x: bodyX + bodyW - 0.16 - bSz,
            y: oy + (optH - bSz) / 2,
            w: bSz,
            h: bSz,
            fontSize: 14,
            bold: true,
            color: "FFFFFF",
            fontFace,
            align: "center",
            valign: "middle",
          });

          slide.addText(formatScientificText(opt), {
            x: bodyX + 0.18,
            y: oy + 0.05,
            w: bodyW - 0.9,
            h: optH - 0.1,
            fontSize: visibleOpts.length > 3 ? 15 : 17,
            bold: true,
            color: isRight ? "FFFFFF" : pal.ink,
            fontFace,
            align: "right",
            valign: "middle",
            rtlMode: true,
          });
        });
      }

      // Render left visual panel (either attached image in luxury frame OR glowing vector illustration)
      if (panelVisual) {
        if (imgData) {
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 0.55,
            y: contentTop,
            w: 4.2,
            h: 4.25,
            fill: { color: pal.cardBg },
            line: { color: slideAccent, width: 2 },
          });
          slide.addImage({
            data: imgData,
            x: 0.68,
            y: contentTop + 0.12,
            w: 3.94,
            h: 4.0,
            sizing: { type: "contain", w: 3.94, h: 4.0 },
          });
        } else {
          slide.addImage({
            data: panelVisual,
            x: 0.55,
            y: contentTop,
            w: 4.2,
            h: 4.2,
            sizing: { type: "contain", w: 4.2, h: 4.2 },
          });
        }
      }
    }

    // === LUXURY FOOTER ===
    slide.addShape(pptx.ShapeType.rect, {
      x: 0.5,
      y: 6.84,
      w: 12.33,
      h: 0.025,
      fill: { color: pal.cardBorder },
      line: { color: pal.cardBorder, width: 0 },
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: 10.6,
      y: 6.84,
      w: 2.23,
      h: 0.035,
      fill: { color: slideAccent },
      line: { color: slideAccent, width: 0 },
    });

    slide.addText(brandName || "أستاذ موشن PRO", {
      x: 8.5,
      y: 6.92,
      w: 4.3,
      h: 0.35,
      fontSize: 11,
      bold: true,
      color: pal.sub,
      fontFace,
      align: "right",
      rtlMode: true,
    });

    const footerMeta = [lessonTitle, grade].filter(Boolean).join(" • ");
    if (footerMeta) {
      slide.addText(footerMeta, {
        x: 0.5,
        y: 6.92,
        w: 6.5,
        h: 0.35,
        fontSize: 10,
        color: pal.sub,
        fontFace,
        align: "left",
        rtlMode: true,
      });
    }
  });

  const safeName = (lessonTitle || "ostaz-lesson")
    .replace(/[\\/:*?"<>|]/g, "")
    .slice(0, 36);
  await pptx.writeFile({ fileName: `${safeName}.pptx` });
}
