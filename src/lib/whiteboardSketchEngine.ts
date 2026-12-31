import { AvatarStyle, drawTeacherAvatar } from "./teacherAvatarEngine";
import { drawLiveAnimatedVisual, isLiveVisualType, LIVE_VISUAL_OPTIONS } from "./animatedVisualsEngine";

/**
 * Real-Time Progressive Hand-Drawing Whiteboard Animation Engine (v127 / v10.0)
 * 1280x720 HD, 16 custom stroke-by-stroke educational sketches, illustrated marker hand tracking,
 * 3 board surfaces (Whiteboard, Dot-Grid Notebook, Chalkboard), zero lag on Realme 10.
 */

export interface VoiceWhiteboardScene {
  startSec: number;
  endSec: number;
  headline: string;
  keywords: string[];
  highlightWord?: string;
  arrowFlow?: string[];
  sketchType: string;
  subtitle?: string;
  customImageUrl?: string;
}

export type WhiteboardSurface = "whiteboard" | "notebook" | "chalkboard";

export const SKETCH_OPTIONS: Array<{ id: string; label: string }> = [
  ...LIVE_VISUAL_OPTIONS,
  { id: "egypt_pyramids", label: "الأهرامات والتاريخ" },
  { id: "nile_river", label: "نهر النيل والزراعة" },
  { id: "suez_canal", label: "قناة السويس والسفن" },
  { id: "world_globe", label: "الكرة الأرضية والجغرافيا" },
  { id: "population_chart", label: "رسم بياني للسكان" },
  { id: "factory_economy", label: "الصناعة والاقتصاد" },
  { id: "plant_cell", label: "الخلية والأحياء" },
  { id: "atom_science", label: "الذرة والعلوم" },
  { id: "lightbulb_idea", label: "فكرة ومصباح" },
  { id: "scale_compare", label: "ميزان المقارنة" },
  { id: "timeline_arrow", label: "خط زمني وتاريخ" },
  { id: "trophy_exam", label: "التفوق والامتحان" },
  { id: "brain_mindmap", label: "خريطة ذهنية" },
  { id: "heart_biology", label: "القلب والجسم" },
  { id: "mountain_climate", label: "الجبال والمناخ" },
  { id: "compass_geo", label: "البوصلة والاتجاهات" },
  { id: "egypt_map", label: "خريطة مصر والبحرين" },
  { id: "ancient_temple", label: "معبد وتاريخ فرعوني" },
  { id: "solar_system", label: "المجموعة الشمسية" },
  { id: "dna_helix", label: "الحمض النووي والوراثة" },
  { id: "water_cycle", label: "دورة المياه والأمطار" },
  { id: "wheat_agriculture", label: "الزراعة والمحاصيل" },
  { id: "democracy_flag", label: "التحرر الوطني والعلم" },
  { id: "book_knowledge", label: "مفتاح الفهم والمذاكرة" },
];

type StrokePath = {
  points: Array<[number, number]>;
  color?: "ink" | "accent" | "blue" | "green" | "red";
  width?: number;
};

function circlePts(cx: number, cy: number, r: number, steps = 28): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function ellipsePts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotRad = 0,
  steps = 30
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const cos = Math.cos(rotRad);
  const sin = Math.sin(rotRad);
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    pts.push([cx + x * cos - y * sin, cy + x * sin + y * cos]);
  }
  return pts;
}

/**
 * Returns normalized (0..100 x 0..100) vector strokes for each of the 16 educational sketches.
 */
