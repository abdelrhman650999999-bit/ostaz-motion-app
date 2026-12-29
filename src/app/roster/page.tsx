"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  ArrowRight,
  Users,
  Trophy,
  Download,
  Share2,
  Loader2,
  Search,
  Award,
  X,
} from "lucide-react";

interface LessonRow {
  id: string;
  title: string;
  subject: string;
  grade: string;
}

interface AttemptRow {
  id: string;
  lesson_id: string;
  student_name: string;
  score: number;
  total: number;
  created_at: string;
}

interface StudentAggregate {
  name: string;
  attempts: Array<{
    lessonTitle: string;
    subject: string;
    score: number;
    total: number;
    pct: number;
    date: string;
  }>;
  totalScore: number;
  totalMax: number;
  avgPct: number;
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

function getGradeLabel(pct: number): { label: string; color: string } {
  if (pct >= 90) return { label: "ممتاز ⭐", color: "#10b981" };
  if (pct >= 75) return { label: "جيد جداً 👏", color: "#38bdf8" };
  if (pct >= 60) return { label: "جيد 👍", color: "#f59e0b" };
  return { label: "يحتاج مراجعة بسيطة 💪", color: "#f43f5e" };
}

function generateParentCardPNG(student: StudentAggregate, brandName: string): string {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#0f172a");
  grad.addColorStop(1, "#020617");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#f59e0b66";
  ctx.lineWidth = 5;
  roundRect(ctx, 32, 32, W - 64, H - 64, 42);
  ctx.stroke();

  ctx.direction = "rtl";
  ctx.textAlign = "center";

  // Header Brand
  ctx.fillStyle = "#fbbf24";
  ctx.font = "900 34px Cairo, sans-serif";
  ctx.fillText(brandName || "أستاذ موشن PRO", W / 2, 112);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 54px Cairo, sans-serif";
  ctx.fillText("تقرير متابعة مستوى الطالب", W / 2, 190);

  // Student Name Banner
  ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
  roundRect(ctx, 84, 232, W - 168, 110, 28);
  ctx.fill();
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 46px Cairo, sans-serif";
  ctx.fillText(student.name, W / 2, 304, W - 210);

  // Overall Score Card
  const grade = getGradeLabel(student.avgPct);
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  roundRect(ctx, 84, 376, W - 168, 195, 30);
  ctx.fill();
  ctx.strokeStyle = grade.color;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = grade.color;
  ctx.font = "900 76px Cairo, sans-serif";
  ctx.fillText(`${student.avgPct}%`, W / 2, 468);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "800 32px Cairo, sans-serif";
  ctx.fillText(
    `التقدير العام: ${grade.label}   •   المجموع: ${student.totalScore} / ${student.totalMax}`,
    W / 2,
    534,
    W - 200
  );

  // Lesson Breakdown Table
  ctx.textAlign = "right";
  ctx.fillStyle = "#fbbf24";
  ctx.font = "900 32px Cairo, sans-serif";
  ctx.fillText("ملخص الامتحانات المنجزة:", W - 92, 636);

  let y = 668;
  student.attempts.slice(0, 5).forEach((att) => {
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    roundRect(ctx, 84, y, W - 168, 92, 20);
    ctx.fill();

    ctx.textAlign = "right";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 28px Cairo, sans-serif";
    ctx.fillText(att.lessonTitle, W - 114, y + 44, W - 360);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 22px Cairo, sans-serif";
    ctx.fillText(`${att.subject} • ${att.date}`, W - 114, y + 76, W - 360);

    const g = getGradeLabel(att.pct);
    ctx.textAlign = "left";
    ctx.fillStyle = g.color;
    ctx.font = "900 34px Cairo, sans-serif";
    ctx.fillText(`${att.score}/${att.total} (${att.pct}%)`, 114, y + 58);

    y += 108;
  });

  // Footer Encouragement
  ctx.textAlign = "center";
  ctx.fillStyle = "#a7f3d0";
  ctx.font = "800 28px Cairo, sans-serif";
  ctx.fillText(
    "شكراً لمتابعة ولي الأمر المستمرة — معاً نحو التفوق الدائم 🌟",
    W / 2,
    H - 86,
    W - 140
  );

  return canvas.toDataURL("image/png");
}

export default function ClassRosterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [brandName, setBrandName] = useState("أستاذ موشن PRO");
  const [students, setStudents] = useState<StudentAggregate[]>([]);
  const [totalLessonsCount, setTotalLessonsCount] = useState(0);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<"all" | "top" | "mid" | "low">("all");
  const [previewCard, setPreviewCard] = useState<{ name: string; url: string } | null>(null);

