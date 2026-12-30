// Full-Color 2.5D Editorial Illustration Engine for OstazMotion PRO (v105)
// Renders rich, multi-layered, shaded 600x600 PNG artwork 100% client-side with zero lag & zero CORS.

export type LuxurySceneId =
  | "geography"
  | "terrain"
  | "history"
  | "chemistry"
  | "physics"
  | "biology"
  | "math"
  | "literature"
  | "islamic"
  | "tech"
  | "compare"
  | "analytics";

export interface SceneColors {
  isDark: boolean;
  cardBg: string;
  cardAlt: string;
  accent: string;
  accent2: string;
}

function rgba(hex: string, a: number): string {
  const c = hex.replace("#", "").trim();
  const r = parseInt(c.slice(0, 2), 16) || 0;
  const g = parseInt(c.slice(2, 4), 16) || 0;
  const b = parseInt(c.slice(4, 6), 16) || 0;
  return `rgba(${r},${g},${b},${a})`;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
}

export function pickLuxuryScene(
  title: string,
  subtitle: string,
  subject: string,
  layout: string,
  slideIdx: number
): LuxurySceneId {
  const hay = `${title} ${subtitle} ${subject}`.toLowerCase();

  if (layout === "compare") return "compare";
  if (layout === "stats" || layout === "chart") return "analytics";

  const rules: Array<[string[], LuxurySceneId]> = [
    [["هرم", "أهرام", "فرعون", "فراعنة", "تاريخ", "حضارة", "مصر القديمة", "ملك", "ثورة", "حملة", "دولة", "خليفة", "فتح", "معركة"], "history"],
    [["جبل", "جبال", "هضبة", "هضاب", "تضاريس", "سطح", "نهر", "أنهار", "سهل", "سهول", "ساحل", "بحر", "محيط", "مناخ", "أمطار", "وادي"], "terrain"],
    [["قارة", "قارات", "عالم", "موقع", "خريطة", "جغرافي", "دراسات", "أرض", "دول", "حدود", "إقليم", "أقاليم"], "geography"],
    [["كيمياء", "تفاعل", "معمل", "محلول", "حمض", "قلوي", "عنصر", "مركب", "معادلة كيميائية"], "chemistry"],
    [["ذرة", "فيزياء", "كهرباء", "مغناطيس", "طاقة", "قوة", "حركة", "ضوء", "صوت", "فضاء", "كوكب", "شمس", "علوم"], "physics"],
    [["أحياء", "احياء", "خلية", "نبات", "وراثة", "جين", "dna", "قلب", "دم", "جهاز", "جسم", "بيئة", "زراعة", "بناء ضوئي"], "biology"],
    [["رياضيات", "جبر", "هندسة", "مثلث", "زاوية", "مساحة", "محيط", "معادلة", "دالة", "كسر", "إحصاء", "حساب"], "math"],
    [["مسجد", "إسلام", "اسلام", "قرآن", "دين", "فقه", "سيرة", "حديث", "صحابة", "غزوة"], "islamic"],
    [["كمبيوتر", "حاسب", "برمجة", "تكنولوجيا", "ذكاء", "إنترنت", "تطبيق", "خوارزمية", "شبكة"], "tech"],
    [["عربي", "نحو", "صرف", "بلاغة", "أدب", "شعر", "قصة", "قراءة", "نصوص", "لغة", "انجليزي", "english", "كتاب"], "literature"],
    [["مقارنة", "فرق", "مقابل", "تشابه", "اختلاف", "ميزان"], "compare"],
    [["نسبة", "أرقام", "مؤشر", "نجاح", "تفوق", "اختبار", "سؤال", "امتحان", "هدف", "نتائج"], "analytics"],
  ];

  for (const [keywords, scene] of rules) {
    if (keywords.some((kw) => hay.includes(kw))) {
      return scene;
    }
  }

  const fallbackCycle: LuxurySceneId[] = [
    "literature",
    "geography",
    "analytics",
    "physics",
    "terrain",
    "tech",
    "math",
    "compare",
  ];
  return fallbackCycle[slideIdx % fallbackCycle.length];
}

