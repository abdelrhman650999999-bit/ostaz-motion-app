/**
 * Live Lip-Sync Animated Teacher Avatar Engine (v16.0 / v136)
 * Draws a charming, expressive Egyptian Teacher Avatar inside a circular broadcast studio frame.
 * Mouth shape, head nod, explaining hand, and audio-ring glow react in real time to voiceEnergy (0..1)
 * from Web Audio AnalyserNode — zero lag on Realme 10 Android.
 */

export type AvatarStyle = "none" | "classic" | "academic" | "modern";

export const AVATAR_STYLE_OPTIONS: Array<{ id: AvatarStyle; label: string }> = [
  { id: "classic", label: "👨‍🏫 أستاذ كلاسيكي" },
  { id: "academic", label: "🎓 دكتور أكاديمي" },
  { id: "modern", label: "🎙️ محاضر عصري" },
  { id: "none", label: "✕ بدون شخصية" },
];

export function drawTeacherAvatar(params: {
  ctx: CanvasRenderingContext2D;
  cx: number;
  cy: number;
  radius: number;
  style: AvatarStyle;
  voiceEnergy: number; // 0..1 live amplitude
  timeSec: number;
  isDarkBoard?: boolean;
}) {
  const { ctx, cx, cy, radius, style, voiceEnergy, timeSec, isDarkBoard } = params;
  if (style === "none" || radius < 16) return;

  const energy = Math.max(0, Math.min(1, voiceEnergy));
  const talking = energy > 0.08;
  const r = radius;

  const palettes = {
    classic: {
      bg1: "#0F172A",
      bg2: "#1E3A8A",
      ring: "#F59E0B",
      suit: "#1E293B",
      shirt: "#F8FAFC",
      tie: "#D97706",
      skin: "#EAB68E",
      hair: "#1E1B18",
      glasses: "#F59E0B",
    },
    academic: {
      bg1: "#064E3B",
      bg2: "#0F766E",
      ring: "#34D399",
      suit: "#065F46",
      shirt: "#FFFFFF",
      tie: "#10B981",
      skin: "#E8B088",
      hair: "#27272A",
      glasses: "#E2E8F0",
    },
    modern: {
      bg1: "#1E1B4B",
      bg2: "#312E81",
      ring: "#38BDF8",
      suit: "#334155",
      shirt: "#F59E0B",
      tie: "",
      skin: "#ECC09A",
      hair: "#18181B",
      glasses: "#38BDF8",
    },
  };
  const pal = palettes[style];

  ctx.save();

  // 1. Live Voice-Reactive Outer Glow Ring
  const pulse = talking ? 4 + energy * 12 : 0;
  ctx.save();
  ctx.shadowColor = pal.ring;
  ctx.shadowBlur = talking ? 18 + energy * 16 : 8;
  ctx.strokeStyle = pal.ring;
  ctx.lineWidth = 3.5 + energy * 2.5;
  ctx.globalAlpha = talking ? 0.85 : 0.45;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4 + pulse * 0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 2. Circular Studio Backdrop Clip
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  const bgGrad = ctx.createRadialGradient(cx, cy - r * 0.25, r * 0.1, cx, cy, r);
  bgGrad.addColorStop(0, pal.bg2);
  bgGrad.addColorStop(1, pal.bg1);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Subtle head nod & breathing motion driven by voice
  const nodY = talking ? Math.sin(timeSec * 12) * (r * 0.025 * energy) : Math.sin(timeSec * 2) * (r * 0.01);
  const nodRot = talking ? Math.sin(timeSec * 6.5) * 0.04 * energy : 0;

  // 3. Shoulders & Suit
  ctx.fillStyle = pal.suit;
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.88, r * 0.78, r * 0.52, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Shirt V-neck
  ctx.fillStyle = pal.shirt;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.22, cy + r * 0.44);
  ctx.lineTo(cx, cy + r * 0.78);
  ctx.lineTo(cx + r * 0.22, cy + r * 0.44);
  ctx.closePath();
  ctx.fill();

  // Tie (for classic & academic)
  if (pal.tie) {
    ctx.fillStyle = pal.tie;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.07, cy + r * 0.48);
    ctx.lineTo(cx + r * 0.07, cy + r * 0.48);
    ctx.lineTo(cx + r * 0.09, cy + r * 0.86);
    ctx.lineTo(cx, cy + r * 0.94);
    ctx.lineTo(cx - r * 0.09, cy + r * 0.86);
    ctx.closePath();
    ctx.fill();
  }

  // Neck
  ctx.fillStyle = "#D69E76";
  ctx.beginPath();
  ctx.roundRect(cx - r * 0.13, cy + r * 0.24, r * 0.26, r * 0.28, r * 0.08);
  ctx.fill();

  // 4. Head Group (with live nod & rotation)
  ctx.save();
  ctx.translate(cx, cy - r * 0.04 + nodY);
  ctx.rotate(nodRot);

  // Ears
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(-r * 0.34, 0, r * 0.09, 0, Math.PI * 2);
  ctx.arc(r * 0.34, 0, r * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // Face Oval
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.34, r * 0.41, 0, 0, Math.PI * 2);
  ctx.fill();

  // Neat Beard / Chin Contour (for classic & modern)
  if (style === "classic" || style === "modern") {
    ctx.fillStyle = "rgba(30, 27, 24, 0.22)";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.22, r * 0.27, r * 0.19, 0, 0, Math.PI);
    ctx.fill();
  }

  // Hair Cap
  ctx.fillStyle = pal.hair;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.26, r * 0.36, r * 0.22, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-r * 0.16, -r * 0.32, r * 0.17, 0, Math.PI * 2);
  ctx.arc(r * 0.1, -r * 0.35, r * 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Natural Blink every ~3.4s
  const blinkCycle = timeSec % 3.4;
  const isBlinking = blinkCycle > 3.26 && blinkCycle < 3.38;

  // Expressive Eyebrows (raise slightly when emphasizing a word)
  const browLift = talking ? -energy * r * 0.045 : 0;
  ctx.strokeStyle = pal.hair;
  ctx.lineWidth = Math.max(2, r * 0.04);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-r * 0.22, -r * 0.13 + browLift);
  ctx.quadraticCurveTo(-r * 0.13, -r * 0.17 + browLift, -r * 0.05, -r * 0.12 + browLift);
  ctx.moveTo(r * 0.05, -r * 0.12 + browLift);
  ctx.quadraticCurveTo(r * 0.13, -r * 0.17 + browLift, r * 0.22, -r * 0.13 + browLift);
  ctx.stroke();

  // Eyes
  if (isBlinking) {
    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = Math.max(2, r * 0.035);
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, -r * 0.03);
    ctx.lineTo(-r * 0.08, -r * 0.03);
    ctx.moveTo(r * 0.08, -r * 0.03);
    ctx.lineTo(r * 0.2, -r * 0.03);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(-r * 0.14, -r * 0.03, r * 0.07, r * 0.055, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.14, -r * 0.03, r * 0.07, r * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0F172A";
    ctx.beginPath();
    ctx.arc(-r * 0.13, -r * 0.03, r * 0.036, 0, Math.PI * 2);
    ctx.arc(r * 0.15, -r * 0.03, r * 0.036, 0, Math.PI * 2);
    ctx.fill();

    // Eye glint
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(-r * 0.145, -r * 0.045, r * 0.014, 0, Math.PI * 2);
    ctx.arc(r * 0.135, -r * 0.045, r * 0.014, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylish Glasses (for classic & academic)
  if (style === "classic" || style === "academic") {
    ctx.strokeStyle = pal.glasses;
    ctx.lineWidth = Math.max(1.8, r * 0.028);
    ctx.beginPath();
    ctx.roundRect(-r * 0.24, -r * 0.11, r * 0.2, r * 0.15, r * 0.05);
    ctx.roundRect(r * 0.04, -r * 0.11, r * 0.2, r * 0.15, r * 0.05);
    ctx.moveTo(-r * 0.04, -r * 0.04);
    ctx.lineTo(r * 0.04, -r * 0.04);
    ctx.stroke();
  }

  // Nose
  ctx.strokeStyle = "#C98D64";
  ctx.lineWidth = Math.max(1.5, r * 0.025);
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.02);
  ctx.lineTo(-r * 0.02, r * 0.08);
  ctx.lineTo(r * 0.03, r * 0.09);
  ctx.stroke();

  // 5. LIVE LIP-SYNC MOUTH (driven strictly by voiceEnergy!)
  const mouthY = r * 0.2;
  if (!talking) {
    // Warm friendly closed smile
    ctx.strokeStyle = "#7C2D12";
    ctx.lineWidth = Math.max(2, r * 0.035);
    ctx.beginPath();
    ctx.arc(0, mouthY - r * 0.03, r * 0.11, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  } else {
    // Dynamic talking mouth opening proportional to voiceEnergy
    const openH = r * (0.045 + energy * 0.11);
    const openW = r * (0.11 + energy * 0.05);
    ctx.fillStyle = "#5C1B1B";
    ctx.beginPath();
    ctx.ellipse(0, mouthY, openW, openH, 0, 0, Math.PI * 2);
    ctx.fill();
    // Upper teeth highlight
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(-openW * 0.65, mouthY - openH * 0.82, openW * 1.3, openH * 0.36, 2);
    ctx.fill();
    // Tongue hint on loud vowels
    if (energy > 0.3) {
      ctx.fillStyle = "#F43F5E";
      ctx.beginPath();
      ctx.ellipse(0, mouthY + openH * 0.48, openW * 0.52, openH * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore(); // end head group

  // 6. Animated Explaining Hand popping gently on right edge when talking loudly
  if (energy > 0.18) {
    const handLift = Math.sin(timeSec * 10) * r * 0.06 * energy;
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(r * 0.46, r * 0.54 - energy * r * 0.14 + handLift, r * 0.13, r * 0.16, -0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // end circular clip

  // 7. Crisp Frame Border
  ctx.strokeStyle = isDarkBoard ? "rgba(255,255,255,0.28)" : "#FFFFFF";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}
