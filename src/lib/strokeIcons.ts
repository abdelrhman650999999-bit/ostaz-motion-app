export interface StrokePoint {
  x: number;
  y: number;
}

export type StrokePath = StrokePoint[];

const ICON_STROKES: Record<string, StrokePath[]> = {
  globe: [
    // Circle approx (16 pts)
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      return { x: 50 + Math.cos(a) * 36, y: 50 + Math.sin(a) * 36 };
    }),
    // Equator
    [{ x: 14, y: 50 }, { x: 86, y: 50 }],
    // Meridian curve 1
    [{ x: 50, y: 14 }, { x: 35, y: 32 }, { x: 35, y: 68 }, { x: 50, y: 86 }],
    // Meridian curve 2
    [{ x: 50, y: 14 }, { x: 65, y: 32 }, { x: 65, y: 68 }, { x: 50, y: 86 }],
    // Tropics
    [{ x: 22, y: 32 }, { x: 78, y: 32 }],
    [{ x: 22, y: 68 }, { x: 78, y: 68 }],
  ],
  bulb: [
    // Bulb dome
    [
      { x: 36, y: 62 },
      { x: 26, y: 46 },
      { x: 28, y: 28 },
      { x: 40, y: 16 },
      { x: 60, y: 16 },
      { x: 72, y: 28 },
      { x: 74, y: 46 },
      { x: 64, y: 62 },
    ],
    // Base lines
    [{ x: 38, y: 68 }, { x: 62, y: 68 }],
    [{ x: 40, y: 76 }, { x: 60, y: 76 }],
    [{ x: 44, y: 84 }, { x: 56, y: 84 }],
    // Rays
    [{ x: 50, y: 4 }, { x: 50, y: 10 }],
    [{ x: 14, y: 36 }, { x: 20, y: 38 }],
    [{ x: 86, y: 36 }, { x: 80, y: 38 }],
  ],
  crown: [
    [
      { x: 14, y: 74 },
      { x: 14, y: 34 },
      { x: 34, y: 52 },
      { x: 50, y: 22 },
      { x: 66, y: 52 },
      { x: 86, y: 34 },
      { x: 86, y: 74 },
      { x: 14, y: 74 },
    ],
    [{ x: 18, y: 82 }, { x: 82, y: 82 }],
  ],
  target: [
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      return { x: 50 + Math.cos(a) * 36, y: 50 + Math.sin(a) * 36 };
    }),
    Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return { x: 50 + Math.cos(a) * 22, y: 50 + Math.sin(a) * 22 };
    }),
    Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return { x: 50 + Math.cos(a) * 8, y: 50 + Math.sin(a) * 8 };
    }),
    [{ x: 82, y: 18 }, { x: 52, y: 48 }],
  ],
  book: [
    [{ x: 14, y: 24 }, { x: 48, y: 30 }, { x: 48, y: 78 }, { x: 14, y: 72 }, { x: 14, y: 24 }],
    [{ x: 86, y: 24 }, { x: 52, y: 30 }, { x: 52, y: 78 }, { x: 86, y: 72 }, { x: 86, y: 24 }],
    [{ x: 22, y: 42 }, { x: 40, y: 45 }],
    [{ x: 22, y: 54 }, { x: 40, y: 57 }],
    [{ x: 60, y: 45 }, { x: 78, y: 42 }],
    [{ x: 60, y: 57 }, { x: 78, y: 54 }],
  ],
  scale: [
    [{ x: 50, y: 16 }, { x: 50, y: 82 }],
    [{ x: 30, y: 82 }, { x: 70, y: 82 }],
    [{ x: 18, y: 30 }, { x: 82, y: 30 }],
    [{ x: 22, y: 30 }, { x: 12, y: 56 }, { x: 32, y: 56 }, { x: 22, y: 30 }],
    [{ x: 78, y: 30 }, { x: 68, y: 56 }, { x: 88, y: 56 }, { x: 78, y: 30 }],
  ],
  clock: [
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      return { x: 50 + Math.cos(a) * 36, y: 50 + Math.sin(a) * 36 };
    }),
    [{ x: 50, y: 50 }, { x: 50, y: 26 }],
    [{ x: 50, y: 50 }, { x: 68, y: 58 }],
  ],
  chart: [
    [{ x: 16, y: 18 }, { x: 16, y: 82 }, { x: 86, y: 82 }],
    [{ x: 26, y: 82 }, { x: 26, y: 56 }, { x: 38, y: 56 }, { x: 38, y: 82 }],
    [{ x: 46, y: 82 }, { x: 46, y: 42 }, { x: 58, y: 42 }, { x: 58, y: 82 }],
    [{ x: 66, y: 82 }, { x: 66, y: 26 }, { x: 78, y: 26 }, { x: 78, y: 82 }],
  ],
  star: [
    [
      { x: 50, y: 12 },
      { x: 61, y: 38 },
      { x: 88, y: 40 },
      { x: 67, y: 58 },
      { x: 74, y: 84 },
      { x: 50, y: 70 },
      { x: 26, y: 84 },
      { x: 33, y: 58 },
      { x: 12, y: 40 },
      { x: 39, y: 38 },
      { x: 50, y: 12 },
    ],
  ],
  pyramid: [
    [{ x: 50, y: 18 }, { x: 14, y: 78 }, { x: 86, y: 78 }, { x: 50, y: 18 }],
    [{ x: 50, y: 18 }, { x: 64, y: 78 }],
    [{ x: 32, y: 48 }, { x: 72, y: 48 }],
    [{ x: 23, y: 63 }, { x: 79, y: 63 }],
  ],
  atom: [
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      return { x: 50 + Math.cos(a) * 36, y: 50 + Math.sin(a) * 14 };
    }),
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      const rx = Math.cos(a) * 36;
      const ry = Math.sin(a) * 14;
      const ang = Math.PI / 3;
      return {
        x: 50 + rx * Math.cos(ang) - ry * Math.sin(ang),
        y: 50 + rx * Math.sin(ang) + ry * Math.cos(ang),
      };
    }),
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      const rx = Math.cos(a) * 36;
      const ry = Math.sin(a) * 14;
      const ang = -Math.PI / 3;
      return {
        x: 50 + rx * Math.cos(ang) - ry * Math.sin(ang),
        y: 50 + rx * Math.sin(ang) + ry * Math.cos(ang),
      };
    }),
  ],
};

