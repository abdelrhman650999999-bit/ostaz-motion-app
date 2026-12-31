/**
 * Live Animated Maps & Data Charts Engine (v16.0 / v136)
 * Renders progressive animated educational visualizations inside Voice Whiteboard scenes:
 *  - live_egypt_map: Interactive Egypt Map with flowing Nile, Delta, Suez Canal & glowing city pins
 *  - live_bar_chart: Growing 3D-shaded gradient bar chart auto-parsed from scene keywords
 *  - live_donut_chart: Sweeping proportional ring chart with animated readout
 *  - live_timeline: Progressive glowing historical milestone timeline
 */

export interface AnimatedVisualPalette {
  ink: string;
  sub: string;
  accent: string;
  blue: string;
  green: string;
  red: string;
  isDark: boolean;
}

export const LIVE_VISUAL_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "live_egypt_map", label: "🗺️ خريطة مصر التفاعلية الحية" },
  { id: "live_bar_chart", label: "📊 أعمدة بيانية حية بالأرقام" },
  { id: "live_donut_chart", label: "🍩 دائرة نسبية متحركة" },
  { id: "live_timeline", label: "⏳ خط زمني تاريخي متحرك" },
];

export function isLiveVisualType(sketchType: string): boolean {
  return sketchType.startsWith("live_");
}

function parseArabicNumber(str: string): number | null {
  const norm = String(str || "")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/,/g, "");
  const m = norm.match(/\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}

