// Pack S (v86): Royal Luxury Arabic Student Certificate PNG Generator (1400x980)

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

function drawRosetteWatermark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number
) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = "rgba(217, 119, 6, 0.045)";
  ctx.fill();
  ctx.strokeStyle = "rgba(217, 119, 6, 0.09)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawGoldCornerBracket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number
) {
  ctx.save();
  ctx.strokeStyle = "#b45309";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + dx * 48, y);
  ctx.lineTo(x, y);
  ctx.lineTo(x, y + dy * 48);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x + dx * 12, y + dy * 12, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#f59e0b";
  ctx.fill();
  ctx.restore();
}

export function downloadStudentCertificatePNG(params: {
  studentName: string;
  lessonTitle: string;
  subject: string;
  score: number;
  total: number;
  teacherBrand: string;
}) {
  const { studentName, lessonTitle, subject, score, total, teacherBrand } = params;
  const W = 1400;
  const H = 980;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const pct = total > 0 ? Math.round((score / total) * 100) : 100;
  const stars = pct >= 90 ? 5 : pct >= 75 ? 4 : pct >= 50 ? 3 : 2;
  const starStr = "★".repeat(stars) + "☆".repeat(5 - stars);
  const dateStr = new Date().toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const certCode = `OM-${String(Math.abs((studentName.length * 97 + score * 31 + Date.now()) % 9000) + 1000)}`;

  // Warm royal cream parchment + subtle radial spotlight
  const bg = ctx.createRadialGradient(W / 2, H / 2 - 40, 80, W / 2, H / 2, 820);
  bg.addColorStop(0, "#fffef8");
  bg.addColorStop(0.65, "#faf3e0");
  bg.addColorStop(1, "#efe3c4");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle royal rosette watermark in center
  drawRosetteWatermark(ctx, W / 2, H / 2 + 10, 290, 235, 16);

  // Outer Navy Frame
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 22;
  roundRect(ctx, 28, 28, W - 56, H - 56, 26);
  ctx.stroke();

  // Inner Gold Double Filigree Border
  ctx.strokeStyle = "#d97706";
  ctx.lineWidth = 6;
  roundRect(ctx, 52, 52, W - 104, H - 104, 18);
  ctx.stroke();

  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 2;
  roundRect(ctx, 66, 66, W - 132, H - 132, 12);
  ctx.stroke();

  // Ornate Gold Corner L-Brackets
  drawGoldCornerBracket(ctx, 82, 82, 1, 1);
  drawGoldCornerBracket(ctx, W - 82, 82, -1, 1);
  drawGoldCornerBracket(ctx, 82, H - 82, 1, -1);
  drawGoldCornerBracket(ctx, W - 82, H - 82, -1, -1);

  ctx.direction = "rtl";
  ctx.textAlign = "center";

  // Top Ribbon Header with soft elevation shadow
  const ribW = 580;
  const ribH = 76;
  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.25)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, (W - ribW) / 2, 100, ribW, ribH, 38);
  ctx.fillStyle = "#0f172a";
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 4;
  roundRect(ctx, (W - ribW) / 2, 100, ribW, ribH, 38);
  ctx.stroke();

  ctx.fillStyle = "#fbbf24";
  ctx.font = '900 34px "Cairo", sans-serif';
  ctx.fillText("🏆 شهادة تقدير وتفوّق", W / 2, 150);

  // Subtitle
  ctx.fillStyle = "#475569";
  ctx.font = '700 28px "Cairo", sans-serif';
  ctx.fillText("تُمنح هذه الشهادة بكل فخر واعتزاز إلى الطالب/ة البطل:", W / 2, 240);

  // Student Name
  ctx.fillStyle = "#0f172a";
  ctx.font = '900 66px "Cairo", sans-serif';
  ctx.fillText(studentName || "طالب متفوق", W / 2, 332, W - 260);

  // Golden Gradient Underline
  const uGrad = ctx.createLinearGradient(W / 2 - 240, 0, W / 2 + 240, 0);
  uGrad.addColorStop(0, "rgba(245, 158, 11, 0)");
  uGrad.addColorStop(0.2, "#d97706");
  uGrad.addColorStop(0.5, "#f59e0b");
  uGrad.addColorStop(0.8, "#d97706");
  uGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
  ctx.fillStyle = uGrad;
  ctx.fillRect(W / 2 - 240, 356, 480, 6);

  // Achievement Body
  ctx.fillStyle = "#334155";
  ctx.font = '700 30px "Cairo", sans-serif';
  ctx.fillText(
    `لاجتيازه بنجاح اختبار درس: «${lessonTitle}»`,
    W / 2,
    430,
    W - 240
  );
  if (subject) {
    ctx.fillStyle = "#64748b";
    ctx.font = '700 26px "Cairo", sans-serif';
    ctx.fillText(`في مادة: ${subject}`, W / 2, 478, W - 240);
  }

  // Score Seal Pill
  const sealW = 480;
  const sealH = 92;
  roundRect(ctx, (W - sealW) / 2, 518, sealW, sealH, 24);
  ctx.fillStyle = pct >= 85 ? "#ecfdf5" : "#fffbeb";
  ctx.fill();
  ctx.strokeStyle = pct >= 85 ? "#10b981" : "#f59e0b";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = pct >= 85 ? "#047857" : "#b45309";
  ctx.font = '900 40px "Cairo", sans-serif';
  ctx.fillText(`الدرجة: ${score} / ${total}  (${pct}%)`, W / 2, 578);

  // 5-Star Visual Rating below score pill
  ctx.fillStyle = "#d97706";
  ctx.font = '900 34px "Cairo", sans-serif';
  ctx.fillText(starStr, W / 2, 654);

  // Gold Star Medal Seal on Left with ribbon tails
  const sx = 230;
  const sy = 768;
  ctx.save();
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.moveTo(sx - 28, sy + 44);
  ctx.lineTo(sx - 44, sy + 104);
  ctx.lineTo(sx - 12, sy + 88);
  ctx.lineTo(sx - 4, sy + 48);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sx + 28, sy + 44);
  ctx.lineTo(sx + 44, sy + 104);
  ctx.lineTo(sx + 12, sy + 88);
  ctx.lineTo(sx + 4, sy + 48);
  ctx.closePath();
  ctx.fill();

  ctx.shadowColor = "rgba(180, 83, 9, 0.32)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.beginPath();
  ctx.arc(sx, sy, 66, 0, Math.PI * 2);
  ctx.fillStyle = "#f59e0b";
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(sx, sy, 54, 0, Math.PI * 2);
  ctx.strokeStyle = "#fffdf5";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#0f172a";
  ctx.font = '900 26px "Cairo", sans-serif';
  ctx.fillText(
    pct >= 90 ? "امتياز" : pct >= 75 ? "جيد جداً" : "أحسنت",
    sx,
    sy + 10
  );

  // Footer Signature, Date & Verification Code
  ctx.textAlign = "right";
  ctx.fillStyle = "#0f172a";
  ctx.font = '900 30px "Cairo", sans-serif';
  ctx.fillText(teacherBrand || "أستاذ موشن PRO", W - 130, 755, 420);
  ctx.fillStyle = "#64748b";
  ctx.font = '700 22px "Cairo", sans-serif';
  ctx.fillText("توقيع المدرس / الأكاديمية", W - 130, 795);

  ctx.textAlign = "center";
  ctx.fillStyle = "#475569";
  ctx.font = '700 24px "Cairo", sans-serif';
  ctx.fillText(`التاريخ: ${dateStr}`, W / 2 + 40, 775);
  ctx.fillStyle = "#94a3b8";
  ctx.font = '700 18px "Cairo", sans-serif';
  ctx.fillText(`رقم التوثيق: ${certCode}`, W / 2 + 40, 812);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `certificate-${(studentName || "student").slice(0, 20)}.png`;
  link.click();
}