function paintGeographyScene(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  // Deep glowing halo
  const halo = ctx.createRadialGradient(cx, cy, 30, cx, cy, 200);
  halo.addColorStop(0, "rgba(56,189,248,0.45)");
  halo.addColorStop(0.6, "rgba(16,185,129,0.18)");
  halo.addColorStop(1, "rgba(56,189,248,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 200, 0, Math.PI * 2);
  ctx.fill();

  // Tilted golden orbit ring behind
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.35);
  ctx.strokeStyle = "rgba(251,191,36,0.75)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 195, 58, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 3D Ocean Sphere
  const r = 132;
  const ocean = ctx.createRadialGradient(cx - 42, cy - 42, 18, cx, cy, r);
  ocean.addColorStop(0, "#38BDF8");
  ocean.addColorStop(0.55, "#0284C7");
  ocean.addColorStop(1, "#0C4A6E");
  ctx.fillStyle = ocean;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Clip continents inside sphere
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // Subtle latitude/longitude grid
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 2;
  for (let dy = -80; dy <= 80; dy += 40) {
    ctx.beginPath();
    ctx.moveTo(cx - r, cy + dy);
    ctx.lineTo(cx + r, cy + dy);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(cx, cy, 55, r, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Lush shaded continents (Africa/Eurasia + Americas stylized)
  const landGrad = ctx.createLinearGradient(cx - 100, cy - 100, cx + 100, cy + 100);
  landGrad.addColorStop(0, "#34D399");
  landGrad.addColorStop(0.6, "#10B981");
  landGrad.addColorStop(1, "#047857");
  ctx.fillStyle = landGrad;

  // Continent 1 (Right-center)
  ctx.beginPath();
  ctx.moveTo(cx + 12, cy - 78);
  ctx.bezierCurveTo(cx + 75, cy - 95, cx + 120, cy - 30, cx + 92, cy + 15);
  ctx.bezierCurveTo(cx + 68, cy + 40, cx + 55, cy + 98, cx + 22, cy + 88);
  ctx.bezierCurveTo(cx - 5, cy + 68, cx - 12, cy + 18, cx + 8, cy - 12);
  ctx.bezierCurveTo(cx - 18, cy - 42, cx - 8, cy - 68, cx + 12, cy - 78);
  ctx.fill();

  // Continent 2 (Left)
  ctx.beginPath();
  ctx.moveTo(cx - 108, cy - 42);
  ctx.bezierCurveTo(cx - 62, cy - 75, cx - 32, cy - 35, cx - 48, cy + 8);
  ctx.bezierCurveTo(cx - 28, cy + 32, cx - 42, cy + 85, cx - 72, cy + 78);
  ctx.bezierCurveTo(cx - 102, cy + 52, cx - 115, cy + 10, cx - 108, cy - 42);
  ctx.fill();

  // Golden desert highlight (Sahara/Arabia)
  ctx.fillStyle = "rgba(251,191,36,0.55)";
  ctx.beginPath();
  ctx.ellipse(cx + 42, cy - 14, 34, 16, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Glossy specular shine
  const shine = ctx.createRadialGradient(cx - 52, cy - 52, 8, cx - 52, cy - 52, 90);
  shine.addColorStop(0, "rgba(255,255,255,0.45)");
  shine.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = shine;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  // Front half of golden orbit ring
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.35);
  ctx.strokeStyle = "#FBBF24";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 195, 58, 0, 0, Math.PI);
  ctx.stroke();
  // Orbiting glowing pin
  ctx.fillStyle = "#F43F5E";
  ctx.beginPath();
  ctx.arc(145, 38, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(145, 38, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Mini compass badge top-right
  ctx.fillStyle = "#0F172A";
  ctx.strokeStyle = "#FBBF24";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx + 132, cy - 122, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#EF4444";
  ctx.beginPath();
  ctx.moveTo(cx + 132, cy - 144);
  ctx.lineTo(cx + 141, cy - 122);
  ctx.lineTo(cx + 123, cy - 122);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#38BDF8";
  ctx.beginPath();
  ctx.moveTo(cx + 132, cy - 100);
  ctx.lineTo(cx + 141, cy - 122);
  ctx.lineTo(cx + 123, cy - 122);
  ctx.closePath();
  ctx.fill();
}

function paintTerrainScene(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  // Circular scenic viewport
  const r = 165;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // Vibrant sunset sky
  const sky = ctx.createLinearGradient(cx, cy - r, cx, cy + 40);
  sky.addColorStop(0, "#1E1B4B");
  sky.addColorStop(0.45, "#7C3AED");
  sky.addColorStop(0.8, "#F97316");
  sky.addColorStop(1, "#FDE047");
  ctx.fillStyle = sky;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Glowing golden sun
  const sunGlow = ctx.createRadialGradient(cx + 45, cy - 55, 10, cx + 45, cy - 55, 85);
  sunGlow.addColorStop(0, "#FEF08A");
  sunGlow.addColorStop(0.5, "rgba(251,191,36,0.5)");
  sunGlow.addColorStop(1, "rgba(251,191,36,0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(cx + 45, cy - 55, 85, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FEF9C3";
  ctx.beginPath();
  ctx.arc(cx + 45, cy - 55, 34, 0, Math.PI * 2);
  ctx.fill();

  // Back mountain range
  ctx.fillStyle = "#4C1D95";
  ctx.beginPath();
  ctx.moveTo(cx - r, cy + 60);
  ctx.lineTo(cx - 85, cy - 45);
  ctx.lineTo(cx - 10, cy + 25);
  ctx.lineTo(cx + 70, cy - 35);
  ctx.lineTo(cx + r, cy + 50);
  ctx.lineTo(cx + r, cy + r);
  ctx.lineTo(cx - r, cy + r);
  ctx.closePath();
  ctx.fill();

  // Front majestic snow-capped mountain
  const mtGrad = ctx.createLinearGradient(cx - 140, cy - 70, cx + 80, cy + 110);
  mtGrad.addColorStop(0, "#1E293B");
  mtGrad.addColorStop(1, "#0F172A");
  ctx.fillStyle = mtGrad;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy + 100);
  ctx.lineTo(cx - 48, cy - 68);
  ctx.lineTo(cx + 75, cy + 95);
  ctx.closePath();
  ctx.fill();

  // Snow cap
  ctx.fillStyle = "#F8FAFC";
  ctx.beginPath();
  ctx.moveTo(cx - 48, cy - 68);
  ctx.lineTo(cx - 75, cy - 22);
  ctx.lineTo(cx - 54, cy - 30);
  ctx.lineTo(cx - 38, cy - 16);
  ctx.lineTo(cx - 22, cy - 32);
  ctx.closePath();
  ctx.fill();

  // Lush green valley plains
  const valley = ctx.createLinearGradient(cx, cy + 45, cx, cy + r);
  valley.addColorStop(0, "#10B981");
  valley.addColorStop(1, "#065F46");
  ctx.fillStyle = valley;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy + 75);
  ctx.quadraticCurveTo(cx, cy + 35, cx + r, cy + 70);
  ctx.lineTo(cx + r, cy + r);
  ctx.lineTo(cx - r, cy + r);
  ctx.closePath();
  ctx.fill();

  // Winding turquoise river
  ctx.strokeStyle = "#38BDF8";
  ctx.lineWidth = 22;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx + 22, cy + 56);
  ctx.bezierCurveTo(cx - 45, cy + 88, cx + 65, cy + 115, cx - 18, cy + r + 10);
  ctx.stroke();
  ctx.strokeStyle = "#BAE6FD";
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.restore();

  // Golden ring border around scenic circle
  ctx.strokeStyle = "#FBBF24";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}

function paintHistoryScene(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const r = 165;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // Royal Egyptian sunset sky
  const sky = ctx.createLinearGradient(cx, cy - r, cx, cy + 60);
  sky.addColorStop(0, "#311042");
  sky.addColorStop(0.5, "#B45309");
  sky.addColorStop(0.85, "#F59E0B");
  sky.addColorStop(1, "#FEF08A");
  ctx.fillStyle = sky;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Giant golden sun disk behind pyramids
  ctx.fillStyle = "rgba(254,240,138,0.88)";
  ctx.beginPath();
  ctx.arc(cx + 15, cy - 30, 66, 0, Math.PI * 2);
  ctx.fill();

  // Left Pyramid
  ctx.fillStyle = "#D97706";
  ctx.beginPath();
  ctx.moveTo(cx - 145, cy + 80);
  ctx.lineTo(cx - 58, cy - 52);
  ctx.lineTo(cx + 28, cy + 80);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#92400E";
  ctx.beginPath();
  ctx.moveTo(cx - 58, cy - 52);
  ctx.lineTo(cx - 28, cy + 80);
  ctx.lineTo(cx + 28, cy + 80);
  ctx.closePath();
  ctx.fill();

  // Main Great Pyramid (Right-Center)
  ctx.fillStyle = "#FBBF24";
  ctx.beginPath();
  ctx.moveTo(cx - 42, cy + 88);
  ctx.lineTo(cx + 58, cy - 78);
  ctx.lineTo(cx + 158, cy + 88);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#B45309";
  ctx.beginPath();
  ctx.moveTo(cx + 58, cy - 78);
  ctx.lineTo(cx + 95, cy + 88);
  ctx.lineTo(cx + 158, cy + 88);
  ctx.closePath();
  ctx.fill();

  // Golden dunes foreground
  const sand = ctx.createLinearGradient(cx, cy + 70, cx, cy + r);
  sand.addColorStop(0, "#F59E0B");
  sand.addColorStop(1, "#78350F");
  ctx.fillStyle = sand;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy + 82);
  ctx.quadraticCurveTo(cx - 40, cy + 62, cx + 40, cy + 86);
  ctx.quadraticCurveTo(cx + 110, cy + 100, cx + r, cy + 78);
  ctx.lineTo(cx + r, cy + r);
  ctx.lineTo(cx - r, cy + r);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  ctx.strokeStyle = "#FBBF24";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}