function getSketchStrokes(sketchType: string): StrokePath[] {
  switch (sketchType) {
    case "egypt_pyramids":
      return [
        { points: [[8, 82], [92, 82]], color: "ink", width: 4 },
        { points: [[14, 82], [44, 24], [74, 82]], color: "accent", width: 5 },
        { points: [[44, 24], [56, 82]], color: "accent", width: 3 },
        { points: [[54, 82], [75, 42], [92, 82]], color: "ink", width: 4 },
        { points: circlePts(80, 20, 9, 20), color: "red", width: 4 },
        { points: [[80, 6], [80, 10]], color: "red", width: 3 },
        { points: [[92, 20], [96, 20]], color: "red", width: 3 },
        { points: [[66, 20], [70, 20]], color: "red", width: 3 },
      ];
    case "nile_river":
      return [
        { points: [[46, 12], [50, 32], [40, 56], [56, 88]], color: "blue", width: 6 },
        { points: [[56, 12], [60, 32], [52, 56], [70, 88]], color: "blue", width: 6 },
        { points: [[46, 12], [30, 22], [20, 18]], color: "blue", width: 4 },
        { points: [[56, 12], [72, 22], [82, 18]], color: "blue", width: 4 },
        { points: [[14, 65], [22, 46], [30, 65], [14, 65]], color: "green", width: 4 },
        { points: [[22, 65], [22, 78]], color: "ink", width: 4 },
        { points: [[72, 64], [80, 44], [88, 64], [72, 64]], color: "green", width: 4 },
        { points: [[80, 64], [80, 78]], color: "ink", width: 4 },
      ];
    case "suez_canal":
      return [
        { points: [[10, 76], [28, 70], [46, 76], [64, 70], [88, 76]], color: "blue", width: 5 },
        { points: [[16, 86], [34, 80], [52, 86], [70, 80], [88, 86]], color: "blue", width: 4 },
        { points: [[20, 66], [82, 66], [74, 76], [28, 76], [20, 66]], color: "ink", width: 5 },
        { points: [[30, 66], [30, 50], [48, 50], [48, 66]], color: "accent", width: 4 },
        { points: [[50, 66], [50, 54], [66, 54], [66, 66]], color: "red", width: 4 },
        { points: [[68, 66], [68, 42], [76, 42], [76, 66]], color: "ink", width: 4 },
        { points: [[72, 42], [72, 26], [86, 30], [72, 35]], color: "red", width: 4 },
      ];
    case "world_globe":
      return [
        { points: circlePts(50, 46, 32, 32), color: "blue", width: 5 },
        { points: ellipsePts(50, 46, 15, 32, 0, 26), color: "blue", width: 3 },
        { points: [[18, 46], [82, 46]], color: "blue", width: 3 },
        { points: [[24, 30], [76, 30]], color: "blue", width: 2.5 },
        { points: [[24, 62], [76, 62]], color: "blue", width: 2.5 },
        { points: [[36, 36], [48, 32], [58, 42], [52, 56], [40, 52], [36, 36]], color: "green", width: 4 },
        { points: [[50, 78], [50, 90]], color: "ink", width: 5 },
        { points: [[32, 90], [68, 90]], color: "ink", width: 5 },
      ];
    case "population_chart":
      return [
        { points: [[16, 18], [16, 84], [88, 84]], color: "ink", width: 5 },
        { points: [[24, 84], [24, 62], [36, 62], [36, 84]], color: "blue", width: 4 },
        { points: [[44, 84], [44, 46], [56, 46], [56, 84]], color: "green", width: 4 },
        { points: [[64, 84], [64, 28], [76, 28], [76, 84]], color: "accent", width: 4 },
        { points: [[26, 52], [48, 36], [74, 18]], color: "red", width: 4.5 },
        { points: [[64, 18], [74, 18], [72, 28]], color: "red", width: 4.5 },
      ];
    case "factory_economy":
      return [
        { points: [[14, 84], [14, 48], [36, 58], [36, 48], [58, 58], [58, 48], [84, 48], [84, 84], [14, 84]], color: "ink", width: 4.5 },
        { points: [[68, 48], [68, 22], [78, 22], [78, 48]], color: "ink", width: 4 },
        { points: circlePts(73, 14, 5, 16), color: "accent", width: 3 },
        { points: circlePts(82, 10, 4, 16), color: "accent", width: 3 },
        { points: [[24, 68], [34, 68], [34, 78], [24, 78], [24, 68]], color: "blue", width: 3.5 },
        { points: [[44, 68], [54, 68], [54, 78], [44, 78], [44, 68]], color: "blue", width: 3.5 },
        { points: [[64, 68], [74, 68], [74, 78], [64, 78], [64, 68]], color: "green", width: 3.5 },
      ];
    case "plant_cell":
      return [
        { points: [[24, 18], [76, 18], [88, 50], [76, 82], [24, 82], [12, 50], [24, 18]], color: "green", width: 5 },
        { points: [[28, 24], [72, 24], [81, 50], [72, 76], [28, 76], [19, 50], [28, 24]], color: "green", width: 2.5 },
        { points: circlePts(36, 44, 11, 22), color: "red", width: 4 },
        { points: circlePts(36, 44, 4, 14), color: "red", width: 3 },
        { points: ellipsePts(60, 56, 14, 9, -0.2, 22), color: "blue", width: 4 },
        { points: ellipsePts(58, 34, 8, 4.5, 0.3, 18), color: "accent", width: 3.5 },
      ];
    case "atom_science":
      return [
        { points: ellipsePts(50, 50, 36, 14, -0.45, 28), color: "blue", width: 3.8 },
        { points: ellipsePts(50, 50, 36, 14, 0.45, 28), color: "green", width: 3.8 },
        { points: ellipsePts(50, 50, 36, 14, Math.PI / 2, 28), color: "accent", width: 3.8 },
        { points: circlePts(50, 50, 9, 20), color: "red", width: 5 },
        { points: circlePts(78, 35, 4, 14), color: "blue", width: 4 },
        { points: circlePts(22, 65, 4, 14), color: "green", width: 4 },
      ];
    case "scale_compare":
      return [
        { points: [[50, 18], [50, 84]], color: "ink", width: 5 },
        { points: [[30, 84], [70, 84]], color: "ink", width: 5 },
        { points: [[18, 32], [82, 32]], color: "accent", width: 5 },
        { points: [[22, 32], [14, 58], [32, 58], [22, 32]], color: "blue", width: 3.8 },
        { points: [[78, 32], [68, 58], [86, 58], [78, 32]], color: "green", width: 3.8 },
        { points: circlePts(50, 22, 5, 16), color: "red", width: 4 },
      ];
    case "timeline_arrow":
      return [
        { points: [[12, 52], [86, 52]], color: "blue", width: 5.5 },
        { points: [[76, 42], [88, 52], [76, 62]], color: "blue", width: 5.5 },
        { points: circlePts(24, 52, 7, 18), color: "accent", width: 4.5 },
        { points: circlePts(50, 52, 7, 18), color: "green", width: 4.5 },
        { points: circlePts(70, 52, 7, 18), color: "red", width: 4.5 },
        { points: [[24, 44], [24, 26]], color: "accent", width: 3.5 },
        { points: [[50, 60], [50, 78]], color: "green", width: 3.5 },
        { points: [[70, 44], [70, 26]], color: "red", width: 3.5 },
      ];
    case "trophy_exam":
      return [
        { points: [[28, 20], [72, 20], [66, 52], [50, 62], [34, 52], [28, 20]], color: "accent", width: 5 },
        { points: [[28, 26], [16, 28], [18, 44], [32, 46]], color: "accent", width: 4 },
        { points: [[72, 26], [84, 28], [82, 44], [68, 46]], color: "accent", width: 4 },
        { points: [[50, 62], [50, 78]], color: "ink", width: 5 },
        { points: [[32, 78], [68, 78], [72, 88], [28, 88], [32, 78]], color: "ink", width: 4.5 },
        { points: [[44, 38], [49, 44], [59, 31]], color: "green", width: 4.5 },
      ];
    case "brain_mindmap":
      return [
        { points: circlePts(50, 50, 14, 24), color: "accent", width: 5 },
        { points: [[36, 44], [20, 28]], color: "blue", width: 3.5 },
        { points: circlePts(16, 24, 8, 16), color: "blue", width: 3.8 },
        { points: [[64, 44], [80, 28]], color: "green", width: 3.5 },
        { points: circlePts(84, 24, 8, 16), color: "green", width: 3.8 },
        { points: [[36, 56], [20, 72]], color: "red", width: 3.5 },
        { points: circlePts(16, 76, 8, 16), color: "red", width: 3.8 },
        { points: [[64, 56], [80, 72]], color: "ink", width: 3.5 },
        { points: circlePts(84, 76, 8, 16), color: "ink", width: 3.8 },
      ];
    case "heart_biology":
      return [
        {
          points: [
            [50, 82], [22, 54], [18, 36], [28, 22], [42, 24], [50, 34],
            [58, 24], [72, 22], [82, 36], [78, 54], [50, 82],
          ],
          color: "red",
          width: 5.5,
        },
        { points: [[16, 52], [34, 52], [42, 38], [50, 64], [58, 46], [66, 52], [84, 52]], color: "blue", width: 4 },
      ];
    case "mountain_climate":
      return [
        { points: [[10, 82], [38, 28], [64, 82]], color: "ink", width: 5 },
        { points: [[46, 82], [68, 40], [90, 82]], color: "ink", width: 4.5 },
        { points: [[31, 41], [38, 28], [45, 41], [38, 38], [31, 41]], color: "blue", width: 3.5 },
        { points: circlePts(74, 22, 9, 20), color: "accent", width: 4 },
        { points: [[16, 28], [26, 22], [36, 28], [16, 28]], color: "blue", width: 3.5 },
      ];
    case "compass_geo":
      return [
        { points: circlePts(50, 50, 34, 32), color: "ink", width: 4.5 },
        { points: [[50, 16], [58, 50], [50, 84], [42, 50], [50, 16]], color: "red", width: 4 },
        { points: [[16, 50], [50, 42], [84, 50], [50, 58], [16, 50]], color: "blue", width: 4 },
        { points: circlePts(50, 50, 5, 16), color: "accent", width: 4 },
      ];
    case "lightbulb_idea":
    case "egypt_map":
      return [
        { points: [[20, 22], [78, 22], [86, 48], [80, 84], [24, 84], [20, 22]], color: "ink", width: 4.5 },
        { points: [[16, 14], [84, 14]], color: "blue", width: 4 },
        { points: [[88, 26], [94, 58], [88, 86]], color: "blue", width: 4 },
        { points: [[52, 22], [44, 34], [58, 34], [52, 22]], color: "green", width: 3.5 },
        { points: [[51, 34], [54, 54], [46, 70], [52, 84]], color: "blue", width: 5.5 },
        { points: circlePts(52, 34, 4, 14), color: "red", width: 4 },
      ];
    case "ancient_temple":
      return [
        { points: [[12, 84], [88, 84]], color: "ink", width: 5 },
        { points: [[18, 28], [82, 28], [76, 16], [24, 16], [18, 28]], color: "accent", width: 4.5 },
        { points: [[24, 28], [24, 84]], color: "ink", width: 5 },
        { points: [[40, 28], [40, 84]], color: "ink", width: 5 },
        { points: [[60, 28], [60, 84]], color: "ink", width: 5 },
        { points: [[76, 28], [76, 84]], color: "ink", width: 5 },
        { points: [[44, 84], [44, 56], [56, 56], [56, 84]], color: "accent", width: 4 },
      ];
    case "solar_system":
      return [
        { points: circlePts(50, 50, 12, 22), color: "accent", width: 5 },
        { points: ellipsePts(50, 50, 24, 12, -0.2, 26), color: "blue", width: 2.8 },
        { points: ellipsePts(50, 50, 38, 19, -0.2, 30), color: "green", width: 2.8 },
        { points: circlePts(72, 46, 4.5, 16), color: "blue", width: 4 },
        { points: circlePts(22, 62, 6, 16), color: "red", width: 4 },
        { points: ellipsePts(22, 62, 11, 3.5, 0.35, 18), color: "accent", width: 2.5 },
      ];
    case "dna_helix":
      return [
        { points: [[30, 14], [68, 30], [32, 50], [68, 70], [30, 86]], color: "blue", width: 4.5 },
        { points: [[70, 14], [32, 30], [68, 50], [32, 70], [70, 86]], color: "red", width: 4.5 },
        { points: [[38, 22], [62, 22]], color: "green", width: 3.5 },
        { points: [[38, 40], [62, 40]], color: "accent", width: 3.5 },
        { points: [[38, 60], [62, 60]], color: "green", width: 3.5 },
        { points: [[38, 78], [62, 78]], color: "accent", width: 3.5 },
      ];
    case "water_cycle":
      return [
        { points: [[12, 82], [32, 78], [52, 82], [72, 78], [88, 82]], color: "blue", width: 5 },
        { points: [[24, 72], [24, 52], [20, 58]], color: "accent", width: 3.5 },
        { points: [[42, 72], [42, 52], [38, 58]], color: "accent", width: 3.5 },
        { points: [[28, 36], [38, 24], [54, 24], [66, 30], [74, 38], [28, 38]], color: "ink", width: 4 },
        { points: [[64, 46], [60, 58]], color: "blue", width: 3.5 },
        { points: [[74, 46], [70, 58]], color: "blue", width: 3.5 },
        { points: circlePts(20, 22, 7, 18), color: "accent", width: 4 },
      ];
    case "wheat_agriculture":
      return [
        { points: [[50, 86], [50, 20]], color: "green", width: 4.5 },
        { points: [[50, 32], [36, 22], [44, 34]], color: "accent", width: 4 },
        { points: [[50, 32], [64, 22], [56, 34]], color: "accent", width: 4 },
        { points: [[50, 48], [34, 38], [42, 50]], color: "accent", width: 4 },
        { points: [[50, 48], [66, 38], [58, 50]], color: "accent", width: 4 },
        { points: [[50, 64], [36, 56], [44, 66]], color: "accent", width: 4 },
        { points: [[50, 64], [64, 56], [56, 66]], color: "accent", width: 4 },
        { points: [[22, 86], [78, 86]], color: "ink", width: 4 },
      ];
    case "democracy_flag":
      return [
        { points: [[24, 16], [24, 88]], color: "ink", width: 5.5 },
        { points: [[16, 88], [34, 88]], color: "ink", width: 5 },
        { points: [[24, 20], [82, 20], [76, 54], [24, 54]], color: "red", width: 4.5 },
        { points: [[24, 31], [80, 31]], color: "ink", width: 3 },
        { points: [[24, 43], [78, 43]], color: "ink", width: 3 },
        { points: circlePts(52, 37, 5, 16), color: "accent", width: 4 },
      ];
    case "book_knowledge":
      return [
        { points: [[14, 28], [50, 34], [50, 80], [14, 74], [14, 28]], color: "blue", width: 4.5 },
        { points: [[86, 28], [50, 34], [50, 80], [86, 74], [86, 28]], color: "blue", width: 4.5 },
        { points: [[22, 42], [42, 45]], color: "ink", width: 3 },
        { points: [[22, 54], [42, 57]], color: "ink", width: 3 },
        { points: [[58, 45], [78, 42]], color: "ink", width: 3 },
        { points: [[58, 57], [78, 54]], color: "ink", width: 3 },
        { points: circlePts(50, 18, 6, 16), color: "accent", width: 4 },
      ];
    default:
      return [
        { points: circlePts(50, 40, 22, 28), color: "accent", width: 5 },
        { points: [[38, 58], [40, 74], [60, 74], [62, 58]], color: "ink", width: 4.5 },
        { points: [[42, 82], [58, 82]], color: "ink", width: 5 },
        { points: [[50, 8], [50, 14]], color: "red", width: 4 },
        { points: [[20, 40], [26, 40]], color: "red", width: 4 },
        { points: [[74, 40], [80, 40]], color: "red", width: 4 },
        { points: [[28, 18], [33, 23]], color: "red", width: 4 },
        { points: [[72, 18], [67, 23]], color: "red", width: 4 },
      ];
  }
}

