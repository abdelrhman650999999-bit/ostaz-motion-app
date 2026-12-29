"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { downloadStudentCertificatePNG } from "@/lib/certificateExport";
import {
  ArrowRight,
  Trophy,
  Users,
  Award,
  Download,
  Share2,
  Loader2,
  RefreshCw,
  Trash2,
  Sparkles,
  CheckCircle2,
  UserPlus,
} from "lucide-react";

interface LessonInfo {
  id: string;
  title: string;
  subject: string;
  grade: string;
  share_code: string;
}

interface QuizAttempt {
  id: string;
  lesson_id: string;
  student_name: string;
  score: number;
  total: number;
  created_at: string;
}

type PosterTheme = "royal" | "navy" | "emerald";

const POSTER_THEMES: {
  id: PosterTheme;
  label: string;
  bgTop: string;
  bgBot: string;
  border: string;
  accent: string;
  cardBg: string;
  textMain: string;
  textSub: string;
}[] = [
  {
    id: "royal",
    label: "ذهبي ملكي",
    bgTop: "#0f172a",
    bgBot: "#1e1b4b",
    border: "#f59e0b",
    accent: "#fbbf24",
    cardBg: "rgba(255,255,255,0.07)",
    textMain: "#ffffff",
    textSub: "#fde68a",
  },
  {
    id: "navy",
    label: "أزرق أكاديمي",
    bgTop: "#082f49",
    bgBot: "#0f172a",
    border: "#38bdf8",
    accent: "#7dd3fc",
    cardBg: "rgba(56,189,248,0.10)",
    textMain: "#ffffff",
    textSub: "#bae6fd",
  },
  {
    id: "emerald",
    label: "أخضر زمردي",
    bgTop: "#022c22",
    bgBot: "#064e3b",
    border: "#10b981",
    accent: "#34d399",
    cardBg: "rgba(16,185,129,0.12)",
    textMain: "#ffffff",
    textSub: "#a7f3d0",
  },
];

