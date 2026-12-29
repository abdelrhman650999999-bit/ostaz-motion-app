// Day 51: Luxury Arabic Student Certificate PNG Generator (1400x980)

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
  const dateStr = new Date().toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Cream parchment + subtle radial highlight
  const bg = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 780);
  bg.addColorStop(0, "#fffdf5");
  bg.addColorStop(1, "#f5ecd7");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Outer Navy Frame
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 22;
  roundRect(ctx, 28, 28, W - 56, H - 56, 26);
  ctx.stroke();

  // Inner Gold Double Border
  ctx.strokeStyle = "#d97706";
  ctx.lineWidth = 6;
  roundRect(ctx, 52, 52, W - 104, H - 104, 18);
  ctx.stroke();

  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 2;
  roundRect(ctx, 64, 64, W - 128, H - 128, 12);
  ctx.stroke();

  // Decorative Gold Corners
  const corners = [
    [64, 64],
    [W - 64, 64],
    [64, H - 64],
    [W - 64, H - 64],
  ];
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fillStyle = "#d97706";
    ctx.fill();
  });

  ctx.direction = "rtl";
  ctx.textAlign = "center";

  // Top Ribbon Header
  const ribW = 540;
  const ribH = 74;
  roundRect(ctx, (W - ribW) / 2, 102, ribW, ribH, 37);
  ctx.fillStyle = "#0f172a";
  ctx.fill();
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = "#fbbf24";
  ctx.font = '900 34px "Cairo", sans-serif';
  ctx.fillText("🏆 شهادة تقدير وتفوّق", W / 2, 151);

  // Subtitle
  ctx.fillStyle = "#475569";
  ctx.font = '700 28px "Cairo", sans-serif';
  ctx.fillText("تُمنح هذه الشهادة بكل فخر واعتزاز إلى الطالب/ة البطل:", W / 2, 248);

  // Student Name
  ctx.fillStyle = "#0f172a";
  ctx.font = '900 66px "Cairo", sans-serif';
  ctx.fillText(studentName || "طالب متفوق", W / 2, 344, W - 260);

  // Golden Underline
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(W / 2 - 220, 368, 440, 6);

  // Achievement Body
  ctx.fillStyle = "#334155";
  ctx.font = '700 30px "Cairo", sans-serif';
  ctx.fillText(
    `لاجتيازه بنجاح اختبار درس: «${lessonTitle}»`,
    W / 2,
    445,
    W - 240
  );
  if (subject) {
    ctx.fillStyle = "#64748b";
    ctx.font = '700 26px "Cairo", sans-serif';
    ctx.fillText(`في مادة: ${subject}`, W / 2, 495, W - 240);
  }

  // Score Seal Pill
  const sealW = 460;
  const sealH = 98;
  roundRect(ctx, (W - sealW) / 2, 540, sealW, sealH, 24);
  ctx.fillStyle = pct >= 85 ? "#ecfdf5" : "#fffbeb";
  ctx.fill();
  ctx.strokeStyle = pct >= 85 ? "#10b981" : "#f59e0b";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = pct >= 85 ? "#047857" : "#b45309";
  ctx.font = '900 42px "Cairo", sans-serif';
  ctx.fillText(`الدرجة: ${score} / ${total}  (${pct}%)`, W / 2, 603);

  // Gold Star Seal on Left
  const sx = 230;
  const sy = 760;
  ctx.beginPath();
  ctx.arc(sx, sy, 66, 0, Math.PI * 2);
  ctx.fillStyle = "#f59e0b";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx, sy, 54, 0, Math.PI * 2);
  ctx.strokeStyle = "#fffdf5";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#0f172a";
  ctx.font = '900 26px "Cairo", sans-serif';
  ctx.fillText(pct >= 90 ? "امتياز" : pct >= 75 ? "جيد جداً" : "أحسنت", sx, sy + 10);

  // Footer Signature & Date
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
  ctx.fillText(`التاريخ: ${dateStr}`, W / 2 + 40, 790);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `certificate-${(studentName || "student").slice(0, 20)}.png`;
  link.click();
}
