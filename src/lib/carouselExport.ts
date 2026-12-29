import { CanvasSlide } from "@/components/WhiteboardCanvas";
import { formatScientificText } from "@/lib/formulaFormatter";
import {
  getPaletteOption,
  resolveRuntimeCanvasFont,
} from "@/lib/studioThemes";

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
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxW && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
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

export async function renderCarouselSlidePNG(params: {
  slide: CanvasSlide;
  index: number;
  total: number;
  subject: string;
  surface: string;
  brandName: string;
  fontId?: string;
  paletteId?: string;
}): Promise<string> {
  const { slide, index, total, subject, surface, brandName, fontId, paletteId } = params;
  const W = 1080;
  const H = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const isChalk = surface === "chalkboard";
  const isWhite = surface === "whiteboard";
  const fontFamily = resolveRuntimeCanvasFont(fontId);

  const bg1 = isWhite ? "#ffffff" : isChalk ? "#143d29" : "#0f172a";
  const bg2 = isWhite ? "#f1f5f9" : isChalk ? "#081f14" : "#020617";
  const ink = isWhite ? "#0f172a" : "#ffffff";
  const sub = isWhite ? "#475569" : isChalk ? "#a7f3d0" : "#fbbf24";
  let accent = isWhite ? "#ea580c" : "#f59e0b";
  let accent2 = "#38bdf8";
  if (paletteId && paletteId !== "auto") {
    const palOpt = getPaletteOption(paletteId);
    accent = palOpt.accent;
    accent2 = palOpt.accent2;
  }
  const cardBg = isWhite ? "#e2e8f0" : "rgba(255,255,255,0.08)";

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, bg1);
  grad.addColorStop(1, bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Soft radial studio spotlight for editorial depth
  const spot = ctx.createRadialGradient(W * 0.5, H * 0.36, 40, W * 0.5, H * 0.5, W * 0.72);
  spot.addColorStop(0, isWhite ? "rgba(255,255,255,0.65)" : `${accent}1a`);
  spot.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = `${accent}66`;
  ctx.lineWidth = 4;
  roundRect(ctx, 28, 28, W - 56, H - 56, 36);
  ctx.stroke();

  // Top segmented carousel progress pills
  if (total > 1) {
    const barPad = 72;
    const gap = 8;
    const segW = (W - barPad * 2 - gap * (total - 1)) / total;
    for (let sIdx = 0; sIdx < total; sIdx++) {
      const sx = W - barPad - (sIdx + 1) * segW - sIdx * gap;
      ctx.fillStyle = sIdx === index ? accent : sIdx < index ? `${accent}88` : isWhite ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.14)";
      roundRect(ctx, sx, 42, segW, 6, 3);
      ctx.fill();
    }
  }

  ctx.direction = "rtl";

  ctx.font = `800 28px ${fontFamily}`;
  ctx.fillStyle = sub;
  ctx.textAlign = "right";
  ctx.fillText(subject || brandName, W - 72, 92);

  ctx.fillStyle = accent;
  roundRect(ctx, 72, 56, 118, 48, 16);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `900 26px ${fontFamily}`;
  ctx.fillText(`${index + 1} / ${total}`, 131, 90);

  const c = slide.content || {};
  const padX = 76;
  const maxW = W - padX * 2;

  if (slide.layout === "cover") {
    ctx.textAlign = "center";
    ctx.fillStyle = ink;
    ctx.font = `900 66px ${fontFamily}`;
    const lines = wrapLines(ctx, formatScientificText(slide.title || ""), maxW);
    const baseY = 430 - ((lines.length - 1) * 84) / 2;
    lines.forEach((ln, i) => ctx.fillText(ln, W / 2, baseY + i * 86));

    ctx.fillStyle = accent;
    roundRect(ctx, W / 2 - 140, baseY + lines.length * 86 - 20, 280, 10, 5);
    ctx.fill();

    if (slide.subtitle) {
      ctx.fillStyle = sub;
      ctx.font = `700 36px ${fontFamily}`;
      const subLines = wrapLines(ctx, formatScientificText(slide.subtitle), maxW);
      subLines.slice(0, 3).forEach((ln, i) => {
        ctx.fillText(ln, W / 2, baseY + lines.length * 86 + 52 + i * 50);
      });
    }

    ctx.fillStyle = accent;
    ctx.font = `800 28px ${fontFamily}`;
    ctx.fillText("اسحب الشاشة لليمين ←", W / 2, H - 150);
  } else {
    ctx.textAlign = "right";
    ctx.fillStyle = accent;
    ctx.font = `900 48px ${fontFamily}`;
    ctx.fillText(formatScientificText(slide.title || ""), W - padX, 184, maxW);

    if (slide.subtitle) {
      ctx.fillStyle = sub;
      ctx.font = `700 28px ${fontFamily}`;
      ctx.fillText(formatScientificText(slide.subtitle), W - padX, 236, maxW);
    }

    let y = 290;

    if (slide.layout === "bullets") {
      const bullets = Array.isArray(c.bullets) ? (c.bullets as string[]) : [];
      bullets.slice(0, 5).forEach((b) => {
        ctx.fillStyle = cardBg;
        roundRect(ctx, padX, y, maxW, 106, 22);
        ctx.fill();
        ctx.fillStyle = ink;
        ctx.font = `700 30px ${fontFamily}`;
        ctx.textAlign = "right";
        ctx.fillText(`•  ${formatScientificText(b)}`, W - padX - 28, y + 64, maxW - 56);
        y += 122;
      });
    } else if (slide.layout === "compare") {
      const rightTitle = formatScientificText(String(c.rightTitle || "أولاً"));
      const leftTitle = formatScientificText(String(c.leftTitle || "ثانياً"));
      const rightItems = Array.isArray(c.rightItems) ? (c.rightItems as string[]) : [];
      const leftItems = Array.isArray(c.leftItems) ? (c.leftItems as string[]) : [];
      const colW = (maxW - 24) / 2;

      [
        { x: W - padX - colW, title: rightTitle, items: rightItems, col: accent },
        { x: padX, title: leftTitle, items: leftItems, col: accent2 },
      ].forEach((box) => {
        ctx.fillStyle = cardBg;
        roundRect(ctx, box.x, y, colW, 560, 24);
        ctx.fill();
        ctx.strokeStyle = box.col;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.fillStyle = box.col;
        ctx.font = `900 34px ${fontFamily}`;
        ctx.fillText(box.title, box.x + colW / 2, y + 58, colW - 24);

        ctx.textAlign = "right";
        ctx.fillStyle = ink;
        ctx.font = `700 26px ${fontFamily}`;
        box.items.slice(0, 5).forEach((it, i) => {
          ctx.fillText(`• ${formatScientificText(it)}`, box.x + colW - 24, y + 128 + i * 78, colW - 44);
        });
      });
    } else if (slide.layout === "timeline") {
      const steps = Array.isArray(c.steps) ? (c.steps as string[]) : [];
      steps.slice(0, 5).forEach((st, i) => {
        ctx.fillStyle = cardBg;
        roundRect(ctx, padX, y, maxW, 104, 22);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.textAlign = "right";
        ctx.font = `900 30px ${fontFamily}`;
        ctx.fillText(`${i + 1})`, W - padX - 24, y + 64);
        ctx.fillStyle = ink;
        ctx.font = `700 28px ${fontFamily}`;
        ctx.fillText(formatScientificText(st), W - padX - 80, y + 64, maxW - 108);
        y += 120;
      });
    } else if (slide.layout === "rule") {
      ctx.fillStyle = cardBg;
      roundRect(ctx, padX, y + 40, maxW, 420, 30);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.stroke();

      const formulaText = formatScientificText(
        String(c.formula || c.ruleMain || slide.title).replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1 ÷ $2)")
      );
      ctx.textAlign = "center";
      ctx.fillStyle = accent;
      ctx.font = `900 44px ${fontFamily}`;
      const mainLines = wrapLines(ctx, formulaText, maxW - 80);
      mainLines.slice(0, 3).forEach((ln, i) => {
        ctx.fillText(ln, W / 2, y + 175 + i * 64);
      });
      const exText = formatScientificText(String(c.example || c.ruleSub || ""));
      if (exText) {
        ctx.fillStyle = ink;
        ctx.font = `700 30px ${fontFamily}`;
        ctx.fillText(`مثال: ${exText}`, W / 2, y + 375, maxW - 80);
      }
    } else if (slide.layout === "mindmap") {
      const centerTopic = formatScientificText(
        String(c.centerTopic || slide.title || "الفكرة الرئيسية")
      );
      const branches = Array.isArray(c.branches)
        ? (c.branches as string[]).filter((b) => b.trim()).slice(0, 6)
        : [];
      const cx = W / 2;
      const cy = 600;
      const colors = [accent, accent2, "#10b981", "#ec4899", "#8b5cf6", "#f59e0b"];

      branches.forEach((br, i) => {
        const ang = (-Math.PI / 2) + (i / Math.max(1, branches.length)) * Math.PI * 2 + 0.35;
        const tx = cx + Math.cos(ang) * 320;
        const ty = cy + Math.sin(ang) * 245;
        const col = colors[i % colors.length];
        ctx.strokeStyle = col;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.fillStyle = cardBg;
        roundRect(ctx, tx - 140, ty - 38, 280, 76, 18);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.textAlign = "center";
        ctx.font = `800 24px ${fontFamily}`;
        ctx.fillText(formatScientificText(br), tx, ty + 8, 250);
      });

      ctx.fillStyle = accent;
      roundRect(ctx, cx - 150, cy - 50, 300, 100, 28);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = `900 30px ${fontFamily}`;
      ctx.fillText(centerTopic, cx, cy + 10, 270);
    } else if (slide.layout === "bilingual") {
      const arText = formatScientificText(String(c.arText || ""));
      const enText = String(c.enText || "");
      const arNote = formatScientificText(String(c.arNote || ""));
      const enNote = String(c.enNote || "");
      const colW = (maxW - 24) / 2;

      // Arabic card (Right)
      ctx.fillStyle = cardBg;
      roundRect(ctx, W - padX - colW, y + 30, colW, 470, 24);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.direction = "rtl";
      ctx.fillStyle = accent;
      ctx.font = `900 28px ${fontFamily}`;
      ctx.fillText("العربية", W - padX - colW / 2, y + 92);
      ctx.fillStyle = ink;
      ctx.font = `900 34px ${fontFamily}`;
      ctx.fillText(arText, W - padX - colW / 2, y + 250, colW - 40);
      if (arNote) {
        ctx.fillStyle = sub;
        ctx.font = `700 24px ${fontFamily}`;
        ctx.fillText(arNote, W - padX - colW / 2, y + 350, colW - 40);
      }

      // English card (Left)
      ctx.fillStyle = cardBg;
      roundRect(ctx, padX, y + 30, colW, 470, 24);
      ctx.fill();
      ctx.strokeStyle = accent2;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.direction = "ltr";
      ctx.fillStyle = accent2;
      ctx.font = "900 28px sans-serif";
      ctx.fillText("English", padX + colW / 2, y + 92);
      ctx.fillStyle = ink;
      ctx.font = "900 32px sans-serif";
      ctx.fillText(enText, padX + colW / 2, y + 250, colW - 40);
      if (enNote) {
        ctx.fillStyle = sub;
        ctx.font = "700 23px sans-serif";
        ctx.fillText(enNote, padX + colW / 2, y + 350, colW - 40);
      }
      ctx.direction = "rtl";
    } else if (slide.layout === "chart") {
      const items = Array.isArray(c.chartData) && c.chartData.length > 0
        ? (c.chartData as Array<{ label: string; value: number }>)
        : [
            { label: "مصر", value: 85 },
            { label: "السعودية", value: 72 },
            { label: "المغرب", value: 64 },
            { label: "الإمارات", value: 91 },
          ];
      const maxVal = Math.max(1, ...items.map((it) => Number(it.value) || 0));
      const chartColors = [accent, accent2, "#10b981", "#ec4899", "#f59e0b", "#38bdf8"];
      const count = Math.min(6, items.length);
      const slotW = maxW / count;
      const barW = Math.min(96, slotW * 0.62);
      const baseY = y + 480;
      const maxH = 340;
      items.slice(0, count).forEach((it, idx) => {
        const val = Math.max(0, Number(it.value) || 0);
        const bh = Math.max(16, (val / maxVal) * maxH);
        const bx = padX + slotW * idx + (slotW - barW) / 2;
        ctx.fillStyle = chartColors[idx % chartColors.length];
        roundRect(ctx, bx, baseY - bh, barW, bh, 14);
        ctx.fill();
        ctx.fillStyle = ink;
        ctx.textAlign = "center";
        ctx.font = `900 26px ${fontFamily}`;
        ctx.fillText(String(val), bx + barW / 2, baseY - bh - 14);
        ctx.fillStyle = sub;
        ctx.font = `800 22px ${fontFamily}`;
        ctx.fillText(String(it.label || ""), bx + barW / 2, baseY + 34, slotW - 8);
      });
    } else if (slide.layout === "table") {
      const rows = Array.isArray(c.tableRows) && c.tableRows.length > 0
        ? (c.tableRows as string[][])
        : [
            ["وجه المقارنة", "أمريكا الشمالية", "أمريكا الجنوبية"],
            ["الجبال", "روكي والأبالاش", "الأنديز"],
            ["السهول", "المسيسيبي", "الأمازون ولابلاتا"],
          ];
      const rCount = Math.min(6, rows.length);
      const cCount = Math.max(2, Math.max(...rows.map((r) => r.length)));
      const rowH = Math.floor(470 / rCount);
      const colW = maxW / cCount;
      ctx.save();
      roundRect(ctx, padX, y + 30, maxW, rowH * rCount, 20);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.clip();
      rows.slice(0, rCount).forEach((row, rIdx) => {
        const ry = y + 30 + rIdx * rowH;
        if (rIdx === 0) {
          ctx.fillStyle = accent;
          ctx.fillRect(padX, ry, maxW, rowH);
        }
        ctx.textAlign = "center";
        ctx.direction = "rtl";
        for (let ci = 0; ci < cCount; ci++) {
          const cx = W - padX - colW * ci - colW / 2;
          ctx.fillStyle = rIdx === 0 ? "#0b1120" : ink;
          ctx.font = `${rIdx === 0 ? 900 : 700} 23px ${fontFamily}`;
          ctx.fillText(formatScientificText(String(row[ci] || "")), cx, ry + rowH / 2 + 8, colW - 14);
        }
      });
      ctx.restore();
    } else if (slide.layout === "endscreen") {
      const nextLbl = String(c.nextLabel || "الفيديو التالي الموصى به ▶");
      const plLbl = String(c.playlistLabel || "قائمة تشغيل الوحدة الكاملة 📚");
      [
        { text: nextLbl, col: accent, top: y + 40 },
        { text: plLbl, col: accent2, top: y + 230 },
      ].forEach((slot) => {
        ctx.fillStyle = cardBg;
        roundRect(ctx, padX, slot.top, maxW, 160, 24);
        ctx.fill();
        ctx.strokeStyle = slot.col;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = slot.col;
        ctx.textAlign = "center";
        ctx.direction = "rtl";
        ctx.font = `900 30px ${fontFamily}`;
        ctx.fillText(slot.text, W / 2, slot.top + 92, maxW - 48);
      });
      roundRect(ctx, W / 2 - 260, y + 435, 520, 74, 37);
      ctx.fillStyle = "#ef4444";
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 28px ${fontFamily}`;
      ctx.fillText(`اشترك في قناة ${brandName || "أستاذ موشن"}`, W / 2, y + 482, 480);
    } else if (slide.layout === "stats") {
      const stats = Array.isArray(c.stats)
        ? (c.stats as Array<{ value: string; label: string }>)
        : [];
      stats.slice(0, 3).forEach((st) => {
        ctx.fillStyle = cardBg;
        roundRect(ctx, padX, y, maxW, 165, 24);
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = accent;
        ctx.font = `900 54px ${fontFamily}`;
        ctx.fillText(formatScientificText(st.value), W / 2, y + 78);
        ctx.fillStyle = ink;
        ctx.font = `700 30px ${fontFamily}`;
        ctx.fillText(formatScientificText(st.label), W / 2, y + 132, maxW - 48);
        y += 186;
      });
    } else if (slide.layout === "quiz") {
      ctx.textAlign = "right";
      ctx.fillStyle = ink;
      ctx.font = `900 34px ${fontFamily}`;
      ctx.fillText(formatScientificText(String(c.quizQ || "")), W - padX, y + 42, maxW);
      y += 96;
      const opts = Array.isArray(c.quizOpts) ? (c.quizOpts as string[]) : [];
      opts.slice(0, 3).forEach((opt, i) => {
        ctx.fillStyle = cardBg;
        roundRect(ctx, padX, y, maxW, 110, 22);
        ctx.fill();
        ctx.fillStyle = ink;
        ctx.font = `700 30px ${fontFamily}`;
        ctx.fillText(`${i + 1})  ${formatScientificText(opt)}`, W - padX - 28, y + 66, maxW - 56);
        y += 130;
      });
    }

    if (typeof c.imageDataUrl === "string" && c.imageDataUrl) {
      const img = await loadImg(c.imageDataUrl);
      if (img) {
        const bw = 260;
        const bh = 180;
        ctx.save();
        roundRect(ctx, padX, H - bh - 120, bw, bh, 18);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.clip();
        ctx.drawImage(img, padX + 6, H - bh - 114, bw - 12, bh - 12);
        ctx.restore();
      }
    }
  }

  // Agency-grade balanced footer: brand on right + swipe/save CTA pill on left
  ctx.textAlign = "right";
  ctx.fillStyle = sub;
  ctx.font = `800 24px ${fontFamily}`;
  ctx.fillText(brandName || "أستاذ موشن PRO", W - 72, H - 58);

  const isLast = index >= total - 1;
  const ctaText = isLast ? "⭐ احفظ المنشور وشاركه" : "← اسحب للتالي";
  const ctaW = isLast ? 280 : 190;
  ctx.fillStyle = isLast ? accent : `${accent}22`;
  roundRect(ctx, 72, H - 88, ctaW, 44, 22);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = isLast ? "#ffffff" : accent;
  ctx.font = `900 20px ${fontFamily}`;
  ctx.fillText(ctaText, 72 + ctaW / 2, H - 59);

  return canvas.toDataURL("image/png");
}
