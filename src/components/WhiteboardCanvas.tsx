"use client";

import { MutableRefObject, useEffect, useRef, useState } from "react";
import { drawProgressiveStrokeIcon, pickIconForLayout } from "@/lib/strokeIcons";
import {
  extractStackedFraction,
  formatScientificText,
} from "@/lib/formulaFormatter";
import {
  getPaletteOption,
  resolveRuntimeCanvasFont,
} from "@/lib/studioThemes";

export type DrawToolType =
  | "off"
  | "pen"
  | "highlighter"
  | "arrow"
  | "circle"
  | "rect"
  | "callout";

export interface AnnotationStroke {
  tool: Exclude<DrawToolType, "off">;
  color: string;
  points: Array<{ x: number; y: number }>;
  label?: string;
}

export interface CanvasSlide {
  id: string;
  order_index: number;
  layout: string;
  duration: number;
  title: string;
  subtitle: string;
  speaker_notes: string;
  content: Record<string, unknown>;
}

interface WhiteboardCanvasProps {
  slide: CanvasSlide;
  slideIndex: number;
  totalSlides: number;
  subject: string;
  surface: string;
  aspect: "16:9" | "9:16";
  pointerMode: "hand" | "laser" | "none";
  transitionMode: "zoom" | "pan" | "focus" | "wipe" | "fade" | "flip";
  progress: number;
  brandName?: string;
  fontId?: string;
  paletteId?: string;
  showSubtitles?: boolean;
  highlightSweep?: boolean;
  kenBurns?: boolean;
  showProgressBar?: boolean;
  drawTool?: DrawToolType;
  drawColor?: string;
  calloutText?: string;
  onAddAnnotation?: (stroke: AnnotationStroke) => void;
  externalCanvasRef?: MutableRefObject<HTMLCanvasElement | null>;
}

interface ThemePalette {
  bg1: string;
  bg2: string;
  grid: string;
  ink: string;
  subInk: string;
  accent: string;
  accent2: string;
  cardBg: string;
  cardBorder: string;
  isDark: boolean;
}

function getPalette(surface: string, paletteId?: string): ThemePalette {
  let base: ThemePalette;
  if (surface === "chalkboard") {
    base = {
      bg1: "#143d29",
      bg2: "#0d2a1c",
      grid: "rgba(255,255,255,0.04)",
      ink: "#fef9e7",
      subInk: "#a7f3d0",
      accent: "#fbbf24",
      accent2: "#38bdf8",
      cardBg: "rgba(6, 30, 19, 0.58)",
      cardBorder: "rgba(110, 231, 183, 0.35)",
      isDark: true,
    };
  } else if (surface === "cinema") {
    base = {
      bg1: "#0f172a",
      bg2: "#070b14",
      grid: "rgba(56,189,248,0.05)",
      ink: "#f8fafc",
      subInk: "#fbbf24",
      accent: "#f59e0b",
      accent2: "#38bdf8",
      cardBg: "rgba(30, 41, 59, 0.72)",
      cardBorder: "rgba(245, 158, 11, 0.32)",
      isDark: true,
    };
  } else {
    base = {
      bg1: "#ffffff",
      bg2: "#f1f5f9",
      grid: "rgba(15,23,42,0.06)",
      ink: "#0f172a",
      subInk: "#475569",
      accent: "#ea580c",
      accent2: "#0284c7",
      cardBg: "rgba(241, 245, 249, 0.92)",
      cardBorder: "rgba(148, 163, 184, 0.45)",
      isDark: false,
    };
  }

  if (paletteId && paletteId !== "auto") {
    const custom = getPaletteOption(paletteId);
    base.accent = custom.accent;
    base.accent2 = custom.accent2;
    if (base.isDark) {
      base.cardBorder = `${custom.accent}66`;
    }
  }
  return base;
}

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

function drawRevealRTLText(
  ctx: CanvasRenderingContext2D,
  text: string,
  rightX: number,
  y: number,
  maxWidth: number,
  reveal: number,
  align: "right" | "center" = "right"
): { tipX: number; tipY: number; active: boolean } {
  const r = clamp01(reveal);
  if (r <= 0 || !text) return { tipX: rightX, tipY: y, active: false };

  const measured = Math.min(maxWidth, ctx.measureText(text).width + 16);
  const startRight = align === "center" ? rightX + measured / 2 : rightX;
  const clipW = measured * r;
  const clipLeft = startRight - clipW;

  ctx.save();
  ctx.beginPath();
  ctx.rect(clipLeft - 8, y - 90, clipW + 16, 150);
  ctx.clip();
  ctx.textAlign = align;
  ctx.direction = "rtl";
  ctx.fillText(text, rightX, y, maxWidth);
  ctx.restore();

  return {
    tipX: clipLeft,
    tipY: y - 8,
    active: r > 0.01 && r < 0.99,
  };
}

function drawHandPointer(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  surface: string,
  timePhase: number
) {
  const wobbleX = Math.sin(timePhase * 28) * 3;
  const wobbleY = Math.cos(timePhase * 34) * 3;
  const x = tipX + wobbleX;
  const y = tipY + wobbleY;

  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 12;

  ctx.rotate(0.68);
  const isChalk = surface === "chalkboard";
  if (isChalk) {
    roundRect(ctx, -6, 0, 12, 72, 4);
    ctx.fillStyle = "#fef3c7";
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-7, 18);
    ctx.lineTo(7, 18);
    ctx.closePath();
    ctx.fillStyle = surface === "cinema" ? "#f59e0b" : "#1e293b";
    ctx.fill();
    roundRect(ctx, -10, 16, 20, 92, 6);
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    roundRect(ctx, -10, 16, 20, 22, 4);
    ctx.fillStyle = surface === "cinema" ? "#f59e0b" : "#ea580c";
    ctx.fill();
  }

  ctx.fillStyle = "#f1c27d";
  ctx.strokeStyle = "#c68642";
  ctx.lineWidth = 3;
  roundRect(ctx, -22, 42, 64, 72, 22);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, -26, 36, 30, 18, 9);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, 2, 28, 18, 40, 9);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, -24, 108, 72, 46, 10);
  ctx.fillStyle = "#1e3a8a";
  ctx.fill();
  ctx.restore();
}

function drawLaserPointer(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number
) {
  ctx.save();
  const grad = ctx.createRadialGradient(tipX, tipY, 2, tipX, tipY, 34);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.25, "rgba(239, 68, 68, 0.95)");
  grad.addColorStop(1, "rgba(239, 68, 68, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(tipX, tipY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Day 20: Renders Freehand Pen, Highlighter, Arrows, Circles, Rectangles & Callouts
function renderAnnotationStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: AnnotationStroke[],
  W: number,
  H: number,
  revealRatio: number,
  fontFamily: string
) {
  if (!strokes.length || revealRatio <= 0) return;
  const totalCount = strokes.length;

  strokes.forEach((stroke, idx) => {
    const segStart = idx / totalCount;
    const segLen = 1 / totalCount;
    const localP = clamp01((revealRatio - segStart) / segLen);
    if (localP <= 0 || stroke.points.length < 1) return;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (stroke.tool === "pen" || stroke.tool === "highlighter") {
      if (stroke.points.length < 2) {
        ctx.restore();
        return;
      }
      const count = Math.max(2, Math.ceil(stroke.points.length * localP));
      ctx.globalAlpha = stroke.tool === "highlighter" ? 0.34 : 0.95;
      ctx.lineWidth = stroke.tool === "highlighter" ? 34 : 8;
      ctx.strokeStyle = stroke.color;
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * W, stroke.points[0].y * H);
      for (let i = 1; i < Math.min(count, stroke.points.length); i++) {
        ctx.lineTo(stroke.points[i].x * W, stroke.points[i].y * H);
      }
      ctx.stroke();
    } else if (stroke.tool === "arrow" && stroke.points.length >= 2) {
      const p0 = stroke.points[0];
      const p1 = stroke.points[stroke.points.length - 1];
      const x1 = p0.x * W;
      const y1 = p0.y * H;
      const x2 = x1 + (p1.x * W - x1) * localP;
      const y2 = y1 + (p1.y * H - y1) * localP;

      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      if (localP > 0.25) {
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const headLen = 30;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 - headLen * Math.cos(angle - Math.PI / 6),
          y2 - headLen * Math.sin(angle - Math.PI / 6)
        );
        ctx.lineTo(
          x2 - headLen * Math.cos(angle + Math.PI / 6),
          y2 - headLen * Math.sin(angle + Math.PI / 6)
        );
        ctx.closePath();
        ctx.fill();
      }
    } else if (stroke.tool === "circle" && stroke.points.length >= 2) {
      const p0 = stroke.points[0];
      const p1 = stroke.points[stroke.points.length - 1];
      const cx = ((p0.x + p1.x) / 2) * W;
      const cy = ((p0.y + p1.y) / 2) * H;
      const rx = Math.max(12, (Math.abs(p1.x - p0.x) * W) / 2);
      const ry = Math.max(12, (Math.abs(p1.y - p0.y) * H) / 2);

      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2 * localP);
      ctx.stroke();
    } else if (stroke.tool === "rect" && stroke.points.length >= 2) {
      const p0 = stroke.points[0];
      const p1 = stroke.points[stroke.points.length - 1];
      const rx = Math.min(p0.x, p1.x) * W;
      const ry = Math.min(p0.y, p1.y) * H;
      const rw = Math.max(16, Math.abs(p1.x - p0.x) * W);
      const rh = Math.max(16, Math.abs(p1.y - p0.y) * H);

      ctx.globalAlpha = easeOutCubic(localP);
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = 8;
      roundRect(ctx, rx, ry, rw, rh, 18);
      ctx.stroke();
    } else if (stroke.tool === "callout") {
      const p0 = stroke.points[0];
      const cx = p0.x * W;
      const cy = p0.y * H;
      const label = (stroke.label || "نقطة مهمة!").trim();
      ctx.globalAlpha = easeOutCubic(localP);
      ctx.font = `800 32px ${fontFamily}`;
      const textW = Math.min(460, Math.max(180, ctx.measureText(label).width + 54));
      const boxH = 74;
      const bx = Math.max(30, Math.min(W - textW - 30, cx - textW / 2));
      const by = Math.max(30, Math.min(H - boxH - 40, cy - boxH - 18));

      ctx.shadowColor = "rgba(0,0,0,0.28)";
      ctx.shadowBlur = 14;
      ctx.fillStyle = stroke.color;
      roundRect(ctx, bx, by, textW, boxH, 20);
      ctx.fill();

      // Pointer tail
      ctx.beginPath();
      ctx.moveTo(cx - 12, by + boxH - 2);
      ctx.lineTo(cx + 12, by + boxH - 2);
      ctx.lineTo(cx, by + boxH + 18);
      ctx.closePath();
      ctx.fill();

      ctx.shadowColor = "transparent";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.direction = "rtl";
      ctx.fillText(label, bx + textW / 2, by + 48, textW - 28);
    }

    ctx.restore();
  });
}