  useEffect(() => {
    async function loadRoster() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/");
        return;
      }

      const [{ data: prof }, { data: lessons }] = await Promise.all([
        supabase
          .from("profiles")
          .select("brand_name, full_name")
          .eq("id", session.user.id)
          .maybeSingle(),
        supabase
          .from("lessons")
          .select("id, title, subject, grade")
          .eq("user_id", session.user.id),
      ]);

      if (prof) {
        const bn =
          (prof.brand_name as string)?.trim() ||
          (prof.full_name as string)?.trim() ||
          "أستاذ موشن PRO";
        setBrandName(bn);
      }

      const lessonList = (lessons as LessonRow[]) || [];
      setTotalLessonsCount(lessonList.length);
      if (lessonList.length === 0) {
        setLoading(false);
        return;
      }

      const lessonMap = new Map<string, LessonRow>();
      lessonList.forEach((l) => lessonMap.set(l.id, l));

      const { data: attempts } = await supabase
        .from("quiz_attempts")
        .select("*")
        .in(
          "lesson_id",
          lessonList.map((l) => l.id)
        )
        .order("created_at", { ascending: false });

      const grouped = new Map<string, StudentAggregate>();
      ((attempts as AttemptRow[]) || []).forEach((att) => {
        const cleanName = (att.student_name || "").trim();
        if (!cleanName) return;
        const key = cleanName.toLowerCase();
        const ls = lessonMap.get(att.lesson_id);
        const total = Math.max(1, Number(att.total) || 1);
        const score = Math.max(0, Number(att.score) || 0);
        const pct = Math.round((score / total) * 100);
        const dateStr = att.created_at
          ? new Date(att.created_at).toLocaleDateString("ar-EG")
          : "";

        const existing = grouped.get(key) || {
          name: cleanName,
          attempts: [],
          totalScore: 0,
          totalMax: 0,
          avgPct: 0,
        };
        existing.attempts.push({
          lessonTitle: ls?.title || "درس",
          subject: ls?.subject || "عام",
          score,
          total,
          pct,
          date: dateStr,
        });
        existing.totalScore += score;
        existing.totalMax += total;
        existing.avgPct = Math.round((existing.totalScore / Math.max(1, existing.totalMax)) * 100);
        grouped.set(key, existing);
      });

      const sorted = Array.from(grouped.values()).sort(
        (a, b) => b.avgPct - a.avgPct || b.attempts.length - a.attempts.length
      );
      setStudents(sorted);
      setLoading(false);
    }