function paintChemistryScene(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const halo = ctx.createRadialGradient(cx, cy, 20, cx, cy, 180);
  halo.addColorStop(0, "rgba(16,185,129,0.42)");
  halo.addColorStop(0.6, "rgba(56,189,248,0.18)");
  halo.addColorStop(1, "rgba(16,185,129,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 180, 0, Math.PI * 2);
  ctx.fill();

  // Erlenmeyer flask glass outline
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 32, cy - 115);
  ctx.lineTo(cx + 32, cy - 115);
  ctx.lineTo(cx + 32, cy - 42);
  ctx.lineTo(cx + 115, cy + 105);
  ctx.quadraticCurveTo(cx + 125, cy + 125, cx + 95, cy + 125);
  ctx.lineTo(cx - 95, cy + 125);
  ctx.quadraticCurveTo(cx - 125, cy + 125, cx - 115, cy + 105);
  ctx.lineTo(cx - 32, cy - 42);
  ctx.closePath();

  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fill();
  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = 6;
  ctx.stroke();

  // Glowing emerald-cyan liquid inside
  ctx.clip();
  const liq = ctx.createLinearGradient(cx, cy + 15, cx, cy + 125);
  liq.addColorStop(0, "#34D399");
  liq.addColorStop(0.5, "#10B981");
  liq.addColorStop(1, "#0284C7");
  ctx.fillStyle = liq;
  ctx.beginPath();
  ctx.moveTo(cx - 130, cy + 28);
  ctx.quadraticCurveTo(cx - 40, cy + 12, cx, cy + 28);
  ctx.quadraticCurveTo(cx + 50, cy + 44, cx + 130, cy + 22);
  ctx.lineTo(cx + 130, cy + 135);
  ctx.lineTo(cx - 130, cy + 135);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Flask rim
  roundRectPath(ctx, cx - 44, cy - 126, 88, 16, 8);
  ctx.fillStyle = "#38BDF8";
  ctx.fill();

  // Rising glowing bubbles
  const bubbles = [
    [cx - 18, cy + 75, 14, "#A7F3D0"],
    [cx + 26, cy + 58, 10, "#BAE6FD"],
    [cx - 4, cy - 12, 12, "#34D399"],
    [cx + 14, cy - 68, 9, "#FBBF24"],
    [cx - 22, cy - 148, 13, "#38BDF8"],
    [cx + 18, cy - 165, 16, "#34D399"],
  ] as const;
  bubbles.forEach(([bx, by, br, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  });

  // Side molecular badge
  ctx.strokeStyle = "#FBBF24";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx + 95, cy - 88);
  ctx.lineTo(cx + 135, cy - 52);
  ctx.lineTo(cx + 102, cy - 18);
  ctx.stroke();
  [
    [cx + 95, cy - 88, "#F43F5E"],
    [cx + 135, cy - 52, "#FBBF24"],
    [cx + 102, cy - 18, "#38BDF8"],
  ].forEach(([mx, my, mc]) => {
    ctx.fillStyle = mc as string;
    ctx.beginPath();
    ctx.arc(mx as number, my as number, 14, 0, Math.PI * 2);
    ctx.fill();
  });
}

