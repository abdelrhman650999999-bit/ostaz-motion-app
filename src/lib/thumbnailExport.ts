// Days 32 & 53: High-Impact YouTube (1280x720) & Reels/Shorts (1080x1920) Thumbnail PRO Generator

import {
  getPaletteOption,
  resolveRuntimeCanvasFont,
} from "@/lib/studioThemes";
import { formatScientificText } from "@/lib/formulaFormatter";

export type ThumbnailStyleVariant = "gold" | "viral" | "science";

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

async function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function renderThumbnailPNG(params: {
  mode: "youtube" | "reels";
  title: string;
  subject: string;
  grade: string;
  brandName: string;
  fontId?: string;
  paletteId?: string;
  imageDataUrl?: string;
  badgeText?: string;
  styleVariant?: ThumbnailStyleVariant;
}): Promise<string> {
  const {
    mode,
    title,
    subject,
    grade,
    brandName,
    fontId,
    paletteId,
    imageDataUrl,
    badgeText = "شرح مبسّط للامتحان",
    styleVariant = "gold",
  } = params;

  const isReels = mode === "reels";
  const W = isReels ? 1080 : 1280;
  const H = isReels ? 1920 : 720;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const fontFamily = resolveRuntimeCanvasFont(fontId);
  const pal = getPaletteOption(paletteId);

  let bg0 = "#0b1120";
  let bg1 = "#111e38";
  let bg2 = "#020617";
  let accent = paletteId && paletteId !== "auto" ? pal.accent : "#f59e0b";
  let accent2 = paletteId && paletteId !== "auto" ? pal.accent2 : "#38bdf8";

  if (styleVariant === "viral") {
    bg0 = "#1a0409";
    bg1 = "#450a0a";
    bg2 = "#090205";
    accent = "#facc15";
    accent2 = "#fb7185";
  } else if (styleVariant === "science") {
    bg0 = "#041824";
    bg1 = "#082f49";
    bg2 = "#020617";
    accent = "#38bdf8";
    accent2 = "#34d399";
  }

  // Dramatic gradient background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, bg0);
  bg.addColorStop(0.55, bg1);
  bg.addColorStop(1, bg2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle scientific grid for "science" variant
  if (styleVariant === "science") {
    ctx.strokeStyle = "rgba(56,189,248,0.09)";
    ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }

  // Dramatic diagonal speed slash for "viral" variant
  if (styleVariant === "viral") {
    ctx.save();
    ctx.fillStyle = "rgba(239,68,68,0.18)";
    ctx.beginPath();
    ctx.moveTo(W * 0.55, 0);
    ctx.lineTo(W * 0.78, 0);
    ctx.lineTo(W * 0.42, H);
    ctx.lineTo(W * 0.18, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Accent radial glow
  const glow = ctx.createRadialGradient(
    isReels ? W * 0.5 : W * 0.25,
    isReels ? H * 0.28 : H * 0.5,
    40,
    isReels ? W * 0.5 : W * 0.25,
    isReels ? H * 0.28 : H * 0.5,
    isReels ? 560 : 500
  );
  glow.addColorStop(0, `${accent}55`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Outer Frame
  ctx.strokeStyle = `${accent}CC`;
  ctx.lineWidth = isReels ? 12 : 9;
  roundRect(ctx, 20, 20, W - 40, H - 40, 28);
  ctx.stroke();

  // Pack AC (v96): Cinema L-corner viewfinder brackets + subtle halftone dots
  ctx.save();
  ctx.strokeStyle = accent2;
  ctx.lineWidth = isReels ? 8 : 6;
  const brk = isReels ? 56 : 42;
  const pad = 42;
  const corners = [
    [pad, pad, 1, 1],
    [W - pad, pad, -1, 1],
    [pad, H - pad, 1, -1],
    [W - pad, H - pad, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * brk, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * brk);
    ctx.stroke();
  }
  ctx.fillStyle = `${accent}33`;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      ctx.beginPath();
      ctx.arc(82 + col * 24, 82 + row * 24, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Optional lesson diagram/map image
  const img = imageDataUrl ? await loadImg(imageDataUrl) : null;
  if (img) {
    ctx.save();
    if (isReels) {
      const bw = 780;
      const bh = 470;
      const bx = (W - bw) / 2;
      const by = 270;
      roundRect(ctx, bx, by, bw, bh, 32);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = accent;
      ctx.stroke();
      ctx.clip();
      const s = Math.min((bw - 20) / img.naturalWidth, (bh - 20) / img.naturalHeight);
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      ctx.drawImage(img, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
    } else {
      const bw = 420;
      const bh = 420;
      const bx = 66;
      const by = (H - bh) / 2;
      roundRect(ctx, bx, by, bw, bh, 32);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = accent;
      ctx.stroke();
      ctx.clip();
      const s = Math.min((bw - 18) / img.naturalWidth, (bh - 18) / img.naturalHeight);
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      ctx.drawImage(img, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
    }
    ctx.restore();
  }

  ctx.direction = "rtl";

  // Top Badge Pill
  const badgeX = isReels ? W / 2 : W - 70;
  const badgeY = isReels ? 160 : 112;
  ctx.font = `900 ${isReels ? 36 : 28}px ${fontFamily}`;
  const bW = Math.min(W - 140, ctx.measureText(badgeText).width + 64);
  const bH = isReels ? 76 : 62;
  ctx.fillStyle = styleVariant === "viral" ? "#ef4444" : accent;
  roundRect(
    ctx,
    isReels ? badgeX - bW / 2 : badgeX - bW,
    badgeY,
    bW,
    bH,
    34
  );
  ctx.fill();
  ctx.fillStyle = styleVariant === "viral" ? "#ffffff" : "#0b1120";
  ctx.textAlign = "center";
  ctx.fillText(
    badgeText,
    isReels ? badgeX : badgeX - bW / 2,
    badgeY + (isReels ? 50 : 41)
  );

  // Huge Outlined Title Typography (YouTube PRO look)
  const titleMaxW = isReels ? W - 130 : img ? W - 590 : W - 160;
  const titleFontSize = isReels ? 96 : 80;
  ctx.font = `900 ${titleFontSize}px ${fontFamily}`;
  const lines = wrapLines(ctx, formatScientificText(title || "درس مميز"), titleMaxW).slice(0, 3);
  const lineH = isReels ? 120 : 98;
  const titleStartY = isReels
    ? (img ? 930 : 760)
    : H / 2 - ((lines.length - 1) * lineH) / 2 + 20;

  ctx.textAlign = isReels ? "center" : "right";
  const tx = isReels ? W / 2 : W - 74;

  lines.forEach((ln, idx) => {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.8)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.lineJoin = "round";
    ctx.lineWidth = isReels ? 12 : 10;
    ctx.strokeStyle = "#020617";
    ctx.strokeText(ln, tx, titleStartY + idx * lineH, titleMaxW);
    ctx.fillStyle = idx === 0 ? "#ffffff" : accent;
    ctx.fillText(ln, tx, titleStartY + idx * lineH, titleMaxW);
    ctx.restore();
  });

  // Meta Line (Subject • Grade)
  const meta = [subject, grade].filter(Boolean).join("  •  ");
  if (meta) {
    ctx.fillStyle = accent2;
    ctx.font = `800 ${isReels ? 40 : 32}px ${fontFamily}`;
    ctx.fillText(
      meta,
      tx,
      titleStartY + lines.length * lineH + (isReels ? 48 : 30),
      titleMaxW
    );
  }

  // Brand Footer Strip
  const footerY = H - (isReels ? 150 : 74);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  roundRect(ctx, isReels ? W / 2 - 250 : W - 430, footerY - 46, isReels ? 500 : 360, 66, 20);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `900 ${isReels ? 34 : 26}px ${fontFamily}`;
  ctx.fillText(
    brandName || "أستاذ موشن PRO",
    isReels ? W / 2 : W - 250,
    footerY - 3,
    isReels ? 460 : 320
  );

  // Pack AC (v96): High-CTR Play HD Badge (bottom-left on 16:9, above brand on 9:16)
  if (!isReels) {
    ctx.save();
    ctx.fillStyle = "rgba(15,23,42,0.82)";
    ctx.strokeStyle = `${accent2}AA`;
    ctx.lineWidth = 3;
    roundRect(ctx, 68, footerY - 46, 250, 66, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent2;
    ctx.textAlign = "center";
    ctx.font = `900 24px ${fontFamily}`;
    ctx.fillText("▶ شرح كامل HD", 193, footerY - 4);
    ctx.restore();
  }

  return canvas.toDataURL("image/png");
}