function drawRoundRect(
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

export default function LessonResultsPage() {
  const params = useParams();
  const router = useRouter();
  const lessonId = String(params.id || "");
  const posterCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [lesson, setLesson] = useState<LessonInfo | null>(null);
  const [teacherSignature, setTeacherSignature] = useState("أستاذ موشن PRO");
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [theme, setTheme] = useState<PosterTheme>("royal");
  const [toast, setToast] = useState<string | null>(null);

  // Manual student entry (for adding classroom champions directly to Honor Roll)
  const [manualName, setManualName] = useState("");
  const [manualScore, setManualScore] = useState("10");
  const [manualTotal, setManualTotal] = useState("10");
  const [addingManual, setAddingManual] = useState(false);
  const [resultSearch, setResultSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<"all" | "top" | "mid" | "low">("all");

  async function loadResults(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      router.replace("/");
      return;
    }

    const [{ data: ls }, { data: prof }, { data: att }] = await Promise.all([
      supabase
        .from("lessons")
        .select("id, title, subject, grade, share_code")
        .eq("id", lessonId)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("full_name, brand_name")
        .eq("id", session.user.id)
        .maybeSingle(),
      supabase
        .from("quiz_attempts")
        .select("*")
        .eq("lesson_id", lessonId)
        .order("score", { ascending: false })
        .order("created_at", { ascending: true }),
    ]);

    if (!ls) {
      router.replace("/dashboard");
      return;
    }

    setLesson(ls as LessonInfo);
    if (prof) {
      const sig =
        (prof.brand_name as string)?.trim() ||
        (prof.full_name as string)?.trim() ||
        "أستاذ موشن PRO";
      setTeacherSignature(sig);
    }
    setAttempts((att as QuizAttempt[]) || []);
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    loadResults();
  }, [lessonId]);

  // Sort attempts by percentage desc, then score desc, then earliest
  const sortedAttempts = [...attempts].sort((a, b) => {
    const pctA = a.total > 0 ? a.score / a.total : 0;
    const pctB = b.total > 0 ? b.score / b.total : 0;
    if (pctB !== pctA) return pctB - pctA;
    if (b.score !== a.score) return b.score - a.score;
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });

  const topStudents = sortedAttempts.slice(0, 8);
  const topTierCount = sortedAttempts.filter((st) => (st.total > 0 ? (st.score / st.total) * 100 : 0) >= 85).length;
  const midTierCount = sortedAttempts.filter((st) => {
    const p = st.total > 0 ? (st.score / st.total) * 100 : 0;
    return p >= 60 && p < 85;
  }).length;
  const lowTierCount = sortedAttempts.filter((st) => (st.total > 0 ? (st.score / st.total) * 100 : 0) < 60).length;

  const filteredAttempts = sortedAttempts.filter((st) => {
    const q = resultSearch.trim().toLowerCase();
    if (q && !st.student_name.toLowerCase().includes(q)) return false;
    const p = st.total > 0 ? (st.score / st.total) * 100 : 0;
    if (tierFilter === "top") return p >= 85;
    if (tierFilter === "mid") return p >= 60 && p < 85;
    if (tierFilter === "low") return p < 60;
    return true;
  });

  function copyClassSummaryReport() {
    if (sortedAttempts.length === 0) return;
    const medals = ["🥇", "🥈", "🥉"];
    const lines = [
      `🏆 ملخص نتائج درس: ${lesson?.title || ""}`,
      `👥 عدد المشاركين: ${sortedAttempts.length} | 📊 المتوسط: ${avgPct}% | ⭐ الدرجة النهائية: ${fullMarkCount}`,
      "",
      "أوائل الدرس:",
      ...sortedAttempts.slice(0, 5).map((st, i) => {
        const pct = st.total > 0 ? Math.round((st.score / st.total) * 100) : 0;
        return `${medals[i] || `${i + 1}.`} ${st.student_name} — ${st.score}/${st.total} (${pct}%)`;
      }),
      "",
      `إعداد: ${teacherSignature}`,
    ];
    navigator.clipboard?.writeText(lines.join("\n"));
    setToast("تم نسخ تقرير الأوائل والإحصائيات للحافظة!");
  }

  function exportResultsCSV() {
    if (sortedAttempts.length === 0) return;
    const rows = [
      ["الترتيب", "اسم الطالب", "الدرجة", "الدرجة النهائية", "النسبة المئوية", "تاريخ المحاولة"],
      ...sortedAttempts.map((st, idx) => {
        const pct = st.total > 0 ? Math.round((st.score / st.total) * 100) : 0;
        return [
          String(idx + 1),
          `"${st.student_name.replace(/"/g, '""')}"`,
          String(st.score),
          String(st.total),
          `${pct}%`,
          new Date(st.created_at).toLocaleDateString("ar-EG"),
        ];
      }),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `results_${(lesson?.title || "lesson").replace(/[^\w\u0600-\u06FF-]+/g, "_")}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast("تم تصدير كشف الدرجات (Excel CSV) بنجاح!");
  }

  const totalStudents = attempts.length;
  const avgPct =
    totalStudents > 0
      ? Math.round(
          (attempts.reduce(
            (acc, a) => acc + (a.total > 0 ? a.score / a.total : 0),
            0
          ) /
            totalStudents) *
            100
        )
      : 0;
  const fullMarkCount = attempts.filter(
    (a) => a.total > 0 && a.score >= a.total
  ).length;

  // Render Honor Roll PNG Poster (1080x1350 Portrait for WhatsApp & Facebook)
  useEffect(() => {
    const canvas = posterCanvasRef.current;
    if (!canvas || !lesson) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;

    const t = POSTER_THEMES.find((x) => x.id === theme) || POSTER_THEMES[0];

    // 1. Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, t.bgTop);
    bg.addColorStop(1, t.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial glow behind crown
    const glow = ctx.createRadialGradient(W / 2, 160, 20, W / 2, 160, 420);
    glow.addColorStop(0, `${t.border}33`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 600);

    // 2. Luxury double outer border
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 6;
    drawRoundRect(ctx, 34, 34, W - 68, H - 68, 36);
    ctx.stroke();

    ctx.strokeStyle = `${t.border}55`;
    ctx.lineWidth = 2;
    drawRoundRect(ctx, 50, 50, W - 100, H - 100, 26);
    ctx.stroke();

    // 3. Header Badge & Title
    ctx.direction = "rtl";
    ctx.textAlign = "center";

    // Trophy emblem circle
    ctx.fillStyle = `${t.border}28`;
    ctx.beginPath();
    ctx.arc(W / 2, 128, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = "bold 46px Cairo, sans-serif";
    ctx.fillStyle = t.accent;
    ctx.fillText("🏆", W / 2, 145);

    ctx.font = "900 58px Cairo, sans-serif";
    ctx.fillStyle = t.accent;
    ctx.fillText("لوحة شرف الأبطال", W / 2, 232);

    ctx.font = "800 34px Cairo, sans-serif";
    ctx.fillStyle = t.textMain;
    const shortTitle =
      lesson.title.length > 42 ? lesson.title.slice(0, 42) + "..." : lesson.title;
    ctx.fillText(shortTitle, W / 2, 290);

    ctx.font = "700 24px Cairo, sans-serif";
    ctx.fillStyle = t.textSub;
    ctx.fillText(`${lesson.subject}  •  ${lesson.grade}`, W / 2, 336);

    // Divider line
    ctx.strokeStyle = `${t.border}66`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(160, 368);
    ctx.lineTo(W - 160, 368);
    ctx.stroke();

    // 4. Student Rows (Top 8)
    const startY = 404;
    const rowH = 92;
    const rowGap = 14;

    if (topStudents.length === 0) {
      ctx.font = "700 30px Cairo, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.fillText("بانتظار أول بطل يحل اختبار الدرس!", W / 2, 680);
      ctx.font = "600 24px Cairo, sans-serif";
      ctx.fillText("شارك رابط الطلاب أو أضف أسماء الأوائل من الأسفل", W / 2, 730);
    } else {
      topStudents.forEach((st, idx) => {
        const y = startY + idx * (rowH + rowGap);
        const isTop3 = idx < 3;

        // Card background
        ctx.fillStyle = isTop3 ? `${t.border}24` : t.cardBg;
        drawRoundRect(ctx, 84, y, W - 168, rowH, 22);
        ctx.fill();

        ctx.strokeStyle = isTop3 ? t.accent : "rgba(255,255,255,0.12)";
        ctx.lineWidth = isTop3 ? 2.5 : 1.5;
        ctx.stroke();

        // Rank Badge (Right side in RTL)
        const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}`;
        ctx.textAlign = "center";
        ctx.font = isTop3 ? "bold 40px Cairo, sans-serif" : "900 28px Cairo, sans-serif";
        ctx.fillStyle = isTop3 ? t.accent : t.textSub;
        ctx.fillText(medal, W - 134, y + 58);

        // Student Name (Right-aligned)
        ctx.textAlign = "right";
        ctx.font = "800 32px Cairo, sans-serif";
        ctx.fillStyle = t.textMain;
        const cleanName =
          st.student_name.length > 26
            ? st.student_name.slice(0, 26) + "..."
            : st.student_name;
        ctx.fillText(cleanName, W - 186, y + 56);

        // Score Pill (Left side)
        const pct = st.total > 0 ? Math.round((st.score / st.total) * 100) : 0;
        ctx.fillStyle = pct >= 90 ? "#10b981" : t.accent;
        drawRoundRect(ctx, 110, y + 18, 178, 56, 16);
        ctx.fill();

        ctx.textAlign = "center";
        ctx.font = "900 28px Cairo, sans-serif";
        ctx.fillStyle = "#0b1120";
        ctx.fillText(`${st.score} / ${st.total}  (${pct}%)`, 199, y + 56);
      });
    }

    // 5. Footer Signature
    ctx.textAlign = "center";
    ctx.font = "800 26px Cairo, sans-serif";
    ctx.fillStyle = t.accent;
    ctx.fillText(`إشراف: ${teacherSignature}`, W / 2, H - 110);

    ctx.font = "600 20px Cairo, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fillText("تم التصميم بواسطة أستاذ موشن PRO", W / 2, H - 72);
  }, [lesson, attempts, theme, teacherSignature]);

  function downloadHonorRollPNG() {
    const canvas = posterCanvasRef.current;
    if (!canvas || !lesson) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `لوحة-شرف-${lesson.title.slice(0, 20)}.png`;
    a.click();
    setToast("تم تحميل صورة لوحة الشرف بجودة عالية! جاهزة للنشر على واتساب والفيسبوك.");
  }

  function shareGroupWhatsApp() {
    if (!lesson) return;
    const lines = topStudents.map((st, idx) => {
      const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}.`;
      return `${medal} ${st.student_name} — (${st.score}/${st.total})`;
    });
    const text = [
      `🏆 لوحة شرف درس: ${lesson.title}`,
      `📚 ${lesson.subject} • ${lesson.grade}`,
      "",
      ...(lines.length > 0 ? lines : ["بانتظار أبطالنا لحل اختبار الدرس!"]),
      "",
      `👏 ألف مبروك لكل الأبطال!`,
      `— ${teacherSignature}`,
    ].join("\n");
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }

  function shareParentWhatsApp(st: QuizAttempt) {
    if (!lesson) return;
    const pct = st.total > 0 ? Math.round((st.score / st.total) * 100) : 0;
    const text = `🌟 شهادة تقدير وتفوق\nالطالب البطل: ${st.student_name}\nالدرس: ${lesson.title} (${lesson.subject})\nالدرجة: ${st.score} من ${st.total} (${pct}%) 🏆\nأحسنت يا بطل، بالتوفيق دائماً!\n— ${teacherSignature}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }

  async function handleAddManualStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!manualName.trim() || !lesson) return;
    setAddingManual(true);
    const sc = Math.max(0, Number(manualScore) || 0);
    const tot = Math.max(1, Number(manualTotal) || 1);
    const { data, error } = await supabase
      .from("quiz_attempts")
      .insert({
        lesson_id: lesson.id,
        student_name: manualName.trim(),
        score: Math.min(sc, tot),
        total: tot,
      })
      .select()
      .single();

    if (!error && data) {
      setAttempts((prev) => [...prev, data as QuizAttempt]);
      setManualName("");
      setToast("تمت إضافة الطالب للوحة الشرف بنجاح!");
    }
    setAddingManual(false);
  }

  async function handleDeleteAttempt(id: string) {
    if (typeof window !== "undefined" && !window.confirm("متأكد من حذف درجة الطالب ده؟")) return;
    await supabase.from("quiz_attempts").delete().eq("id", id);
    setAttempts((prev) => prev.filter((a) => a.id !== id));
    setToast("تم حذف المحاولة من الكشف.");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1120]">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 pb-14">
      <header className="sticky top-0 z-30 bg-[#0b1120] border-b border-[#1e2d4a] px-3 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href={`/studio/${lessonId}`}
              className="p-2 rounded-xl bg-[#16233d] border border-[#2a3f66] text-slate-200"
              title="العودة للاستوديو"
            >
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-amber-400">
                نتائج الطلاب ولوحة الشرف
              </div>
              <h1 className="text-sm font-black text-white truncate">
                {lesson?.title}
              </h1>
            </div>
          </div>

          <button
            onClick={() => loadResults(true)}
            disabled={refreshing}
            className="px-3 py-2 rounded-xl bg-[#16233d] border border-[#2a3f66] text-sky-300 font-extrabold text-xs flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            تحديث
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3 pt-4 flex flex-col gap-4">
        {toast && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-4 py-2.5 text-xs font-bold text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Live Stats Row */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3 text-center">
            <Users className="w-5 h-5 text-sky-400 mx-auto mb-1" />
            <div className="text-xl font-black text-white">{totalStudents}</div>
            <div className="text-[11px] text-slate-400 font-bold">طالب شارك</div>
          </div>
          <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3 text-center">
            <Sparkles className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
            <div className="text-xl font-black text-emerald-300">{avgPct}%</div>
            <div className="text-[11px] text-slate-400 font-bold">متوسط الدرجات</div>
          </div>
          <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3 text-center">
            <Award className="w-5 h-5 text-amber-400 mx-auto mb-1" />
            <div className="text-xl font-black text-amber-300">{fullMarkCount}</div>
            <div className="text-[11px] text-slate-400 font-bold">درجة نهائية</div>
          </div>
        </div>

        {/* Pack AB (v95): Interactive Class Tier Distribution Bar */}
        {totalStudents > 0 && (
          <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3 flex flex-col gap-2">
            <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-[#0b1120]">
              {topTierCount > 0 && (
                <div
                  style={{ width: `${(topTierCount / totalStudents) * 100}%` }}
                  className="bg-emerald-500"
                />
              )}
              {midTierCount > 0 && (
                <div
                  style={{ width: `${(midTierCount / totalStudents) * 100}%` }}
                  className="bg-amber-400"
                />
              )}
              {lowTierCount > 0 && (
                <div
                  style={{ width: `${(lowTierCount / totalStudents) * 100}%` }}
                  className="bg-rose-500"
                />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
              {(
                [
                  ["all", `الكل (${totalStudents})`, "bg-sky-500/20 text-sky-200 border-sky-400/50"],
                  ["top", `متفوقون ≥85% (${topTierCount})`, "bg-emerald-500/20 text-emerald-200 border-emerald-400/50"],
                  ["mid", `جيد 60-84% (${midTierCount})`, "bg-amber-500/20 text-amber-200 border-amber-400/50"],
                  ["low", `مراجعة <60% (${lowTierCount})`, "bg-rose-500/20 text-rose-200 border-rose-400/50"],
                ] as const
              ).map(([key, label, activeCls]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTierFilter(key)}
                  className={`px-2.5 py-1 rounded-xl border ${
                    tierFilter === key
                      ? activeCls
                      : "bg-[#0b1120] text-slate-400 border-[#1e2d4a]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Honor Roll PNG Generator Card */}
        <section className="bg-[#111a2e] border border-amber-500/30 rounded-3xl p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-black text-amber-400 flex items-center gap-1.5">
              <Trophy className="w-4 h-4" /> مولّد صورة لوحة الشرف (PNG جاهزة للنشر)
            </h2>
            <div className="flex gap-1.5">
              {POSTER_THEMES.map((pt) => (
                <button
                  key={pt.id}
                  onClick={() => setTheme(pt.id)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border ${
                    theme === pt.id
                      ? "bg-amber-500 text-slate-950 border-amber-400"
                      : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                  }`}
                >
                  {pt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-400 shrink-0">
              توقيع المدرس:
            </label>
            <input
              type="text"
              value={teacherSignature}
              onChange={(e) => setTeacherSignature(e.target.value)}
              placeholder="مثال: مستر أحمد — دراسات اجتماعية"
              className="flex-1 rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex justify-center">
            <canvas
              ref={posterCanvasRef}
              className="w-full max-w-[360px] rounded-2xl border border-[#2a3f66] shadow-2xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              onClick={downloadHonorRollPNG}
              className="py-2.5 px-4 rounded-2xl bg-gradient-to-l from-amber-500 to-orange-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg"
            >
              <Download className="w-4 h-4" /> تحميل صورة لوحة الشرف PNG
            </button>
            <button
              onClick={shareGroupWhatsApp}
              className="py-2.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg"
            >
              <Share2 className="w-4 h-4" /> إرسال قائمة الأوائل لجروب واتساب
            </button>
          </div>
        </section>

        {/* Manual Student Addition (For Classroom / Offline Exams) */}
        <form
          onSubmit={handleAddManualStudent}
          className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-4 flex flex-col gap-2.5"
        >
          <h3 className="text-xs font-black text-sky-400 flex items-center gap-1.5">
            <UserPlus className="w-4 h-4" /> إضافة طالب متفوق يدوياً للوحة الشرف
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              required
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="اسم الطالب الثلاثي"
              className="sm:col-span-2 rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
            />
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={0}
                value={manualScore}
                onChange={(e) => setManualScore(e.target.value)}
                className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-2.5 py-2 text-xs text-white text-center"
                placeholder="الدرجة"
              />
              <span className="text-slate-400 font-black">/</span>
              <input
                type="number"
                min={1}
                value={manualTotal}
                onChange={(e) => setManualTotal(e.target.value)}
                className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-2.5 py-2 text-xs text-white text-center"
                placeholder="من"
              />
            </div>
            <button
              type="submit"
              disabled={addingManual}
              className="py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs disabled:opacity-50"
            >
              {addingManual ? "جاري الإضافة..." : "+ إضافة للوحة"}
            </button>
          </div>
        </form>

        {/* Full Attempts List */}
        <section className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-4 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-white">
              سجل درجات الطلاب ({filteredAttempts.length} / {sortedAttempts.length})
            </h3>
            {sortedAttempts.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={copyClassSummaryReport}
                  className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-200 font-black text-xs"
                >
                  📋 نسخ التقرير
                </button>
                <button
                  type="button"
                  onClick={exportResultsCSV}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 font-black text-xs flex items-center gap-1"
                >
                  📊 تصدير Excel CSV
                </button>
              </div>
            )}
          </div>
          {sortedAttempts.length > 0 && (
            <input
              type="text"
              value={resultSearch}
              onChange={(e) => setResultSearch(e.target.value)}
              placeholder="ابحث باسم الطالب..."
              className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          )}
          {sortedAttempts.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-400">
              مفيش طلاب حلوا الاختبار لسه — افتح رابط الطلاب وجرّب تحل السؤال كطالب، أو أضف أسماء الأوائل يدوياً من فوق!
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {filteredAttempts.map((st, idx) => {
                const pct = st.total > 0 ? Math.round((st.score / st.total) * 100) : 0;
                return (
                  <div
                    key={st.id}
                    className="rounded-2xl bg-[#0b1120] border border-[#1e2d4a] px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-xl bg-amber-500/15 text-amber-300 font-black text-xs flex items-center justify-center shrink-0">
                        {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">
                          {st.student_name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          الدرجة: {st.score} من {st.total} ({pct}%)
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          downloadStudentCertificatePNG({
                            studentName: st.student_name,
                            lessonTitle: lesson?.title || "الدرس",
                            subject: lesson?.subject || "",
                            score: st.score,
                            total: st.total,
                            teacherBrand: teacherSignature || "أستاذ موشن PRO",
                          })
                        }
                        className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 font-extrabold text-[11px]"
                      >
                        🏅 شهادة PNG
                      </button>
                      <button
                        onClick={() => shareParentWhatsApp(st)}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-extrabold text-[11px]"
                      >
                        شهادة واتساب
                      </button>
                      <button
                        onClick={() => handleDeleteAttempt(st.id)}
                        className="p-1.5 rounded-xl bg-rose-500/15 text-rose-300 border border-rose-500/30"
                        title="حذف المحاولة"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