/**
 * Draws a crisp, illustrated hand holding a whiteboard marker pen at (tipX, tipY).
 */
function drawMarkerHand(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  markerColor: string
) {
  ctx.save();
  ctx.translate(tipX, tipY);

  // Marker nib & barrel angled down-right
  ctx.rotate(-0.55);

  // Nib tip
  ctx.fillStyle = markerColor;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(10, -5);
  ctx.lineTo(10, 5);
  ctx.closePath();
  ctx.fill();

  // White marker body
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(10, -9, 78, 18, 5);
  ctx.fill();
  ctx.stroke();

  // Color band on marker
  ctx.fillStyle = markerColor;
  ctx.fillRect(22, -8, 18, 16);

  // Stylized artist hand gripping the marker
  ctx.fillStyle = "#F5CBA7";
  ctx.strokeStyle = "#7E5109";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(54, 16, 26, 17, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Thumb wrapping over barrel
  ctx.beginPath();
  ctx.ellipse(42, -5, 13, 8, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sleeve cuff
  ctx.fillStyle = "#1E3A8A";
  ctx.beginPath();
  ctx.roundRect(72, 6, 46, 32, 8);
  ctx.fill();

  ctx.restore();
}

function drawProgressivePolyline(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  progress: number
): [number, number] | null {
  if (pts.length < 2 || progress <= 0) return null;
  const clamped = Math.min(1, progress);
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segLengths.push(d);
    total += d;
  }
  if (total <= 0) return pts[0];

  const target = total * clamped;
  let acc = 0;
  let tip: [number, number] = pts[0];

  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < segLengths.length; i++) {
    const seg = segLengths[i];
    if (acc + seg <= target) {
      ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
      tip = pts[i + 1];
      acc += seg;
    } else {
      const t = seg > 0 ? (target - acc) / seg : 0;
      const nx = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
      const ny = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
      ctx.lineTo(nx, ny);
      tip = [nx, ny];
      break;
    }
  }
  ctx.stroke();
  return tip;
}