    loadRoster();
  }, [router]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchName = !q || s.name.toLowerCase().includes(q);
      const matchTier =
        tierFilter === "all" ||
        (tierFilter === "top" && s.avgPct >= 85) ||
        (tierFilter === "mid" && s.avgPct >= 60 && s.avgPct < 85) ||
        (tierFilter === "low" && s.avgPct < 60);
      return matchName && matchTier;
    });
  }, [students, search, tierFilter]);

  function exportRosterCSV() {
    if (filtered.length === 0) return;
    const rows = [
      ["الترتيب", "اسم الطالب", "عدد الامتحانات", "مجموع الدرجات", "المجموع الكلي", "المتوسط المئوي", "المستوى"],
      ...filtered.map((st, idx) => [
        String(idx + 1),
        `"${st.name.replace(/"/g, '""')}"`,
        String(st.attempts.length),
        String(st.totalScore),
        String(st.totalMax),
        `${st.avgPct}%`,
        st.avgPct >= 85 ? "متفوق" : st.avgPct >= 60 ? "جيد" : "يحتاج متابعة",
      ]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ostaz_class_roster.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const classAvg = useMemo(() => {
    if (students.length === 0) return 0;
    return Math.round(
      students.reduce((acc, s) => acc + s.avgPct, 0) / students.length
    );
  }, [students]);

  function openParentCard(student: StudentAggregate) {
    const url = generateParentCardPNG(student, brandName);
    if (url) setPreviewCard({ name: student.name, url });
  }

  function downloadParentCard() {
    if (!previewCard) return;
    const a = document.createElement("a");
    a.href = previewCard.url;
    a.download = `تقرير-${previewCard.name}.png`;
    a.click();
  }

  function shareParentWhatsApp(student: StudentAggregate) {
    const g = getGradeLabel(student.avgPct);
    const lines = student.attempts
      .slice(0, 5)
      .map((a) => `• ${a.lessonTitle}: ${a.score}/${a.total} (${a.pct}%)`)
      .join("\n");
    const msg = `السلام عليكم ولي أمر الطالب/ة: ${student.name}\n📊 تقرير المتابعة من ${brandName}\nالتقدير العام: ${g.label} (${student.avgPct}%)\n\nالامتحانات:\n${lines}\n\nبالتوفيق الدائم 🌟`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1120]">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 pb-12">
      <header className="sticky top-0 z-30 bg-[#0b1120] border-b border-[#1e2d4a] px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="p-2 rounded-xl bg-[#16233d] border border-[#2a3f66] text-slate-200"
            >
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-sm sm:text-base font-black text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-400" /> كشف الفصل وتقارير أولياء الأمور
              </h1>
              <p className="text-[11px] text-slate-400">{brandName}</p>
            </div>
          </div>
          {students.length > 0 && (
            <button
              type="button"
              onClick={exportRosterCSV}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 font-black text-xs flex items-center gap-1 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel CSV</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-5 flex flex-col gap-5">
        {/* Top KPI Cards */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3.5 text-center">
            <div className="text-xl sm:text-2xl font-black text-amber-400">
              {students.length}
            </div>
            <div className="text-[11px] font-bold text-slate-400">إجمالي الطلاب</div>
          </div>
          <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3.5 text-center">
            <div className="text-xl sm:text-2xl font-black text-emerald-400">
              {classAvg}%
            </div>
            <div className="text-[11px] font-bold text-slate-400">متوسط الفصل</div>
          </div>
          <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3.5 text-center">
            <div className="text-xl sm:text-2xl font-black text-sky-400">
              {totalLessonsCount}
            </div>
            <div className="text-[11px] font-bold text-slate-400">الدروس السحابية</div>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم الطالب..."
            className="w-full rounded-2xl bg-[#111a2e] border border-[#2a3f66] pr-10 pl-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: "all", label: `الكل (${students.length})` },
              { id: "top", label: `متفوق ≥85% (${students.filter((s) => s.avgPct >= 85).length})` },
              { id: "mid", label: `متوسط (${students.filter((s) => s.avgPct >= 60 && s.avgPct < 85).length})` },
              { id: "low", label: `يحتاج متابعة (${students.filter((s) => s.avgPct < 60).length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTierFilter(tab.id)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black border transition ${
                tierFilter === tab.id
                  ? "bg-amber-400 text-slate-950 border-amber-300"
                  : "bg-[#111a2e] text-slate-300 border-[#2a3f66]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Parent Report PNG Preview Drawer */}
        {previewCard && (
          <div className="bg-[#111a2e] border border-amber-500/50 rounded-3xl p-4 flex flex-col items-center gap-3">
            <div className="w-full flex items-center justify-between">
              <span className="text-xs font-black text-amber-300">
                📄 كارت متابعة ولي أمر الطالب: {previewCard.name}
              </span>
              <button
                type="button"
                onClick={() => setPreviewCard(null)}
                className="p-1.5 rounded-xl bg-[#0b1120] border border-[#2a3f66] text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewCard.url}
              alt={previewCard.name}
              className="w-full max-w-xs rounded-2xl border border-[#2a3f66] shadow-2xl"
            />
            <button
              type="button"
              onClick={downloadParentCard}
              className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> تحميل صورة التقرير (PNG)
            </button>
          </div>
        )}

        {/* Students List */}
        {filtered.length === 0 ? (
          <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-8 text-center">
            <Trophy className="w-10 h-10 text-amber-400/60 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-300 mb-1">
              لا توجد نتائج طلاب مسجلة بعد
            </p>
            <p className="text-xs text-slate-400">
              بمجرد أن يشارك طلابك في حل امتحانات دروسك، ستظهر هنا تقاريرهم المجمّعة تلقائياً.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map((st, idx) => {
              const g = getGradeLabel(st.avgPct);
              return (
                <div
                  key={st.name}
                  className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-4 flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 font-black text-xs flex items-center justify-center">
                        #{idx + 1}
                      </span>
                      <div>
                        <div className="text-sm font-black text-white">{st.name}</div>
                        <div className="text-[11px] text-slate-400">
                          أنجز {st.attempts.length} امتحان • المجموع {st.totalScore}/{st.totalMax}
                        </div>
                      </div>
                    </div>
                    <span
                      className="px-3 py-1 rounded-full text-xs font-black border"
                      style={{
                        color: g.color,
                        borderColor: `${g.color}66`,
                        backgroundColor: `${g.color}18`,
                      }}
                    >
                      {st.avgPct}% • {g.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {st.attempts.slice(0, 4).map((att, ai) => (
                      <span
                        key={ai}
                        className="px-2.5 py-1 rounded-xl bg-[#0b1120] border border-[#2a3f66] text-[11px] font-bold text-slate-300"
                      >
                        {att.lessonTitle}: {att.score}/{att.total}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openParentCard(st)}
                      className="py-2 px-3 rounded-xl bg-amber-500/15 border border-amber-400/50 text-amber-200 font-black text-xs flex items-center justify-center gap-1.5"
                    >
                      <Award className="w-3.5 h-3.5" /> كارت ولي الأمر PNG
                    </button>
                    <button
                      type="button"
                      onClick={() => shareParentWhatsApp(st)}
                      className="py-2 px-3 rounded-xl bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 font-black text-xs flex items-center justify-center gap-1.5"
                    >
                      <Share2 className="w-3.5 h-3.5" /> إرسال واتساب
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
