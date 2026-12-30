import { CanvasSlide } from "@/components/WhiteboardCanvas";
import { formatScientificText } from "@/lib/formulaFormatter";
import { pickLuxuryScene, renderLuxuryScenePNG } from "@/lib/luxuryArtEngine";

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
    const lineHeight = size * 1.36;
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
    ctx.shadowColor = "rgba(2, 6, 23, 0.65)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
  }

  const lineHeight = chosenSize * 1.36;
  const totalH = chosenLines.length * lineHeight;
  const startY = y + (h - totalH) / 2 + lineHeight / 2;
  const anchorX = align === "right" ? x + w : align === "left" ? x : x + w / 2;

  ctx.fillStyle = opts.color;
  for (let i = 0; i < chosenLines.length; i++) {
    ctx.fillText(chosenLines[i], anchorX, startY + i * lineHeight);
  }
  ctx.restore();
}

function drawCinemaGlassCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  opts?: {
    accentColor?: string;
    fill?: string;
    radius?: number;
    accentSide?: "right" | "top" | "none";
  }
) {
  const radius = opts?.radius ?? 20;
  const accent = opts?.accentColor || "#F59E0B";
  const accentSide = opts?.accentSide ?? "right";

  ctx.save();
  ctx.shadowColor = "rgba(2, 6, 23, 0.45)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;

  drawRoundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = opts?.fill || "rgba(15, 23, 42, 0.78)";
  ctx.fill();

  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Hairline modern glass border
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.stroke();

  // Subtle top glass sheen
  const sheen = ctx.createLinearGradient(x, y, x, y + Math.min(72, h * 0.45));
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.08)");
  sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  drawRoundRect(ctx, x + 1, y + 1, w - 2, Math.min(72, h * 0.45), radius);
  ctx.fillStyle = sheen;
  ctx.fill();

  // Clean refined accent bar
  if (accentSide === "right") {
    drawRoundRect(ctx, x + w - 7, y + 16, 4.5, h - 32, 3);
    ctx.fillStyle = accent;
    ctx.fill();
  } else if (accentSide === "top") {
    drawRoundRect(ctx, x + 24, y + 2, w - 48, 4.5, 3);
    ctx.fillStyle = accent;
    ctx.fill();
  }

  ctx.restore();
}

function drawExecutiveBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  idx: number
) {
  const palettes = [
    ["#0B1120", "#13213D", "#1D4ED8"],
    ["#0B1324", "#172554", "#D97706"],
    ["#0A1622", "#0F2942", "#0EA5E9"],
    ["#111322", "#1E1B4B", "#8B5CF6"],
  ];
  const [bg1, bg2, glow] = palettes[idx % palettes.length];
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, bg1);
  grad.addColorStop(1, bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Soft studio ambient glow on left showcase side
  const orb = ctx.createRadialGradient(W * 0.22, H * 0.48, 20, W * 0.22, H * 0.48, 520);
  orb.addColorStop(0, `${glow}33`);
  orb.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, W, H);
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
 * v120 Cinema Keynote PRO Slide Renderer (1600x900 HD)
 * Modern Apple Keynote / Gamma.app editorial split-stage & frosted dark-glass layout.
 * Zero brown wood plaques, zero rainbow borders, crisp Arabic Cairo typography,
 * unobstructed 3D Pixar artwork showcase on the left.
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
    slide.layout === "stats";

  // 1. BACKGROUND + 3D ARTWORK SHOWCASE
  const bgImg = sceneBgUrl ? await loadImageAsync(sceneBgUrl) : null;
  if (bgImg) {
    const scale = Math.max(W / bgImg.width, H / bgImg.height);
    const dw = bgImg.width * scale;
    const dh = bgImg.height * scale;
    ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);

    if (isCover) {
      // Netflix / Apple Keynote cinema bottom vignette for cover
      const covScrim = ctx.createLinearGradient(0, 0, 0, H);
      covScrim.addColorStop(0, "rgba(6, 11, 25, 0.25)");
      covScrim.addColorStop(0.45, "rgba(6, 11, 25, 0.55)");
      covScrim.addColorStop(1, "rgba(6, 11, 25, 0.94)");
      ctx.fillStyle = covScrim;
      ctx.fillRect(0, 0, W, H);
    } else if (isFullWidthLayout) {
      // Balanced luxury dark cinema tint so wide tables/comparisons are 100% legible
      const fullScrim = ctx.createLinearGradient(0, 0, 0, H);
      fullScrim.addColorStop(0, "rgba(7, 12, 26, 0.84)");
      fullScrim.addColorStop(0.5, "rgba(7, 12, 26, 0.72)");
      fullScrim.addColorStop(1, "rgba(7, 12, 26, 0.88)");
      ctx.fillStyle = fullScrim;
      ctx.fillRect(0, 0, W, H);
    } else {
      // Split-Stage Cinema Blend: Left 40% crystal-clear 3D art, Right 60% silky dark editorial panel
      const splitScrim = ctx.createLinearGradient(0, 0, W, 0);
      splitScrim.addColorStop(0, "rgba(7, 12, 26, 0.12)");
      splitScrim.addColorStop(0.34, "rgba(7, 12, 26, 0.28)");
      splitScrim.addColorStop(0.46, "rgba(7, 12, 26, 0.84)");
      splitScrim.addColorStop(1, "rgba(7, 12, 26, 0.94)");
      ctx.fillStyle = splitScrim;
      ctx.fillRect(0, 0, W, H);
    }
  } else {
    drawExecutiveBackdrop(ctx, W, H, idx);
    if (!isCover && !isFullWidthLayout) {
      const sceneId = pickLuxuryScene(
        slide.title || lessonTitle,
        slide.subtitle || "",
        subject,
        slide.layout || "bullets",
        idx
      );
      const artData = renderLuxuryScenePNG(
        sceneId,
        {
          isDark: true,
          cardBg: "0F172A",
          cardAlt: "1E293B",
          accent: "F59E0B",
          accent2: "38BDF8",
        },
        subject || "درس مرئي",
        false
      );
      const artImg = await loadImageAsync(artData);
      if (artImg) {
        ctx.save();
        ctx.shadowColor = "rgba(2, 6, 23, 0.55)";
        ctx.shadowBlur = 32;
        drawRoundRect(ctx, 56, 150, 520, 580, 28);
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
        ctx.stroke();
        ctx.clip();
        ctx.drawImage(artImg, 56, 150, 520, 580);
        ctx.restore();
      }
    }
  }

  const titleStr = formatScientificText(slide.title || lessonTitle || `شريحة ${idx + 1}`);
  const subStr = formatScientificText(slide.subtitle || "");
  const metaPill = [subject, grade].filter(Boolean).join("  •  ");

  // =========================================================================
  // COVER SLIDE — Editorial Cinema Keynote Hero
  // =========================================================================
  if (isCover) {
    if (metaPill) {
      ctx.save();
      ctx.font = `800 22px ${fontFamily}`;
      ctx.direction = "rtl";
      const pw = Math.min(540, ctx.measureText(metaPill).width + 54);
      drawRoundRect(ctx, W - 90 - pw, 72, pw, 48, 24);
      ctx.fillStyle = "rgba(245, 158, 11, 0.2)";
      ctx.fill();
      ctx.strokeStyle = "rgba(245, 158, 11, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#FDE68A";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(metaPill, W - 116, 96);
      ctx.restore();
    }

    // Minimalist golden accent bar
    drawRoundRect(ctx, W - 210, 440, 120, 6, 3);
    ctx.fillStyle = "#F59E0B";
    ctx.fill();

    // Big bold editorial title
    drawAutoFitArabicText(ctx, titleStr, 120, 464, W - 210, 185, {
      fontFamily,
      maxSize: 72,
      minSize: 38,
      maxLines: 2,
      color: "#FFFFFF",
      align: "right",
      weight: "900",
      shadow: true,
    });

    if (subStr) {
      drawAutoFitArabicText(ctx, subStr, 180, 654, W - 270, 86, {
        fontFamily,
        maxSize: 32,
        minSize: 22,
        maxLines: 2,
        color: "#CBD5E1",
        align: "right",
        weight: "700",
      });
    }

    // Clean bottom author line
    ctx.save();
    ctx.font = `700 24px ${fontFamily}`;
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    ctx.fillStyle = "#F59E0B";
    ctx.fillText(brandName || "أستاذ موشن PRO", W - 90, H - 64);
    ctx.restore();

    return canvas.toDataURL("image/jpeg", 0.92);
  }

  // =========================================================================
  // CONTENT SLIDE — Clean Editorial Header
  // =========================================================================
  const contentX = isFullWidthLayout ? 80 : 640;
  const contentW = isFullWidthLayout ? W - 160 : W - 710;

  // Minimalist gold eyebrow
  if (metaPill) {
    ctx.save();
    ctx.font = `800 20px ${fontFamily}`;
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    ctx.fillStyle = "#F59E0B";
    ctx.fillText(metaPill, contentX + contentW, 66);
    ctx.restore();
  }

  // Pure white editorial headline
  drawAutoFitArabicText(ctx, titleStr, contentX, 82, contentW, subStr ? 84 : 96, {
    fontFamily,
    maxSize: 46,
    minSize: 26,
    maxLines: 2,
    color: "#FFFFFF",
    align: "right",
    weight: "900",
    shadow: true,
  });

  if (subStr) {
    drawAutoFitArabicText(ctx, subStr, contentX, 166, contentW, 46, {
      fontFamily,
      maxSize: 24,
      minSize: 16,
      maxLines: 1,
      color: "#94A3B8",
      align: "right",
      weight: "700",
    });
  }

  // Refined thin gold accent underline
  const lineY = subStr ? 222 : 192;
  drawRoundRect(ctx, contentX + contentW - 110, lineY, 110, 4.5, 2.5);
  ctx.fillStyle = "#F59E0B";
  ctx.fill();

  const bodyTop = lineY + 26;
  const bodyBottom = H - 72;
  const availH = bodyBottom - bodyTop;

  // =========================================================================
  // LAYOUTS
  // =========================================================================
  if (slide.layout === "compare") {
    const leftTitle = String(c.leftTitle || "الجانب الأول");
    const rightTitle = String(c.rightTitle || "الجانب الثاني");
    const leftItems = extractStringArray(c.leftItems);
    const rightItems = extractStringArray(c.rightItems);
    const colGap = 36;
    const colW = (contentW - colGap) / 2;

    const cols = [
      { x: contentX + colW + colGap, title: leftTitle, items: leftItems, accent: "#F59E0B" },
      { x: contentX, title: rightTitle, items: rightItems, accent: "#38BDF8" },
    ];

    for (const col of cols) {
      drawCinemaGlassCard(ctx, col.x, bodyTop, colW, availH, {
        accentColor: col.accent,
        accentSide: "top",
        radius: 22,
      });

      drawAutoFitArabicText(ctx, col.title, col.x + 28, bodyTop + 26, colW - 56, 56, {
        fontFamily,
        maxSize: 32,
        minSize: 20,
        maxLines: 1,
        color: col.accent,
        align: "right",
        weight: "900",
      });

      // Subtle divider
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(col.x + 28, bodyTop + 90, colW - 56, 1.5);

      const items = col.items.length ? col.items.slice(0, 5) : ["—"];
      const rowH = Math.min(92, (availH - 120) / items.length);
      items.forEach((it, i) => {
        const iy = bodyTop + 106 + i * rowH;
        drawAutoFitArabicText(ctx, `•  ${it}`, col.x + 28, iy, colW - 56, rowH - 8, {
          fontFamily,
          maxSize: 24,
          minSize: 16,
          maxLines: 2,
          color: "#F1F5F9",
          align: "right",
          weight: "700",
        });
      });
    }
  } else if (slide.layout === "rule") {
    const rawRule = String(c.rule || c.formula || "").trim();
    const notesText = String(slide.speaker_notes || "").trim();
    const ruleText =
      rawRule && rawRule !== subStr
        ? rawRule
        : notesText || subStr || titleStr;
    const exampleText = String(c.example || c.note || "").trim();

    const ruleH = exampleText ? availH * 0.54 : Math.min(availH * 0.72, 360);
    drawCinemaGlassCard(ctx, contentX, bodyTop, contentW, ruleH, {
      accentColor: "#F59E0B",
      accentSide: "right",
      radius: 24,
    });
    drawAutoFitArabicText(ctx, ruleText, contentX + 36, bodyTop + 28, contentW - 76, ruleH - 56, {
      fontFamily,
      maxSize: 36,
      minSize: 22,
      maxLines: 4,
      color: "#FFFFFF",
      align: "right",
      weight: "900",
    });

    if (exampleText) {
      const exY = bodyTop + ruleH + 22;
      const exH = availH - ruleH - 22;
      drawCinemaGlassCard(ctx, contentX, exY, contentW, exH, {
        accentColor: "#38BDF8",
        fill: "rgba(15, 23, 42, 0.72)",
        accentSide: "right",
        radius: 20,
      });
      drawAutoFitArabicText(ctx, `مثال تطبيقي: ${exampleText}`, contentX + 32, exY + 16, contentW - 68, exH - 32, {
        fontFamily,
        maxSize: 26,
        minSize: 18,
        maxLines: 3,
        color: "#E2E8F0",
        align: "right",
        weight: "700",
      });
    }
  } else if (slide.layout === "table") {
    const rowsRaw = Array.isArray(c.tableRows) ? (c.tableRows as unknown[][]) : [];
    const rows = rowsRaw.length
      ? rowsRaw.slice(0, 6).map((r) => (Array.isArray(r) ? r.map((x) => String(x || "")) : [String(r)]))
      : [["البند", "التفاصيل"], [titleStr, subStr || "—"]];
    const colCount = Math.max(2, rows[0].length);
    const colW = contentW / colCount;
    const rowH = Math.min(86, availH / rows.length);

    drawCinemaGlassCard(ctx, contentX, bodyTop, contentW, rowH * rows.length, {
      accentSide: "none",
      radius: 20,
    });

    rows.forEach((row, ri) => {
      const ry = bodyTop + ri * rowH;
      if (ri === 0) {
        ctx.save();
        drawRoundRect(ctx, contentX, ry, contentW, rowH, 16);
        ctx.fillStyle = "rgba(245, 158, 11, 0.24)";
        ctx.fill();
        ctx.restore();
      } else if (ri % 2 === 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
        ctx.fillRect(contentX, ry, contentW, rowH);
      }
      if (ri > 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
        ctx.fillRect(contentX + 16, ry, contentW - 32, 1);
      }
      row.slice(0, colCount).forEach((cell, ci) => {
        const cx = contentX + (colCount - 1 - ci) * colW;
        drawAutoFitArabicText(ctx, cell, cx + 14, ry + 8, colW - 28, rowH - 16, {
          fontFamily,
          maxSize: ri === 0 ? 25 : 22,
          minSize: 15,
          maxLines: 2,
          color: ri === 0 ? "#FDE68A" : "#F1F5F9",
          align: "center",
          weight: ri === 0 ? "900" : "700",
        });
      });
    });
  } else if (slide.layout === "quiz") {
    const q = String(c.quizQ || titleStr);
    const opts = extractStringArray(c.quizOpts).slice(0, 4);
    const qH = 148;
    drawCinemaGlassCard(ctx, contentX, bodyTop, contentW, qH, {
      accentColor: "#F59E0B",
      accentSide: "right",
      radius: 22,
    });
    drawAutoFitArabicText(ctx, q, contentX + 32, bodyTop + 16, contentW - 68, qH - 32, {
      fontFamily,
      maxSize: 30,
      minSize: 20,
      maxLines: 3,
      color: "#FFFFFF",
      align: "right",
      weight: "900",
    });

    const letters = ["أ", "ب", "ج", "د"];
    const optTop = bodyTop + qH + 22;
    const optH = Math.min(92, (availH - qH - 22 - 14 * Math.max(0, opts.length - 1)) / Math.max(1, opts.length));
    opts.forEach((o, i) => {
      const oy = optTop + i * (optH + 14);
      drawCinemaGlassCard(ctx, contentX, oy, contentW, optH, {
        accentColor: "#38BDF8",
        accentSide: "none",
        radius: 18,
      });
      drawRoundRect(ctx, contentX + contentW - 64, oy + (optH - 44) / 2, 44, 44, 12);
      ctx.fillStyle = "rgba(245, 158, 11, 0.22)";
      ctx.fill();
      drawAutoFitArabicText(ctx, letters[i] || String(i + 1), contentX + contentW - 64, oy + (optH - 44) / 2, 44, 44, {
        fontFamily,
        maxSize: 24,
        minSize: 16,
        maxLines: 1,
        color: "#FDE68A",
        align: "center",
        weight: "900",
      });
      drawAutoFitArabicText(ctx, o, contentX + 24, oy + 8, contentW - 106, optH - 16, {
        fontFamily,
        maxSize: 25,
        minSize: 16,
        maxLines: 2,
        color: "#F8FAFC",
        align: "right",
        weight: "700",
      });
    });
  } else if (slide.layout === "bilingual") {
    const arTitle = String(c.arTitle || titleStr);
    const enTitle = String(c.enTitle || "English Concept");
    const arText = String(c.arText || slide.speaker_notes || subStr || titleStr);
    const enText = String(c.enText || "Key Terminology");
    const gap = 36;
    const colW = (contentW - gap) / 2;
    const cardH = Math.min(availH, arText.length < 90 && enText.length < 90 ? 370 : availH);
    const cardY = bodyTop + Math.max(0, (availH - cardH) / 2);

    drawCinemaGlassCard(ctx, contentX + colW + gap, cardY, colW, cardH, {
      accentColor: "#F59E0B",
      accentSide: "top",
      radius: 24,
    });
    drawAutoFitArabicText(ctx, arTitle, contentX + colW + gap + 32, cardY + 34, colW - 64, 72, {
      fontFamily,
      maxSize: 34,
      minSize: 22,
      maxLines: 2,
      color: "#FDE68A",
      align: "right",
      weight: "900",
    });
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(contentX + colW + gap + 32, cardY + 116, colW - 64, 1.5);
    drawAutoFitArabicText(ctx, arText, contentX + colW + gap + 32, cardY + 132, colW - 64, cardH - 160, {
      fontFamily,
      maxSize: 32,
      minSize: 18,
      maxLines: 5,
      color: "#FFFFFF",
      align: "right",
      weight: "800",
    });

    drawCinemaGlassCard(ctx, contentX, cardY, colW, cardH, {
      accentColor: "#38BDF8",
      accentSide: "top",
      radius: 24,
    });
    drawAutoFitArabicText(ctx, enTitle, contentX + 32, cardY + 34, colW - 64, 72, {
      fontFamily,
      maxSize: 32,
      minSize: 20,
      maxLines: 2,
      color: "#7DD3FC",
      align: "left",
      weight: "900",
    });
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(contentX + 32, cardY + 116, colW - 64, 1.5);
    drawAutoFitArabicText(ctx, enText, contentX + 32, cardY + 132, colW - 64, cardH - 160, {
      fontFamily,
      maxSize: 30,
      minSize: 18,
      maxLines: 5,
      color: "#F1F5F9",
      align: "left",
      weight: "700",
    });
  } else if (slide.layout === "chart") {
    // REAL APPLE KEYNOTE BAR CHART RENDERER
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

    drawCinemaGlassCard(ctx, contentX, bodyTop, contentW, availH, {
      accentColor: "#F59E0B",
      accentSide: "top",
      radius: 24,
    });

    const padInner = 40;
    const rowGap = 18;
    const rowH = Math.min(82, (availH - padInner * 2 - rowGap * (data.length - 1)) / data.length);
    const labelW = 280;
    const valW = 130;
    const trackW = contentW - padInner * 2 - labelW - valW - 36;
    const barColors = [
      ["#F59E0B", "#FDE047"],
      ["#0284C7", "#38BDF8"],
      ["#059669", "#34D399"],
      ["#7C3AED", "#A78BFA"],
      ["#EA580C", "#FB923C"],
      ["#DB2777", "#F472B6"],
    ];

    data.forEach((d, i) => {
      const ry = bodyTop + padInner + i * (rowH + rowGap);
      const trackX = contentX + padInner + valW + 16;
      const barH = Math.min(40, rowH - 18);
      const barY = ry + (rowH - barH) / 2;

      // Category label on right
      drawAutoFitArabicText(ctx, d.label, contentX + contentW - padInner - labelW, ry, labelW, rowH, {
        fontFamily,
        maxSize: 25,
        minSize: 16,
        maxLines: 1,
        color: "#F8FAFC",
        align: "right",
        weight: "800",
      });

      // Track background
      drawRoundRect(ctx, trackX, barY, trackW, barH, barH / 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
      ctx.fill();

      // Animated-style gradient bar growing right-to-left
      const ratio = Math.max(0.06, Math.abs(d.value) / maxVal);
      const bw = Math.max(barH, trackW * ratio);
      const [c1, c2] = barColors[i % barColors.length];
      const bGrad = ctx.createLinearGradient(trackX + trackW, barY, trackX + trackW - bw, barY);
      bGrad.addColorStop(0, c2);
      bGrad.addColorStop(1, c1);
      drawRoundRect(ctx, trackX + trackW - bw, barY, bw, barH, barH / 2);
      ctx.fillStyle = bGrad;
      ctx.fill();

      // Numeric value pill on left
      drawAutoFitArabicText(ctx, String(d.value), contentX + padInner, ry, valW, rowH, {
        fontFamily,
        maxSize: 26,
        minSize: 17,
        maxLines: 1,
        color: c2,
        align: "center",
        weight: "900",
      });
    });
  } else if (slide.layout === "mindmap") {
    const center = String(c.center || titleStr);
    const branches = extractStringArray(c.branches).slice(0, 6);
    const centerH = 92;
    const centerW = Math.min(560, contentW * 0.52);
    drawCinemaGlassCard(ctx, W / 2 - centerW / 2, bodyTop, centerW, centerH, {
      accentColor: "#F59E0B",
      fill: "rgba(245, 158, 11, 0.22)",
      accentSide: "none",
      radius: 46,
    });
    drawAutoFitArabicText(ctx, center, W / 2 - centerW / 2 + 24, bodyTop + 10, centerW - 48, centerH - 20, {
      fontFamily,
      maxSize: 32,
      minSize: 20,
      maxLines: 2,
      color: "#FEF08A",
      align: "center",
      weight: "900",
    });

    const cols = 2;
    const gapX = 28;
    const gapY = 20;
    const cardW = (contentW - gapX) / cols;
    const rowsCount = Math.max(1, Math.ceil(branches.length / 2));
    const cardH = Math.min(130, (availH - centerH - 36 - gapY * (rowsCount - 1)) / rowsCount);
    branches.forEach((br, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = contentX + (col === 0 ? cardW + gapX : 0);
      const by = bodyTop + centerH + 34 + row * (cardH + gapY);
      drawCinemaGlassCard(ctx, bx, by, cardW, cardH, {
        accentColor: i % 2 === 0 ? "#F59E0B" : "#38BDF8",
        accentSide: "right",
        radius: 18,
      });
      drawAutoFitArabicText(ctx, br, bx + 26, by + 12, cardW - 56, cardH - 24, {
        fontFamily,
        maxSize: 26,
        minSize: 17,
        maxLines: 3,
        color: "#F8FAFC",
        align: "right",
        weight: "800",
      });
    });
  } else if (slide.layout === "stats") {
    const statsRaw = Array.isArray(c.stats) ? (c.stats as Record<string, unknown>[]) : [];
    const items = statsRaw.length ? statsRaw.slice(0, 4) : [{ value: "100%", label: titleStr }];
    const gap = 24;
    const cardW = (contentW - gap * (items.length - 1)) / items.length;
    items.forEach((st, i) => {
      const sx = contentX + (items.length - 1 - i) * (cardW + gap);
      drawCinemaGlassCard(ctx, sx, bodyTop + 40, cardW, availH - 80, {
        accentColor: i % 2 === 0 ? "#F59E0B" : "#38BDF8",
        accentSide: "top",
        radius: 24,
      });
      drawAutoFitArabicText(ctx, String(st.value || "—"), sx + 20, bodyTop + 100, cardW - 40, 120, {
        fontFamily,
        maxSize: 64,
        minSize: 32,
        maxLines: 1,
        color: "#FDE68A",
        align: "center",
        weight: "900",
      });
      drawAutoFitArabicText(ctx, String(st.label || ""), sx + 20, bodyTop + 240, cardW - 40, 120, {
        fontFamily,
        maxSize: 26,
        minSize: 16,
        maxLines: 3,
        color: "#E2E8F0",
        align: "center",
        weight: "700",
      });
    });
  } else {
    // DEFAULT: BULLETS / TIMELINE — Clean Editorial Frosted Glass Stack on Right
    let bullets = extractStringArray(c.bullets || c.items || c.points || c.steps).slice(0, 5);
    if (bullets.length <= 1 && slide.speaker_notes && slide.speaker_notes.trim().length > 24) {
      const extra = slide.speaker_notes
        .split(/[.،!\n]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 10 && !bullets.includes(s));
      bullets = [...bullets, ...extra].slice(0, 4);
    }
    const list = bullets.length ? bullets : [subStr || titleStr];
    const rowGap = 16;
    const maxCardH = list.length <= 2 ? 156 : 118;
    const rowH = Math.min(maxCardH, (availH - rowGap * (list.length - 1)) / list.length);
    const totalStackH = list.length * rowH + (list.length - 1) * rowGap;
    const startStackY = bodyTop + Math.max(0, (availH - totalStackH) / 2);

    list.forEach((b, i) => {
      const by = startStackY + i * (rowH + rowGap);
      drawCinemaGlassCard(ctx, contentX, by, contentW, rowH, {
        accentColor: i % 2 === 0 ? "#F59E0B" : "#38BDF8",
        accentSide: "right",
        radius: 18,
      });

      // Minimalist modern index tag (01, 02...)
      const numStr = String(i + 1).padStart(2, "0");
      drawRoundRect(ctx, contentX + contentW - 74, by + (rowH - 44) / 2, 48, 44, 12);
      ctx.fillStyle = i % 2 === 0 ? "rgba(245, 158, 11, 0.22)" : "rgba(56, 189, 248, 0.22)";
      ctx.fill();
      drawAutoFitArabicText(ctx, numStr, contentX + contentW - 74, by + (rowH - 44) / 2, 48, 44, {
        fontFamily,
        maxSize: 22,
        minSize: 15,
        maxLines: 1,
        color: i % 2 === 0 ? "#FDE68A" : "#7DD3FC",
        align: "center",
        weight: "900",
      });

      drawAutoFitArabicText(ctx, b, contentX + 26, by + 10, contentW - 118, rowH - 20, {
        fontFamily,
        maxSize: 27,
        minSize: 17,
        maxLines: 3,
        color: "#F8FAFC",
        align: "right",
        weight: "700",
      });
    });
  }

  // =========================================================================
  // MINIMALIST EDITORIAL FOOTER + THIN PROGRESS BAR
  // =========================================================================
  ctx.save();
  const prog = Math.max(0.04, Math.min(1, (idx + 1) / Math.max(1, totalSlides)));
  ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
  ctx.fillRect(0, H - 5, W, 5);
  const pGrad = ctx.createLinearGradient(W, 0, 0, 0);
  pGrad.addColorStop(0, "#F59E0B");
  pGrad.addColorStop(1, "#38BDF8");
  ctx.fillStyle = pGrad;
  ctx.fillRect(W - W * prog, H - 5, W * prog, 5);

  ctx.font = `700 18px ${fontFamily}`;
  ctx.direction = "rtl";
  ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
  ctx.textAlign = "right";
  ctx.fillText(brandName || "أستاذ موشن PRO", W - 70, H - 28);

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(245, 158, 11, 0.9)";
  ctx.fillText(`${String(idx + 1).padStart(2, "0")} / ${String(Math.max(1, totalSlides)).padStart(2, "0")}`, 70, H - 28);
  ctx.restore();

  return canvas.toDataURL("image/jpeg", 0.92);
}
