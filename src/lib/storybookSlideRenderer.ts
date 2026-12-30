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
    strokeColor?: string;
    strokeWidth?: number;
    align?: CanvasTextAlign;
    weight?: string;
  }
) {
  const clean = formatScientificText(text || "").trim();
  if (!clean) return;
  const weight = opts.weight || "800";
  const align = opts.align || "center";

  let chosenSize = opts.minSize;
  let chosenLines: string[] = [clean];

  for (let size = opts.maxSize; size >= opts.minSize; size -= 2) {
    ctx.font = `${weight} ${size}px ${opts.fontFamily}`;
    const lines = wrapArabicLines(ctx, clean, w, opts.maxLines);
    const lineHeight = size * 1.32;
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

  const lineHeight = chosenSize * 1.32;
  const totalH = chosenLines.length * lineHeight;
  const startY = y + (h - totalH) / 2 + lineHeight / 2;
  const anchorX = align === "right" ? x + w : align === "left" ? x : x + w / 2;

  for (let i = 0; i < chosenLines.length; i++) {
    const ly = startY + i * lineHeight;
    if (opts.strokeColor && opts.strokeWidth) {
      ctx.lineJoin = "round";
      ctx.lineWidth = opts.strokeWidth;
      ctx.strokeStyle = opts.strokeColor;
      ctx.strokeText(chosenLines[i], anchorX, ly);
    }
    ctx.fillStyle = opts.color;
    ctx.fillText(chosenLines[i], anchorX, ly);
  }
  ctx.restore();
}

function drawWoodenPlaque(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius = 24
) {
  ctx.save();
  ctx.shadowColor = "rgba(35, 16, 4, 0.48)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;

  // Outer carved golden-amber rim
  drawRoundRect(ctx, x, y, w, h, radius);
  const rimGrad = ctx.createLinearGradient(x, y, x, y + h);
  rimGrad.addColorStop(0, "#FDE68A");
  rimGrad.addColorStop(0.5, "#D97706");
  rimGrad.addColorStop(1, "#78350F");
  ctx.fillStyle = rimGrad;
  ctx.fill();

  ctx.shadowColor = "transparent";

  // Inner warm walnut wood body
  const pad = 6;
  drawRoundRect(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, Math.max(8, radius - 5));
  const woodGrad = ctx.createLinearGradient(x, y + pad, x, y + h - pad);
  woodGrad.addColorStop(0, "#B45309");
  woodGrad.addColorStop(0.45, "#92400E");
  woodGrad.addColorStop(1, "#6C2B0A");
  ctx.fillStyle = woodGrad;
  ctx.fill();

  // Subtle wood grain waves clipped inside
  ctx.clip();
  ctx.strokeStyle = "rgba(255, 232, 180, 0.12)";
  ctx.lineWidth = 2;
  for (let gy = y + 16; gy < y + h - 10; gy += 16) {
    ctx.beginPath();
    ctx.moveTo(x + 8, gy);
    ctx.bezierCurveTo(
      x + w * 0.33,
      gy + (gy % 32 === 0 ? 5 : -4),
      x + w * 0.66,
      gy + (gy % 32 === 0 ? -5 : 4),
      x + w - 8,
      gy
    );
    ctx.stroke();
  }

  // Top glossy sheen
  const sheen = ctx.createLinearGradient(x, y + pad, x, y + h * 0.42);
  sheen.addColorStop(0, "rgba(255,255,255,0.22)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(x + pad, y + pad, w - pad * 2, h * 0.42);

  // Corner brass rivets
  const rivets = [
    [x + 22, y + 20],
    [x + w - 22, y + 20],
    [x + 22, y + h - 20],
    [x + w - 22, y + h - 20],
  ];
  for (const [rx, ry] of rivets) {
    ctx.beginPath();
    ctx.arc(rx, ry, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#FDE68A";
    ctx.fill();
    ctx.strokeStyle = "#78350F";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.restore();
}

function drawGlossyCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  opts?: {
    borderColor?: string;
    fillTop?: string;
    fillBottom?: string;
    radius?: number;
    badgeText?: string;
    badgeColor?: string;
  }
) {
  const radius = opts?.radius ?? 24;
  const border = opts?.borderColor || "#38BDF8";

  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.32)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;

  drawRoundRect(ctx, x, y, w, h, radius);
  const bg = ctx.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, opts?.fillTop || "rgba(255, 253, 245, 0.96)");
  bg.addColorStop(1, opts?.fillBottom || "rgba(254, 249, 231, 0.94)");
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.shadowColor = "transparent";
  ctx.lineWidth = 5;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Soft inner white rim
  drawRoundRect(ctx, x + 5, y + 5, w - 10, h - 10, Math.max(8, radius - 4));
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.stroke();

  // Top glossy 3D glass highlight
  const sheen = ctx.createLinearGradient(x, y + 4, x, y + h * 0.42);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.52)");
  sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  drawRoundRect(ctx, x + 8, y + 6, w - 16, Math.max(16, h * 0.36), Math.max(6, radius - 6));
  ctx.fillStyle = sheen;
  ctx.fill();

  ctx.restore();

  if (opts?.badgeText) {
    const bw = Math.min(w - 36, Math.max(180, opts.badgeText.length * 16 + 48));
    const bh = 42;
    const bx = x + (w - bw) / 2;
    const by = y - 20;
    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.3)";
    ctx.shadowBlur = 10;
    drawRoundRect(ctx, bx, by, bw, bh, 21);
    ctx.fillStyle = opts.badgeColor || border;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
    ctx.restore();

    drawAutoFitArabicText(ctx, opts.badgeText, bx + 12, by + 2, bw - 24, bh - 4, {
      fontFamily: "Cairo, Tajawal, sans-serif",
      maxSize: 22,
      minSize: 15,
      maxLines: 1,
      color: "#FFFFFF",
      weight: "800",
    });
  }
}

function drawSunnyFallbackBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  idx: number
) {
  const palettes = [
    ["#38BDF8", "#BAE6FD", "#FEF3C7", "#65A30D", "#4D7C0F"],
    ["#60A5FA", "#DBEAFE", "#FDE68A", "#16A34A", "#15803D"],
    ["#0EA5E9", "#E0F2FE", "#FED7AA", "#D97706", "#B45309"],
    ["#818CF8", "#E0E7FF", "#FCE7F3", "#059669", "#047857"],
  ];
  const [skyTop, skyMid, horizon, hill1, hill2] = palettes[idx % palettes.length];

  // Bright Pixar sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(0.6, skyMid);
  sky.addColorStop(1, horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Warm sun glow
  const sunX = W * 0.14;
  const sunY = H * 0.22;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 240);
  sunGlow.addColorStop(0, "rgba(255, 251, 200, 0.95)");
  sunGlow.addColorStop(0.35, "rgba(253, 224, 71, 0.45)");
  sunGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, W, H);

  // Soft fluffy clouds
  const clouds = [
    [W * 0.28, H * 0.16, 62],
    [W * 0.76, H * 0.18, 72],
    [W * 0.54, H * 0.25, 48],
  ];
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (const [cx, cy, cr] of clouds) {
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.arc(cx - cr * 0.75, cy + cr * 0.18, cr * 0.72, 0, Math.PI * 2);
    ctx.arc(cx + cr * 0.78, cy + cr * 0.15, cr * 0.76, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling distant hill
  ctx.fillStyle = hill1;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.74);
  ctx.quadraticCurveTo(W * 0.28, H * 0.58, W * 0.56, H * 0.72);
  ctx.quadraticCurveTo(W * 0.82, H * 0.84, W, H * 0.66);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Foreground hill
  ctx.fillStyle = hill2;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.82);
  ctx.quadraticCurveTo(W * 0.35, H * 0.92, W * 0.7, H * 0.78);
  ctx.quadraticCurveTo(W * 0.9, H * 0.72, W, H * 0.82);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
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
 * Renders a razor-sharp 1600x900 3D Pixar Storybook Slide as JPEG dataURL
 * so Arabic Cairo typography, carved wooden title ribbons, glossy speech bubbles,
 * and 3D illustrations look 100% IDENTICAL on Android WPS, PowerPoint, and Google Slides.
 */