function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function drawPixarWoodBanner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  animT: number
) {
  const s = 0.88 + 0.12 * easeOutBack(animT);
  ctx.save();
  ctx.globalAlpha = clamp01(animT * 1.4);
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(s, s);
  ctx.translate(-(x + w / 2), -(y + h / 2));

  // Deep storybook drop shadow
  ctx.shadowColor = "rgba(2, 6, 23, 0.62)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;

  // Carved walnut 3D gradient
  const woodGrad = ctx.createLinearGradient(x, y, x, y + h);
  woodGrad.addColorStop(0, "#7c3f1d");
  woodGrad.addColorStop(0.28, "#5a2a10");
  woodGrad.addColorStop(0.76, "#3f1c0a");
  woodGrad.addColorStop(1, "#2a1105");
  roundRect(ctx, x, y, w, h, 24);
  ctx.fillStyle = woodGrad;
  ctx.fill();

  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Subtle top glossy rim highlight
  const gloss = ctx.createLinearGradient(x, y, x, y + h * 0.45);
  gloss.addColorStop(0, "rgba(254, 243, 199, 0.24)");
  gloss.addColorStop(1, "rgba(254, 243, 199, 0)");
  roundRect(ctx, x + 6, y + 5, w - 12, h * 0.42, 18);
  ctx.fillStyle = gloss;
  ctx.fill();

  // Outer molten-gold bevel border
  const goldGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  goldGrad.addColorStop(0, "#fde68a");
  goldGrad.addColorStop(0.5, "#f59e0b");
  goldGrad.addColorStop(1, "#fcd34d");
  roundRect(ctx, x, y, w, h, 24);
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Inner carved gold trim
  roundRect(ctx, x + 8, y + 8, w - 16, h - 16, 18);
  ctx.strokeStyle = "rgba(253, 224, 71, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 4 metallic golden corner rivets
  const rivets = [
    [x + 22, y + 22],
    [x + w - 22, y + 22],
    [x + 22, y + h - 22],
    [x + w - 22, y + h - 22],
  ];
  for (const [rx, ry] of rivets) {
    ctx.beginPath();
    ctx.arc(rx, ry, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#fde68a";
    ctx.fill();
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawPixarTeacherAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  p: number,
  isTalking: boolean
) {
  const bob = Math.sin(p * Math.PI * 8) * (r * 0.055);
  const blinkCycle = (p * 5.2) % 1;
  const isBlinking = blinkCycle > 0.92;
  const mouthOpen = isTalking ? (0.35 + 0.65 * Math.abs(Math.sin(p * Math.PI * 24))) : 0.12;

  ctx.save();
  ctx.translate(cx, cy + bob);

  // Soft golden halo shadow
  ctx.shadowColor = "rgba(245, 158, 11, 0.45)";
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  const bg = ctx.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r);
  bg.addColorStop(0, "#1e3a8a");
  bg.addColorStop(0.7, "#0f172a");
  bg.addColorStop(1, "#020617");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Clip inside medallion circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
  ctx.clip();

  // Blazer shoulders (navy with 3D lighting)
  ctx.beginPath();
  ctx.ellipse(0, r * 0.88, r * 0.78, r * 0.56, 0, Math.PI, Math.PI * 2);
  const coat = ctx.createLinearGradient(-r * 0.6, r * 0.35, r * 0.6, r);
  coat.addColorStop(0, "#1d4ed8");
  coat.addColorStop(1, "#0f172a");
  ctx.fillStyle = coat;
  ctx.fill();

  // White shirt V-collar & gold tie
  ctx.beginPath();
  ctx.moveTo(-r * 0.22, r * 0.42);
  ctx.lineTo(0, r * 0.82);
  ctx.lineTo(r * 0.22, r * 0.42);
  ctx.closePath();
  ctx.fillStyle = "#f8fafc";
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-r * 0.06, r * 0.52);
  ctx.lineTo(r * 0.06, r * 0.52);
  ctx.lineTo(r * 0.09, r * 0.88);
  ctx.lineTo(-r * 0.09, r * 0.88);
  ctx.closePath();
  ctx.fillStyle = "#f59e0b";
  ctx.fill();

  // Neck
  ctx.fillStyle = "#e0a57c";
  roundRect(ctx, -r * 0.13, r * 0.24, r * 0.26, r * 0.24, 8);
  ctx.fill();

  // 3D Pixar-shaded head
  const faceGrad = ctx.createRadialGradient(-r * 0.14, -r * 0.16, r * 0.06, 0, -r * 0.04, r * 0.48);
  faceGrad.addColorStop(0, "#ffdbb8");
  faceGrad.addColorStop(0.68, "#f0b488");
  faceGrad.addColorStop(1, "#c98558");
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.05, r * 0.38, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Styled 3D dark hair sweep
  const hairGrad = ctx.createLinearGradient(-r * 0.4, -r * 0.55, r * 0.4, -r * 0.1);
  hairGrad.addColorStop(0, "#334155");
  hairGrad.addColorStop(0.5, "#1e293b");
  hairGrad.addColorStop(1, "#0f172a");
  ctx.beginPath();
  ctx.arc(0, -r * 0.16, r * 0.4, Math.PI * 1.04, Math.PI * 1.96);
  ctx.quadraticCurveTo(r * 0.15, -r * 0.32, -r * 0.39, -r * 0.18);
  ctx.closePath();
  ctx.fillStyle = hairGrad;
  ctx.fill();

  // Eyes (blinking smoothly)
  const eyeY = -r * 0.07;
  const eyeDX = r * 0.145;
  for (const dir of [-1, 1]) {
    if (isBlinking) {
      ctx.beginPath();
      ctx.moveTo(dir * eyeDX - r * 0.06, eyeY);
      ctx.lineTo(dir * eyeDX + r * 0.06, eyeY);
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(dir * eyeDX, eyeY, r * 0.062, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(dir * eyeDX + r * 0.012, eyeY, r * 0.036, 0, Math.PI * 2);
      ctx.fillStyle = "#0f172a";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(dir * eyeDX + r * 0.024, eyeY - r * 0.018, r * 0.015, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    }
    // Round Pixar glasses frame
    ctx.beginPath();
    ctx.arc(dir * eyeDX, eyeY, r * 0.115, 0, Math.PI * 2);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  // Glasses bridge
  ctx.beginPath();
  ctx.moveTo(-r * 0.03, eyeY);
  ctx.lineTo(r * 0.03, eyeY);
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Warm animated smile / talking mouth
  const mouthY = r * 0.14;
  ctx.beginPath();
  ctx.ellipse(0, mouthY, r * 0.11, r * (0.028 + 0.065 * mouthOpen), 0, 0, Math.PI);
  ctx.fillStyle = "#7f1d1d";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-r * 0.11, mouthY);
  ctx.quadraticCurveTo(0, mouthY + r * 0.05, r * 0.11, mouthY);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.restore();

  // Outer molten-gold medallion ring
  const ringGrad = ctx.createLinearGradient(-r, -r, r, r);
  ringGrad.addColorStop(0, "#fef08a");
  ringGrad.addColorStop(0.5, "#f59e0b");
  ringGrad.addColorStop(1, "#fde047");
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Small live golden pointer dot at right edge
  const pulse = 1 + 0.18 * Math.sin(p * Math.PI * 12);
  ctx.beginPath();
  ctx.arc(r * 0.86, -r * 0.45, 7 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = "#fde047";
  ctx.fill();

  ctx.restore();
}

const GLOBAL_SCENE_CACHE = new Map<string, HTMLImageElement>();

export default function WhiteboardCanvas({
  slide,
  slideIndex,
  totalSlides,
  subject,
  surface,
  aspect,
  pointerMode,
  transitionMode,
  progress,
  brandName = "أستاذ موشن PRO",
  fontId = "cairo",
  paletteId = "auto",
  showSubtitles = false,
  highlightSweep = true,
  kenBurns = true,
  showProgressBar = true,
  drawTool = "off",
  drawColor = "#ef4444",
  calloutText = "مهم جداً!",
  onAddAnnotation,
  externalCanvasRef,
}: WhiteboardCanvasProps) {
  const localCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [liveStroke, setLiveStroke] = useState<AnnotationStroke | null>(null);
  const isDrawingRef = useRef(false);
  const loadedImgRef = useRef<{ src: string; img: HTMLImageElement | null }>({
    src: "",
    img: null,
  });
  const [imgRev, setImgRev] = useState(0);

  const loadedSceneBgRef = useRef<{ src: string; img: HTMLImageElement | null }>({
    src: "",
    img: null,
  });
  const lastValidSceneRef = useRef<HTMLImageElement | null>(null);

  const slideImgSrc =
    typeof slide.content?.imageDataUrl === "string"
      ? slide.content.imageDataUrl
      : "";
  const sceneBgSrc =
    typeof slide.content?.sceneBgUrl === "string" &&
    slide.content.sceneBgUrl.startsWith("data:image")
      ? slide.content.sceneBgUrl
      : "";

  useEffect(() => {
    if (!slideImgSrc) {
      loadedImgRef.current = { src: "", img: null };
      setImgRev((r) => r + 1);
      return;
    }
    if (loadedImgRef.current.src === slideImgSrc && loadedImgRef.current.img) {
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      loadedImgRef.current = { src: slideImgSrc, img };
      setImgRev((r) => r + 1);
    };
    img.src = slideImgSrc;
  }, [slideImgSrc]);

  useEffect(() => {
    if (!sceneBgSrc) {
      loadedSceneBgRef.current = { src: "", img: null };
      setImgRev((r) => r + 1);
      return;
    }
    const cached = GLOBAL_SCENE_CACHE.get(sceneBgSrc);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      loadedSceneBgRef.current = { src: sceneBgSrc, img: cached };
      lastValidSceneRef.current = cached;
      setImgRev((r) => r + 1);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      GLOBAL_SCENE_CACHE.set(sceneBgSrc, img);
      if (cancelled) return;
      loadedSceneBgRef.current = { src: sceneBgSrc, img };
      lastValidSceneRef.current = img;
      setImgRev((r) => r + 1);
    };
    img.src = sceneBgSrc;
    return () => {
      cancelled = true;
    };
  }, [sceneBgSrc]);

  function setRefs(el: HTMLCanvasElement | null) {
    localCanvasRef.current = el;
    if (externalCanvasRef) {
      externalCanvasRef.current = el;
    }
  }

  function getNormCoords(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: clamp01((e.clientX - rect.left) / rect.width),
      y: clamp01((e.clientY - rect.top) / rect.height),
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (drawTool === "off") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormCoords(e);

    if (drawTool === "callout") {
      if (onAddAnnotation) {
        onAddAnnotation({
          tool: "callout",
          color: drawColor,
          points: [pt],
          label: calloutText.trim() || "مهم جداً!",
        });
      }
      return;
    }

    isDrawingRef.current = true;
    setLiveStroke({ tool: drawTool, color: drawColor, points: [pt] });
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawingRef.current || drawTool === "off" || drawTool === "callout") return;
    const pt = getNormCoords(e);
    setLiveStroke((prev) => {
      if (!prev) return null;
      if (prev.tool === "arrow" || prev.tool === "circle" || prev.tool === "rect") {
        return { ...prev, points: [prev.points[0], pt] };
      }
      return { ...prev, points: [...prev.points, pt] };
    });
  }

  function handlePointerUp() {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (liveStroke && liveStroke.points.length >= 2 && onAddAnnotation) {
      onAddAnnotation(liveStroke);
    }
    setLiveStroke(null);
  }

  useEffect(() => {
    const canvas = localCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = aspect === "9:16" ? 1080 : 1920;
    const H = aspect === "9:16" ? 1920 : 1080;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }

    const pal = getPalette(surface, paletteId);
    const fontFamily = resolveRuntimeCanvasFont(fontId);
    const p = clamp01(progress);

    const cachedDirect = sceneBgSrc ? GLOBAL_SCENE_CACHE.get(sceneBgSrc) : undefined;
    const activeSceneBg =
      (cachedDirect && cachedDirect.complete && cachedDirect.naturalWidth > 0
        ? cachedDirect
        : null) ||
      (loadedSceneBgRef.current.src === sceneBgSrc
        ? loadedSceneBgRef.current.img
        : null) ||
      (sceneBgSrc ? lastValidSceneRef.current : null);

    if (activeSceneBg) {
      // Cinema 3D Pixar Full-Bleed Animated Background with smooth Ken Burns zoom & gentle pan
      ctx.save();
      const kbScale = 1.0 + p * 0.085;
      const kbPanX = (slideIndex % 2 === 0 ? 1 : -1) * (p - 0.5) * 34;
      const kbPanY = (p - 0.5) * -18;
      const baseScale = Math.max(W / activeSceneBg.width, H / activeSceneBg.height) * kbScale;
      const dw = activeSceneBg.width * baseScale;
      const dh = activeSceneBg.height * baseScale;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(activeSceneBg, (W - dw) / 2 + kbPanX, (H - dh) / 2 + kbPanY, dw, dh);

      // Balanced cinematic readability gradient (keeps lower-left 3D Pixar characters vibrant!)
      const scrim = ctx.createLinearGradient(0, 0, 0, H);
      scrim.addColorStop(0, "rgba(15, 23, 42, 0.62)");
      scrim.addColorStop(0.32, "rgba(15, 23, 42, 0.34)");
      scrim.addColorStop(0.75, "rgba(15, 23, 42, 0.22)");
      scrim.addColorStop(1, "rgba(15, 23, 42, 0.58)");
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W, H);

      // Volumetric warm golden sun-ray shafts drifting gently from upper-right
      const rayShift = Math.sin(p * Math.PI * 2) * 35;
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const rx = W * (0.72 + rIdx * 0.11) + rayShift;
        const rayGrad = ctx.createLinearGradient(rx, 0, rx - 340, H * 0.78);
        rayGrad.addColorStop(0, "rgba(254, 240, 138, 0.14)");
        rayGrad.addColorStop(0.55, "rgba(251, 191, 36, 0.05)");
        rayGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.beginPath();
        ctx.moveTo(rx - 55, 0);
        ctx.lineTo(rx + 65, 0);
        ctx.lineTo(rx - 220, H * 0.85);
        ctx.lineTo(rx - 410, H * 0.85);
        ctx.closePath();
        ctx.fillStyle = rayGrad;
        ctx.fill();
      }

      // Subtle floating golden Pixar dust motes for living animation feel
      for (let m = 0; m < 16; m++) {
        const mx = ((m * 173 + slideIndex * 97 + p * 120) % (W - 80)) + 40;
        const my = ((m * 131 + slideIndex * 61 - p * 90 + H) % (H - 80)) + 40;
        const mr = 2.5 + (m % 3) * 1.6;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(253, 224, 71, ${0.2 + (m % 4) * 0.08})`;
        ctx.fill();
      }
      ctx.restore();

      // Boost card & text legibility automatically over bright 3D scenes
      pal.ink = "#FFFFFF";
      pal.subInk = "#FDE68A";
      pal.cardBg = "rgba(10, 16, 30, 0.82)";
      pal.cardBorder = "rgba(255, 255, 255, 0.16)";
      pal.isDark = true;
    } else {
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, pal.bg1);
      bgGrad.addColorStop(1, pal.bg2);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Pack I (v76): Cinematic radial studio spotlight + soft depth vignette
      const spotGrad = ctx.createRadialGradient(
        W * 0.5,
        H * 0.36,
        40,
        W * 0.5,
        H * 0.45,
        Math.max(W, H) * 0.72
      );
      if (pal.isDark) {
        spotGrad.addColorStop(0, `${pal.accent}1a`);
        spotGrad.addColorStop(0.55, "rgba(0,0,0,0)");
        spotGrad.addColorStop(1, "rgba(2,6,23,0.42)");
      } else {
        spotGrad.addColorStop(0, `${pal.accent}0f`);
        spotGrad.addColorStop(0.65, "rgba(255,255,255,0)");
        spotGrad.addColorStop(1, "rgba(15,23,42,0.06)");
      }
      ctx.fillStyle = spotGrad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = pal.grid;
      const step = 48;
      for (let gx = step; gx < W; gx += step) {
        for (let gy = step; gy < H; gy += step) {
          ctx.fillRect(gx, gy, 3, 3);
        }
      }
    }

    if (surface === "chalkboard") {
      ctx.fillStyle = "#5c3a21";
      ctx.fillRect(0, H - 22, W, 22);
    }

    // Cinema 3D Gold Storybook Frame (when 3D art active) or subtle studio frame
    ctx.save();
    if (activeSceneBg) {
      roundRect(ctx, 22, 22, W - 44, H - 44, 22);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.strokeStyle = pal.isDark ? "rgba(255,255,255,0.07)" : "rgba(15,23,42,0.07)";
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, W - 48, H - 48);
    }
    ctx.restore();

    ctx.save();
    const enterT = easeOutCubic(p / 0.16);
    if (transitionMode === "zoom") {
      const s = 0.91 + 0.09 * enterT;
      ctx.translate(W / 2, H / 2);
      ctx.scale(s, s);
      ctx.translate(-W / 2, -H / 2);
    } else if (transitionMode === "pan") {
      const dx = (1 - enterT) * 160;
      ctx.translate(dx, 0);
    } else if (transitionMode === "focus") {
      const s = 1 + 0.04 * p;
      ctx.translate(W / 2, H / 2);
      ctx.scale(s, s);
      ctx.translate(-W / 2, -H / 2);
    } else if (transitionMode === "wipe") {
      ctx.beginPath();
      ctx.rect(W * (1 - enterT), 0, W * enterT, H);
      ctx.clip();
    } else if (transitionMode === "fade") {
      ctx.globalAlpha = Math.max(0.15, enterT);
    } else if (transitionMode === "flip") {
      const sx = Math.max(0.08, enterT);
      ctx.translate(W / 2, H / 2);
      ctx.scale(sx, 1);
      ctx.translate(-W / 2, -H / 2);
    }

    const padX = aspect === "9:16" ? 72 : 110;
    const contentW = W - padX * 2;
    let activeTip: { tipX: number; tipY: number } | null = null;

    ctx.font = `800 ${aspect === "9:16" ? 30 : 26}px ${fontFamily}`;
    ctx.direction = "rtl";
    const subjLabel = subject || brandName;
    const countLabel = `شريحة ${slideIndex + 1} / ${totalSlides}`;
    if (activeSceneBg) {
      const sw = Math.min(460, ctx.measureText(subjLabel).width + 46);
      roundRect(ctx, W - padX - sw, 40, sw, 48, 24);
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.fill();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.72)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#fde68a";
      ctx.textAlign = "right";
      ctx.fillText(subjLabel, W - padX - 22, 72);

      const cw = Math.min(260, ctx.measureText(countLabel).width + 44);
      roundRect(ctx, padX, 40, cw, 48, 24);
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.fill();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      ctx.fillText(countLabel, padX + 22, 72);
    } else {
      ctx.fillStyle = pal.subInk;
      ctx.textAlign = "right";
      ctx.fillText(subjLabel, W - padX, 76);

      ctx.textAlign = "left";
      ctx.fillText(countLabel, padX, 76);

      ctx.fillStyle = pal.accent;
      ctx.fillRect(W - padX - 180 * enterT, 96, 180 * enterT, 6);
    }

    // Day 43: Animated Highlighter Sweep across title zone
    if (highlightSweep && slide.layout !== "cover") {
      const sweepT = easeOutCubic(clamp01((p - 0.14) / 0.36));
      if (sweepT > 0.01) {
        const swW = Math.min(contentW * 0.56, 540) * sweepT;
        const swY = aspect === "9:16" ? 196 : 162;
        ctx.save();
        ctx.globalAlpha = pal.isDark ? 0.24 : 0.36;
        roundRect(ctx, W - padX - swW, swY, swW, 38, 12);
        ctx.fillStyle = pal.isDark ? "#fbbf24" : "#fde047";
        ctx.fill();
        ctx.restore();
      }
    }

    const customIcon =
      typeof slide.content?.customIcon === "string"
        ? slide.content.customIcon
        : undefined;
    const iconKey = pickIconForLayout(slide.layout, subject, customIcon);

    if (slide.layout === "cover") {
      const iconSize = aspect === "9:16" ? 260 : 220;
      const iconProg = clamp01(p / 0.35);
      const iconTip = drawProgressiveStrokeIcon(
        ctx,
        iconKey,
        W / 2 - iconSize / 2,
        aspect === "9:16" ? 420 : 190,
        iconSize,
        iconProg,
        pal.accent,
        8
      );
      if (iconProg > 0 && iconProg < 1 && iconTip) activeTip = iconTip;

      const titleY = aspect === "9:16" ? 820 : 540;
      if (activeSceneBg) {
        const bw = Math.min(contentW, aspect === "9:16" ? 900 : 1320);
        const bh = slide.subtitle ? 240 : 160;
        ctx.save();
        roundRect(ctx, W / 2 - bw / 2, titleY - 92, bw, bh, 28);
        ctx.fillStyle = "rgba(8, 13, 26, 0.72)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      ctx.font = `900 ${aspect === "9:16" ? 78 : 84}px ${fontFamily}`;
      ctx.fillStyle = pal.ink;
      const tRes = drawRevealRTLText(ctx, formatScientificText(slide.title), W / 2, titleY, contentW - 80, (p - 0.3) / 0.35, "center");
      if (tRes.active) activeTip = tRes;

      const lineP = easeOutCubic((p - 0.58) / 0.14);
      if (lineP > 0) {
        const lw = Math.min(540, contentW * 0.5) * lineP;
        ctx.fillStyle = pal.accent;
        roundRect(ctx, W / 2 - lw / 2, titleY + 34, lw, 10, 5);
        ctx.fill();
      }

      if (slide.subtitle) {
        ctx.font = `700 ${aspect === "9:16" ? 44 : 42}px ${fontFamily}`;
        ctx.fillStyle = pal.subInk;
        const sRes = drawRevealRTLText(ctx, formatScientificText(slide.subtitle), W / 2, titleY + 120, contentW, (p - 0.65) / 0.25, "center");
        if (sRes.active) activeTip = sRes;
      }
    } else {
      const iconSize = aspect === "9:16" ? 130 : 120;
      const iconProg = clamp01(p / 0.2);
      const iconTip = drawProgressiveStrokeIcon(ctx, iconKey, padX, 130, iconSize, iconProg, pal.accent, 6);
      if (iconProg > 0 && iconProg < 1 && iconTip) activeTip = iconTip;

      if (activeSceneBg) {
        const bannerW = contentW - iconSize - 24;
        const bannerX = W - padX - bannerW;
        const bannerH = slide.subtitle ? 154 : 106;
        ctx.save();
        roundRect(ctx, bannerX, 124, bannerW, bannerH, 22);
        ctx.fillStyle = "rgba(8, 13, 26, 0.76)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
        ctx.lineWidth = 1.8;
        ctx.stroke();
        roundRect(ctx, bannerX + bannerW - 8, 140, 5, bannerH - 32, 3);
        ctx.fillStyle = "#f59e0b";
        ctx.fill();
        ctx.restore();
      }
      const headerRightX = activeSceneBg ? W - padX - 34 : W - padX;
      const headerMaxW = contentW - iconSize - (activeSceneBg ? 92 : 36);
      ctx.font = `900 ${aspect === "9:16" ? 56 : 58}px ${fontFamily}`;
      ctx.fillStyle = pal.ink;
      const tRes = drawRevealRTLText(ctx, formatScientificText(slide.title), headerRightX, 194, headerMaxW, (p - 0.08) / 0.2, "right");
      if (tRes.active) activeTip = tRes;

      if (slide.subtitle) {
        ctx.font = `700 ${aspect === "9:16" ? 34 : 32}px ${fontFamily}`;
        ctx.fillStyle = pal.subInk;
        const sRes = drawRevealRTLText(ctx, formatScientificText(slide.subtitle), headerRightX, 252, headerMaxW, (p - 0.22) / 0.14, "right");
        if (sRes.active) activeTip = sRes;
      }

      const bodyTop = 330;

      if (slide.layout === "bullets") {
        const bullets = Array.isArray(slide.content?.bullets) ? (slide.content.bullets as string[]) : [];
        const rowH = aspect === "9:16" ? 190 : 144;
        bullets.slice(0, 4).forEach((b, i) => {
          const segStart = 0.28 + i * 0.165;
          const itemP = clamp01((p - segStart) / 0.165);
          if (itemP <= 0) return;
          const springT = easeOutBack(clamp01(itemP * 1.45));
          const slideOffX = (1 - springT) * 78;
          const y = bodyTop + i * (rowH + 22);
          const cardX = padX + slideOffX;
          const isCurrent = p >= segStart && p < segStart + 0.18;

          ctx.save();
          ctx.globalAlpha = easeOutCubic(clamp01(itemP * 1.6));

          // 3D deep studio card shadow
          ctx.shadowColor = isCurrent ? "rgba(245, 158, 11, 0.38)" : "rgba(2, 6, 23, 0.45)";
          ctx.shadowBlur = isCurrent ? 26 : 16;
          ctx.shadowOffsetY = 8;
          roundRect(ctx, cardX, y, contentW, rowH, 24);
          ctx.fillStyle = pal.cardBg;
          ctx.fill();
          ctx.shadowColor = "transparent";
          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;

          // Subtle top glass sheen highlight
          const sheen = ctx.createLinearGradient(cardX, y, cardX, y + rowH * 0.46);
          sheen.addColorStop(0, "rgba(255, 255, 255, 0.16)");
          sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
          roundRect(ctx, cardX + 4, y + 4, contentW - 8, rowH * 0.42, 20);
          ctx.fillStyle = sheen;
          ctx.fill();

          // Moving golden cinema reflection sweep when this bullet is active
          if (itemP > 0.08 && itemP < 0.92) {
            ctx.save();
            roundRect(ctx, cardX, y, contentW, rowH, 24);
            ctx.clip();
            const sweepX = cardX + contentW * (1.15 - itemP * 1.4);
            const swGrad = ctx.createLinearGradient(sweepX - 90, y, sweepX + 90, y + rowH);
            swGrad.addColorStop(0, "rgba(253, 224, 71, 0)");
            swGrad.addColorStop(0.5, "rgba(253, 224, 71, 0.22)");
            swGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
            ctx.fillStyle = swGrad;
            ctx.fillRect(sweepX - 110, y, 220, rowH);
            ctx.restore();
          }

          // Crisp border (glowing gold when currently spotlighted)
          roundRect(ctx, cardX, y, contentW, rowH, 24);
          ctx.strokeStyle = isCurrent ? "#fde047" : pal.cardBorder;
          ctx.lineWidth = isCurrent ? 4 : 2.8;
          ctx.stroke();

          // 3D metallic numbered medallion on the right
          const bx = cardX + contentW - 58;
          const by = y + rowH / 2;
          const badgeGrad = ctx.createRadialGradient(bx - 10, by - 12, 4, bx, by, 34);
          if (i % 2 === 0) {
            badgeGrad.addColorStop(0, "#fef08a");
            badgeGrad.addColorStop(0.55, pal.accent);
            badgeGrad.addColorStop(1, "#b45309");
          } else {
            badgeGrad.addColorStop(0, "#93c5fd");
            badgeGrad.addColorStop(0.55, pal.accent2);
            badgeGrad.addColorStop(1, "#1e3a8a");
          }
          ctx.beginPath();
          ctx.arc(bx, by, 32, 0, Math.PI * 2);
          ctx.fillStyle = badgeGrad;
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.65)";
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.fillStyle = "#ffffff";
          ctx.font = `900 32px ${fontFamily}`;
          ctx.textAlign = "center";
          ctx.fillText(String(i + 1), bx, by + 11);
          ctx.restore();

          // Smart 2-line Arabic wrap so long bullets stay crisp and never squish
          const cleanB = formatScientificText(b);
          const maxTextW = contentW - 148;
          ctx.font = `800 ${aspect === "9:16" ? 36 : 38}px ${fontFamily}`;
          ctx.fillStyle = pal.ink;
          if (ctx.measureText(cleanB).width > maxTextW && cleanB.includes(" ")) {
            const wordsB = cleanB.split(/\s+/);
            const mid = Math.ceil(wordsB.length / 2);
            const l1 = wordsB.slice(0, mid).join(" ");
            const l2 = wordsB.slice(mid).join(" ");
            const r1 = drawRevealRTLText(ctx, l1, cardX + contentW - 114, y + rowH * 0.39 + 8, maxTextW, itemP * 1.4, "right");
            const r2 = drawRevealRTLText(ctx, l2, cardX + contentW - 114, y + rowH * 0.72 + 8, maxTextW, (itemP - 0.35) * 1.55, "right");
            if (r2.active) activeTip = r2;
            else if (r1.active) activeTip = r1;
          } else {
            const res = drawRevealRTLText(ctx, cleanB, cardX + contentW - 114, y + rowH / 2 + 13, maxTextW, itemP, "right");
            if (res.active) activeTip = res;
          }
        });
      } else if (slide.layout === "compare") {
        const leftTitle = formatScientificText(String(slide.content?.leftTitle || "الطرف الأول"));
        const rightTitle = formatScientificText(String(slide.content?.rightTitle || "الطرف الثاني"));
        const leftItems = Array.isArray(slide.content?.leftItems) ? (slide.content.leftItems as string[]) : [];
        const rightItems = Array.isArray(slide.content?.rightItems) ? (slide.content.rightItems as string[]) : [];
        const colW = (contentW - 48) / 2;
        const cardH = aspect === "9:16" ? 760 : 580;

        const c1P = clamp01((p - 0.3) / 0.3);
        if (c1P > 0) {
          const c1Spring = easeOutBack(clamp01(c1P * 1.4));
          const rx = W - padX - colW + (1 - c1Spring) * 70;
          ctx.save();
          ctx.globalAlpha = easeOutCubic(clamp01(c1P * 1.5));
          ctx.shadowColor = "rgba(2, 6, 23, 0.5)";
          ctx.shadowBlur = 24;
          ctx.shadowOffsetY = 10;
          roundRect(ctx, rx, bodyTop, colW, cardH, 28);
          ctx.fillStyle = pal.cardBg;
          ctx.fill();
          ctx.shadowColor = "transparent";
          const sh1 = ctx.createLinearGradient(rx, bodyTop, rx, bodyTop + 130);
          sh1.addColorStop(0, "rgba(255,255,255,0.16)");
          sh1.addColorStop(1, "rgba(255,255,255,0)");
          roundRect(ctx, rx + 5, bodyTop + 5, colW - 10, 120, 22);
          ctx.fillStyle = sh1;
          ctx.fill();
          roundRect(ctx, rx, bodyTop, colW, cardH, 28);
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.restore();

          ctx.font = `900 42px ${fontFamily}`;
          ctx.fillStyle = pal.accent;
          const r1 = drawRevealRTLText(ctx, leftTitle, rx + colW - 34, bodyTop + 72, colW - 68, c1P, "right");
          if (r1.active) activeTip = r1;

          ctx.font = `700 34px ${fontFamily}`;
          ctx.fillStyle = pal.ink;
          leftItems.slice(0, 4).forEach((it, idx) => {
            const r = drawRevealRTLText(ctx, `• ${formatScientificText(it)}`, rx + colW - 34, bodyTop + 160 + idx * 96, colW - 68, (c1P - idx * 0.2) / 0.4, "right");
            if (r.active) activeTip = r;
          });
        }

        const c2P = clamp01((p - 0.58) / 0.32);
        if (c2P > 0) {
          const c2Spring = easeOutBack(clamp01(c2P * 1.4));
          const lx = padX - (1 - c2Spring) * 70;
          ctx.save();
          ctx.globalAlpha = easeOutCubic(clamp01(c2P * 1.5));
          ctx.shadowColor = "rgba(2, 6, 23, 0.5)";
          ctx.shadowBlur = 24;
          ctx.shadowOffsetY = 10;
          roundRect(ctx, lx, bodyTop, colW, cardH, 28);
          ctx.fillStyle = pal.cardBg;
          ctx.fill();
          ctx.shadowColor = "transparent";
          const sh2 = ctx.createLinearGradient(lx, bodyTop, lx, bodyTop + 130);
          sh2.addColorStop(0, "rgba(255,255,255,0.16)");
          sh2.addColorStop(1, "rgba(255,255,255,0)");
          roundRect(ctx, lx + 5, bodyTop + 5, colW - 10, 120, 22);
          ctx.fillStyle = sh2;
          ctx.fill();
          roundRect(ctx, lx, bodyTop, colW, cardH, 28);
          ctx.strokeStyle = pal.accent2;
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.restore();

          ctx.font = `900 42px ${fontFamily}`;
          ctx.fillStyle = pal.accent2;
          const r2 = drawRevealRTLText(ctx, rightTitle, lx + colW - 34, bodyTop + 72, colW - 68, c2P, "right");
          if (r2.active) activeTip = r2;

          ctx.font = `700 34px ${fontFamily}`;
          ctx.fillStyle = pal.ink;
          rightItems.slice(0, 4).forEach((it, idx) => {
            const r = drawRevealRTLText(ctx, `• ${formatScientificText(it)}`, lx + colW - 34, bodyTop + 160 + idx * 96, colW - 68, (c2P - idx * 0.2) / 0.4, "right");
            if (r.active) activeTip = r;
          });
        }
      } else if (slide.layout === "timeline") {
        const steps = Array.isArray(slide.content?.steps) ? (slide.content.steps as string[]) : [];
        const count = Math.max(1, Math.min(3, steps.length));
        const boxW = (contentW - (count - 1) * 36) / count;
        const boxH = aspect === "9:16" ? 560 : 440;

        steps.slice(0, 3).forEach((st, i) => {
          const sp = clamp01((p - (0.3 + i * 0.2)) / 0.2);
          if (sp <= 0) return;
          const x = W - padX - boxW * (i + 1) - i * 36;
          const y = bodyTop + 40;
          ctx.save();
          ctx.globalAlpha = easeOutCubic(sp);
          roundRect(ctx, x, y, boxW, boxH, 28);
          ctx.fillStyle = pal.cardBg;
          ctx.fill();
          ctx.strokeStyle = pal.cardBorder;
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.arc(x + boxW / 2, y + 74, 42, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `900 40px ${fontFamily}`;
          ctx.textAlign = "center";
          ctx.fillText(String(i + 1), x + boxW / 2, y + 88);
          ctx.restore();

          ctx.font = `700 36px ${fontFamily}`;
          ctx.fillStyle = pal.ink;
          const res = drawRevealRTLText(ctx, formatScientificText(st), x + boxW / 2, y + 220, boxW - 44, sp, "center");
          if (res.active) activeTip = res;
        });
      } else if (slide.layout === "rule") {
        // Day 16: Scientific/Math/Chemical Formula Renderer with true stacked fractions
        const rp = clamp01((p - 0.3) / 0.45);
        if (rp > 0) {
          const boxH = aspect === "9:16" ? 600 : 460;
          ctx.save();
          ctx.globalAlpha = easeOutCubic(rp);
          roundRect(ctx, padX, bodyTop + 30, contentW, boxH, 34);
          ctx.fillStyle = pal.cardBg;
          ctx.fill();
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.restore();

          const rawFormula = String(slide.content?.formula || slide.content?.ruleMain || "");
          const frac = extractStackedFraction(rawFormula);

          if (frac) {
            ctx.save();
            ctx.globalAlpha = easeOutCubic(rp);
            const cy = bodyTop + 210;
            ctx.font = `900 ${aspect === "9:16" ? 44 : 50}px ${fontFamily}`;
            ctx.fillStyle = pal.ink;
            ctx.textAlign = "center";
            ctx.direction = "rtl";

            const numW = ctx.measureText(frac.numerator).width;
            const denW = ctx.measureText(frac.denominator).width;
            const barW = Math.max(160, Math.min(contentW * 0.45, Math.max(numW, denW) + 56));
            const fracX = W / 2;

            if (frac.prefix) {
              ctx.textAlign = "right";
              ctx.fillText(frac.prefix, fracX + barW / 2 + 26 + ctx.measureText(frac.prefix).width, cy + 12);
            }
            if (frac.suffix) {
              ctx.textAlign = "left";
              ctx.fillText(frac.suffix, fracX - barW / 2 - 26 - ctx.measureText(frac.suffix).width, cy + 12);
            }

            ctx.textAlign = "center";
            ctx.fillStyle = pal.accent;
            ctx.fillText(frac.numerator, fracX, cy - 26, barW);

            ctx.fillStyle = pal.ink;
            roundRect(ctx, fracX - (barW * rp) / 2, cy - 4, barW * rp, 6, 3);
            ctx.fill();

            ctx.fillStyle = pal.accent2;
            ctx.fillText(frac.denominator, fracX, cy + 54, barW);
            ctx.restore();
            if (rp < 0.99) activeTip = { tipX: W / 2 - (barW * rp) / 2, tipY: cy };
          } else {
            ctx.font = `900 ${aspect === "9:16" ? 54 : 58}px ${fontFamily}`;
            ctx.fillStyle = pal.ink;
            const r1 = drawRevealRTLText(
              ctx,
              formatScientificText(rawFormula),
              W / 2,
              bodyTop + 210,
              contentW - 80,
              rp,
              "center"
            );
            if (r1.active) activeTip = r1;
          }

          const rawEx = String(slide.content?.example || slide.content?.ruleSub || "");
          if (rawEx) {
            ctx.font = `700 38px ${fontFamily}`;
            ctx.fillStyle = pal.accent2;
            const r2 = drawRevealRTLText(
              ctx,
              `مثال: ${formatScientificText(rawEx)}`,
              W / 2,
              bodyTop + 360,
              contentW - 80,
              (p - 0.65) / 0.25,
              "center"
            );
            if (r2.active) activeTip = r2;
          }
        }
      } else if (slide.layout === "mindmap") {
        // Day 17: Hand-Drawn Animated Mind-Map Layout (Central Hub + up to 6 Radiating Branches)
        const centerTopic = formatScientificText(
          String(slide.content?.centerTopic || slide.title || "الفكرة الرئيسية")
        );
        const branches = Array.isArray(slide.content?.branches)
          ? (slide.content.branches as string[]).filter((b) => b.trim()).slice(0, 6)
          : ["الفرع الأول", "الفرع الثاني", "الفرع الثالث", "الفرع الرابع"];

        const cx = W / 2;
        const cy = aspect === "9:16" ? bodyTop + 560 : bodyTop + 320;
        const hubW = aspect === "9:16" ? 360 : 380;
        const hubH = 128;

        const hubP = easeOutCubic(clamp01((p - 0.22) / 0.16));
        const branchColors = [pal.accent, pal.accent2, "#10b981", "#ec4899", "#8b5cf6", "#f59e0b"];

        // Draw radiating branches first (behind hub)
        const count = Math.max(1, branches.length);
        branches.forEach((br, idx) => {
          const bStart = 0.36 + (idx / count) * 0.5;
          const bProg = clamp01((p - bStart) / 0.16);
          if (bProg <= 0) return;

          const angle =
            aspect === "9:16"
              ? (-Math.PI / 2) + (idx / count) * Math.PI * 2 + 0.35
              : (idx % 2 === 0 ? -1 : 1) * (0.55 + Math.floor(idx / 2) * 0.62) + (idx % 2 === 0 ? Math.PI : 0);

          const radX = aspect === "9:16" ? 330 : 600;
          const radY = aspect === "9:16" ? 420 : 235;
          let tx = cx + Math.cos(angle) * radX;
          let ty = cy + Math.sin(angle) * radY;

          // Clean balanced placement for 16:9 (left & right columns)
          if (aspect === "16:9") {
            const isRight = idx % 2 === 0;
            const row = Math.floor(idx / 2);
            const totalPerSide = Math.ceil(count / 2);
            const ySpread = totalPerSide === 1 ? 0 : (row / (totalPerSide - 1) - 0.5) * 440;
            tx = isRight ? W - padX - 240 : padX + 240;
            ty = cy + ySpread;
          }

          const col = branchColors[idx % branchColors.length];
          const midX = cx + (tx - cx) * 0.5;
          const midY = cy + (ty - cy) * 0.18;

          // Progressive curved branch line
          const curX = (1 - bProg) * (1 - bProg) * cx + 2 * (1 - bProg) * bProg * midX + bProg * bProg * tx;
          const curY = (1 - bProg) * (1 - bProg) * cy + 2 * (1 - bProg) * bProg * midY + bProg * bProg * ty;

          ctx.save();
          ctx.strokeStyle = col;
          ctx.lineWidth = 7;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.quadraticCurveTo(
            cx + (midX - cx) * bProg,
            cy + (midY - cy) * bProg,
            curX,
            curY
          );
          ctx.stroke();

          if (bProg < 0.99) {
            activeTip = { tipX: curX, tipY: curY };
          }

          // Branch Node Pill
          const nodeAlpha = easeOutCubic(clamp01((bProg - 0.45) / 0.55));
          if (nodeAlpha > 0.01) {
            const nw = aspect === "9:16" ? 310 : 410;
            const nh = 92;
            ctx.globalAlpha = nodeAlpha;
            roundRect(ctx, tx - nw / 2, ty - nh / 2, nw, nh, 24);
            ctx.fillStyle = pal.cardBg;
            ctx.fill();
            ctx.strokeStyle = col;
            ctx.lineWidth = 4;
            ctx.stroke();

            ctx.fillStyle = pal.ink;
            ctx.font = `800 ${aspect === "9:16" ? 30 : 32}px ${fontFamily}`;
            ctx.textAlign = "center";
            ctx.direction = "rtl";
            ctx.fillText(formatScientificText(br), tx, ty + 11, nw - 32);
          }
          ctx.restore();
        });

        // Draw Central Hub on top
        if (hubP > 0.01) {
          ctx.save();
          ctx.globalAlpha = hubP;
          ctx.shadowColor = "rgba(0,0,0,0.3)";
          ctx.shadowBlur = 24;
          roundRect(ctx, cx - (hubW * hubP) / 2, cy - (hubH * hubP) / 2, hubW * hubP, hubH * hubP, 36);
          ctx.fillStyle = pal.accent;
          ctx.fill();
          ctx.shadowColor = "transparent";
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 5;
          ctx.stroke();

          ctx.fillStyle = "#ffffff";
          ctx.font = `900 ${aspect === "9:16" ? 38 : 42}px ${fontFamily}`;
          ctx.textAlign = "center";
          ctx.direction = "rtl";
          ctx.fillText(centerTopic, cx, cy + 14, hubW - 36);
          ctx.restore();
        }
      } else if (slide.layout === "bilingual") {
        // Day 34: Bilingual Arabic (RTL right) + English (LTR left) Split Slide
        const arText = formatScientificText(String(slide.content?.arText || "الشرح بالعربية"));
        const enText = String(slide.content?.enText || "English Explanation");
        const arNote = formatScientificText(String(slide.content?.arNote || ""));
        const enNote = String(slide.content?.enNote || "");
        const colW = (contentW - 44) / 2;
        const cardH = aspect === "9:16" ? 640 : 480;

        // Arabic Card (Right)
        const p1 = clamp01((p - 0.25) / 0.3);
        if (p1 > 0) {
          const rx = W - padX - colW;
          ctx.save();
          ctx.globalAlpha = easeOutCubic(p1);
          roundRect(ctx, rx, bodyTop + 20, colW, cardH, 28);
          ctx.fillStyle = pal.cardBg;
          ctx.fill();
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 4;
          ctx.stroke();

          ctx.fillStyle = pal.accent;
          ctx.font = `900 32px ${fontFamily}`;
          ctx.textAlign = "center";
          ctx.direction = "rtl";
          ctx.fillText("العربية 🇪🇬", rx + colW / 2, bodyTop + 88);

          ctx.fillStyle = pal.ink;
          ctx.font = `900 ${aspect === "9:16" ? 42 : 46}px ${fontFamily}`;
          ctx.fillText(arText, rx + colW / 2, bodyTop + cardH * 0.45, colW - 50);

          if (arNote) {
            ctx.fillStyle = pal.subInk;
            ctx.font = `700 ${aspect === "9:16" ? 30 : 32}px ${fontFamily}`;
            ctx.fillText(arNote, rx + colW / 2, bodyTop + cardH * 0.72, colW - 50);
          }
          ctx.restore();
        }

        // English Card (Left, LTR)
        const p2 = clamp01((p - 0.52) / 0.32);
        if (p2 > 0) {
          const lx = padX;
          ctx.save();
          ctx.globalAlpha = easeOutCubic(p2);
          roundRect(ctx, lx, bodyTop + 20, colW, cardH, 28);
          ctx.fillStyle = pal.cardBg;
          ctx.fill();
          ctx.strokeStyle = pal.accent2;
          ctx.lineWidth = 4;
          ctx.stroke();

          ctx.fillStyle = pal.accent2;
          ctx.font = `900 32px ${fontFamily}`;
          ctx.textAlign = "center";
          ctx.direction = "ltr";
          ctx.fillText("English 🇬🇧", lx + colW / 2, bodyTop + 88);

          ctx.fillStyle = pal.ink;
          ctx.font = `900 ${aspect === "9:16" ? 40 : 44}px sans-serif`;
          ctx.fillText(enText, lx + colW / 2, bodyTop + cardH * 0.45, colW - 50);

          if (enNote) {
            ctx.fillStyle = pal.subInk;
            ctx.font = `700 ${aspect === "9:16" ? 28 : 30}px sans-serif`;
            ctx.fillText(enNote, lx + colW / 2, bodyTop + cardH * 0.72, colW - 50);
          }
          ctx.restore();
        }
      } else if (slide.layout === "chart") {
        // Day 41: Animated Bar / Pie / Line Chart Slide
        const chartType = String(slide.content?.chartType || "bar");
        const rawItems = Array.isArray(slide.content?.chartData)
          ? (slide.content.chartData as Array<{ label: string; value: number }>)
          : [];
        const items =
          rawItems.length > 0
            ? rawItems
            : [
                { label: "مصر", value: 85 },
                { label: "السعودية", value: 72 },
                { label: "المغرب", value: 64 },
                { label: "الإمارات", value: 91 },
              ];
        const chartColors = [pal.accent, pal.accent2, "#10b981", "#ec4899", "#f59e0b", "#38bdf8"];
        const animP = easeOutCubic(clamp01((p - 0.22) / 0.58));
        const maxVal = Math.max(1, ...items.map((it) => Number(it.value) || 0));
        const chartAreaTop = bodyTop + 36;
        const chartAreaH = aspect === "9:16" ? 560 : 410;

        ctx.save();
        roundRect(ctx, padX, chartAreaTop - 20, contentW, chartAreaH + 60, 28);
        ctx.fillStyle = pal.cardBg;
        ctx.fill();
        ctx.strokeStyle = pal.cardBorder;
        ctx.lineWidth = 3;
        ctx.stroke();

        if (chartType === "pie") {
          const total = Math.max(1, items.reduce((s, it) => s + Math.max(0, Number(it.value) || 0), 0));
          const cx = aspect === "9:16" ? W / 2 : padX + contentW * 0.34;
          const cy = chartAreaTop + chartAreaH * 0.48;
          const r = aspect === "9:16" ? 180 : 155;
          let startAngle = -Math.PI / 2;

          items.forEach((it, idx) => {
            const val = Math.max(0, Number(it.value) || 0);
            const sliceAngle = (val / total) * Math.PI * 2 * animP;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, r, startAngle, startAngle + sliceAngle);
            ctx.closePath();
            ctx.fillStyle = chartColors[idx % chartColors.length];
            ctx.fill();
            startAngle += sliceAngle;
          });

          // Inner donut hole
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.48, 0, Math.PI * 2);
          ctx.fillStyle = pal.cardBg;
          ctx.fill();

          ctx.fillStyle = pal.ink;
          ctx.font = `900 32px ${fontFamily}`;
          ctx.textAlign = "center";
          ctx.fillText(`${Math.round(animP * 100)}%`, cx, cy + 12);

          // Legend
          const legX = aspect === "9:16" ? W - padX - 80 : W - padX - 60;
          const legStartY = aspect === "9:16" ? chartAreaTop + chartAreaH - 40 : chartAreaTop + 65;
          ctx.textAlign = "right";
          ctx.direction = "rtl";
          items.slice(0, 6).forEach((it, idx) => {
            const ly = legStartY + idx * (aspect === "9:16" ? 42 : 52);
            const col = chartColors[idx % chartColors.length];
            roundRect(ctx, legX - 24, ly - 18, 24, 24, 6);
            ctx.fillStyle = col;
            ctx.fill();
            ctx.fillStyle = pal.ink;
            ctx.font = `800 26px ${fontFamily}`;
            const pct = Math.round((Math.max(0, Number(it.value) || 0) / total) * 100);
            ctx.fillText(`${it.label} (${pct}%)`, legX - 38, ly + 2);
          });
        } else if (chartType === "line") {
          const innerPadX = 90;
          const innerPadY = 50;
          const plotW = contentW - innerPadX * 2;
          const plotH = chartAreaH - innerPadY * 2;
          const plotX = padX + innerPadX;
          const plotY = chartAreaTop + innerPadY;

          // Subtle horizontal gridlines
          ctx.strokeStyle = pal.grid;
          ctx.lineWidth = 2;
          for (let g = 0; g <= 4; g++) {
            const gy = plotY + (plotH / 4) * g;
            ctx.beginPath();
            ctx.moveTo(plotX, gy);
            ctx.lineTo(plotX + plotW, gy);
            ctx.stroke();
          }

          const pts = items.map((it, idx) => {
            const px =
              items.length === 1
                ? plotX + plotW / 2
                : plotX + (plotW / (items.length - 1)) * idx;
            const norm = Math.max(0, Number(it.value) || 0) / maxVal;
            const py = plotY + plotH - norm * plotH * animP;
            return { x: px, y: py, label: it.label, value: Number(it.value) || 0 };
          });

          const visibleCount = Math.max(1, Math.ceil(pts.length * animP));
          ctx.beginPath();
          pts.slice(0, visibleCount).forEach((pt, i) => {
            if (i === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 7;
          ctx.lineJoin = "round";
          ctx.stroke();

          pts.slice(0, visibleCount).forEach((pt, idx) => {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 12, 0, Math.PI * 2);
            ctx.fillStyle = chartColors[idx % chartColors.length];
            ctx.fill();
            ctx.strokeStyle = pal.cardBg;
            ctx.lineWidth = 4;
            ctx.stroke();

            ctx.fillStyle = pal.ink;
            ctx.font = `900 26px ${fontFamily}`;
            ctx.textAlign = "center";
            ctx.fillText(String(Math.round(pt.value * animP)), pt.x, pt.y - 22);
            ctx.fillStyle = pal.subInk;
            ctx.font = `700 24px ${fontFamily}`;
            ctx.fillText(pt.label, pt.x, plotY + plotH + 38, 130);
          });
        } else {
          // Animated Bar Chart (default)
          const count = Math.min(6, items.length);
          const innerPadX = 70;
          const plotW = contentW - innerPadX * 2;
          const barSlot = plotW / count;
          const barW = Math.min(110, barSlot * 0.62);
          const baseLineY = chartAreaTop + chartAreaH - 50;
          const maxBarH = chartAreaH - 120;

          ctx.strokeStyle = pal.cardBorder;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(padX + innerPadX, baseLineY);
          ctx.lineTo(W - padX - innerPadX, baseLineY);
          ctx.stroke();

          items.slice(0, count).forEach((it, idx) => {
            const val = Math.max(0, Number(it.value) || 0);
            const ratio = val / maxVal;
            const barH = Math.max(12, ratio * maxBarH * animP);
            const bx = padX + innerPadX + barSlot * idx + (barSlot - barW) / 2;
            const by = baseLineY - barH;
            const col = chartColors[idx % chartColors.length];

            roundRect(ctx, bx, by, barW, barH, 16);
            ctx.fillStyle = col;
            ctx.fill();

            ctx.fillStyle = pal.ink;
            ctx.font = `900 28px ${fontFamily}`;
            ctx.textAlign = "center";
            ctx.fillText(String(Math.round(val * animP)), bx + barW / 2, by - 14);

            ctx.fillStyle = pal.subInk;
            ctx.font = `800 24px ${fontFamily}`;
            ctx.fillText(it.label, bx + barW / 2, baseLineY + 38, barSlot - 10);
          });
        }
        ctx.restore();
      } else if (slide.layout === "table") {
        // Day 47: Smart Animated Comparison Table (draws row-by-row)
        const rawRows = Array.isArray(slide.content?.tableRows)
          ? (slide.content.tableRows as string[][])
          : [];
        const rows =
          rawRows.length > 0
            ? rawRows
            : [
                ["وجه المقارنة", "أمريكا الشمالية", "أمريكا الجنوبية"],
                ["الجبال", "روكي والأبالاش", "الأنديز"],
                ["السهول الفيضية", "المسيسيبي", "الأمازون ولابلاتا"],
                ["الهضاب", "لبرادور والمكسيك", "البرازيل وبتاجونيا"],
              ];
        const colCount = Math.max(2, Math.max(...rows.map((r) => r.length)));
        const rowCount = Math.min(6, rows.length);
        const tblTop = bodyTop + 26;
        const tblH = aspect === "9:16" ? 640 : 450;
        const rowH = Math.floor(tblH / rowCount);
        const colW = contentW / colCount;

        ctx.save();
        roundRect(ctx, padX, tblTop, contentW, rowH * rowCount, 24);
        ctx.fillStyle = pal.cardBg;
        ctx.fill();
        ctx.strokeStyle = pal.cardBorder;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.clip();

        rows.slice(0, rowCount).forEach((row, rIdx) => {
          const rp = easeOutCubic(clamp01((p - 0.16 - rIdx * 0.12) / 0.24));
          if (rp <= 0) return;
          const ry = tblTop + rIdx * rowH;
          ctx.save();
          ctx.globalAlpha = rp;

          if (rIdx === 0) {
            ctx.fillStyle = pal.accent;
            ctx.fillRect(padX, ry, contentW, rowH);
          } else if (rIdx % 2 === 0) {
            ctx.fillStyle = pal.isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.04)";
            ctx.fillRect(padX, ry, contentW, rowH);
          }

          if (rIdx > 0) {
            ctx.strokeStyle = pal.cardBorder;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(padX, ry);
            ctx.lineTo(padX + contentW, ry);
            ctx.stroke();
          }

          for (let cIdx = 0; cIdx < colCount; cIdx++) {
            const cellText = formatScientificText(String(row[cIdx] || ""));
            // RTL column order: cIdx=0 on the right
            const cx = W - padX - colW * cIdx - colW / 2;
            if (cIdx > 0) {
              const divX = W - padX - colW * cIdx;
              ctx.strokeStyle = rIdx === 0 ? "rgba(255,255,255,0.35)" : pal.cardBorder;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(divX, ry);
              ctx.lineTo(divX, ry + rowH);
              ctx.stroke();
            }
            ctx.fillStyle = rIdx === 0 ? "#0b1120" : pal.ink;
            ctx.font = `${rIdx === 0 ? 900 : 700} ${aspect === "9:16" ? 26 : 30}px ${fontFamily}`;
            ctx.textAlign = "center";
            ctx.direction = "rtl";
            ctx.fillText(cellText, cx, ry + rowH / 2 + 10, colW - 22);
          }
          ctx.restore();
        });
        ctx.restore();
      } else if (slide.layout === "endscreen") {
        // Day 49: YouTube End Screen Layout (2 Video Slots + Subscribe CTA)
        const cardGap = 40;
        const boxW = aspect === "9:16" ? contentW * 0.9 : (contentW - cardGap) / 2;
        const boxH = aspect === "9:16" ? 250 : 285;
        const ep = easeOutCubic(clamp01((p - 0.14) / 0.35));

        const slots = [
          {
            label: String(slide.content?.nextLabel || "الفيديو التالي الموصى به ▶"),
            sub: "اضغط للمشاهدة ومتابعة السلسلة",
            color: pal.accent,
          },
          {
            label: String(slide.content?.playlistLabel || "قائمة تشغيل الوحدة الكاملة 📚"),
            sub: "كل دروس المنهج بالترتيب",
            color: pal.accent2,
          },
        ];

        slots.forEach((slot, i) => {
          const sx =
            aspect === "9:16"
              ? (W - boxW) / 2
              : i === 0
              ? W - padX - boxW
              : padX;
          const sy =
            aspect === "9:16"
              ? bodyTop + 10 + i * (boxH + 34)
              : bodyTop + 20;

          ctx.save();
          ctx.globalAlpha = ep;
          roundRect(ctx, sx, sy, boxW, boxH, 28);
          ctx.fillStyle = pal.cardBg;
          ctx.fill();
          ctx.setLineDash([14, 10]);
          ctx.strokeStyle = slot.color;
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = slot.color;
          ctx.font = `900 ${aspect === "9:16" ? 30 : 32}px ${fontFamily}`;
          ctx.textAlign = "center";
          ctx.direction = "rtl";
          ctx.fillText(slot.label, sx + boxW / 2, sy + boxH * 0.45, boxW - 40);

          ctx.fillStyle = pal.subInk;
          ctx.font = `700 ${aspect === "9:16" ? 24 : 25}px ${fontFamily}`;
          ctx.fillText(slot.sub, sx + boxW / 2, sy + boxH * 0.68, boxW - 40);
          ctx.restore();
        });

        // Subscribe Pill CTA
        const subP = easeOutCubic(clamp01((p - 0.42) / 0.3));
        if (subP > 0) {
          const pillW = Math.min(contentW * 0.78, 680);
          const pillH = 88;
          const px = (W - pillW) / 2;
          const py = aspect === "9:16" ? bodyTop + 610 : bodyTop + 345;
          ctx.save();
          ctx.globalAlpha = subP;
          roundRect(ctx, px, py, pillW, pillH, 44);
          ctx.fillStyle = "#ef4444";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `900 ${aspect === "9:16" ? 30 : 34}px ${fontFamily}`;
          ctx.textAlign = "center";
          ctx.direction = "rtl";
          ctx.fillText(
            `اشترك في قناة ${brandName || "أستاذ موشن"} + اختبر نفسك بالرابط!`,
            W / 2,
            py + 56,
            pillW - 40
          );
          ctx.restore();
        }
      } else if (slide.layout === "stats") {
        const stats = Array.isArray(slide.content?.stats)
          ? (slide.content.stats as Array<{ value: string; label: string }>)
          : [];
        const count = Math.max(1, Math.min(3, stats.length));
        const boxW = (contentW - (count - 1) * 32) / count;
        const boxH = 420;
        stats.slice(0, 3).forEach((st, i) => {
          const sp = clamp01((p - (0.3 + i * 0.18)) / 0.2);
          if (sp <= 0) return;
          const x = W - padX - boxW * (i + 1) - i * 32;
          const y = bodyTop + 60;
          ctx.save();
          ctx.globalAlpha = easeOutCubic(sp);
          roundRect(ctx, x, y, boxW, boxH, 28);
          ctx.fillStyle = pal.cardBg;
          ctx.fill();
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.restore();

          ctx.font = `900 72px ${fontFamily}`;
          ctx.fillStyle = pal.accent;
          const r1 = drawRevealRTLText(ctx, formatScientificText(st.value), x + boxW / 2, y + 185, boxW - 36, sp, "center");
          if (r1.active) activeTip = r1;

          ctx.font = `700 34px ${fontFamily}`;
          ctx.fillStyle = pal.ink;
          drawRevealRTLText(ctx, formatScientificText(st.label), x + boxW / 2, y + 290, boxW - 36, sp, "center");
        });
      } else if (slide.layout === "quiz") {
        const qText = formatScientificText(String(slide.content?.quizQ || ""));
        const opts = Array.isArray(slide.content?.quizOpts) ? (slide.content.quizOpts as string[]) : [];
        const correct = Number(slide.content?.quizCorrect ?? 0);
        const revealAnswer = p >= 0.78;

        ctx.font = `900 ${aspect === "9:16" ? 44 : 46}px ${fontFamily}`;
        ctx.fillStyle = pal.ink;
        const qRes = drawRevealRTLText(ctx, qText, W - padX, bodyTop + 44, contentW, (p - 0.26) / 0.18, "right");
        if (qRes.active) activeTip = qRes;

        opts.slice(0, 3).forEach((opt, i) => {
          const op = clamp01((p - (0.42 + i * 0.11)) / 0.12);
          if (op <= 0) return;
          const y = bodyTop + 115 + i * 150;
          const isWinner = revealAnswer && i === correct;

          ctx.save();
          ctx.globalAlpha = easeOutCubic(op);
          roundRect(ctx, padX, y, contentW, 122, 24);
          ctx.fillStyle = isWinner ? "rgba(16, 185, 129, 0.25)" : pal.cardBg;
          ctx.fill();
          ctx.strokeStyle = isWinner ? "#10b981" : pal.cardBorder;
          ctx.lineWidth = isWinner ? 6 : 3;
          ctx.stroke();
          ctx.restore();

          ctx.font = `700 38px ${fontFamily}`;
          ctx.fillStyle = isWinner ? "#10b981" : pal.ink;
          const r = drawRevealRTLText(ctx, `${isWinner ? "✓ " : `${i + 1}) `}${formatScientificText(opt)}`, W - padX - 36, y + 74, contentW - 72, op, "right");
          if (r.active) activeTip = r;
        });
      }
    }

    // Day 8: Custom Slide Diagram / Map Image Card with Progressive Wipe Reveal
    const customImg =
      slideImgSrc && loadedImgRef.current.src === slideImgSrc
        ? loadedImgRef.current.img
        : null;
    if (customImg && customImg.naturalWidth > 0) {
      const imgReveal = easeOutCubic(clamp01((p - 0.14) / 0.34));
      if (imgReveal > 0.01) {
        const cardW = aspect === "9:16" ? contentW : 520;
        const cardH = aspect === "9:16" ? 410 : 310;
        const cardX = padX;
        const cardY = aspect === "9:16" ? H - cardH - 120 : H - cardH - 86;

        ctx.save();
        ctx.globalAlpha = imgReveal;
        ctx.shadowColor = "rgba(0,0,0,0.32)";
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 8;
        roundRect(ctx, cardX, cardY, cardW, cardH, 24);
        ctx.fillStyle = pal.isDark ? "#0b1120" : "#ffffff";
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.beginPath();
        const clipW = cardW * imgReveal;
        ctx.rect(cardX + (cardW - clipW), cardY, clipW, cardH);
        ctx.clip();

        const pad = 12;
        const availW = cardW - pad * 2;
        const availH = cardH - pad * 2;
        const scale = Math.min(
          availW / customImg.naturalWidth,
          availH / customImg.naturalHeight
        );
        const dw = customImg.naturalWidth * scale;
        const dh = customImg.naturalHeight * scale;
        const kbScale = kenBurns ? 1 + 0.08 * p : 1;
        const kbPanX = kenBurns ? (p - 0.5) * 24 : 0;
        const kbPanY = kenBurns ? (p - 0.5) * 14 : 0;
        const kw = dw * kbScale;
        const kh = dh * kbScale;
        const dx = cardX + (cardW - kw) / 2 - kbPanX;
        const dy = cardY + (cardH - kh) / 2 - kbPanY;
        ctx.drawImage(customImg, dx, dy, kw, kh);
        ctx.restore();
      }
    }

    // Day 46: Animated Educational Rubber Stamp Badge
    const stampKey = String(slide.content?.stamp || "none");
    const STAMP_MAP: Record<string, { text: string; color: string }> = {
      exam: { text: "سؤال امتحان!", color: "#ef4444" },
      important: { text: "مهم جداً ★", color: "#f59e0b" },
      warning: { text: "انتبه!", color: "#f97316" },
      golden: { text: "الخلاصة الذهبية", color: "#10b981" },
      tip: { text: "معلومة سريعة", color: "#0ea5e9" },
    };
    const stampInfo = STAMP_MAP[stampKey];
    if (stampInfo && p >= 0.30) {
      const st = clamp01((p - 0.30) / 0.18);
      const ease = 1 - Math.pow(1 - st, 3);
      const slamScale = 2.0 - 1.0 * ease;
      const sx = aspect === "9:16" ? 210 : 250;
      const sy = aspect === "9:16" ? 185 : 175;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.16);
      ctx.scale(slamScale, slamScale);
      ctx.globalAlpha = Math.min(0.95, st * 1.4);

      const bw = 260;
      const bh = 74;
      roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 14);
      ctx.fillStyle = pal.isDark ? "rgba(11,17,32,0.72)" : "rgba(255,255,255,0.88)";
      ctx.fill();
      ctx.strokeStyle = stampInfo.color;
      ctx.lineWidth = 6;
      ctx.stroke();

      roundRect(ctx, -bw / 2 + 8, -bh / 2 + 8, bw - 16, bh - 16, 10);
      ctx.strokeStyle = stampInfo.color;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = stampInfo.color;
      ctx.font = `900 32px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.direction = "rtl";
      ctx.fillText(stampInfo.text, 0, 12);
      ctx.restore();
    }

    const savedAnnotations = Array.isArray(slide.content?.annotations)
      ? (slide.content.annotations as AnnotationStroke[])
      : [];
    const annReveal = p >= 0.99 ? 1 : clamp01((p - 0.72) / 0.25);
    renderAnnotationStrokes(ctx, savedAnnotations, W, H, annReveal, fontFamily);
    if (liveStroke) {
      renderAnnotationStrokes(ctx, [liveStroke], W, H, 1, fontFamily);
    }

    // Day 45: Top YouTube-style Animated Lesson Progress Bar
    if (showProgressBar && totalSlides > 0) {
      const globalProgress = clamp01((slideIndex + p) / totalSlides);
      const barH = 10;
      ctx.save();
      ctx.fillStyle = pal.isDark ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.1)";
      ctx.fillRect(0, 0, W, barH);
      const barGrad = ctx.createLinearGradient(W, 0, 0, 0);
      barGrad.addColorStop(0, pal.accent);
      barGrad.addColorStop(1, pal.accent2);
      ctx.fillStyle = barGrad;
      const fillW = W * globalProgress;
      ctx.fillRect(W - fillW, 0, fillW, barH);
      ctx.beginPath();
      ctx.arc(W - fillW, barH / 2, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();
    }

    // v118 Cinema Ultra: Word-by-Word Golden Karaoke Arabic Subtitles from speaker_notes
    if (showSubtitles && slide.speaker_notes && slide.speaker_notes.trim()) {
      const words = slide.speaker_notes.trim().split(/\s+/);
      const chunkSize = aspect === "9:16" ? 6 : 9;
      const chunks: string[][] = [];
      for (let i = 0; i < words.length; i += chunkSize) {
        chunks.push(words.slice(i, i + chunkSize));
      }
      if (chunks.length > 0) {
        const safeP = clamp01(p >= 0.99 ? 0.98 : p);
        const exactChunkPos = safeP * chunks.length;
        const chunkIdx = Math.min(chunks.length - 1, Math.floor(exactChunkPos));
        const inChunkP = clamp01(exactChunkPos - chunkIdx);
        const chunkWords = chunks[chunkIdx];
        const activeWordIdx = Math.min(
          chunkWords.length - 1,
          Math.floor(inChunkP * chunkWords.length)
        );

        ctx.save();
        const subFontSize = aspect === "9:16" ? 35 : 33;
        ctx.font = `800 ${subFontSize}px ${fontFamily}`;
        ctx.direction = "rtl";

        const spaceW = ctx.measureText(" ").width;
        const wordWidths = chunkWords.map((w) => ctx.measureText(w).width);
        const totalLineW =
          wordWidths.reduce((acc, w) => acc + w, 0) +
          Math.max(0, chunkWords.length - 1) * spaceW;

        const maxCapW = W - (activeSceneBg ? padX * 2 + 150 : padX * 2);
        const capW = Math.min(maxCapW, totalLineW + 76);
        const capH = 78;
        const capX = W / 2 - capW / 2;
        const capY = H - (aspect === "9:16" ? 170 : 146);

        ctx.shadowColor = "rgba(2, 6, 23, 0.65)";
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 6;
        ctx.fillStyle = "rgba(2, 6, 23, 0.88)";
        roundRect(ctx, capX, capY, capW, capH, 24);
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        ctx.strokeStyle = activeSceneBg ? "rgba(251, 191, 36, 0.82)" : `${pal.accent}99`;
        ctx.lineWidth = 3;
        ctx.stroke();

        if (totalLineW <= capW - 44) {
          // Draw RTL word-by-word with molten-gold active karaoke pill
          let curX = W / 2 + totalLineW / 2;
          ctx.textAlign = "right";
          chunkWords.forEach((word, wi) => {
            const ww = wordWidths[wi];
            if (wi === activeWordIdx) {
              ctx.save();
              roundRect(ctx, curX - ww - 10, capY + 14, ww + 20, 48, 12);
              ctx.fillStyle = "rgba(245, 158, 11, 0.28)";
              ctx.fill();
              ctx.restore();
              ctx.fillStyle = "#fde047";
            } else if (wi < activeWordIdx) {
              ctx.fillStyle = "#f8fafc";
            } else {
              ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
            }
            ctx.fillText(word, curX, capY + 50);
            curX -= ww + spaceW;
          });
        } else {
          ctx.textAlign = "center";
          ctx.fillStyle = "#fde047";
          ctx.fillText(chunkWords.join(" "), W / 2, capY + 50, capW - 36);
        }
        ctx.restore();
      }
    }

    // v118 Cinema Ultra: Opening Pixar Golden Starburst + Soft Cinema End-Fade Dip
    if (activeSceneBg && p > 0.01 && p < 0.22) {
      const burstT = p / 0.22;
      ctx.save();
      ctx.globalAlpha = (1 - burstT) * 0.85;
      for (let sp = 0; sp < 8; sp++) {
        const ang = (sp / 8) * Math.PI * 2 + burstT * 0.6;
        const dist = 35 + burstT * 115;
        const sx = W - padX - 80 + Math.cos(ang) * dist;
        const sy = 175 + Math.sin(ang) * dist * 0.55;
        const sr = (1 - burstT) * 9 + 2;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fillStyle = sp % 2 === 0 ? "#fef08a" : "#f59e0b";
        ctx.fill();
      }
      ctx.restore();
    }
    if (activeSceneBg && p > 0.93 && p < 0.995) {
      const dip = clamp01((p - 0.93) / 0.065) * 0.32;
      ctx.save();
      ctx.fillStyle = `rgba(2, 6, 23, ${dip})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }



    ctx.font = `700 24px ${fontFamily}`;
    ctx.fillStyle = pal.subInk;
    ctx.globalAlpha = 0.72;
    ctx.textAlign = "right";
    ctx.fillText(brandName, W - padX, H - 44);
    ctx.globalAlpha = 1;

    if (activeTip && pointerMode === "hand") {
      drawHandPointer(ctx, activeTip.tipX, activeTip.tipY, surface, p);
    } else if (activeTip && pointerMode === "laser") {
      drawLaserPointer(ctx, activeTip.tipX, activeTip.tipY);
    }

    ctx.restore();
  }, [
    slide,
    slideIndex,
    totalSlides,
    subject,
    surface,
    aspect,
    pointerMode,
    transitionMode,
    progress,
    brandName,
    fontId,
    paletteId,
    showSubtitles,
    highlightSweep,
    kenBurns,
    showProgressBar,
    liveStroke,
    imgRev,
    slideImgSrc,
    sceneBgSrc,
  ]);

  return (
    <canvas
      ref={setRefs}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{ touchAction: drawTool === "off" ? "auto" : "none" }}
      className={`w-full rounded-3xl border-2 shadow-2xl bg-black ${
        drawTool !== "off"
          ? "border-amber-400 cursor-crosshair"
          : "border-[#2a3f66]"
      } ${aspect === "9:16" ? "max-w-[340px] mx-auto aspect-[9/16]" : "aspect-video"}`}
    />
  );
}