/**
 * Renders ONE frame of the Voice-Synced Whiteboard Animation at `currentSec`.
 */
const customImgCache = new Map<string, HTMLImageElement>();
function getCachedCustomImg(url?: string): HTMLImageElement | null {
  if (!url || !url.startsWith("data:image")) return null;
  const existing = customImgCache.get(url);
  if (existing && existing.complete && existing.naturalWidth > 0) return existing;
  if (!existing && typeof Image !== "undefined") {
    const img = new Image();
    img.src = url;
    customImgCache.set(url, img);
  }
  return null;
}

export function renderVoiceWhiteboardFrame(params: {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  scenes: VoiceWhiteboardScene[];
  currentSec: number;
  totalDuration: number;
  surface: WhiteboardSurface;
  brandName: string;
  showHand: boolean;
  showSubtitles: boolean;
  cameraZoom?: boolean;
  transitionMode?: "eraser" | "slide_pan" | "fade";
  penStyle?: "marker" | "highlighter";
  showWaveform?: boolean;
  audioLevels?: number[];
  avatarStyle?: AvatarStyle;
}) {
  const {
    ctx,
    W,
    H,
    scenes,
    currentSec,
    totalDuration,
    surface,
    brandName,
    showHand,
    showSubtitles,
  } = params;

  const isDark = surface === "chalkboard";
  const palette = isDark
    ? {
        bg: "#121C24",
        ink: "#F8FAFC",
        sub: "#CBD5E1",
        accent: "#FBBF24",
        blue: "#38BDF8",
        green: "#34D399",
        red: "#FB7185",
        card: "rgba(255,255,255,0.06)",
        border: "rgba(255,255,255,0.16)",
      }
    : {
        bg: surface === "notebook" ? "#FFFCF5" : "#FFFFFF",
        ink: "#0F172A",
        sub: "#475569",
        accent: "#D97706",
        blue: "#1D4ED8",
        green: "#059669",
        red: "#DC2626",
        card: "rgba(15, 23, 42, 0.03)",
        border: "rgba(15, 23, 42, 0.14)",
      };

  // 1. Board Background
  ctx.save();
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  if (surface === "notebook") {
    ctx.fillStyle = "rgba(148, 163, 184, 0.28)";
    for (let x = 28; x < W; x += 32) {
      for (let y = 28; y < H; y += 32) {
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Red notebook margin line on right (RTL)
    ctx.strokeStyle = "rgba(239, 68, 68, 0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W - 44, 0);
    ctx.lineTo(W - 44, H);
    ctx.stroke();
  } else if (surface === "whiteboard") {
    // Subtle whiteboard aluminum frame border
    ctx.strokeStyle = "#E2E8F0";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  } else {
    // Subtle chalk dust gradient
    const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 60, W * 0.5, H * 0.5, W * 0.7);
    g.addColorStop(0, "rgba(255,255,255,0.05)");
    g.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  if (scenes.length === 0) {
    ctx.fillStyle = palette.ink;
    ctx.font = "800 34px Cairo, Tajawal, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("سجّل شرحك بصوتك لتحويله إلى وايت بورد أنيميشن", W / 2, H / 2);
    ctx.restore();
    return;
  }

  // Find active scene
  let sceneIdx = scenes.findIndex(
    (s) => currentSec >= s.startSec && currentSec < s.endSec
  );
  if (sceneIdx === -1) {
    sceneIdx = currentSec >= scenes[scenes.length - 1].endSec ? scenes.length - 1 : 0;
  }
  const scene = scenes[sceneIdx];
  const sceneDur = Math.max(0.8, scene.endSec - scene.startSec);
  const sceneElapsed = Math.max(0, currentSec - scene.startSec);
  const p = Math.max(0, Math.min(1, sceneElapsed / sceneDur));
  const transMode = params.transitionMode || "eraser";

  // Real Whiteboard Scene Transition (first 0.42s of every scene after scene 0)
  if (sceneIdx > 0 && sceneElapsed < 0.42) {
    const tp = sceneElapsed / 0.42;
    if (transMode === "slide_pan") {
      const slideOffset = (1 - tp) * (1 - tp) * W * 0.22;
      ctx.translate(-slideOffset, 0);
      ctx.globalAlpha = Math.min(1, 0.25 + tp * 0.75);
    } else if (transMode === "eraser") {
      // Sweeping Whiteboard Eraser Animation!
      const sweepX = W * (1 - tp);
      const sweepY = H * (0.22 + 0.52 * Math.sin(tp * Math.PI * 2));
      ctx.save();
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, W, H);
      ctx.translate(sweepX, sweepY);
      ctx.rotate(-0.22);
      ctx.fillStyle = "#1E293B";
      ctx.beginPath();
      ctx.roundRect(-64, -26, 128, 34, 10);
      ctx.fill();
      ctx.fillStyle = "#F59E0B";
      ctx.beginPath();
      ctx.roundRect(-60, 8, 120, 14, 5);
      ctx.fill();
      ctx.fillStyle = isDark ? "rgba(255,255,255,0.16)" : "rgba(148,163,184,0.22)";
      ctx.beginPath();
      ctx.ellipse(55, 16, 46, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();
      return;
    } else {
      ctx.globalAlpha = Math.min(1, tp);
    }
  }

  let activePen: { x: number; y: number; color: string } | null = null;

  // 2. Top Brand, Scene Counter & Live Broadcast Vocal Waveform
  ctx.fillStyle = palette.sub;
  ctx.font = "700 18px Cairo, Tajawal, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`${sceneIdx + 1} / ${scenes.length}`, 36, 36);

  if (params.showWaveform !== false) {
    ctx.save();
    const bars = 22;
    const baseX = 112;
    const baseY = 36;
    const liveLevels = params.audioLevels;
    for (let b = 0; b < bars; b++) {
      let amp = 0;
      if (liveLevels && liveLevels.length > 0) {
        amp = Math.min(1, Math.max(0.06, liveLevels[b % liveLevels.length]));
      } else {
        amp = Math.abs(Math.sin(currentSec * 7.5 + b * 0.65) * Math.cos(currentSec * 3.1 + b * 0.32));
      }
      const bh = 5 + amp * 22;
      ctx.fillStyle = b % 3 === 0 ? palette.accent : palette.blue;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.roundRect(baseX + b * 6, baseY - bh / 2, 3.8, bh, 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.textAlign = "right";
  ctx.fillStyle = palette.blue;
  ctx.fillText(`✍️ ${brandName || "أستاذ موشن PRO"}`, W - 64, 36);

  // 3. Progressive Headline (0.0 -> 0.18)
  const titleP = Math.min(1, p / 0.18);
  const fullTitle = scene.headline || "";
  const visTitleLen = Math.max(1, Math.ceil(fullTitle.length * titleP));
  const visTitle = fullTitle.slice(0, visTitleLen);

  ctx.save();
  ctx.direction = "rtl";
  ctx.font = "900 44px Cairo, Tajawal, sans-serif";
  ctx.fillStyle = palette.ink;
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  const titleX = W - 70;
  const titleY = 66;
  ctx.fillText(visTitle, titleX, titleY);

  // Hand-drawn wavy marker underline under headline
  const titleW = Math.min(720, ctx.measureText(fullTitle).width + 20);
  const lineP = Math.min(1, Math.max(0, (p - 0.1) / 0.12));
  if (params.penStyle === "highlighter" && lineP > 0) {
    ctx.save();
    ctx.fillStyle = isDark ? "rgba(250, 204, 21, 0.22)" : "rgba(254, 240, 138, 0.72)";
    ctx.beginPath();
    ctx.roundRect(titleX - titleW * lineP, titleY + 6, titleW * lineP, 48, 10);
    ctx.fill();
    ctx.restore();
  }
  if (lineP > 0) {
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    const tip = drawProgressivePolyline(
      ctx,
      [
        [titleX, titleY + 58],
        [titleX - titleW * 0.5, titleY + 62],
        [titleX - titleW, titleY + 57],
      ],
      lineP
    );
    if (tip && lineP < 1) activePen = { x: tip[0], y: tip[1], color: palette.accent };
  }
  ctx.restore();

  // Smart Director Camera Focus (VideoScribe-style dynamic tracking: Sketch -> Bullets -> Master Pullback)
  if (params.cameraZoom) {
    const ease = (t: number) => t * t * (3 - 2 * t);
    let targetX = W * 0.5;
    let targetY = H * 0.5;
    let zoom = 1.0;
    if (p < 0.16) {
      const k = ease(p / 0.16);
      zoom = 1 + 0.045 * k;
      targetX = W * (0.5 + 0.05 * k);
      targetY = H * (0.5 - 0.08 * k);
    } else if (p < 0.52) {
      const k = ease((p - 0.16) / 0.36);
      zoom = 1.045 + 0.025 * Math.sin(k * Math.PI);
      targetX = H > W ? W * 0.5 : W * (0.55 - 0.16 * k);
      targetY = H > W ? H * (0.42 - 0.04 * k) : H * (0.44 + 0.04 * k);
    } else if (p < 0.84) {
      const k = ease((p - 0.52) / 0.32);
      zoom = 1.045;
      targetX = H > W ? W * 0.5 : W * (0.39 + 0.20 * k);
      targetY = H > W ? H * (0.38 + 0.18 * k) : H * 0.48;
    } else {
      const k = ease((p - 0.84) / 0.16);
      zoom = 1.045 - 0.045 * k;
      targetX = W * 0.5 + (1 - k) * (H > W ? 0 : W * 0.09);
      targetY = H * 0.5;
    }
    ctx.translate(W / 2, H / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-targetX, -targetY);
  }

  const isVertical = H > W;

  // 4. Progressive Hand-Drawn Sketch OR Custom Map/Photo Sketch-Reveal (0.14 -> 0.58)
  const sketchSize = isVertical ? Math.min(440, W - 96) : 370;
  const sketchBoxX = isVertical ? Math.round((W - sketchSize) / 2) : 56;
  const sketchBoxY = isVertical ? 168 : 148;

  ctx.save();
  ctx.fillStyle = palette.card;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(sketchBoxX, sketchBoxY, sketchSize, sketchSize, 26);
  ctx.fill();
  ctx.stroke();

  const customImg = getCachedCustomImg(scene.customImageUrl);
  const strokes = getSketchStrokes(scene.sketchType);
  const sketchP = Math.max(0, Math.min(1, (p - 0.14) / 0.44));
  const totalStrokes = strokes.length;
  const isLiveViz = !customImg && isLiveVisualType(scene.sketchType);

  if (isLiveViz) {
    const liveTip = drawLiveAnimatedVisual({
      ctx,
      sketchType: scene.sketchType,
      boxX: sketchBoxX,
      boxY: sketchBoxY,
      boxSize: sketchSize,
      progress: sketchP,
      timeSec: currentSec,
      keywords: scene.keywords || [],
      arrowFlow: scene.arrowFlow,
      palette: {
        ink: palette.ink,
        sub: palette.sub,
        accent: palette.accent,
        blue: palette.blue,
        green: palette.green,
        red: palette.red,
        isDark,
      },
    });
    if (liveTip) activePen = liveTip;
  }

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < (isLiveViz ? 0 : totalStrokes); i++) {
    const sStart = i / totalStrokes;
    const sEnd = (i + 1) / totalStrokes;
    const sp = Math.max(0, Math.min(1, (sketchP - sStart) / Math.max(0.001, sEnd - sStart)));
    if (sp <= 0) continue;

    const st = strokes[i];
    const col =
      st.color === "accent"
        ? palette.accent
        : st.color === "blue"
        ? palette.blue
        : st.color === "green"
        ? palette.green
        : st.color === "red"
        ? palette.red
        : palette.ink;

    ctx.strokeStyle = col;
    ctx.lineWidth = st.width || 4;
    const mapped = st.points.map(
      ([nx, ny]): [number, number] => [
        sketchBoxX + 26 + (nx / 100) * (sketchSize - 52),
        sketchBoxY + 26 + (ny / 100) * (sketchSize - 52),
      ]
    );
    const tip = drawProgressivePolyline(ctx, mapped, sp);
    if (tip && sp < 1 && !customImg) {
      activePen = { x: tip[0], y: tip[1], color: col };
    }
  }
  if (customImg) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(sketchBoxX + 10, sketchBoxY + 10, sketchSize - 20, sketchSize - 20, 20);
    ctx.clip();
    const revealW = (sketchSize - 20) * Math.max(0.05, sketchP);
    ctx.beginPath();
    ctx.rect(sketchBoxX + 10, sketchBoxY + 10, revealW, sketchSize - 20);
    ctx.clip();
    const sc = Math.max((sketchSize - 20) / customImg.width, (sketchSize - 20) / customImg.height);
    const dw = customImg.width * sc;
    const dh = customImg.height * sc;
    ctx.drawImage(
      customImg,
      sketchBoxX + 10 + (sketchSize - 20 - dw) / 2,
      sketchBoxY + 10 + (sketchSize - 20 - dh) / 2,
      dw,
      dh
    );
    ctx.restore();
    if (sketchP > 0 && sketchP < 1) {
      activePen = {
        x: sketchBoxX + 10 + revealW,
        y: sketchBoxY + sketchSize * (0.25 + 0.5 * ((sketchP * 6) % 1)),
        color: palette.accent,
      };
    }
  }
  ctx.restore();

  // 5. RIGHT SIDE: Progressive Arabic Bullet Points (0.28 -> 0.78)
  const kws = scene.keywords || [];
  const rightX = isVertical ? W - 52 : W - 74;
  const kwAreaW = isVertical ? W - 104 : W - sketchSize - 175;
  const startY = isVertical ? sketchBoxY + sketchSize + 34 : 165;
  const rowGap = isVertical ? (kws.length >= 4 ? 72 : 84) : kws.length >= 4 ? 76 : 92;

  ctx.save();
  ctx.direction = "rtl";
  for (let i = 0; i < kws.length; i++) {
    const bStart = 0.28 + (i / Math.max(1, kws.length)) * 0.45;
    const bP = Math.max(0, Math.min(1, (p - bStart) / 0.14));
    if (bP <= 0) continue;

    const y = startY + i * rowGap;
    const kwText = kws[i];
    const visChars = Math.max(1, Math.ceil(kwText.length * bP));
    const shown = kwText.slice(0, visChars);

    // Hand-drawn bullet marker circle
    ctx.fillStyle = i % 2 === 0 ? palette.blue : palette.green;
    ctx.beginPath();
    ctx.arc(rightX - 14, y + 18, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 15px Cairo, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), rightX - 14, y + 18);

    // Progressive text
    ctx.font = "800 28px Cairo, Tajawal, sans-serif";
    ctx.fillStyle = palette.ink;
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillText(shown, rightX - 38, y + 2, kwAreaW - 44);

    if (bP < 1) {
      const tw = Math.min(kwAreaW - 44, ctx.measureText(shown).width);
      activePen = {
        x: rightX - 38 - tw,
        y: y + 22,
        color: palette.ink,
      };
    }
  }
  ctx.restore();

  // 6. Hand-Drawn Red/Gold Highlight Callout Pill (0.72 -> 0.88)
  if (scene.highlightWord) {
    const hP = Math.max(0, Math.min(1, (p - 0.7) / 0.16));
    if (hP > 0) {
      const hx = rightX - 180;
      const hy = startY + Math.max(2, kws.length) * rowGap + 24;
      ctx.save();
      ctx.font = "900 28px Cairo, Tajawal, sans-serif";
      const hw = Math.min(340, ctx.measureText(scene.highlightWord).width + 58);
      const ovalPts = ellipsePts(hx, hy, hw / 2, 32, -0.03, 28);
      ctx.strokeStyle = palette.red;
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      const tip = drawProgressivePolyline(ctx, ovalPts, hP);
      if (tip && hP < 1) activePen = { x: tip[0], y: tip[1], color: palette.red };

      ctx.globalAlpha = Math.min(1, hP * 1.4);
      ctx.fillStyle = palette.red;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`★ ${scene.highlightWord}`, hx, hy);
      ctx.restore();
    }
  }

  // 7. Progressive Hand-Drawn Arrow Flow (optional, bottom-left under sketch or bottom-right)
  const flow = scene.arrowFlow || [];
  if (flow.length >= 2) {
    const fP = Math.max(0, Math.min(1, (p - 0.62) / 0.24));
    if (fP > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, fP * 1.4);
      const fy = H - 134;
      const boxW = 190;
      const gap = 42;
      const totalW = flow.length * boxW + (flow.length - 1) * gap;
      const startX = W - 74 - totalW;
      for (let i = 0; i < flow.length; i++) {
        // RTL order: flow[0] on right
        const bx = startX + (flow.length - 1 - i) * (boxW + gap);
        ctx.fillStyle = isDark ? "rgba(56,189,248,0.16)" : "#EFF6FF";
        ctx.strokeStyle = palette.blue;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(bx, fy, boxW, 44, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = palette.ink;
        ctx.font = "800 18px Cairo, Tajawal, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(flow[i], bx + boxW / 2, fy + 22, boxW - 18);

        if (i < flow.length - 1) {
          const ax1 = bx - 6;
          const ax2 = bx - gap + 6;
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(ax1, fy + 22);
          ctx.lineTo(ax2, fy + 22);
          ctx.lineTo(ax2 + 9, fy + 15);
          ctx.moveTo(ax2, fy + 22);
          ctx.lineTo(ax2 + 9, fy + 29);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  // 8. Word-by-Word Golden Karaoke Arabic Subtitle Bar (v15.0)
  if (showSubtitles && scene.subtitle) {
    ctx.save();
    const barH = 58;
    const barY = H - barH - 18;
    ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
    ctx.beginPath();
    ctx.roundRect(56, barY, W - 112, barH, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(251, 191, 36, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const words = scene.subtitle.trim().split(/\s+/).filter(Boolean);
    const activeWordIdx = Math.min(words.length - 1, Math.floor(p * words.length));
    ctx.font = "800 22px Cairo, Tajawal, sans-serif";
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";

    const maxBarTextW = W - 156;
    const totalFullW = ctx.measureText(scene.subtitle).width;
    if (words.length <= 1 || totalFullW > maxBarTextW) {
      ctx.fillStyle = "#FEF08A";
      ctx.textAlign = "center";
      ctx.fillText(scene.subtitle, W / 2, barY + barH / 2, maxBarTextW);
    } else {
      const spaceW = ctx.measureText(" ").width + 4;
      const widths = words.map((w) => ctx.measureText(w).width);
      const sumW = widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, words.length - 1);
      // RTL: draw from right to left centered around W/2
      let cursorX = W / 2 + sumW / 2;
      ctx.textAlign = "right";
      for (let wi = 0; wi < words.length; wi++) {
        const wText = words[wi];
        const ww = widths[wi];
        if (wi === activeWordIdx) {
          ctx.save();
          ctx.fillStyle = "#FBBF24";
          ctx.beginPath();
          ctx.roundRect(cursorX - ww - 8, barY + 10, ww + 16, barH - 20, 10);
          ctx.fill();
          ctx.fillStyle = "#0F172A";
          ctx.font = "900 22px Cairo, Tajawal, sans-serif";
          ctx.fillText(wText, cursorX, barY + barH / 2);
          ctx.restore();
          ctx.font = "800 22px Cairo, Tajawal, sans-serif";
        } else {
          ctx.fillStyle = wi < activeWordIdx ? "#F8FAFC" : "#94A3B8";
          ctx.fillText(wText, cursorX, barY + barH / 2);
        }
        cursorX -= ww + spaceW;
      }
    }
    ctx.restore();
  }

  // 9. Bottom Timeline Progress Hairline
  const globalP = totalDuration > 0 ? Math.min(1, currentSec / totalDuration) : 0;
  ctx.fillStyle = palette.accent;
  ctx.fillRect(0, H - 6, W * globalP, 6);

  // 9.5 Live Lip-Sync Animated Teacher Avatar (v16.0)
  if (params.avatarStyle && params.avatarStyle !== "none") {
    let voiceEnergy = 0;
    if (params.audioLevels && params.audioLevels.length > 0) {
      const avg = params.audioLevels.slice(0, 12).reduce((a, b) => a + b, 0) / Math.min(12, params.audioLevels.length);
      voiceEnergy = Math.min(1, avg * 1.45);
    } else if (currentSec > 0.05) {
      voiceEnergy = 0.22 + 0.35 * Math.abs(Math.sin(currentSec * 8.2) * Math.cos(currentSec * 3.7));
    }
    const avR = isVertical ? 54 : 62;
    const avX = isVertical ? 82 : 90;
    const avY = isVertical ? H - 150 : H - 148;
    drawTeacherAvatar({
      ctx,
      cx: avX,
      cy: avY,
      radius: avR,
      style: params.avatarStyle,
      voiceEnergy,
      timeSec: currentSec,
      isDarkBoard: isDark,
    });
  }

  // 10. Illustrated Drawing Hand Tracking Active Pen Tip with Paper-Depth Shadow
  if (showHand && activePen) {
    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.28)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 10;
    drawMarkerHand(ctx, activePen.x, activePen.y, activePen.color);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Renders a 1080x1920 HD Vertical Lesson Summary Infographic Poster (PNG Data URL)
 * ready for WhatsApp & Telegram student groups.
 */
export function renderLessonSummaryPoster(params: {
  lessonTitle: string;
  subject: string;
  brandName: string;
  scenes: VoiceWhiteboardScene[];
  surface: WhiteboardSurface;
}): string {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const isDark = params.surface === "chalkboard";
  const bg1 = isDark ? "#0F172A" : "#FFFDF7";
  const bg2 = isDark ? "#1E293B" : "#FEF3C7";
  const ink = isDark ? "#F8FAFC" : "#0F172A";
  const sub = isDark ? "#CBD5E1" : "#475569";
  const cardBg = isDark ? "rgba(30, 41, 59, 0.88)" : "#FFFFFF";
  const cardBorder = isDark ? "rgba(251, 191, 36, 0.28)" : "rgba(15, 23, 42, 0.12)";
  const accent = isDark ? "#FBBF24" : "#D97706";
  const blue = isDark ? "#38BDF8" : "#1D4ED8";

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, bg1);
  g.addColorStop(1, bg2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Header Banner
  const hdrGrad = ctx.createLinearGradient(56, 56, W - 56, 280);
  hdrGrad.addColorStop(0, "#0F172A");
  hdrGrad.addColorStop(1, "#1E3A8A");
  ctx.fillStyle = hdrGrad;
  ctx.beginPath();
  ctx.roundRect(56, 56, W - 112, 230, 34);
  ctx.fill();

  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.fillStyle = "#FBBF24";
  ctx.font = "800 26px Cairo, Tajawal, sans-serif";
  ctx.fillText(`📌 ملخص الدرس • ${params.subject || "مذكرة تفوق"}`, W - 96, 112);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 48px Cairo, Tajawal, sans-serif";
  ctx.fillText(
    (params.lessonTitle || params.scenes[0]?.headline || "ملخص الشرح").slice(0, 48),
    W - 96,
    182,
    W - 192
  );

  ctx.fillStyle = "#CBD5E1";
  ctx.font = "700 24px Cairo, Tajawal, sans-serif";
  ctx.fillText(`إعداد وتقديم: ${params.brandName || "أستاذ موشن PRO"}`, W - 96, 242);

  // Scene Cards (up to 6 crisp cards)
  const items = params.scenes.slice(0, 6);
  const startY = 322;
  const availH = H - startY - 120;
  const gap = 22;
  const cardH = Math.min(250, Math.floor((availH - gap * Math.max(0, items.length - 1)) / Math.max(1, items.length)));

  items.forEach((sc, idx) => {
    const cy = startY + idx * (cardH + gap);
    ctx.save();
    ctx.fillStyle = cardBg;
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(56, cy, W - 112, cardH, 26);
    ctx.fill();
    ctx.stroke();

    // Right Accent Strip
    ctx.fillStyle = idx % 2 === 0 ? accent : blue;
    ctx.beginPath();
    ctx.roundRect(W - 68, cy + 20, 8, cardH - 40, 4);
    ctx.fill();

    // Number Circle
    ctx.beginPath();
    ctx.arc(W - 112, cy + 48, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 22px Cairo, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(idx + 1), W - 112, cy + 48);

    // Headline
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = ink;
    ctx.font = "900 32px Cairo, Tajawal, sans-serif";
    ctx.fillText(sc.headline || `محور ${idx + 1}`, W - 150, cy + 48, W - 360);

    // Highlight Badge (left side)
    if (sc.highlightWord) {
      ctx.fillStyle = isDark ? "rgba(251, 191, 36, 0.18)" : "#FEF3C7";
      ctx.beginPath();
      ctx.roundRect(80, cy + 24, 210, 44, 14);
      ctx.fill();
      ctx.fillStyle = isDark ? "#FDE68A" : "#B45309";
      ctx.font = "800 20px Cairo, Tajawal, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`★ ${sc.highlightWord}`, 185, cy + 46, 192);
    }

    // Keywords bullets
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillStyle = sub;
    ctx.font = "700 23px Cairo, Tajawal, sans-serif";
    const kws = (sc.keywords || []).slice(0, 3);
    kws.forEach((kw, ki) => {
      const ky = cy + 90 + ki * 38;
      if (ky + 28 < cy + cardH) {
        ctx.fillText(`• ${kw}`, W - 102, ky, W - 200);
      }
    });
    ctx.restore();
  });

  // Footer Bar
  ctx.fillStyle = ink;
  ctx.font = "800 22px Cairo, Tajawal, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `✨ ${params.brandName || "أستاذ موشن PRO"} — شارك البوستر مع زملائك للاستفادة`,
    W / 2,
    H - 56
  );

  return canvas.toDataURL("image/png");
}
