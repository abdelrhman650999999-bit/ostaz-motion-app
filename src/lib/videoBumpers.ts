// Pack U (v88): Cinema Broadcast Intro & Outro Brand Bumpers (1080p 16:9 & 9:16, ZERO background music)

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

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  color: string,
  inset: number,
  len: number
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  const pts: Array<[number, number, number, number]> = [
    [inset, inset, 1, 1],
    [W - inset, inset, -1, 1],
    [inset, H - inset, 1, -1],
    [W - inset, H - inset, -1, -1],
  ];
  for (const [x, y, dx, dy] of pts) {
    ctx.beginPath();
    ctx.moveTo(x + dx * len, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * len);
    ctx.stroke();
  }
  ctx.restore();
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
  const slideY = (1 - enter) * 34;

  const fontFamily = resolveRuntimeCanvasFont(fontId);
  const palOpt = getPaletteOption(paletteId);
  const accent = paletteId && paletteId !== "auto" ? palOpt.accent : "#f59e0b";
  const accent2 = paletteId && paletteId !== "auto" ? palOpt.accent2 : "#38bdf8";

  // Deep luxury cinema backdrop
  const bg = ctx.createRadialGradient(
    W / 2,
    H / 2 - 40,
    60,
    W / 2,
    H / 2,
    Math.max(W, H) * 0.76
  );
  bg.addColorStop(0, "#172554");
  bg.addColorStop(0.52, "#0b1120");
  bg.addColorStop(1, "#020617");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle deterministic floating light particles (8 fast dots)
  ctx.save();
  ctx.globalAlpha = alpha * 0.35;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + p * 0.65;
    const radX = W * (0.28 + (i % 3) * 0.08);
    const radY = H * (0.26 + ((i + 1) % 3) * 0.07);
    const px = W / 2 + Math.cos(angle) * radX;
    const py = H / 2 + Math.sin(angle) * radY;
    ctx.beginPath();
    ctx.arc(px, py, i % 2 === 0 ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? accent : accent2;
    ctx.fill();
  }
  ctx.restore();

  // Cinema corner viewfinder brackets
  drawCornerBrackets(ctx, W, H, `${accent}88`, 48, 44);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.direction = "rtl";
  ctx.textAlign = "center";

  // Animated geometric rings around center
  const cx = W / 2;
  const cy = H / 2;
  const ringR = (W < H ? 360 : 310) * (0.72 + 0.28 * enter);

  ctx.save();
  ctx.strokeStyle = `${accent}55`;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(
    cx,
    cy,
    ringR,
    -Math.PI / 2,
    -Math.PI / 2 + Math.PI * 2 * easeOutCubic(p / 0.65)
  );
  ctx.stroke();

  ctx.strokeStyle = `${accent2}33`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(
    cx,
    cy,
    ringR + 36,
    Math.PI / 2,
    Math.PI / 2 + Math.PI * 2 * easeOutCubic(p / 0.75)
  );
  ctx.stroke();
  ctx.restore();

  const isPortrait = H > W;
  ctx.translate(0, slideY);

  if (kind === "intro") {
    // Brand pill at top
    const pillW = Math.min(W - 140, 580);
    const pillH = 76;
    const pillY = cy - (isPortrait ? 280 : 210);
    ctx.fillStyle = `${accent}26`;
    roundRect(ctx, cx - pillW / 2, pillY, pillW, pillH, 38);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Kinetic light sweep glint across brand pill
    if (p > 0.2 && p < 0.75) {
      const sweepT = (p - 0.2) / 0.55;
      const sx = cx - pillW / 2 + pillW * sweepT;
      ctx.save();
      roundRect(ctx, cx - pillW / 2, pillY, pillW, pillH, 38);
      ctx.clip();
      const glint = ctx.createLinearGradient(sx - 70, 0, sx + 70, 0);
      glint.addColorStop(0, "rgba(255,255,255,0)");
      glint.addColorStop(0.5, "rgba(255,255,255,0.28)");
      glint.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glint;
      ctx.fillRect(sx - 70, pillY, 140, pillH);
      ctx.restore();
    }

    ctx.fillStyle = accent;
    ctx.font = `900 ${isPortrait ? 34 : 32}px ${fontFamily}`;
    ctx.fillText(
      brandName || "أستاذ موشن PRO",
      cx,
      pillY + 49,
      pillW - 40
    );

    // Main Lesson Title with soft broadcast shadow
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${isPortrait ? 66 : 76}px ${fontFamily}`;
    ctx.fillText(lessonTitle || "درس جديد", cx, cy + 16, W - 160);
    ctx.restore();

    // Animated gradient accent bar
    const barW = Math.min(500, W * 0.46) * easeOutCubic((p - 0.18) / 0.35);
    const barGrad = ctx.createLinearGradient(cx - barW / 2, 0, cx + barW / 2, 0);
    barGrad.addColorStop(0, accent2);
    barGrad.addColorStop(0.5, accent);
    barGrad.addColorStop(1, accent2);
    ctx.fillStyle = barGrad;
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
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = accent;
    ctx.font = `900 ${isPortrait ? 72 : 80}px ${fontFamily}`;
    ctx.fillText("شكراً لمتابعتكم! ⭐", cx, cy - 96, W - 140);
    ctx.restore();

    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${isPortrait ? 44 : 46}px ${fontFamily}`;
    ctx.fillText(brandName || "أستاذ موشن PRO", cx, cy + 12, W - 140);

    const barW = Math.min(460, W * 0.44) * easeOutCubic((p - 0.15) / 0.35);
    const barGrad = ctx.createLinearGradient(cx - barW / 2, 0, cx + barW / 2, 0);
    barGrad.addColorStop(0, accent);
    barGrad.addColorStop(1, accent2);
    ctx.fillStyle = barGrad;
    roundRect(ctx, cx - barW / 2, cy + 50, barW, 8, 4);
    ctx.fill();

    ctx.fillStyle = "#cbd5e1";
    ctx.font = `700 ${isPortrait ? 32 : 30}px ${fontFamily}`;
    ctx.fillText(
      "شارك الدرس مع أصحابك • اشترك في القناة • حل الامتحان التفاعلي",
      cx,
      cy + 122,
      W - 140
    );

    if (shareCode) {
      const boxW = Math.min(W - 140, 540);
      ctx.fillStyle = "rgba(16, 185, 129, 0.2)";
      roundRect(ctx, cx - boxW / 2, cy + 174, boxW, 70, 22);
      ctx.fill();
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#6ee7b7";
      ctx.font = `800 28px ${fontFamily}`;
      ctx.fillText(`كود بوابة الطالب: ${shareCode}`, cx, cy + 219, boxW - 30);
    }
  }

  ctx.restore();
}
