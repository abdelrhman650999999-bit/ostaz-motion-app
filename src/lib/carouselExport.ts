import { CanvasSlide } from "@/components/WhiteboardCanvas";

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
}): Promise<string> {
  const { slide, index, total, subject, surface, brandName } = params;
  const W = 1080;
  const H = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const isChalk = surface === "chalkboard";
  const isWhite = surface === "whiteboard";

  const bg1 = isWhite ? "#ffffff" : isChalk ? "#143d29" : "#0f172a";
  const bg2 = isWhite ? "#f1f5f9" : isChalk ? "#081f14" : "#020617";
  const ink = isWhite ? "#0f172a" : "#ffffff";
  const sub = isWhite ? "#475569" : isChalk ? "#a7f3d0" : "#fbbf24";
  const accent = isWhite ? "#ea580c" : "#f59e0b";
  const cardBg = isWhite ? "#e2e8f0" : "rgba(255,255,255,0.08)";

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, bg1);
  grad.addColorStop(1, bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Outer frame
  ctx.strokeStyle = `${accent}66`;
  ctx.lineWidth = 4;
  roundRect(ctx, 28, 28, W - 56, H - 56, 36);
  ctx.stroke();

  ctx.direction = "rtl";

  // Top bar
  ctx.font = "800 28px Cairo, sans-serif";
  ctx.fillStyle = sub;
  ctx.textAlign = "right";
  ctx.fillText(subject || brandName, W - 72, 92);

  ctx.fillStyle = accent;
  roundRect(ctx, 72, 56, 118, 48, 16);
  ctx.fill();
  ctx.fillStyle = "#0b1120";
  ctx.textAlign = "center";
  ctx.font = "900 26px Cairo, sans-serif";
  ctx.fillText(`${index + 1} / ${total}`, 131, 90);

  const c = slide.content || {};
  const padX = 76;
  const maxW = W - padX * 2;

  if (slide.layout === "cover") {
    ctx.textAlign = "center";
    ctx.fillStyle = ink;
    ctx.font = "900 66px Cairo, sans-serif";
    const lines = wrapLines(ctx, slide.title || "", maxW);
    const baseY = 430 - ((lines.length - 1) * 84) / 2;
    lines.forEach((ln, i) => ctx.fillText(ln, W / 2, baseY + i * 86));

    ctx.fillStyle = accent;
    roundRect(ctx, W / 2 - 140, baseY + lines.length * 86 - 20, 280, 10, 5);
    ctx.fill();

    if (slide.subtitle) {
      ctx.fillStyle = sub;
      ctx.font = "700 36px Cairo, sans-serif";
      const subLines = wrapLines(ctx, slide.subtitle, maxW);
      subLines.slice(0, 3).forEach((ln, i) => {
        ctx.fillText(ln, W / 2, baseY + lines.length * 86 + 52 + i * 50);
      });
    }

    ctx.fillStyle = accent;
    ctx.font = "800 28px Cairo, sans-serif";
    ctx.fillText("اسحب الشاشة لليمين ←", W / 2, H - 150);
  } else {
    ctx.textAlign = "right";
    ctx.fillStyle = accent;
    ctx.font = "900 48px Cairo, sans-serif";
    ctx.fillText(slide.title || "", W - padX, 184, maxW);

    if (slide.subtitle) {
      ctx.fillStyle = sub;
      ctx.font = "700 28px Cairo, sans-serif";
      ctx.fillText(slide.subtitle, W - padX, 236, maxW);
    }

    let y = 290;

    if (slide.layout === "bullets") {
      const bullets = Array.isArray(c.bullets) ? (c.bullets as string[]) : [];
      bullets.slice(0, 5).forEach((b) => {
        ctx.fillStyle = cardBg;
        roundRect(ctx, padX, y, maxW, 106, 22);
        ctx.fill();
        ctx.fillStyle = ink;
        ctx.font = "700 30px Cairo, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(`•  ${b}`, W - padX - 28, y + 64, maxW - 56);
        y += 122;
      });
    } else if (slide.layout === "compare") {
      const rightTitle = String(c.rightTitle || "أولاً");
      const leftTitle = String(c.leftTitle || "ثانياً");
      const rightItems = Array.isArray(c.rightItems) ? (c.rightItems as string[]) : [];
      const leftItems = Array.isArray(c.leftItems) ? (c.leftItems as string[]) : [];
      const colW = (maxW - 24) / 2;

      [
        { x: W - padX - colW, title: rightTitle, items: rightItems, col: accent },
        { x: padX, title: leftTitle, items: leftItems, col: "#38bdf8" },
      ].forEach((box) => {
        ctx.fillStyle = cardBg;
        roundRect(ctx, box.x, y, colW, 560, 24);
        ctx.fill();
        ctx.strokeStyle = box.col;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.fillStyle = box.col;
        ctx.font = "900 34px Cairo, sans-serif";
        ctx.fillText(box.title, box.x + colW / 2, y + 58, colW - 24);

        ctx.textAlign = "right";
        ctx.fillStyle = ink;
        ctx.font = "700 26px Cairo, sans-serif";
        box.items.slice(0, 5).forEach((it, i) => {
          ctx.fillText(`• ${it}`, box.x + colW - 24, y + 128 + i * 78, colW - 44);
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
        ctx.font = "900 30px Cairo, sans-serif";
        ctx.fillText(`${i + 1})`, W - padX - 24, y + 64);
        ctx.fillStyle = ink;
        ctx.font = "700 28px Cairo, sans-serif";
        ctx.fillText(st, W - padX - 80, y + 64, maxW - 108);
        y += 120;
      });
    } else if (slide.layout === "rule") {
      ctx.fillStyle = cardBg;
      roundRect(ctx, padX, y + 40, maxW, 420, 30);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = accent;
      ctx.font = "900 46px Cairo, sans-serif";
      const mainLines = wrapLines(ctx, String(c.ruleMain || slide.title), maxW - 80);
      mainLines.slice(0, 3).forEach((ln, i) => {
        ctx.fillText(ln, W / 2, y + 170 + i * 64);
      });
      if (typeof c.ruleSub === "string" && c.ruleSub) {
        ctx.fillStyle = ink;
        ctx.font = "700 30px Cairo, sans-serif";
        ctx.fillText(c.ruleSub, W / 2, y + 365, maxW - 80);
      }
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
        ctx.font = "900 54px Cairo, sans-serif";
        ctx.fillText(st.value, W / 2, y + 78);
        ctx.fillStyle = ink;
        ctx.font = "700 30px Cairo, sans-serif";
        ctx.fillText(st.label, W / 2, y + 132, maxW - 48);
        y += 186;
      });
    } else if (slide.layout === "quiz") {
      ctx.textAlign = "right";
      ctx.fillStyle = ink;
      ctx.font = "900 34px Cairo, sans-serif";
      ctx.fillText(String(c.quizQ || ""), W - padX, y + 42, maxW);
      y += 96;
      const opts = Array.isArray(c.quizOpts) ? (c.quizOpts as string[]) : [];
      opts.slice(0, 3).forEach((opt, i) => {
        ctx.fillStyle = cardBg;
        roundRect(ctx, padX, y, maxW, 110, 22);
        ctx.fill();
        ctx.fillStyle = ink;
        ctx.font = "700 30px Cairo, sans-serif";
        ctx.fillText(`${i + 1})  ${opt}`, W - padX - 28, y + 66, maxW - 56);
        y += 130;
      });
    }

    // Optional attached diagram at bottom-left if space allows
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

  // Footer Brand
  ctx.textAlign = "center";
  ctx.fillStyle = sub;
  ctx.font = "800 24px Cairo, sans-serif";
  ctx.fillText(brandName || "أستاذ موشن PRO", W / 2, H - 62);

  return canvas.toDataURL("image/png");
}