function paintPhysicsScene(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const halo = ctx.createRadialGradient(cx, cy, 15, cx, cy, 185);
  halo.addColorStop(0, "rgba(251,191,36,0.5)");
  halo.addColorStop(0.5, "rgba(168,85,247,0.22)");
  halo.addColorStop(1, "rgba(56,189,248,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 185, 0, Math.PI * 2);
  ctx.fill();

  const orbits = [
    { rot: 0, col: "#38BDF8", ex: 162, ey: 0 },
    { rot: Math.PI / 3, col: "#F59E0B", ex: -120, ey: 42 },
    { rot: -Math.PI / 3, col: "#EC4899", ex: 95, ey: -52 },
  ];
  orbits.forEach((orb) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(orb.rot);
    ctx.strokeStyle = orb.col;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 162, 62, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = orb.col;
    ctx.beginPath();
    ctx.arc(orb.ex, orb.ey, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(orb.ex - 4, orb.ey - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Glowing Nucleus
  const nuc = ctx.createRadialGradient(cx - 10, cy - 10, 6, cx, cy, 42);
  nuc.addColorStop(0, "#FEF08A");
  nuc.addColorStop(0.6, "#F59E0B");
  nuc.addColorStop(1, "#EA580C");
  ctx.fillStyle = nuc;
  ctx.beginPath();
  ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  ctx.fill();
}

function paintBiologyScene(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const halo = ctx.createRadialGradient(cx, cy, 20, cx, cy, 180);
  halo.addColorStop(0, "rgba(16,185,129,0.4)");
  halo.addColorStop(0.6, "rgba(236,72,153,0.18)");
  halo.addColorStop(1, "rgba(16,185,129,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 180, 0, Math.PI * 2);
  ctx.fill();

  // DNA Double Helix
  const rungColors = ["#F59E0B", "#38BDF8", "#EC4899", "#34D399"];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const y = cy - 135 + t * 270;
    const x1 = cx + Math.sin(t * Math.PI * 2.2) * 76;
    const x2 = cx - Math.sin(t * Math.PI * 2.2) * 76;
    ctx.strokeStyle = rungColors[i % rungColors.length];
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();

    ctx.fillStyle = "#34D399";
    ctx.beginPath();
    ctx.arc(x1, y, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#38BDF8";
    ctx.beginPath();
    ctx.arc(x2, y, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Botanical leaf accent bottom-right
  ctx.fillStyle = "#10B981";
  ctx.beginPath();
  ctx.moveTo(cx + 80, cy + 120);
  ctx.quadraticCurveTo(cx + 155, cy + 95, cx + 145, cy + 35);
  ctx.quadraticCurveTo(cx + 85, cy + 45, cx + 80, cy + 120);
  ctx.fill();
}

function paintMathScene(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const halo = ctx.createRadialGradient(cx, cy, 20, cx, cy, 180);
  halo.addColorStop(0, "rgba(251,191,36,0.38)");
  halo.addColorStop(0.6, "rgba(56,189,248,0.18)");
  halo.addColorStop(1, "rgba(56,189,248,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 180, 0, Math.PI * 2);
  ctx.fill();

  // Glowing 3D Golden Triangle
  const triGrad = ctx.createLinearGradient(cx - 110, cy + 100, cx + 110, cy - 110);
  triGrad.addColorStop(0, "#F59E0B");
  triGrad.addColorStop(1, "#FEF08A");
  ctx.fillStyle = triGrad;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 120);
  ctx.lineTo(cx + 125, cy + 95);
  ctx.lineTo(cx - 125, cy + 95);
  ctx.closePath();
  ctx.fill();

  // Inner cutout triangle
  ctx.fillStyle = "#0F172A";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 52);
  ctx.lineTo(cx + 62, cy + 58);
  ctx.lineTo(cx - 62, cy + 58);
  ctx.closePath();
  ctx.fill();

  // Cyan protractor arc
  ctx.strokeStyle = "#38BDF8";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy + 95, 145, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Floating math symbol pills
  const badges = [
    [cx - 115, cy - 95, "π", "#EC4899"],
    [cx + 118, cy - 90, "∑", "#38BDF8"],
    [cx + 115, cy + 110, "√", "#10B981"],
  ] as const;
  badges.forEach(([bx, by, sym, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 32px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sym, bx, by + 2);
  });
}

function paintLiteratureScene(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  // Golden lantern light beam rising from book
  const beam = ctx.createRadialGradient(cx, cy - 20, 10, cx, cy - 20, 185);
  beam.addColorStop(0, "rgba(254,240,138,0.65)");
  beam.addColorStop(0.55, "rgba(245,158,11,0.22)");
  beam.addColorStop(1, "rgba(245,158,11,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.arc(cx, cy - 20, 185, 0, Math.PI * 2);
  ctx.fill();

  // Open Book Cover
  roundRectPath(ctx, cx - 155, cy + 15, 310, 118, 18);
  ctx.fillStyle = "#0284C7";
  ctx.fill();
  ctx.strokeStyle = "#FBBF24";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Left luminous page
  ctx.fillStyle = "#FFFBEB";
  ctx.beginPath();
  ctx.moveTo(cx, cy + 28);
  ctx.quadraticCurveTo(cx - 75, cy - 18, cx - 142, cy + 12);
  ctx.lineTo(cx - 142, cy + 115);
  ctx.quadraticCurveTo(cx - 75, cy + 88, cx, cy + 122);
  ctx.closePath();
  ctx.fill();

  // Right luminous page
  ctx.fillStyle = "#FEF3C7";
  ctx.beginPath();
  ctx.moveTo(cx, cy + 28);
  ctx.quadraticCurveTo(cx + 75, cy - 18, cx + 142, cy + 12);
  ctx.lineTo(cx + 142, cy + 115);
  ctx.quadraticCurveTo(cx + 75, cy + 88, cx, cy + 122);
  ctx.closePath();
  ctx.fill();

  // Decorative text lines on pages
  ctx.strokeStyle = "#D97706";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const ly = cy + 36 + i * 20;
    ctx.beginPath();
    ctx.moveTo(cx - 118, ly);
    ctx.lineTo(cx - 28, ly);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 28, ly);
    ctx.lineTo(cx + 118, ly);
    ctx.stroke();
  }

  // Rising Golden Quill Pen
  ctx.save();
  ctx.translate(cx + 15, cy - 55);
  ctx.rotate(0.42);
  const quill = ctx.createLinearGradient(0, -100, 0, 80);
  quill.addColorStop(0, "#FBBF24");
  quill.addColorStop(0.6, "#F97316");
  quill.addColorStop(1, "#EC4899");
  ctx.fillStyle = quill;
  ctx.beginPath();
  ctx.moveTo(0, -105);
  ctx.quadraticCurveTo(42, -35, 18, 55);
  ctx.lineTo(0, 85);
  ctx.lineTo(-18, 55);
  ctx.quadraticCurveTo(-42, -35, 0, -105);
  ctx.fill();
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -90);
  ctx.lineTo(0, 85);
  ctx.stroke();
  ctx.restore();
}

function paintIslamicScene(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const r = 165;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  const night = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  night.addColorStop(0, "#0F172A");
  night.addColorStop(0.55, "#1E3A8A");
  night.addColorStop(1, "#065F46");
  ctx.fillStyle = night;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Golden Crescent Moon
  ctx.fillStyle = "#FDE047";
  ctx.beginPath();
  ctx.arc(cx + 58, cy - 78, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#162A63";
  ctx.beginPath();
  ctx.arc(cx + 72, cy - 86, 30, 0, Math.PI * 2);
  ctx.fill();

  // Golden Mosque Dome
  const dome = ctx.createLinearGradient(cx - 80, cy - 40, cx + 80, cy + 90);
  dome.addColorStop(0, "#FEF08A");
  dome.addColorStop(0.5, "#F59E0B");
  dome.addColorStop(1, "#B45309");
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.moveTo(cx - 85, cy + 85);
  ctx.quadraticCurveTo(cx - 85, cy - 10, cx, cy - 58);
  ctx.quadraticCurveTo(cx + 85, cy - 10, cx + 85, cy + 85);
  ctx.closePath();
  ctx.fill();

  // Minarets
  ctx.fillStyle = "#D97706";
  ctx.fillRect(cx - 122, cy - 15, 22, 130);
  ctx.fillRect(cx + 100, cy - 15, 22, 130);

  // Base structure & arched doorway
  ctx.fillStyle = "#064E3B";
  ctx.fillRect(cx - r, cy + 82, r * 2, 100);
  ctx.fillStyle = "#FBBF24";
  ctx.beginPath();
  ctx.arc(cx, cy + 128, 32, Math.PI, 0);
  ctx.lineTo(cx + 32, cy + 165);
  ctx.lineTo(cx - 32, cy + 165);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  ctx.strokeStyle = "#FBBF24";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}

function paintTechScene(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const halo = ctx.createRadialGradient(cx, cy, 20, cx, cy, 185);
  halo.addColorStop(0, "rgba(56,189,248,0.42)");
  halo.addColorStop(0.6, "rgba(168,85,247,0.22)");
  halo.addColorStop(1, "rgba(56,189,248,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 185, 0, Math.PI * 2);
  ctx.fill();

  // Sleek Laptop Screen
  roundRectPath(ctx, cx - 128, cy - 78, 256, 165, 18);
  ctx.fillStyle = "#0F172A";
  ctx.fill();
  ctx.strokeStyle = "#38BDF8";
  ctx.lineWidth = 5;
  ctx.stroke();

  // Colorful UI Bars on Screen
  const cols = ["#F59E0B", "#38BDF8", "#10B981", "#EC4899", "#A855F7"];
  const heights = [58, 92, 74, 112, 85];
  heights.forEach((bh, i) => {
    roundRectPath(ctx, cx - 96 + i * 42, cy + 65 - bh, 26, bh, 6);
    ctx.fillStyle = cols[i];
    ctx.fill();
  });

  // Laptop Base
  ctx.fillStyle = "#CBD5E1";
  ctx.beginPath();
  ctx.moveTo(cx - 145, cy + 92);
  ctx.lineTo(cx + 145, cy + 92);
  ctx.lineTo(cx + 165, cy + 118);
  ctx.lineTo(cx - 165, cy + 118);
  ctx.closePath();
  ctx.fill();

  // Floating glowing badge top
  roundRectPath(ctx, cx - 64, cy - 145, 128, 46, 23);
  ctx.fillStyle = "#A855F7";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 22px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("</ AI >", cx, cy - 122);
}

function paintCompareScene(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const halo = ctx.createRadialGradient(cx, cy, 15, cx, cy, 180);
  halo.addColorStop(0, "rgba(251,191,36,0.4)");
  halo.addColorStop(0.6, "rgba(56,189,248,0.2)");
  halo.addColorStop(1, "rgba(56,189,248,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 180, 0, Math.PI * 2);
  ctx.fill();

  // Center golden pillar & base
  ctx.fillStyle = "#F59E0B";
  roundRectPath(ctx, cx - 10, cy - 105, 20, 210, 10);
  ctx.fill();
  roundRectPath(ctx, cx - 82, cy + 96, 164, 24, 12);
  ctx.fill();

  // Crossbar
  roundRectPath(ctx, cx - 135, cy - 88, 270, 16, 8);
  ctx.fillStyle = "#FBBF24";
  ctx.fill();

  // Left Pan (Sky Blue)
  ctx.strokeStyle = "#38BDF8";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 115, cy - 78);
  ctx.lineTo(cx - 150, cy + 25);
  ctx.moveTo(cx - 115, cy - 78);
  ctx.lineTo(cx - 80, cy + 25);
  ctx.stroke();
  ctx.fillStyle = "#0284C7";
  ctx.beginPath();
  ctx.arc(cx - 115, cy + 25, 48, 0, Math.PI);
  ctx.fill();

  // Right Pan (Emerald/Amber)
  ctx.strokeStyle = "#10B981";
  ctx.beginPath();
  ctx.moveTo(cx + 115, cy - 78);
  ctx.lineTo(cx + 80, cy + 25);
  ctx.moveTo(cx + 115, cy - 78);
  ctx.lineTo(cx + 150, cy + 25);
  ctx.stroke();
  ctx.fillStyle = "#10B981";
  ctx.beginPath();
  ctx.arc(cx + 115, cy + 25, 48, 0, Math.PI);
  ctx.fill();

  // Top jewel orb
  ctx.fillStyle = "#FEF08A";
  ctx.beginPath();
  ctx.arc(cx, cy - 112, 20, 0, Math.PI * 2);
  ctx.fill();
}

function paintAnalyticsScene(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const halo = ctx.createRadialGradient(cx, cy, 15, cx, cy, 185);
  halo.addColorStop(0, "rgba(251,191,36,0.42)");
  halo.addColorStop(0.55, "rgba(16,185,129,0.22)");
  halo.addColorStop(1, "rgba(16,185,129,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 185, 0, Math.PI * 2);
  ctx.fill();

  // Ascending Vibrant Bars
  const bars = [
    { x: cx - 125, h: 85, col: "#38BDF8" },
    { x: cx - 55, h: 135, col: "#A855F7" },
    { x: cx + 15, h: 185, col: "#10B981" },
    { x: cx + 85, h: 235, col: "#F59E0B" },
  ];
  const baseY = cy + 118;
  bars.forEach((b) => {
    roundRectPath(ctx, b.x, baseY - b.h, 48, b.h, 12);
    ctx.fillStyle = b.col;
    ctx.fill();
  });

  // Base axis line
  roundRectPath(ctx, cx - 148, baseY + 4, 296, 12, 6);
  ctx.fillStyle = "#E2E8F0";
  ctx.fill();

  // Glowing golden upward trend arrow
  ctx.strokeStyle = "#FEF08A";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 115, cy + 10);
  ctx.quadraticCurveTo(cx - 10, cy - 25, cx + 108, cy - 145);
  ctx.stroke();

  ctx.fillStyle = "#FEF08A";
  ctx.beginPath();
  ctx.moveTo(cx + 122, cy - 158);
  ctx.lineTo(cx + 80, cy - 148);
  ctx.lineTo(cx + 112, cy - 116);
  ctx.closePath();
  ctx.fill();
}

/**
 * Renders a full-color, shaded 580x580 editorial artwork card PNG ready
 * to embed into PowerPoint slides via PptxGenJS.
 */
export function renderLuxuryScenePNG(
  scene: LuxurySceneId,
  colors: SceneColors,
  badgeLabel: string,
  compactEmblem = false
): string {
  if (typeof document === "undefined") return "";
  try {
    const size = compactEmblem ? 240 : 580;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    const cx = size / 2;
    const cy = compactEmblem ? size / 2 : size / 2 - 22;

    if (!compactEmblem) {
      // Luxury glassmorphic artwork card frame
      const pad = 16;
      const cw = size - pad * 2;
      const ch = size - pad * 2;
      roundRectPath(ctx, pad, pad, cw, ch, 42);
      const cardGrad = ctx.createLinearGradient(pad, pad, pad + cw, pad + ch);
      if (colors.isDark) {
        cardGrad.addColorStop(0, rgba(colors.cardAlt, 0.96));
        cardGrad.addColorStop(1, rgba(colors.cardBg, 0.98));
      } else {
        cardGrad.addColorStop(0, "#FFFFFF");
        cardGrad.addColorStop(1, rgba(colors.accent, 0.08));
      }
      ctx.fillStyle = cardGrad;
      ctx.fill();

      const borderGrad = ctx.createLinearGradient(pad, pad, pad + cw, pad + ch);
      borderGrad.addColorStop(0, `#${colors.accent}`);
      borderGrad.addColorStop(1, `#${colors.accent2}`);
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 5;
      ctx.stroke();

      // Subtle sparkles around scene
      drawSparkle(ctx, 88, 92, 16, `#${colors.accent}`);
      drawSparkle(ctx, size - 85, 98, 12, `#${colors.accent2}`);
      drawSparkle(ctx, size - 88, size - 120, 14, "#FEF08A");
    } else {
      // Compact circular medallion for wide layouts (table, compare, mindmap, stats)
      ctx.fillStyle = colors.isDark ? `#${colors.cardAlt}` : "#FFFFFF";
      ctx.beginPath();
      ctx.arc(cx, cy, size / 2 - 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `#${colors.accent}`;
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    ctx.save();
    if (compactEmblem) {
      ctx.beginPath();
      ctx.arc(cx, cy, size / 2 - 12, 0, Math.PI * 2);
      ctx.clip();
      ctx.translate(cx, cy);
      ctx.scale(0.52, 0.52);
      ctx.translate(-cx, -cy);
    }

    switch (scene) {
      case "geography":
        paintGeographyScene(ctx, cx, cy);
        break;
      case "terrain":
        paintTerrainScene(ctx, cx, cy);
        break;
      case "history":
        paintHistoryScene(ctx, cx, cy);
        break;
      case "chemistry":
        paintChemistryScene(ctx, cx, cy);
        break;
      case "physics":
        paintPhysicsScene(ctx, cx, cy);
        break;
      case "biology":
        paintBiologyScene(ctx, cx, cy);
        break;
      case "math":
        paintMathScene(ctx, cx, cy);
        break;
      case "literature":
        paintLiteratureScene(ctx, cx, cy);
        break;
      case "islamic":
        paintIslamicScene(ctx, cx, cy);
        break;
      case "tech":
        paintTechScene(ctx, cx, cy);
        break;
      case "compare":
        paintCompareScene(ctx, cx, cy);
        break;
      case "analytics":
      default:
        paintAnalyticsScene(ctx, cx, cy);
        break;
    }
    ctx.restore();

    if (!compactEmblem && badgeLabel) {
      const pillW = 310;
      const pillH = 54;
      const px = cx - pillW / 2;
      const py = size - 84;
      roundRectPath(ctx, px, py, pillW, pillH, 27);
      const pillGrad = ctx.createLinearGradient(px, py, px + pillW, py);
      pillGrad.addColorStop(0, `#${colors.accent}`);
      pillGrad.addColorStop(1, `#${colors.accent2}`);
      ctx.fillStyle = pillGrad;
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 24px 'Cairo', 'Tajawal', 'Arial', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(badgeLabel.slice(0, 24), cx, py + pillH / 2 + 1);
    }

    return canvas.toDataURL("image/png");
  } catch {
    return "";
  }
}