export function drawLiveAnimatedVisual(params: {
  ctx: CanvasRenderingContext2D;
  sketchType: string;
  boxX: number;
  boxY: number;
  boxSize: number;
  progress: number; // 0..1
  timeSec: number;
  keywords: string[];
  arrowFlow?: string[];
  palette: AnimatedVisualPalette;
}): { x: number; y: number; color: string } | null {
  const { ctx, sketchType, boxX, boxY, boxSize, progress, timeSec, keywords, arrowFlow, palette } = params;
  const p = Math.max(0, Math.min(1, progress));
  const ease = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  const pad = 22;
  const x0 = boxX + pad;
  const y0 = boxY + pad;
  const w = boxSize - pad * 2;
  const h = boxSize - pad * 2;

  ctx.save();

  if (sketchType === "live_egypt_map") {
    // 1. Subtle sea & desert backdrop inside the map box
    ctx.fillStyle = palette.isDark ? "rgba(56, 189, 248, 0.10)" : "#E0F2FE";
    ctx.beginPath();
    ctx.roundRect(x0, y0, w, h, 18);
    ctx.fill();

    // 2. Egypt mainland silhouette + Sinai
    const borderPts: Array<[number, number]> = [
      [0.14, 0.22],
      [0.54, 0.21],
      [0.72, 0.25],
      [0.78, 0.24],
      [0.84, 0.34],
      [0.79, 0.50],
      [0.74, 0.44],
      [0.70, 0.52],
      [0.84, 0.78],
      [0.82, 0.88],
      [0.18, 0.88],
      [0.14, 0.22],
    ];
    const mapP = ease(p / 0.45);
    ctx.fillStyle = palette.isDark ? "rgba(251, 191, 36, 0.18)" : "#FEF3C7";
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    const totalPts = Math.max(2, Math.ceil(borderPts.length * mapP));
    for (let i = 0; i < totalPts; i++) {
      const px = x0 + borderPts[i][0] * w;
      const py = y0 + borderPts[i][1] * h;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    if (mapP >= 0.98) {
      ctx.closePath();
      ctx.fill();
    }
    ctx.stroke();

    // 3. Flowing Nile River + Green Delta (0.35 -> 0.75)
    const nileP = ease((p - 0.3) / 0.42);
    if (nileP > 0) {
      const nilePts: Array<[number, number]> = [
        [0.60, 0.88],
        [0.57, 0.72],
        [0.52, 0.58],
        [0.58, 0.45],
        [0.55, 0.33],
      ];
      ctx.strokeStyle = "#0284C7";
      ctx.lineWidth = 6.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      const nCount = Math.max(2, Math.ceil(nilePts.length * nileP));
      for (let i = 0; i < nCount; i++) {
        const px = x0 + nilePts[i][0] * w;
        const py = y0 + nilePts[i][1] * h;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Delta Fan
      if (nileP > 0.75) {
        ctx.fillStyle = palette.isDark ? "rgba(52, 211, 153, 0.45)" : "rgba(16, 185, 129, 0.36)";
        ctx.beginPath();
        ctx.moveTo(x0 + 0.55 * w, y0 + 0.34 * h);
        ctx.lineTo(x0 + 0.44 * w, y0 + 0.22 * h);
        ctx.lineTo(x0 + 0.65 * w, y0 + 0.22 * h);
        ctx.closePath();
        ctx.fill();
      }

      // Glowing Suez Canal
      if (nileP > 0.55) {
        ctx.strokeStyle = "#06B6D4";
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(x0 + 0.70 * w, y0 + 0.25 * h);
        ctx.lineTo(x0 + 0.71 * w, y0 + 0.40 * h);
        ctx.stroke();
      }
    }

    // 4. Sea Labels
    ctx.fillStyle = palette.blue;
    ctx.font = "800 13px Cairo, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("البحر المتوسط", x0 + 0.48 * w, y0 + 0.12 * h);
    ctx.fillText("البحر الأحمر", x0 + 0.87 * w, y0 + 0.62 * h);

    // 5. Pulsing Glowing City Pins (0.55 -> 1.0)
    const cities = [
      { name: "الإسكندرية", x: 0.44, y: 0.24 },
      { name: "القاهرة", x: 0.56, y: 0.35 },
      { name: "قناة السويس", x: 0.71, y: 0.32 },
      { name: "الأقصر", x: 0.58, y: 0.64 },
      { name: "أسوان", x: 0.60, y: 0.81 },
    ];
    cities.forEach((city, idx) => {
      const cp = ease((p - (0.52 + idx * 0.08)) / 0.14);
      if (cp <= 0) return;
      const cx = x0 + city.x * w;
      const cy = y0 + city.y * h;
      const pulse = 1 + Math.sin(timeSec * 5 + idx) * 0.22;

      ctx.fillStyle = "rgba(239, 68, 68, 0.25)";
      ctx.beginPath();
      ctx.arc(cx, cy, 11 * cp * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.red;
      ctx.beginPath();
      ctx.arc(cx, cy, 5 * cp, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.ink;
      ctx.font = "800 13px Cairo, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(city.name, cx - 10, cy + 4);
    });

    ctx.restore();
    return p < 0.95 ? { x: x0 + 0.55 * w, y: y0 + (0.85 - p * 0.55) * h, color: palette.blue } : null;
  }

  if (sketchType === "live_bar_chart") {
    const items = (keywords.length ? keywords : ["محور 1", "محور 2", "محور 3", "محور 4"]).slice(0, 4);
    const nums = items.map((k, i) => parseArabicNumber(k) ?? (i + 1) * 24);
    const maxV = Math.max(1, ...nums);
    const colors = [palette.accent, palette.blue, palette.green, palette.red];

    // Grid lines
    ctx.strokeStyle = palette.isDark ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.10)";
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 4; g++) {
      const gy = y0 + 28 + (g / 3) * (h - 90);
      ctx.beginPath();
      ctx.moveTo(x0 + 10, gy);
      ctx.lineTo(x0 + w - 10, gy);
      ctx.stroke();
    }

    const baseLineY = y0 + h - 56;
    const maxBarH = h - 106;
    const gap = 18;
    const barW = (w - 32 - gap * (items.length - 1)) / items.length;
    let tip: { x: number; y: number; color: string } | null = null;

    items.forEach((label, i) => {
      const bp = ease((p - i * 0.14) / 0.42);
      if (bp <= 0) return;
      const bx = x0 + 16 + (items.length - 1 - i) * (barW + gap);
      const targetH = Math.max(24, (nums[i] / maxV) * maxBarH) * bp;
      const by = baseLineY - targetH;
      const col = colors[i % colors.length];

      const grad = ctx.createLinearGradient(bx, by, bx, baseLineY);
      grad.addColorStop(0, col);
      grad.addColorStop(1, palette.isDark ? "rgba(15,23,42,0.4)" : `${col}99`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(bx, by, barW, targetH, [12, 12, 4, 4]);
      ctx.fill();

      // Animated value above bar
      ctx.fillStyle = palette.ink;
      ctx.font = "900 16px Cairo, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(Math.round(nums[i] * bp)), bx + barW / 2, by - 10);

      // Short Arabic label below bar
      ctx.fillStyle = palette.sub;
      ctx.font = "700 12px Cairo, sans-serif";
      const shortLbl = label.split(/\s+/).slice(0, 2).join(" ");
      ctx.fillText(shortLbl, bx + barW / 2, baseLineY + 22, barW + 8);

      if (bp < 0.98) tip = { x: bx + barW / 2, y: by, color: col };
    });

    // Base axis
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0 + 8, baseLineY);
    ctx.lineTo(x0 + w - 8, baseLineY);
    ctx.stroke();

    ctx.restore();
    return tip;
  }

  if (sketchType === "live_donut_chart") {
    const items = (keywords.length ? keywords : ["نسبة أولى", "نسبة ثانية", "نسبة ثالثة"]).slice(0, 4);
    const nums = items.map((k, i) => parseArabicNumber(k) ?? (4 - i) * 20);
    const total = Math.max(1, nums.reduce((a, b) => a + b, 0));
    const colors = [palette.accent, palette.blue, palette.green, palette.red];

    const cx = x0 + w * 0.5;
    const cy = y0 + h * 0.43;
    const outerR = Math.min(w, h) * 0.33;
    const sweepTotal = Math.PI * 2 * ease(p / 0.85);

    let accAngle = -Math.PI / 2;
    items.forEach((_, i) => {
      const segAngle = (nums[i] / total) * Math.PI * 2;
      const drawn = Math.max(0, Math.min(segAngle, sweepTotal - (accAngle + Math.PI / 2)));
      if (drawn > 0) {
        ctx.strokeStyle = colors[i % colors.length];
        ctx.lineWidth = 28;
        ctx.lineCap = "butt";
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, accAngle, accAngle + drawn);
        ctx.stroke();
      }
      accAngle += segAngle;
    });

    // Center readout
    const topPct = Math.round((nums[0] / total) * 100 * ease(p));
    ctx.fillStyle = palette.ink;
    ctx.font = "900 34px Cairo, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${topPct}%`, cx, cy - 4);
    ctx.fillStyle = palette.sub;
    ctx.font = "700 13px Cairo, sans-serif";
    ctx.fillText("توزيع النسب", cx, cy + 24);

    // Compact legend pills at bottom
    const ly = y0 + h - 42;
    const legW = w / Math.max(1, items.length);
    items.forEach((lbl, i) => {
      const lx = x0 + w - (i + 0.5) * legW;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(lx, ly, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.ink;
      ctx.font = "700 11px Cairo, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(lbl.split(/\s+/).slice(0, 2).join(" "), lx, ly + 18, legW - 6);
    });

    const penA = -Math.PI / 2 + sweepTotal;
    ctx.restore();
    return p < 0.85
      ? { x: cx + Math.cos(penA) * outerR, y: cy + Math.sin(penA) * outerR, color: palette.accent }
      : null;
  }

  // Default: live_timeline (Progressive Historical Milestone Track)
  const nodes = (arrowFlow && arrowFlow.length >= 2 ? arrowFlow : keywords.length ? keywords : ["البداية", "التطور", "الذروة", "النتيجة"]).slice(0, 4);
  const trackY = y0 + h * 0.5;
  const startX = x0 + w - 26;
  const endX = x0 + 26;
  const lineP = ease(p / 0.78);
  const curX = startX - (startX - endX) * lineP;

  ctx.strokeStyle = palette.isDark ? "rgba(255,255,255,0.16)" : "rgba(15,23,42,0.12)";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(startX, trackY);
  ctx.lineTo(endX, trackY);
  ctx.stroke();

  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(startX, trackY);
  ctx.lineTo(curX, trackY);
  ctx.stroke();

  const colors = [palette.accent, palette.blue, palette.green, palette.red];
  nodes.forEach((txt, i) => {
    const frac = nodes.length === 1 ? 0.5 : i / (nodes.length - 1);
    const nx = startX - (startX - endX) * frac;
    const np = ease((lineP - frac * 0.82) / 0.18);
    if (np <= 0) return;

    const col = colors[i % colors.length];
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(nx, trackY, 13 * np, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 13px Cairo, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), nx, trackY);

    const above = i % 2 === 0;
    const cardY = above ? trackY - 76 : trackY + 26;
    ctx.fillStyle = palette.isDark ? "rgba(255,255,255,0.08)" : "#FFFFFF";
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(nx - 66, cardY, 132, 46, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.ink;
    ctx.font = "800 13px Cairo, sans-serif";
    ctx.fillText(txt.slice(0, 18), nx, cardY + 23, 120);
  });

  ctx.restore();
  return lineP < 0.96 ? { x: curX, y: trackY, color: palette.accent } : null;
}
