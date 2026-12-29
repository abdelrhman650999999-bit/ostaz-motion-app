// Day 21: Animated Intro & Outro Brand Bumpers (1080p 16:9 & 9:16, ZERO background music)

import {
  getPaletteOption,
  resolveRuntimeCanvasFont,
} from "@/lib/studioThemes";

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number) {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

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

export function renderBumperFrame(params: {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  kind: "intro" | "outro";
  progress: number;
  brandName: string;
  lessonTitle: string;
  subject: string;
  grade: string;
  shareCode?: string;
  fontId?: string;
  paletteId?: string;
}) {
  const {
    ctx,
    W,
    H,
    kind,
    progress,
    brandName,
    lessonTitle,
    subject,
    grade,
    shareCode,
    fontId,
    paletteId,
  } = params;

  const p = clamp01(progress);
  const enter = easeOutCubic(p / 0.35);
  const exit = p > 0.82 ? 1 - easeOutCubic((p - 0.82) / 0.18) : 1;
  const alpha = clamp01(enter * exit);

  const fontFamily = resolveRuntimeCanvasFont(fontId);
  const palOpt = getPaletteOption(paletteId);
  const accent = paletteId && paletteId !== "auto" ? palOpt.accent : "#f59e0b";
  const accent2 = paletteId && paletteId !== "auto" ? palOpt.accent2 : "#38bdf8";

  // Deep luxury cinema backdrop
  const bg = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, Math.max(W, H) * 0.72);
  bg.addColorStop(0, "#162447");
  bg.addColorStop(0.55, "#0b1120");
  bg.addColorStop(1, "#020617");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.direction = "rtl";
  ctx.textAlign = "center";

  // Animated geometric rings around center
  const cx = W / 2;
  const cy = H / 2;
  const ringR = (W < H ? 360 : 310) * (0.7 + 0.3 * enter);

  ctx.save();
  ctx.strokeStyle = `${accent}55`;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * easeOutCubic(p / 0.65));
  ctx.stroke();

  ctx.strokeStyle = `${accent2}33`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, ringR + 36, Math.PI / 2, Math.PI / 2 + Math.PI * 2 * easeOutCubic(p / 0.75));
  ctx.stroke();
  ctx.restore();

  const isPortrait = H > W;

  if (kind === "intro") {
    // Brand pill at top
    const pillW = Math.min(W - 140, 560);
    const pillH = 74;
    ctx.fillStyle = `${accent}26`;
    roundRect(ctx, cx - pillW / 2, cy - (isPortrait ? 280 : 210), pillW, pillH, 37);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = `900 ${isPortrait ? 34 : 32}px ${fontFamily}`;
    ctx.fillText(brandName || "أستاذ موشن PRO", cx, cy - (isPortrait ? 232 : 162), pillW - 40);

    // Main Lesson Title
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${isPortrait ? 66 : 74}px ${fontFamily}`;
    ctx.fillText(lessonTitle || "درس جديد", cx, cy + 16, W - 160);

    // Animated accent bar
    const barW = Math.min(480, W * 0.45) * easeOutCubic((p - 0.18) / 0.35);
    ctx.fillStyle = accent;
    roundRect(ctx, cx - barW / 2, cy + 56, barW, 10, 5);
    ctx.fill();

    // Subject & Grade
    const meta = [subject, grade].filter(Boolean).join("  •  ");
    if (meta) {
      ctx.fillStyle = "#cbd5e1";
      ctx.font = `700 ${isPortrait ? 38 : 36}px ${fontFamily}`;
      ctx.fillText(meta, cx, cy + 135, W - 160);
    }
  } else {
    // Outro Bumper
    ctx.fillStyle = accent;
    ctx.font = `900 ${isPortrait ? 72 : 78}px ${fontFamily}`;
    ctx.fillText("شكراً لمتابعتكم! ⭐", cx, cy - 90, W - 140);

    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${isPortrait ? 44 : 46}px ${fontFamily}`;
    ctx.fillText(brandName || "أستاذ موشن PRO", cx, cy + 18, W - 140);

    const barW = Math.min(440, W * 0.42) * easeOutCubic((p - 0.15) / 0.35);
    ctx.fillStyle = accent2;
    roundRect(ctx, cx - barW / 2, cy + 56, barW, 8, 4);
    ctx.fill();

    ctx.fillStyle = "#cbd5e1";
    ctx.font = `700 ${isPortrait ? 34 : 32}px ${fontFamily}`;
    ctx.fillText("شارك الدرس مع أصحابك وحل الامتحان التفاعلي", cx, cy + 130, W - 140);

    if (shareCode) {
      const boxW = Math.min(W - 140, 520);
      ctx.fillStyle = "rgba(16, 185, 129, 0.18)";
      roundRect(ctx, cx - boxW / 2, cy + 178, boxW, 68, 20);
      ctx.fill();
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#6ee7b7";
      ctx.font = `800 28px ${fontFamily}`;
      ctx.fillText(`كود بوابة الطالب: ${shareCode}`, cx, cy + 222, boxW - 30);
    }
  }

  ctx.restore();
}
