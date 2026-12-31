import { CanvasSlide } from "@/components/WhiteboardCanvas";
import { formatScientificText } from "@/lib/formulaFormatter";
import { getFontOption, getPaletteOption } from "@/lib/studioThemes";
import {
  pickLuxuryScene,
  renderLuxuryScenePNG,
} from "@/lib/luxuryArtEngine";
import { renderStorybookSlideHD } from "@/lib/storybookSlideRenderer";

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
 * Dynamic font sizing so Arabic text NEVER overflows or clips out of a card.
 */
function fitFont(
  text: string,
  baseSize: number,
  maxCharsAtBase: number,
  minSize: number
): number {
  const len = (text || "").trim().length;
  if (len <= maxCharsAtBase) return baseSize;
  const ratio = maxCharsAtBase / len;
  return Math.max(minSize, Math.round(baseSize * Math.pow(ratio, 0.55)));
}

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

    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, `#${pal.bg}`);
    bgGrad.addColorStop(1, `#${pal.bgDeep}`);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const glow1 = ctx.createRadialGradient(
      w * 0.85,
      h * 0.14,
      20,
      w * 0.85,
      h * 0.14,
      isCover ? 680 : 520
    );
    glow1.addColorStop(0, hexToRgba(pal.accent, pal.isDark ? (isCover ? 0.28 : 0.16) : 0.12));
    glow1.addColorStop(1, hexToRgba(pal.accent, 0));
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, w, h);

    const glow2 = ctx.createRadialGradient(
      w * 0.15,
      h * 0.84,
      20,
      w * 0.15,
      h * 0.84,
      isCover ? 600 : 480
    );
    glow2.addColorStop(0, hexToRgba(pal.accent2, pal.isDark ? (isCover ? 0.25 : 0.14) : 0.11));
    glow2.addColorStop(1, hexToRgba(pal.accent2, 0));
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = pal.isDark ? "rgba(255,255,255,0.045)" : "rgba(15,23,42,0.045)";
    for (let gx = 28; gx < w; gx += 46) {
      for (let gy = 28; gy < h; gy += 46) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (isCover) {
      ctx.strokeStyle = hexToRgba(pal.accent, 0.55);
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, w - 48, h - 48);
      ctx.strokeStyle = hexToRgba(pal.accent2, 0.35);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(36, 36, w - 72, h - 72);
    }

    return canvas.toDataURL("image/png");
  } catch {
    return "";
  }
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
    case "compare":
      return "مقارنة مرئية";
    case "mindmap":
      return "خريطة ذهنية";
    case "stats":
      return "أرقام ومؤشرات";
    case "endscreen":
      return "الخطوة التالية";
    default:
      return subject || "ملخص مرئي";
  }
}

function normalizeTimelineStep(raw: unknown): { year: string; text: string } {
  if (typeof raw === "string") return { year: "", text: raw };
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    const year = String(obj.year || obj.date || obj.phase || obj.label || "").trim();
    const text = String(obj.text || obj.desc || obj.description || obj.title || "").trim();
    if (year && text) return { year, text };
    return { year: "", text: text || year || "" };
  }
  return { year: "", text: String(raw || "") };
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