export function pickIconForLayout(layout: string, subject = ""): string {
  const s = subject.toLowerCase();
  if (layout === "cover") {
    if (s.includes("دراسات") || s.includes("جغراف") || s.includes("تاريخ")) return "globe";
    if (s.includes("علوم") || s.includes("فيزياء") || s.includes("كيمياء")) return "atom";
    return "crown";
  }
  if (layout === "compare") return "scale";
  if (layout === "timeline") return "clock";
  if (layout === "rule") return "star";
  if (layout === "stats") return "chart";
  if (layout === "quiz") return "target";
  return "bulb";
}

export function drawProgressiveStrokeIcon(
  ctx: CanvasRenderingContext2D,
  iconKey: string,
  x: number,
  y: number,
  size: number,
  progress: number,
  strokeColor: string,
  lineWidth = 4
): { tipX: number; tipY: number } | null {
  const paths = ICON_STROKES[iconKey] || ICON_STROKES.bulb;
  const clamped = Math.max(0, Math.min(1, progress));
  if (clamped <= 0) return null;

  const scale = size / 100;
  let totalSegments = 0;
  for (const p of paths) totalSegments += Math.max(0, p.length - 1);
  if (totalSegments === 0) return null;

  const targetSeg = clamped * totalSegments;
  let drawn = 0;
  let tipX = x + 50 * scale;
  let tipY = y + 50 * scale;

  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const path of paths) {
    if (drawn >= targetSeg) break;
    ctx.beginPath();
    for (let i = 0; i < path.length - 1; i++) {
      const p0 = path[i];
      const p1 = path[i + 1];
      const x0 = x + p0.x * scale;
      const y0 = y + p0.y * scale;
      const x1 = x + p1.x * scale;
      const y1 = y + p1.y * scale;
      if (i === 0) ctx.moveTo(x0, y0);

      if (drawn + 1 <= targetSeg) {
        ctx.lineTo(x1, y1);
        tipX = x1;
        tipY = y1;
        drawn += 1;
      } else {
        const frac = Math.max(0, targetSeg - drawn);
        const mx = x0 + (x1 - x0) * frac;
        const my = y0 + (y1 - y0) * frac;
        ctx.lineTo(mx, my);
        tipX = mx;
        tipY = my;
        drawn = targetSeg;
        break;
      }
    }
    ctx.stroke();
  }

  ctx.restore();
  return { tipX, tipY };
}