function drawRoyalSunbeamsAndSparkles(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  idx: number
) {
  ctx.save();
  // Soft volumetric golden hour sunbeams from upper-right
  for (let r = 0; r < 3; r++) {
    const rx = W * (0.72 + r * 0.1);
    const ray = ctx.createLinearGradient(rx, 0, rx - 300, H * 0.78);
    ray.addColorStop(0, "rgba(254, 240, 138, 0.15)");
    ray.addColorStop(0.5, "rgba(251, 191, 36, 0.05)");
    ray.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.beginPath();
    ctx.moveTo(rx - 48, 0);
    ctx.lineTo(rx + 58, 0);
    ctx.lineTo(rx - 190, H * 0.85);
    ctx.lineTo(rx - 360, H * 0.85);
    ctx.closePath();
    ctx.fillStyle = ray;
    ctx.fill();
  }
  // Subtle golden dust sparkles
  for (let m = 0; m < 14; m++) {
    const mx = ((m * 167 + idx * 89) % (W - 90)) + 45;
    const my = ((m * 113 + idx * 53) % (H - 110)) + 45;
    const mr = 2.2 + (m % 3) * 1.5;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(254, 240, 138, ${0.24 + (m % 4) * 0.09})`;
    ctx.fill();
  }
  ctx.restore();
}

function drawRoyalGoldFrameAndFooter(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  idx: number,
  totalSlides: number,
  subject: string,
  brandName: string,
  fontFamily: string,
  showFooterPills: boolean
) {
  ctx.save();
  // Luxury double-bevel golden storybook frame
  drawRoundRect(ctx, 14, 14, W - 28, H - 28, 22);
  ctx.strokeStyle = "rgba(251, 191, 36, 0.62)";
  ctx.lineWidth = 3;
  ctx.stroke();

  drawRoundRect(ctx, 22, 22, W - 44, H - 44, 16);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Golden corner diamond accents
  const corners = [
    [22, 22],
    [W - 22, 22],
    [22, H - 22],
    [W - 22, H - 22],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#FDE68A";
    ctx.fill();
    ctx.strokeStyle = "#92400E";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  if (showFooterPills) {
    // Bottom thin golden progress bar
    const prog = Math.max(0.05, Math.min(1, (idx + 1) / Math.max(1, totalSlides)));
    ctx.fillStyle = "rgba(15, 23, 42, 0.32)";
    drawRoundRect(ctx, 40, H - 18, W - 80, 6, 3);
    ctx.fill();
    const pGrad = ctx.createLinearGradient(W - 40, 0, 40, 0);
    pGrad.addColorStop(0, "#FDE047");
    pGrad.addColorStop(1, "#F59E0B");
    ctx.fillStyle = pGrad;
    const fillW = (W - 80) * prog;
    drawRoundRect(ctx, W - 40 - fillW, H - 18, fillW, 6, 3);
    ctx.fill();

    // Right dark-glass brand & subject pill
    const rightTxt = [brandName || "أستاذ موشن PRO", subject].filter(Boolean).join("  •  ");
    ctx.font = `800 18px ${fontFamily}`;
    ctx.direction = "rtl";
    const rw = Math.min(460, ctx.measureText(rightTxt).width + 38);
    drawRoundRect(ctx, W - 42 - rw, H - 56, rw, 32, 16);
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fill();
    ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = "#FEF08A";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(rightTxt, W - 60, H - 40);

    // Left slide counter pill
    const leftTxt = `${idx + 1} / ${Math.max(1, totalSlides)}`;
    const lw = Math.max(96, ctx.measureText(leftTxt).width + 34);
    drawRoundRect(ctx, 42, H - 56, lw, 32, 16);
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fill();
    ctx.strokeStyle = "rgba(251, 191, 36, 0.65)";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.fillText(leftTxt, 42 + lw / 2, H - 40);
  }
  ctx.restore();
}

export async function renderStorybookSlideHD(params: {
  slide: CanvasSlide;
  idx: number;
  totalSlides: number;
  lessonTitle: string;
  subject: string;
  grade: string;
  brandName: string;
  fontFamily?: string;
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
  const sceneBgUrl =
    typeof c.sceneBgUrl === "string" && c.sceneBgUrl.startsWith("data:image")
      ? c.sceneBgUrl
      : "";

  // 1. FULL-BLEED 3D PIXAR BACKGROUND (or painted sunny storybook scene + luxury illustration)
  const bgImg = sceneBgUrl ? await loadImageAsync(sceneBgUrl) : null;
  if (bgImg) {
    const scale = Math.max(W / bgImg.width, H / bgImg.height);
    const dw = bgImg.width * scale;
    const dh = bgImg.height * scale;
    ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);

    // Subtle soft top atmospheric veil so title banner pops without hiding the 3D art
    const topVeil = ctx.createLinearGradient(0, 0, 0, 210);
    topVeil.addColorStop(0, "rgba(15, 23, 42, 0.28)");
    topVeil.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = topVeil;
    ctx.fillRect(0, 0, W, 210);

    // Volumetric golden hour sunbeams & sparkles over the 3D Pixar scene
    drawRoyalSunbeamsAndSparkles(ctx, W, H, idx);
  } else {
    drawSunnyFallbackBackdrop(ctx, W, H, idx);
    // Always draw a crisp luxury illustrated hero vignette in the lower-left when no AI image yet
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
        isDark: false,
        cardBg: "FFFDF5",
        cardAlt: "FEF3C7",
        accent: "D97706",
        accent2: "0284C7",
      },
      subject || "درس مرئي",
      false
    );
    const artImg = await loadImageAsync(artData);
    if (artImg) {
      ctx.save();
      ctx.shadowColor = "rgba(15, 23, 42, 0.28)";
      ctx.shadowBlur = 24;
      drawRoundRect(ctx, 52, 340, 480, 480, 36);
      ctx.fillStyle = "rgba(255, 253, 245, 0.94)";
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#F59E0B";
      ctx.stroke();
      ctx.shadowColor = "transparent";
      ctx.clip();
      ctx.drawImage(artImg, 64, 352, 456, 456);
      ctx.restore();
    }
  }

  const titleStr = formatScientificText(slide.title || lessonTitle || `شريحة ${idx + 1}`);
  const subStr = formatScientificText(slide.subtitle || "");

  // === COVER SLIDE ===
  if (slide.layout === "cover") {
    const px = 210;
    const py = 72;
    const pw = W - 420;
    const ph = 420;

    drawGlossyCard(ctx, px, py, pw, ph, {
      borderColor: "#D97706",
      radius: 36,
      badgeText: [subject, grade].filter(Boolean).join("  •  ") || "عرض تعليمي 3D",
      badgeColor: "#B45309",
    });

    drawAutoFitArabicText(ctx, titleStr, px + 48, py + 44, pw - 96, 190, {
      fontFamily,
      maxSize: 64,
      minSize: 34,
      maxLines: 3,
      color: "#1E293B",
      weight: "900",
    });

    // Golden divider
    drawRoundRect(ctx, W / 2 - 170, py + 245, 340, 8, 4);
    ctx.fillStyle = "#F59E0B";
    ctx.fill();

    if (subStr) {
      drawAutoFitArabicText(ctx, subStr, px + 56, py + 266, pw - 112, 76, {
        fontFamily,
        maxSize: 30,
        minSize: 20,
        maxLines: 2,
        color: "#92400E",
        weight: "700",
      });
    }

    drawAutoFitArabicText(
      ctx,
      `إعداد: ${brandName || "أستاذ موشن PRO"}`,
      px + 80,
      py + 348,
      pw - 160,
      50,
      {
        fontFamily,
        maxSize: 24,
        minSize: 18,
        maxLines: 1,
        color: "#B45309",
        weight: "800",
      }
    );

    drawRoyalGoldFrameAndFooter(ctx, W, H, idx, totalSlides, subject, brandName, fontFamily, false);
    return canvas.toDataURL("image/jpeg", 0.91);
  }

  // === CONTENT SLIDE WOODEN TITLE BANNER ===
  const bannerH = subStr ? 132 : 104;
  drawWoodenPlaque(ctx, 76, 26, W - 152, bannerH, 26);
  drawAutoFitArabicText(
    ctx,
    titleStr,
    120,
    subStr ? 34 : 36,
    W - 240,
    subStr ? 74 : 84,
    {
      fontFamily,
      maxSize: 44,
      minSize: 24,
      maxLines: 2,
      color: "#FEF08A",
      strokeColor: "#451A03",
      strokeWidth: 5,
      weight: "900",
    }
  );
  if (subStr) {
    drawAutoFitArabicText(ctx, subStr, 140, 108, W - 280, 42, {
      fontFamily,
      maxSize: 22,
      minSize: 16,
      maxLines: 1,
      color: "#FFFBEB",
      strokeColor: "#451A03",
      strokeWidth: 3,
      weight: "700",
    });
  }

  // Small slide counter pill at bottom-right corner
  drawRoundRect(ctx, W - 144, H - 52, 114, 34, 17);
  ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#FDE68A";
  ctx.stroke();
  drawAutoFitArabicText(ctx, `${idx + 1} / ${totalSlides}`, W - 138, H - 50, 102, 30, {
    fontFamily,
    maxSize: 18,
    minSize: 14,
    maxLines: 1,
    color: "#FEF3C7",
    weight: "800",
  });

  const topY = 26 + bannerH + 26;
  const availH = H - topY - 64;
  // Keep lower-left open for 3D Pixar characters! Place main cards cleanly on Right/Upper-Right
  const rightX = 590;
  const rightW = W - rightX - 64; // 946px wide on the right!

  // === LAYOUTS ===
  if (slide.layout === "compare") {
    const rightTitle = String(c.rightTitle || "الجانب الأول");
    const leftTitle = String(c.leftTitle || "الجانب الثاني");
    const rightItems = extractStringArray(c.rightItems || c.right).slice(0, 5);
    const leftItems = extractStringArray(c.leftItems || c.left).slice(0, 5);

    // Two glossy cards side by side in upper/mid area leaving bottom 30% for 3D characters
    const cardH = Math.min(470, availH - 70);
    const gap = 36;
    const colW = (W - 140 - gap) / 2;

    // Right column
    drawGlossyCard(ctx, 70 + colW + gap, topY + 14, colW, cardH, {
      borderColor: "#0284C7",
      badgeText: rightTitle,
      badgeColor: "#0284C7",
    });
    const rList = rightItems.length ? rightItems : ["—"];
    const rStep = (cardH - 58) / rList.length;
    rList.forEach((it, i) => {
      drawAutoFitArabicText(
        ctx,
        `✦  ${it}`,
        70 + colW + gap + 24,
        topY + 48 + i * rStep,
        colW - 48,
        rStep - 8,
        {
          fontFamily,
          maxSize: 26,
          minSize: 17,
          maxLines: 3,
          color: "#0F172A",
          align: "right",
          weight: "700",
        }
      );
    });

    // Left column
    drawGlossyCard(ctx, 70, topY + 14, colW, cardH, {
      borderColor: "#D97706",
      badgeText: leftTitle,
      badgeColor: "#D97706",
    });
    const lList = leftItems.length ? leftItems : ["—"];
    const lStep = (cardH - 58) / lList.length;
    lList.forEach((it, i) => {
      drawAutoFitArabicText(
        ctx,
        `✦  ${it}`,
        70 + 24,
        topY + 48 + i * lStep,
        colW - 48,
        lStep - 8,
        {
          fontFamily,
          maxSize: 26,
          minSize: 17,
          maxLines: 3,
          color: "#0F172A",
          align: "right",
          weight: "700",
        }
      );
    });
  } else if (slide.layout === "rule") {
    const ruleText = String(c.rule || c.formula || c.ruleMain || titleStr);
    const exampleText = String(c.example || c.ruleNote || "");

    drawGlossyCard(ctx, rightX, topY + 16, rightW, exampleText ? 260 : 340, {
      borderColor: "#D97706",
      badgeText: "القاعدة الذهبية",
      badgeColor: "#B45309",
    });
    drawAutoFitArabicText(
      ctx,
      ruleText,
      rightX + 36,
      topY + 56,
      rightW - 72,
      exampleText ? 196 : 276,
      {
        fontFamily,
        maxSize: 36,
        minSize: 20,
        maxLines: 5,
        color: "#0F172A",
        weight: "900",
      }
    );

    if (exampleText) {
      drawGlossyCard(ctx, rightX, topY + 306, rightW, 195, {
        borderColor: "#0284C7",
        badgeText: "مثال تطبيقي",
        badgeColor: "#0284C7",
      });
      drawAutoFitArabicText(ctx, exampleText, rightX + 36, topY + 342, rightW - 72, 136, {
        fontFamily,
        maxSize: 28,
        minSize: 18,
        maxLines: 4,
        color: "#1E293B",
        weight: "700",
      });
    }
  } else if (slide.layout === "timeline") {
    const rawSteps = Array.isArray(c.steps)
      ? c.steps
      : Array.isArray(c.items)
      ? c.items
      : [];
    const steps = rawSteps.slice(0, 5).map((s, i) => {
      if (typeof s === "string") return { year: `${i + 1}`, text: s };
      const o = (s || {}) as Record<string, unknown>;
      return {
        year: String(o.year || o.date || o.label || `${i + 1}`),
        text: String(o.text || o.desc || o.description || o.title || ""),
      };
    });
    const list = steps.length ? steps : [{ year: "1", text: titleStr }];
    const rowGap = 16;
    const rowH = Math.min(110, (availH - rowGap * (list.length - 1)) / list.length);
    const colors = ["#0284C7", "#D97706", "#059669", "#7C3AED", "#DB2777"];

    list.forEach((st, i) => {
      const ry = topY + i * (rowH + rowGap);
      const col = colors[i % colors.length];
      drawGlossyCard(ctx, rightX, ry, rightW, rowH, {
        borderColor: col,
        radius: 20,
      });
      // Year badge on right side
      drawRoundRect(ctx, rightX + rightW - 186, ry + 14, 168, rowH - 28, 16);
      ctx.fillStyle = col;
      ctx.fill();
      drawAutoFitArabicText(
        ctx,
        st.year,
        rightX + rightW - 180,
        ry + 16,
        156,
        rowH - 32,
        {
          fontFamily,
          maxSize: 24,
          minSize: 15,
          maxLines: 2,
          color: "#FFFFFF",
          weight: "900",
        }
      );
      drawAutoFitArabicText(
        ctx,
        st.text,
        rightX + 24,
        ry + 10,
        rightW - 228,
        rowH - 20,
        {
          fontFamily,
          maxSize: 25,
          minSize: 16,
          maxLines: 3,
          color: "#0F172A",
          align: "right",
          weight: "700",
        }
      );
    });
  } else if (slide.layout === "quiz") {
    const q = String(c.quizQ || c.question || titleStr);
    const opts = extractStringArray(c.quizOpts || c.options).slice(0, 4);
    const letters = ["أ", "ب", "ج", "د"];

    drawGlossyCard(ctx, rightX, topY + 12, rightW, 175, {
      borderColor: "#7C3AED",
      badgeText: "سؤال للتفكير",
      badgeColor: "#7C3AED",
    });
    drawAutoFitArabicText(ctx, q, rightX + 32, topY + 46, rightW - 64, 122, {
      fontFamily,
      maxSize: 30,
      minSize: 18,
      maxLines: 3,
      color: "#0F172A",
      align: "right",
      weight: "800",
    });

    const optList = opts.length ? opts : ["الإجابة الأولى", "الإجابة الثانية", "الإجابة الثالثة"];
    const optGap = 14;
    const optH = Math.min(92, (availH - 210 - optGap * (optList.length - 1)) / optList.length);
    optList.forEach((op, i) => {
      const oy = topY + 206 + i * (optH + optGap);
      drawGlossyCard(ctx, rightX, oy, rightW, optH, {
        borderColor: "#0284C7",
        radius: 18,
      });
      drawRoundRect(ctx, rightX + rightW - 76, oy + 12, 60, optH - 24, 14);
      ctx.fillStyle = "#0284C7";
      ctx.fill();
      drawAutoFitArabicText(
        ctx,
        letters[i] || `${i + 1}`,
        rightX + rightW - 74,
        oy + 12,
        56,
        optH - 24,
        {
          fontFamily,
          maxSize: 26,
          minSize: 18,
          maxLines: 1,
          color: "#FFFFFF",
          weight: "900",
        }
      );
      drawAutoFitArabicText(ctx, op, rightX + 24, oy + 8, rightW - 116, optH - 16, {
        fontFamily,
        maxSize: 24,
        minSize: 16,
        maxLines: 2,
        color: "#0F172A",
        align: "right",
        weight: "700",
      });
    });
  } else if (slide.layout === "stats") {
    const rawStats = Array.isArray(c.stats)
      ? c.stats
      : Array.isArray(c.items)
      ? c.items
      : [];
    const stats = rawStats.slice(0, 4).map((s) => {
      const o = (s || {}) as Record<string, unknown>;
      return {
        value: String(o.value || o.num || "—"),
        label: String(o.label || o.title || o.text || ""),
      };
    });
    const list = stats.length ? stats : [{ value: "100%", label: titleStr }];
    const cols = list.length <= 2 ? list.length : 2;
    const rows = Math.ceil(list.length / cols);
    const gap = 24;
    const cw = (rightW - gap * (cols - 1)) / cols;
    const ch = Math.min(240, (availH - 40 - gap * (rows - 1)) / rows);
    const colors = ["#D97706", "#0284C7", "#059669", "#7C3AED"];

    list.forEach((st, i) => {
      const colIdx = i % cols;
      const rowIdx = Math.floor(i / cols);
      const sx = rightX + (cols - 1 - colIdx) * (cw + gap);
      const sy = topY + 12 + rowIdx * (ch + gap);
      const accent = colors[i % colors.length];
      drawGlossyCard(ctx, sx, sy, cw, ch, { borderColor: accent, radius: 24 });
      drawAutoFitArabicText(ctx, st.value, sx + 18, sy + 18, cw - 36, ch * 0.48, {
        fontFamily,
        maxSize: 52,
        minSize: 24,
        maxLines: 2,
        color: accent,
        weight: "900",
      });
      drawAutoFitArabicText(ctx, st.label, sx + 18, sy + ch * 0.54, cw - 36, ch * 0.38, {
        fontFamily,
        maxSize: 24,
        minSize: 16,
        maxLines: 3,
        color: "#1E293B",
        weight: "700",
      });
    });
  } else if (slide.layout === "mindmap") {
    const center = String(c.centerTopic || titleStr);
    const branches = extractStringArray(c.branches || c.nodes || c.bullets).slice(0, 6);
    const list = branches.length ? branches : [subStr || titleStr];

    drawWoodenPlaque(ctx, rightX + 120, topY + 6, rightW - 240, 88, 22);
    drawAutoFitArabicText(ctx, center, rightX + 140, topY + 12, rightW - 280, 76, {
      fontFamily,
      maxSize: 30,
      minSize: 18,
      maxLines: 2,
      color: "#FEF08A",
      weight: "900",
    });

    const cols = 2;
    const rows = Math.ceil(list.length / 2);
    const gap = 18;
    const cw = (rightW - gap) / 2;
    const ch = Math.min(138, (availH - 122 - gap * (rows - 1)) / rows);
    const colors = ["#0284C7", "#D97706", "#059669", "#7C3AED", "#DB2777", "#EA580C"];

    list.forEach((br, i) => {
      const colIdx = i % cols;
      const rowIdx = Math.floor(i / cols);
      const bx = rightX + (cols - 1 - colIdx) * (cw + gap);
      const by = topY + 114 + rowIdx * (ch + gap);
      drawGlossyCard(ctx, bx, by, cw, ch, {
        borderColor: colors[i % colors.length],
        radius: 20,
      });
      drawAutoFitArabicText(ctx, br, bx + 20, by + 10, cw - 40, ch - 20, {
        fontFamily,
        maxSize: 24,
        minSize: 15,
        maxLines: 4,
        color: "#0F172A",
        weight: "800",
      });
    });
  } else if (slide.layout === "table") {
    const rawRows = Array.isArray(c.tableRows) ? (c.tableRows as unknown[][]) : [];
    const rows = rawRows.slice(0, 6);
    if (rows.length > 0) {
      const tblX = 76;
      const tblW = W - 152;
      const tblH = Math.min(460, availH - 60);
      drawGlossyCard(ctx, tblX, topY + 8, tblW, tblH, {
        borderColor: "#D97706",
        radius: 22,
      });
      const rH = (tblH - 24) / rows.length;
      rows.forEach((row, rIdx) => {
        const cols = Array.isArray(row) ? row : [String(row)];
        const cW = (tblW - 24) / Math.max(1, cols.length);
        const ry = topY + 20 + rIdx * rH;
        if (rIdx === 0) {
          drawRoundRect(ctx, tblX + 12, ry, tblW - 24, rH - 4, 12);
          ctx.fillStyle = "#92400E";
          ctx.fill();
        } else if (rIdx % 2 === 0) {
          ctx.fillStyle = "rgba(254, 243, 199, 0.55)";
          ctx.fillRect(tblX + 12, ry, tblW - 24, rH - 2);
        }
        cols.forEach((cell, cIdx) => {
          // RTL column order
          const cx = tblX + 12 + (cols.length - 1 - cIdx) * cW;
          drawAutoFitArabicText(
            ctx,
            String(cell || ""),
            cx + 10,
            ry + 4,
            cW - 20,
            rH - 10,
            {
              fontFamily,
              maxSize: rIdx === 0 ? 24 : 21,
              minSize: 14,
              maxLines: 3,
              color: rIdx === 0 ? "#FEF08A" : "#0F172A",
              weight: rIdx === 0 ? "900" : "700",
            }
          );
        });
      });
    }
  } else if (slide.layout === "bilingual") {
    const arText = String(c.arText || titleStr);
    const arNote = String(c.arNote || "");
    const enText = String(c.enText || "");
    const enNote = String(c.enNote || "");

    drawGlossyCard(ctx, rightX, topY + 12, rightW, 220, {
      borderColor: "#D97706",
      badgeText: "المصطلح بالعربية",
      badgeColor: "#B45309",
    });
    drawAutoFitArabicText(
      ctx,
      arNote ? `${arText}\n${arNote}` : arText,
      rightX + 32,
      topY + 48,
      rightW - 64,
      166,
      {
        fontFamily,
        maxSize: 32,
        minSize: 18,
        maxLines: 4,
        color: "#0F172A",
        weight: "800",
      }
    );

    drawGlossyCard(ctx, rightX, topY + 266, rightW, 220, {
      borderColor: "#0284C7",
      badgeText: "English Term",
      badgeColor: "#0284C7",
    });
    drawAutoFitArabicText(
      ctx,
      enNote ? `${enText} — ${enNote}` : enText || "—",
      rightX + 32,
      topY + 302,
      rightW - 64,
      166,
      {
        fontFamily,
        maxSize: 30,
        minSize: 18,
        maxLines: 4,
        color: "#0F172A",
        weight: "800",
      }
    );
  } else if (slide.layout === "chart") {
    const rawData = Array.isArray(c.chartData) ? c.chartData : [];
    const items = rawData.slice(0, 6).map((d) => {
      const o = (d || {}) as Record<string, unknown>;
      return {
        label: String(o.label || ""),
        value: Math.max(0, Number(o.value) || 0),
      };
    });
    const maxVal = Math.max(1, ...items.map((x) => x.value));
    drawGlossyCard(ctx, rightX, topY + 12, rightW, 470, {
      borderColor: "#0284C7",
      badgeText: "تحليل بياني",
      badgeColor: "#0284C7",
    });
    const colors = ["#0284C7", "#D97706", "#059669", "#7C3AED", "#DB2777", "#EA580C"];
    const barGap = 18;
    const rowH = Math.min(68, (390 - barGap * Math.max(0, items.length - 1)) / Math.max(1, items.length));
    items.forEach((it, i) => {
      const by = topY + 62 + i * (rowH + barGap);
      const labelW = 240;
      const trackW = rightW - labelW - 110;
      const fillW = Math.max(24, (it.value / maxVal) * trackW);
      drawAutoFitArabicText(
        ctx,
        it.label,
        rightX + rightW - labelW - 24,
        by,
        labelW,
        rowH,
        {
          fontFamily,
          maxSize: 22,
          minSize: 14,
          maxLines: 2,
          color: "#0F172A",
          align: "right",
          weight: "800",
        }
      );
      drawRoundRect(ctx, rightX + 36, by + 12, trackW, rowH - 24, 12);
      ctx.fillStyle = "#E2E8F0";
      ctx.fill();
      drawRoundRect(ctx, rightX + 36 + (trackW - fillW), by + 12, fillW, rowH - 24, 12);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
      drawAutoFitArabicText(
        ctx,
        String(it.value),
        rightX + 42,
        by + 12,
        90,
        rowH - 24,
        {
          fontFamily,
          maxSize: 20,
          minSize: 14,
          maxLines: 1,
          color: "#0F172A",
          align: "left",
          weight: "900",
        }
      );
    });
  } else if (slide.layout === "endscreen") {
    drawGlossyCard(ctx, 250, topY + 36, W - 500, 360, {
      borderColor: "#D97706",
      badgeText: "ختام الدرس",
      badgeColor: "#B45309",
    });
    drawAutoFitArabicText(
      ctx,
      String(c.nextLabel || titleStr || "أحسنت! نراكم في الدرس القادم"),
      290,
      topY + 86,
      W - 580,
      160,
      {
        fontFamily,
        maxSize: 44,
        minSize: 24,
        maxLines: 3,
        color: "#0F172A",
        weight: "900",
      }
    );
    drawAutoFitArabicText(
      ctx,
      String(c.playlistLabel || brandName || "أستاذ موشن PRO"),
      310,
      topY + 266,
      W - 620,
      70,
      {
        fontFamily,
        maxSize: 28,
        minSize: 18,
        maxLines: 2,
        color: "#92400E",
        weight: "800",
      }
    );
  } else {
    // DEFAULT: BULLETS (Glossy Speech-Bubble Cards on the Right, keeping Left 3D characters wide open!)
    const bullets = extractStringArray(c.bullets || c.items || c.points).slice(0, 5);
    const list = bullets.length ? bullets : [subStr || titleStr];
    const rowGap = 16;
    const rowH = Math.min(120, (availH - 20 - rowGap * (list.length - 1)) / list.length);
    const colors = ["#0284C7", "#D97706", "#059669", "#7C3AED", "#EA580C"];

    list.forEach((b, i) => {
      const by = topY + 10 + i * (rowH + rowGap);
      const col = colors[i % colors.length];
      drawGlossyCard(ctx, rightX, by, rightW, rowH, {
        borderColor: col,
        radius: 22,
      });

      // 3D glossy metallic sphere medallion on right edge
      const badgeSize = Math.min(54, rowH - 24);
      const cx = rightX + rightW - badgeSize / 2 - 18;
      const cy = by + rowH / 2;
      const rad = badgeSize / 2;
      ctx.save();
      ctx.shadowColor = "rgba(15, 23, 42, 0.35)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      const orbGrad = ctx.createRadialGradient(cx - rad * 0.32, cy - rad * 0.35, 3, cx, cy, rad);
      orbGrad.addColorStop(0, "#FFFFFF");
      orbGrad.addColorStop(0.28, col);
      orbGrad.addColorStop(1, "#0F172A");
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fillStyle = orbGrad;
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#FEF08A";
      ctx.stroke();
      ctx.restore();

      drawAutoFitArabicText(
        ctx,
        String(i + 1),
        cx - badgeSize / 2,
        cy - badgeSize / 2,
        badgeSize,
        badgeSize,
        {
          fontFamily,
          maxSize: 26,
          minSize: 16,
          maxLines: 1,
          color: "#FFFFFF",
          weight: "900",
        }
      );

      drawAutoFitArabicText(
        ctx,
        b,
        rightX + 24,
        by + 10,
        rightW - badgeSize - 56,
        rowH - 20,
        {
          fontFamily,
          maxSize: 26,
          minSize: 16,
          maxLines: 3,
          color: "#0F172A",
          align: "right",
          weight: "800",
        }
      );
    });
  }

  drawRoyalGoldFrameAndFooter(ctx, W, H, idx, totalSlides, subject, brandName, fontFamily, true);
  return canvas.toDataURL("image/jpeg", 0.91);
}