export async function exportLessonToPPTX(params: {
  lessonTitle: string;
  subject: string;
  grade: string;
  surface: string;
  brandName: string;
  slides: CanvasSlide[];
  fontId?: string;
  paletteId?: string;
  renderMode?: "storybook_hd" | "editable";
  themeId?: string;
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
    renderMode = "storybook_hd",
    themeId = "royal",
  } = params;
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";
  pptx.rtlMode = true;
  pptx.author = brandName || "أستاذ موشن PRO";
  pptx.title = lessonTitle;

  const pal = getPptxPalette(surface, paletteId);
  const fontOpt = getFontOption(fontId);
  const fontFace = fontOpt.pptxFont;

  // === CINEMA 3D STORYBOOK HD MODE (100% Distortion-Free on Android WPS, PowerPoint & Google Slides) ===
  if (renderMode === "storybook_hd" && typeof document !== "undefined") {
    const deckScenes = slides
      .map((s) =>
        s.content && typeof s.content === "object"
          ? String((s.content as Record<string, unknown>).sceneBgUrl || "")
          : ""
      )
      .filter((u) => u.startsWith("data:image"));

    for (let idx = 0; idx < slides.length; idx++) {
      const sl = slides[idx];
      const slide = pptx.addSlide();
      slide.background = { color: "0F172A" };
      const fallbackSceneBgUrl =
        deckScenes.length > 0 ? deckScenes[idx % deckScenes.length] : "";
      const hdImg = await renderStorybookSlideHD({
        slide: sl,
        idx,
        totalSlides: slides.length,
        lessonTitle,
        subject,
        grade,
        brandName,
        fontFamily: `${fontOpt.canvasFont}, Cairo, Tajawal, sans-serif`,
        themeId,
        fallbackSceneBgUrl,
      });
      if (hdImg) {
        slide.addImage({
          data: hdImg,
          x: 0,
          y: 0,
          w: 13.33,
          h: 7.5,
        });
      }
      if (sl.speaker_notes?.trim()) {
        slide.addNotes(sl.speaker_notes.trim());
      }
    }
    const safeName = (lessonTitle || "ostaz-motion-3d-deck")
      .replace(/[\\/:*?"<>|]/g, "")
      .trim()
      .slice(0, 60);
    await pptx.writeFile({ fileName: `${safeName || "ostaz-motion-3d"}.pptx` });
    return;
  }

  const contentBackdrop = renderLuxuryBackdropPNG(pal, false);
  const coverBackdrop = renderLuxuryBackdropPNG(pal, true);

  for (let idx = 0; idx < slides.length; idx++) {
    const sl = slides[idx];
    const slide = pptx.addSlide();
    const isCover = sl.layout === "cover";
    const c = (sl.content || {}) as Record<string, unknown>;

    const sceneBgUrl =
      typeof c.sceneBgUrl === "string" && c.sceneBgUrl.startsWith("data:image")
        ? c.sceneBgUrl
        : "";
    const isStorybook = Boolean(sceneBgUrl);
    const bgData = sceneBgUrl || (isCover ? coverBackdrop : contentBackdrop);

    // Always set solid color fallback + full-bleed background image via addImage (100% reliable on WPS/Mobile/PowerPoint!)
    slide.background = { color: pal.bg };
    if (bgData) {
      slide.addImage({
        data: bgData,
        x: 0,
        y: 0,
        w: 13.33,
        h: 7.5,
      });
    }

    const effPal: PptxPalette = isStorybook
      ? {
          ...pal,
          ink: "0F172A",
          sub: "7C2D12",
          cardBg: "FFFDF5",
          cardAlt: "FEF3C7",
          cardBorder: "D97706",
          isDark: false,
        }
      : pal;

    if (sl.speaker_notes?.trim()) {
      slide.addNotes(sl.speaker_notes.trim());
    }

    const imgData =
      typeof c.imageDataUrl === "string" && c.imageDataUrl.startsWith("data:image")
        ? c.imageDataUrl
        : "";

    const slideAccent = pal.jewels[idx % pal.jewels.length];
    const slideAccent2 = pal.jewels[(idx + 1) % pal.jewels.length];
    const sceneId = pickLuxuryScene(
      sl.title || lessonTitle,
      sl.subtitle || "",
      subject || "",
      sl.layout || "bullets",
      idx
    );
    const sceneColors = {
      isDark: pal.isDark,
      cardBg: pal.cardBg,
      cardAlt: pal.cardAlt,
      accent: slideAccent,
      accent2: slideAccent2,
    };

    // === COVER SLIDE ===
    if (isCover) {
      const heroArt = isStorybook
        ? imgData
        : imgData ||
          renderLuxuryScenePNG(
            sceneId,
            {
              isDark: pal.isDark,
              cardBg: pal.cardBg,
              cardAlt: pal.cardAlt,
              accent: pal.accent,
              accent2: pal.accent2,
            },
            getLayoutBadgeLabel("cover", subject),
            false
          );

      if (isStorybook) {
        // Perfectly contained warm storybook plaque at upper-center (leaves bottom 3D characters visible!)
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 1.65,
          y: 0.65,
          w: 10.03,
          h: 3.95,
          fill: { color: "FFFDF5", transparency: 10 },
          line: { color: "B45309", width: 3 },
        });
      }

      if (heroArt && !isStorybook) {
        slide.addImage({
          data: heroArt,
          x: 0.75,
          y: 1.55,
          w: 4.3,
          h: 4.3,
          sizing: { type: "contain", w: 4.3, h: 4.3 },
        });
      }

      const titleStr = formatScientificText(sl.title || lessonTitle);
      const subStr = formatScientificText(sl.subtitle || `${subject} • ${grade}`);
      const coverMeta =
        [subject, grade].filter(Boolean).join("  •  ") ||
        brandName ||
        "أستاذ موشن PRO";

      if (isStorybook) {
        // Storybook Cover Elements (strictly inside y: 0.85..4.45)
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 3.85,
          y: 0.88,
          w: 5.63,
          h: 0.5,
          fill: { color: "B45309" },
          line: { color: "FDE68A", width: 1.5 },
        });
        slide.addText(`✦  ${coverMeta}`, {
          x: 3.95,
          y: 0.9,
          w: 5.43,
          h: 0.46,
          fontSize: 13,
          bold: true,
          color: "FFFFFF",
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });

        slide.addText(titleStr, {
          x: 1.95,
          y: 1.52,
          w: 9.43,
          h: 1.55,
          fontSize: fitFont(titleStr, 34, 28, 22),
          bold: true,
          color: "0F172A",
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });

        slide.addShape(pptx.ShapeType.rect, {
          x: 4.9,
          y: 3.16,
          w: 3.53,
          h: 0.07,
          fill: { color: "D97706" },
          line: { color: "D97706", width: 0 },
        });

        slide.addText(subStr, {
          x: 2.05,
          y: 3.34,
          w: 9.23,
          h: 0.62,
          fontSize: fitFont(subStr, 18, 45, 13),
          bold: true,
          color: "7C2D12",
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });

        slide.addText(`إعداد: ${brandName || "أستاذ موشن PRO"}`, {
          x: 3.85,
          y: 4.02,
          w: 5.63,
          h: 0.42,
          fontSize: 13,
          bold: true,
          color: "92400E",
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });
      } else {
        // Editorial Illustrated Cover Elements
        const rightX = heroArt ? 5.35 : 1.0;
        const rightW = heroArt ? 7.25 : 11.33;
        const alignDir = heroArt ? "right" : "center";

        slide.addShape(pptx.ShapeType.roundRect, {
          x: heroArt ? 7.45 : 4.15,
          y: 1.3,
          w: 5.15,
          h: 0.52,
          fill: { color: pal.accent },
          line: { color: pal.accent, width: 0 },
        });
        slide.addText(`✦  ${coverMeta}`, {
          x: heroArt ? 7.55 : 4.25,
          y: 1.32,
          w: 4.95,
          h: 0.48,
          fontSize: 13,
          bold: true,
          color: pal.isDark ? "0B1120" : "FFFFFF",
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });

        slide.addText(titleStr, {
          x: rightX,
          y: 2.05,
          w: rightW,
          h: 1.9,
          fontSize: fitFont(titleStr, 36, 26, 22),
          bold: true,
          color: pal.ink,
          fontFace,
          align: alignDir,
          valign: "middle",
          rtlMode: true,
        });

        slide.addShape(pptx.ShapeType.rect, {
          x: heroArt ? 9.6 : 4.9,
          y: 4.1,
          w: 3.0,
          h: 0.08,
          fill: { color: pal.accent },
          line: { color: pal.accent, width: 0 },
        });

        slide.addText(subStr, {
          x: rightX,
          y: 4.35,
          w: rightW,
          h: 0.85,
          fontSize: fitFont(subStr, 19, 44, 14),
          bold: true,
          color: pal.sub,
          fontFace,
          align: alignDir,
          valign: "middle",
          rtlMode: true,
        });

        slide.addShape(pptx.ShapeType.roundRect, {
          x: heroArt ? 8.35 : 4.5,
          y: 5.45,
          w: 4.25,
          h: 0.5,
          fill: { color: pal.cardBg },
          line: { color: pal.accent2, width: 1.5 },
        });
        slide.addText(`إعداد: ${brandName || "أستاذ موشن PRO"}`, {
          x: heroArt ? 8.45 : 4.6,
          y: 5.47,
          w: 4.05,
          h: 0.46,
          fontSize: 13,
          bold: true,
          color: pal.ink,
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });
      }
      continue;
    }

    // === CONTENT SLIDE TOP PROGRESS BAR & HEADER ===
    const progressW = Math.max(0.5, ((idx + 1) / Math.max(1, slides.length)) * 13.33);
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.33,
      h: 0.08,
      fill: { color: effPal.cardAlt, transparency: isStorybook ? 15 : 0 },
      line: { color: effPal.cardAlt, width: 0 },
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: 13.33 - progressW,
      y: 0,
      w: progressW,
      h: 0.08,
      fill: { color: slideAccent },
      line: { color: slideAccent, width: 0 },
    });

    const titleText = formatScientificText(sl.title || "");
    const subText = formatScientificText(sl.subtitle || "");

    if (isStorybook) {
      // Carved golden-wood header plaque floating cleanly at top (y: 0.22..1.05)
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.6,
        y: 0.22,
        w: 12.13,
        h: subText ? 1.02 : 0.78,
        fill: { color: "92400E", transparency: 5 },
        line: { color: "FDE68A", width: 2.5 },
      });
      slide.addText(titleText, {
        x: 0.85,
        y: 0.26,
        w: 11.63,
        h: 0.64,
        fontSize: fitFont(titleText, 24, 42, 16),
        bold: true,
        color: "FFFFFF",
        fontFace,
        align: "center",
        valign: "middle",
        rtlMode: true,
      });
      if (subText) {
        slide.addText(subText, {
          x: 0.9,
          y: 0.84,
          w: 11.53,
          h: 0.34,
          fontSize: fitFont(subText, 13, 60, 11),
          bold: true,
          color: "FEF3C7",
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });
      }
    } else {
      // Clean editorial top bar (y: 0.18..0.52)
      const topLabel = subject || brandName || "أستاذ موشن PRO";
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 9.65,
        y: 0.18,
        w: 3.15,
        h: 0.34,
        fill: { color: pal.cardAlt },
        line: { color: slideAccent, width: 1 },
      });
      slide.addText(topLabel, {
        x: 9.7,
        y: 0.19,
        w: 3.05,
        h: 0.32,
        fontSize: 10,
        bold: true,
        color: slideAccent,
        fontFace,
        align: "center",
        valign: "middle",
        rtlMode: true,
      });

      const numStr = `${String(idx + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.55,
        y: 0.18,
        w: 1.25,
        h: 0.34,
        fill: { color: slideAccent },
        line: { color: slideAccent, width: 0 },
      });
      slide.addText(numStr, {
        x: 0.55,
        y: 0.19,
        w: 1.25,
        h: 0.32,
        fontSize: 10,
        bold: true,
        color: pal.isDark ? "0B1120" : "FFFFFF",
        fontFace,
        align: "center",
        valign: "middle",
      });

      // Right vertical accent bar + Title (ZERO overlap!)
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 12.68,
        y: 0.64,
        w: 0.12,
        h: subText ? 0.96 : 0.66,
        fill: { color: slideAccent },
        line: { color: slideAccent, width: 0 },
      });
      slide.addText(titleText, {
        x: 0.6,
        y: 0.62,
        w: 11.95,
        h: 0.68,
        fontSize: fitFont(titleText, 26, 38, 17),
        bold: true,
        color: pal.ink,
        fontFace,
        align: "right",
        valign: "middle",
        rtlMode: true,
      });
      if (subText) {
        slide.addText(subText, {
          x: 0.6,
          y: 1.28,
          w: 11.95,
          h: 0.36,
          fontSize: fitFont(subText, 14, 60, 11),
          bold: true,
          color: pal.sub,
          fontFace,
          align: "right",
          valign: "middle",
          rtlMode: true,
        });
      }
    }

    const supportsVisualPanel =
      sl.layout === "bullets" ||
      sl.layout === "timeline" ||
      sl.layout === "rule" ||
      sl.layout === "quiz";

    const generatedArt =
      !isStorybook && !imgData && supportsVisualPanel
        ? renderLuxuryScenePNG(
            sceneId,
            sceneColors,
            getLayoutBadgeLabel(sl.layout, subject),
            false
          )
        : "";

    const panelVisual = imgData || generatedArt;
    const keepLeftOpenFor3D = isStorybook && supportsVisualPanel;
    const bodyW = panelVisual || keepLeftOpenFor3D ? 7.8 : 12.13;
    const bodyX = panelVisual || keepLeftOpenFor3D ? 4.93 : 0.6;
    const contentTop = isStorybook ? (subText ? 1.42 : 1.2) : (subText ? 1.78 : 1.52);
    const contentBottom = 6.66;
    const availH = contentBottom - contentTop;

    const cardFill = {
      color: effPal.cardBg,
      transparency: isStorybook ? 8 : 0,
    };
    const altFill = {
      color: effPal.cardAlt,
      transparency: isStorybook ? 8 : 0,
    };

    // === LAYOUT 1: BULLETS ===
    if (sl.layout === "bullets") {
      const bullets = extractStringArray(c.bullets || c.items || c.points);
      const visible = bullets.slice(0, 7);
      const count = Math.max(1, visible.length);
      const stepH = Math.min(0.92, availH / count);
      const cardH = Math.max(0.56, stepH - 0.1);

      visible.forEach((b, i) => {
        const rowColor = pal.jewels[i % pal.jewels.length];
        const ry = contentTop + i * stepH;
        const txt = formatScientificText(b);

        slide.addShape(pptx.ShapeType.roundRect, {
          x: bodyX,
          y: ry,
          w: bodyW,
          h: cardH,
          fill: cardFill,
          line: { color: isStorybook ? "D97706" : rowColor, width: 1.6 },
        });
        slide.addShape(pptx.ShapeType.rect, {
          x: bodyX + bodyW - 0.13,
          y: ry + 0.06,
          w: 0.09,
          h: cardH - 0.12,
          fill: { color: rowColor },
          line: { color: rowColor, width: 0 },
        });

        const badgeSz = Math.min(0.42, cardH - 0.14);
        slide.addShape(pptx.ShapeType.ellipse, {
          x: bodyX + bodyW - 0.22 - badgeSz,
          y: ry + (cardH - badgeSz) / 2,
          w: badgeSz,
          h: badgeSz,
          fill: { color: rowColor },
          line: { color: rowColor, width: 0 },
        });
        slide.addText(String(i + 1), {
          x: bodyX + bodyW - 0.22 - badgeSz,
          y: ry + (cardH - badgeSz) / 2,
          w: badgeSz,
          h: badgeSz,
          fontSize: 12,
          bold: true,
          color: "FFFFFF",
          fontFace,
          align: "center",
          valign: "middle",
        });

        slide.addText(txt, {
          x: bodyX + 0.14,
          y: ry + 0.04,
          w: bodyW - 0.9,
          h: cardH - 0.08,
          fontSize: fitFont(txt, count >= 6 ? 13 : 16, 48, 11),
          bold: true,
          color: effPal.ink,
          fontFace,
          align: "right",
          valign: "middle",
          rtlMode: true,
        });
      });
    } else if (sl.layout === "compare") {
      // === LAYOUT 2: COMPARE ===
      const rightTitle = formatScientificText(String(c.rightTitle || "أولاً"));
      const leftTitle = formatScientificText(String(c.leftTitle || "ثانياً"));
      const rightItems = extractStringArray(c.rightItems || c.right);
      const leftItems = extractStringArray(c.leftItems || c.left);

      const colH = availH - 0.05;
      const rightBody = rightItems.map((it) => `◆  ${formatScientificText(it)}`).join("\n");
      const leftBody = leftItems.map((it) => `◆  ${formatScientificText(it)}`).join("\n");

      // Right Column
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 6.9,
        y: contentTop,
        w: 5.83,
        h: colH,
        fill: cardFill,
        line: { color: pal.accent, width: 2 },
      });
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 7.0,
        y: contentTop + 0.1,
        w: 5.63,
        h: 0.56,
        fill: { color: pal.accent },
        line: { color: pal.accent, width: 0 },
      });
      slide.addText(rightTitle, {
        x: 7.08,
        y: contentTop + 0.12,
        w: 5.47,
        h: 0.52,
        fontSize: fitFont(rightTitle, 18, 28, 13),
        bold: true,
        color: pal.isDark && !isStorybook ? "0B1120" : "FFFFFF",
        fontFace,
        align: "center",
        valign: "middle",
        rtlMode: true,
      });
      slide.addText(rightBody, {
        x: 7.1,
        y: contentTop + 0.78,
        w: 5.43,
        h: colH - 0.92,
        fontSize: fitFont(rightBody, 15, 140, 11),
        bold: true,
        color: effPal.ink,
        fontFace,
        align: "right",
        valign: "top",
        rtlMode: true,
      });

      // Left Column
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.6,
        y: contentTop,
        w: 5.83,
        h: colH,
        fill: cardFill,
        line: { color: pal.accent2, width: 2 },
      });
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.7,
        y: contentTop + 0.1,
        w: 5.63,
        h: 0.56,
        fill: { color: pal.accent2 },
        line: { color: pal.accent2, width: 0 },
      });
      slide.addText(leftTitle, {
        x: 0.78,
        y: contentTop + 0.12,
        w: 5.47,
        h: 0.52,
        fontSize: fitFont(leftTitle, 18, 28, 13),
        bold: true,
        color: pal.isDark && !isStorybook ? "0B1120" : "FFFFFF",
        fontFace,
        align: "center",
        valign: "middle",
        rtlMode: true,
      });
      slide.addText(leftBody, {
        x: 0.8,
        y: contentTop + 0.78,
        w: 5.43,
        h: colH - 0.92,
        fontSize: fitFont(leftBody, 15, 140, 11),
        bold: true,
        color: effPal.ink,
        fontFace,
        align: "right",
        valign: "top",
        rtlMode: true,
      });

      // Center VS badge
      slide.addShape(pptx.ShapeType.ellipse, {
        x: 6.3,
        y: contentTop + colH / 2 - 0.36,
        w: 0.72,
        h: 0.72,
        fill: { color: "FFFDF5" },
        line: { color: pal.accent, width: 2.5 },
      });
      slide.addText("VS", {
        x: 6.3,
        y: contentTop + colH / 2 - 0.36,
        w: 0.72,
        h: 0.72,
        fontSize: 15,
        bold: true,
        color: pal.accent,
        fontFace: "Arial",
        align: "center",
        valign: "middle",
      });
    } else if (sl.layout === "timeline") {
      // === LAYOUT 3: TIMELINE ===
      const rawSteps = Array.isArray(c.steps)
        ? (c.steps as unknown[])
        : Array.isArray(c.items)
        ? (c.items as unknown[])
        : [];
      const steps = rawSteps.slice(0, 6).map(normalizeTimelineStep);
      const count = Math.max(1, steps.length);
      const stepH = Math.min(0.95, availH / count);
      const cardH = Math.max(0.58, stepH - 0.12);
      const spineX = bodyX + bodyW - 0.28;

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
        const nodeSz = 0.44;

        slide.addShape(pptx.ShapeType.ellipse, {
          x: spineX - nodeSz / 2 + 0.03,
          y: ry + (cardH - nodeSz) / 2,
          w: nodeSz,
          h: nodeSz,
          fill: { color: nodeColor },
          line: { color: "FFFFFF", width: 1.5 },
        });
        slide.addText(String(i + 1), {
          x: spineX - nodeSz / 2 + 0.03,
          y: ry + (cardH - nodeSz) / 2,
          w: nodeSz,
          h: nodeSz,
          fontSize: 12,
          bold: true,
          color: "FFFFFF",
          fontFace,
          align: "center",
          valign: "middle",
        });

        const sCardW = bodyW - 0.72;
        slide.addShape(pptx.ShapeType.roundRect, {
          x: bodyX,
          y: ry,
          w: sCardW,
          h: cardH,
          fill: cardFill,
          line: { color: isStorybook ? "D97706" : nodeColor, width: 1.6 },
        });

        const displayLine = st.year
          ? `${formatScientificText(st.year)} — ${formatScientificText(st.text)}`
          : formatScientificText(st.text);

        slide.addText(displayLine, {
          x: bodyX + 0.14,
          y: ry + 0.04,
          w: sCardW - 0.28,
          h: cardH - 0.08,
          fontSize: fitFont(displayLine, count >= 5 ? 13 : 15, 52, 11),
          bold: true,
          color: effPal.ink,
          fontFace,
          align: "right",
          valign: "middle",
          rtlMode: true,
        });
      });
    } else if (sl.layout === "rule") {
      // === LAYOUT 4: RULE (FIXED: reads c.rule first!) ===
      slide.addShape(pptx.ShapeType.roundRect, {
        x: bodyX + bodyW - 3.0,
        y: contentTop,
        w: 3.0,
        h: 0.46,
        fill: { color: pal.accent },
        line: { color: pal.accent, width: 0 },
      });
      slide.addText("★  القاعدة الذهبية", {
        x: bodyX + bodyW - 2.95,
        y: contentTop + 0.02,
        w: 2.9,
        h: 0.42,
        fontSize: 14,
        bold: true,
        color: "FFFFFF",
        fontFace,
        align: "center",
        valign: "middle",
        rtlMode: true,
      });

      const formulaRaw = String(c.rule || c.formula || c.ruleMain || sl.title || "");
      const formulaText = formatScientificText(
        formulaRaw.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1 ÷ $2)")
      );
      const exText = formatScientificText(String(c.example || c.ruleSub || ""));

      const mainH = exText ? 2.55 : 3.85;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: bodyX,
        y: contentTop + 0.58,
        w: bodyW,
        h: mainH,
        fill: cardFill,
        line: { color: pal.accent, width: 2.5 },
      });
      slide.addText(formulaText, {
        x: bodyX + 0.25,
        y: contentTop + 0.72,
        w: bodyW - 0.5,
        h: mainH - 0.28,
        fontSize: fitFont(formulaText, 24, 55, 14),
        bold: true,
        color: isStorybook ? "92400E" : pal.accent,
        fontFace,
        align: "center",
        valign: "middle",
        rtlMode: true,
      });

      if (exText) {
        slide.addShape(pptx.ShapeType.roundRect, {
          x: bodyX,
          y: contentTop + 3.28,
          w: bodyW,
          h: 1.35,
          fill: altFill,
          line: { color: pal.accent2, width: 1.8 },
        });
        slide.addText(`💡 مثال تطبيقي:  ${exText}`, {
          x: bodyX + 0.2,
          y: contentTop + 3.36,
          w: bodyW - 0.4,
          h: 1.18,
          fontSize: fitFont(exText, 16, 75, 12),
          bold: true,
          color: effPal.ink,
          fontFace,
          align: "right",
          valign: "middle",
          rtlMode: true,
        });
      }
    } else if (sl.layout === "mindmap") {
      // === LAYOUT 5: MINDMAP ===
      const centerTopic = formatScientificText(
        String(c.centerTopic || sl.title || "الفكرة الرئيسية")
      );
      const branches = extractStringArray(c.branches || c.nodes).slice(0, 6);

      const hubX = 4.92;
      const hubY = contentTop + availH / 2 - 0.55;
      const hubW = 3.5;
      const hubH = 1.1;
      const hubMidY = hubY + hubH / 2;

      const rowGap = Math.min(1.52, availH / 3);
      branches.forEach((_, i) => {
        const isRight = i % 2 === 0;
        const row = Math.floor(i / 2);
        const colColor = pal.jewels[i % pal.jewels.length];
        const by = contentTop + 0.1 + row * rowGap;
        const bMidY = by + 0.5;

        if (isRight) {
          const spineX = 8.74;
          slide.addShape(pptx.ShapeType.rect, {
            x: hubX + hubW,
            y: hubMidY - 0.025,
            w: spineX - (hubX + hubW),
            h: 0.05,
            fill: { color: colColor },
            line: { color: colColor, width: 0 },
          });
          slide.addShape(pptx.ShapeType.rect, {
            x: spineX - 0.025,
            y: Math.min(hubMidY, bMidY),
            w: 0.05,
            h: Math.max(0.05, Math.abs(hubMidY - bMidY)),
            fill: { color: colColor },
            line: { color: colColor, width: 0 },
          });
          slide.addShape(pptx.ShapeType.rect, {
            x: spineX,
            y: bMidY - 0.025,
            w: 9.12 - spineX,
            h: 0.05,
            fill: { color: colColor },
            line: { color: colColor, width: 0 },
          });
        } else {
          const spineX = 4.58;
          slide.addShape(pptx.ShapeType.rect, {
            x: spineX,
            y: hubMidY - 0.025,
            w: hubX - spineX,
            h: 0.05,
            fill: { color: colColor },
            line: { color: colColor, width: 0 },
          });
          slide.addShape(pptx.ShapeType.rect, {
            x: spineX - 0.025,
            y: Math.min(hubMidY, bMidY),
            w: 0.05,
            h: Math.max(0.05, Math.abs(hubMidY - bMidY)),
            fill: { color: colColor },
            line: { color: colColor, width: 0 },
          });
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

      slide.addShape(pptx.ShapeType.roundRect, {
        x: hubX,
        y: hubY,
        w: hubW,
        h: hubH,
        fill: { color: pal.accent },
        line: { color: "FFFFFF", width: 2 },
      });
      slide.addText(centerTopic, {
        x: hubX + 0.12,
        y: hubY + 0.08,
        w: hubW - 0.24,
        h: hubH - 0.16,
        fontSize: fitFont(centerTopic, 18, 26, 13),
        bold: true,
        color: "FFFFFF",
        fontFace,
        align: "center",
        valign: "middle",
        rtlMode: true,
      });

      branches.forEach((br, i) => {
        const isRight = i % 2 === 0;
        const row = Math.floor(i / 2);
        const bx = isRight ? 9.12 : 0.68;
        const by = contentTop + 0.1 + row * rowGap;
        const colColor = pal.jewels[i % pal.jewels.length];
        const bTxt = formatScientificText(br);

        slide.addShape(pptx.ShapeType.roundRect, {
          x: bx,
          y: by,
          w: 3.52,
          h: 1.0,
          fill: cardFill,
          line: { color: colColor, width: 2 },
        });
        slide.addText(bTxt, {
          x: bx + 0.14,
          y: by + 0.08,
          w: 3.24,
          h: 0.84,
          fontSize: fitFont(bTxt, 14, 34, 11),
          bold: true,
          color: effPal.ink,
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });
      });
    } else if (sl.layout === "bilingual") {
      // === LAYOUT 6: BILINGUAL ===
      const arText = formatScientificText(String(c.arText || ""));
      const enText = String(c.enText || "");
      const arNote = formatScientificText(String(c.arNote || ""));
      const enNote = String(c.enNote || "");
      const colH = availH - 0.1;

      slide.addShape(pptx.ShapeType.roundRect, {
        x: 6.9,
        y: contentTop,
        w: 5.83,
        h: colH,
        fill: cardFill,
        line: { color: pal.accent, width: 2 },
      });
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 7.0,
        y: contentTop + 0.1,
        w: 5.63,
        h: 0.54,
        fill: { color: pal.accent },
        line: { color: pal.accent, width: 0 },
      });
      slide.addText("العربية", {
        x: 7.1,
        y: contentTop + 0.12,
        w: 5.43,
        h: 0.5,
        fontSize: 16,
        bold: true,
        color: "FFFFFF",
        fontFace,
        align: "center",
        valign: "middle",
        rtlMode: true,
      });
      const fullAr = `${arText}${arNote ? `\n\n${arNote}` : ""}`;
      slide.addText(fullAr, {
        x: 7.1,
        y: contentTop + 0.8,
        w: 5.43,
        h: colH - 0.95,
        fontSize: fitFont(fullAr, 20, 75, 13),
        bold: true,
        color: effPal.ink,
        fontFace,
        align: "center",
        valign: "middle",
        rtlMode: true,
      });

      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.6,
        y: contentTop,
        w: 5.83,
        h: colH,
        fill: cardFill,
        line: { color: pal.accent2, width: 2 },
      });
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.7,
        y: contentTop + 0.1,
        w: 5.63,
        h: 0.54,
        fill: { color: pal.accent2 },
        line: { color: pal.accent2, width: 0 },
      });
      slide.addText("English", {
        x: 0.8,
        y: contentTop + 0.12,
        w: 5.43,
        h: 0.5,
        fontSize: 16,
        bold: true,
        color: "FFFFFF",
        fontFace: "Arial",
        align: "center",
        valign: "middle",
      });
      const fullEn = `${enText}${enNote ? `\n\n${enNote}` : ""}`;
      slide.addText(fullEn, {
        x: 0.8,
        y: contentTop + 0.8,
        w: 5.43,
        h: colH - 0.95,
        fontSize: fitFont(fullEn, 19, 80, 12),
        bold: true,
        color: effPal.ink,
        fontFace: "Arial",
        align: "center",
        valign: "middle",
      });
    } else if (sl.layout === "chart") {
      // === LAYOUT 7: CHART ===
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

      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.6,
        y: contentTop,
        w: 12.13,
        h: availH - 0.08,
        fill: cardFill,
        line: { color: effPal.cardBorder, width: 1.5 },
      });

      const baseY = contentTop + availH - 0.78;
      const maxH = availH - 1.55;
      const gap = 0.32;
      const totalW = 10.6;
      const barW = Math.min(1.5, (totalW - gap * (count - 1)) / count);
      const startX = (13.33 - (barW * count + gap * (count - 1))) / 2;

      items.slice(0, count).forEach((it, bIdx) => {
        const val = Math.max(0, Number(it.value) || 0);
        const bh = Math.max(0.28, (val / maxVal) * maxH);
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
        slide.addText(String(val), {
          x: bx,
          y: baseY - bh - 0.38,
          w: barW,
          h: 0.34,
          fontSize: 13,
          bold: true,
          color: barCol,
          fontFace,
          align: "center",
          valign: "middle",
        });
        slide.addText(String(it.label || ""), {
          x: bx - 0.12,
          y: baseY + 0.08,
          w: barW + 0.24,
          h: 0.45,
          fontSize: 13,
          bold: true,
          color: effPal.ink,
          fontFace,
          align: "center",
          rtlMode: true,
        });
      });
    } else if (sl.layout === "table") {
      // === LAYOUT 8: TABLE ===
      const rows =
        Array.isArray(c.tableRows) && c.tableRows.length > 0
          ? (c.tableRows as string[][])
          : [
              ["وجه المقارنة", "العمود الأول", "العمود الثاني"],
              ["المفهوم", "—", "—"],
            ];
      const tableRows = rows.slice(0, 7).map((row, rIdx) => {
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
                  ? effPal.cardBg
                  : effPal.cardAlt,
              },
              color: isHeader ? "FFFFFF" : isRightCol ? slideAccent : effPal.ink,
              bold: isHeader || isRightCol,
              fontSize: isHeader ? 14 : 12,
              fontFace,
              align: "center" as const,
              valign: "middle" as const,
            },
          };
        });
      });

      slide.addTable(tableRows, {
        x: 0.6,
        y: contentTop + 0.05,
        w: 12.13,
        h: availH - 0.15,
        border: { pt: 1.2, color: slideAccent },
      });
    } else if (sl.layout === "endscreen") {
      // === LAYOUT 9: ENDSCREEN ===
      const nextLbl = String(c.nextLabel || "الدرس التالي الموصى به");
      const plLbl = String(c.playlistLabel || "قائمة تشغيل الوحدة الكاملة");

      slide.addShape(pptx.ShapeType.roundRect, {
        x: 6.9,
        y: contentTop + 0.15,
        w: 5.8,
        h: 2.5,
        fill: cardFill,
        line: { color: pal.accent, width: 2.5, dashType: "dash" },
      });
      slide.addText(`▶  ${nextLbl}`, {
        x: 7.1,
        y: contentTop + 0.85,
        w: 5.4,
        h: 1.1,
        fontSize: 19,
        bold: true,
        color: pal.accent,
        fontFace,
        align: "center",
        valign: "middle",
        rtlMode: true,
      });

      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.6,
        y: contentTop + 0.15,
        w: 5.8,
        h: 2.5,
        fill: cardFill,
        line: { color: pal.accent2, width: 2.5, dashType: "dash" },
      });
      slide.addText(`📚  ${plLbl}`, {
        x: 0.8,
        y: contentTop + 0.85,
        w: 5.4,
        h: 1.1,
        fontSize: 19,
        bold: true,
        color: pal.accent2,
        fontFace,
        align: "center",
        valign: "middle",
        rtlMode: true,
      });

      slide.addShape(pptx.ShapeType.roundRect, {
        x: 2.9,
        y: contentTop + 3.1,
        w: 7.53,
        h: 0.85,
        fill: { color: "EF4444" },
        line: { color: "FFFFFF", width: 1.5 },
      });
      slide.addText(`🔔  اشترك في قناة ${brandName || "أستاذ موشن PRO"}`, {
        x: 3.05,
        y: contentTop + 3.15,
        w: 7.23,
        h: 0.75,
        fontSize: 19,
        bold: true,
        color: "FFFFFF",
        fontFace,
        align: "center",
        valign: "middle",
        rtlMode: true,
      });
    } else if (sl.layout === "stats") {
      // === LAYOUT 10: STATS ===
      const rawStats = Array.isArray(c.stats)
        ? (c.stats as Array<{ value: string; label: string }>)
        : Array.isArray(c.items)
        ? (c.items as Array<{ value: string; label: string }>)
        : [];
      const visibleStats = rawStats.slice(0, 4);
      const cols = Math.max(1, visibleStats.length);
      const gap = 0.3;
      const w = (12.13 - (cols - 1) * gap) / cols;
      const cardH = Math.min(4.0, availH - 0.2);

      visibleStats.forEach((st, i) => {
        const x = 12.73 - (i + 1) * w - i * gap;
        const kpiColor = pal.jewels[i % pal.jewels.length];
        const valTxt = formatScientificText(String(st?.value || ""));
        const lblTxt = formatScientificText(String(st?.label || ""));

        slide.addShape(pptx.ShapeType.roundRect, {
          x,
          y: contentTop + 0.12,
          w,
          h: cardH,
          fill: cardFill,
          line: { color: kpiColor, width: 2 },
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: x + 0.12,
          y: contentTop + 0.22,
          w: w - 0.24,
          h: 0.14,
          fill: { color: kpiColor },
          line: { color: kpiColor, width: 0 },
        });
        slide.addText(valTxt, {
          x: x + 0.1,
          y: contentTop + 0.65,
          w: w - 0.2,
          h: 1.35,
          fontSize: fitFont(valTxt, cols >= 4 ? 26 : 34, 8, 16),
          bold: true,
          color: kpiColor,
          fontFace,
          align: "center",
          valign: "middle",
        });
        slide.addShape(pptx.ShapeType.rect, {
          x: x + w * 0.25,
          y: contentTop + 2.12,
          w: w * 0.5,
          h: 0.04,
          fill: { color: kpiColor },
          line: { color: kpiColor, width: 0 },
        });
        slide.addText(lblTxt, {
          x: x + 0.14,
          y: contentTop + 2.3,
          w: w - 0.28,
          h: cardH - 2.35,
          fontSize: fitFont(lblTxt, cols >= 4 ? 13 : 16, 40, 11),
          bold: true,
          color: effPal.ink,
          fontFace,
          align: "center",
          valign: "top",
          rtlMode: true,
        });
      });
    } else if (sl.layout === "quiz") {
      // === LAYOUT 11: QUIZ ===
      const qText = formatScientificText(String(c.quizQ || c.question || ""));
      const opts = extractStringArray(c.quizOpts || c.options).slice(0, 4);
      const correct = Number(c.quizCorrect ?? 0);

      slide.addShape(pptx.ShapeType.roundRect, {
        x: bodyX,
        y: contentTop,
        w: bodyW,
        h: 0.96,
        fill: altFill,
        line: { color: pal.accent, width: 1.8 },
      });
      slide.addText(`❓  ${qText}`, {
        x: bodyX + 0.16,
        y: contentTop + 0.06,
        w: bodyW - 0.32,
        h: 0.84,
        fontSize: fitFont(qText, 17, 55, 12),
        bold: true,
        color: effPal.ink,
        fontFace,
        align: "right",
        valign: "middle",
        rtlMode: true,
      });

      const optAreaH = availH - 1.12;
      const optCount = Math.max(1, opts.length);
      const optStep = Math.min(0.92, optAreaH / optCount);
      const optH = Math.max(0.56, optStep - 0.1);
      const optLetters = ["أ", "ب", "ج", "د"];

      opts.forEach((opt, i) => {
        const isRight = i === correct;
        const oy = contentTop + 1.1 + i * optStep;
        const badgeCol = isRight ? "10B981" : pal.jewels[i % pal.jewels.length];
        const oTxt = formatScientificText(opt);

        slide.addShape(pptx.ShapeType.roundRect, {
          x: bodyX,
          y: oy,
          w: bodyW,
          h: optH,
          fill: isRight ? { color: "065F46" } : cardFill,
          line: { color: isRight ? "10B981" : badgeCol, width: isRight ? 2.4 : 1.4 },
        });

        const bSz = Math.min(0.42, optH - 0.14);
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
          fontSize: 13,
          bold: true,
          color: "FFFFFF",
          fontFace,
          align: "center",
          valign: "middle",
        });

        slide.addText(oTxt, {
          x: bodyX + 0.16,
          y: oy + 0.04,
          w: bodyW - 0.86,
          h: optH - 0.08,
          fontSize: fitFont(oTxt, 15, 50, 11),
          bold: true,
          color: isRight ? "FFFFFF" : effPal.ink,
          fontFace,
          align: "right",
          valign: "middle",
          rtlMode: true,
        });
      });
    }

    // Left Visual Panel (in Editorial mode OR when a custom photo imgData is attached)
    if (panelVisual) {
      const panelH = Math.min(4.35, availH - 0.1);
      if (imgData) {
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.55,
          y: contentTop,
          w: 4.18,
          h: panelH,
          fill: cardFill,
          line: { color: slideAccent, width: 2 },
        });
        slide.addImage({
          data: imgData,
          x: 0.68,
          y: contentTop + 0.12,
          w: 3.92,
          h: panelH - 0.24,
          sizing: { type: "contain", w: 3.92, h: panelH - 0.24 },
        });
      } else {
        slide.addImage({
          data: panelVisual,
          x: 0.55,
          y: contentTop,
          w: 4.18,
          h: panelH,
          sizing: { type: "contain", w: 4.18, h: panelH },
        });
      }
    }

    // === FOOTER ===
    if (!isStorybook) {
      slide.addShape(pptx.ShapeType.rect, {
        x: 0.55,
        y: 6.84,
        w: 12.23,
        h: 0.02,
        fill: { color: pal.cardBorder },
        line: { color: pal.cardBorder, width: 0 },
      });
      slide.addText(brandName || "أستاذ موشن PRO", {
        x: 8.5,
        y: 6.92,
        w: 4.28,
        h: 0.34,
        fontSize: 10,
        bold: true,
        color: pal.sub,
        fontFace,
        align: "right",
        rtlMode: true,
      });
      const footerMeta = [lessonTitle, grade].filter(Boolean).join(" • ");
      if (footerMeta) {
        slide.addText(footerMeta, {
          x: 0.55,
          y: 6.92,
          w: 6.5,
          h: 0.34,
          fontSize: 10,
          color: pal.sub,
          fontFace,
          align: "left",
          rtlMode: true,
        });
      }
    }
  }

  const safeName = (lessonTitle || "ostaz-lesson")
    .replace(/[\\/:*?"<>|]/g, "")
    .slice(0, 36);
  await pptx.writeFile({ fileName: `${safeName}.pptx` });
}
