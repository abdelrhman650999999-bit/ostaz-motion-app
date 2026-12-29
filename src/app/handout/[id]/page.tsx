"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { CanvasSlide } from "@/components/WhiteboardCanvas";
import {
  extractStackedFraction,
  formatScientificText,
} from "@/lib/formulaFormatter";
import { ArrowRight, Printer, Loader2, Eye, EyeOff, BookOpen, QrCode } from "lucide-react";

interface LessonMeta {
  id: string;
  title: string;
  subject: string;
  grade: string;
  share_code?: string;
}

export default function PrintableHandoutPage() {
  const params = useParams();
  const router = useRouter();
  const lessonId = String(params.id || "");

  const [lesson, setLesson] = useState<LessonMeta | null>(null);
  const [slides, setSlides] = useState<CanvasSlide[]>([]);
  const [brandName, setBrandName] = useState("أستاذ موشن PRO");
  const [loading, setLoading] = useState(true);
  const [showAnswers, setShowAnswers] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [showQr, setShowQr] = useState(true);
  // Day 52: Printable Exam Versions A / B / C (anti-cheating seeded shuffle)
  const [examVersion, setExamVersion] = useState<"handout" | "A" | "B" | "C">("handout");
  const [inkSaver, setInkSaver] = useState(false);
  const [fontScale, setFontScale] = useState<"sm" | "md" | "lg">("md");
  const [showStudentBox, setShowStudentBox] = useState(true);
  const [copiedKey, setCopiedKey] = useState(false);

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/");
        return;
      }

      const [{ data: ls }, { data: prof }, { data: sl }] = await Promise.all([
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
          .from("slides")
          .select("*")
          .eq("lesson_id", lessonId)
          .order("order_index", { ascending: true }),
      ]);

      if (!ls) {
        router.replace("/dashboard");
        return;
      }

      setLesson(ls as LessonMeta);
      if (prof) {
        const bn =
          (prof.brand_name as string)?.trim() ||
          (prof.full_name as string)?.trim() ||
          "أستاذ موشن PRO";
        setBrandName(bn);
      }
      setSlides((sl as CanvasSlide[]) || []);
      setLoading(false);
    }
    load();
  }, [lessonId, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1120]">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  const renderedSlides: CanvasSlide[] = (() => {
    if (examVersion === "handout") return slides;
    const seed = examVersion === "A" ? 1 : examVersion === "B" ? 7 : 13;
    const quizzes = slides.filter((s) => s.layout === "quiz");
    const ordered = [...quizzes].sort((a, b) => {
      const ha = (a.order_index * 31 + seed * 17) % 97;
      const hb = (b.order_index * 31 + seed * 17) % 97;
      return ha - hb;
    });
    return ordered.map((q, qIdx) => {
      const c = (q.content || {}) as Record<string, unknown>;
      const origOpts = Array.isArray(c.quizOpts) ? (c.quizOpts as string[]) : [];
      const origCorrect = typeof c.quizCorrect === "number" ? c.quizCorrect : 0;
      if (origOpts.length < 2) return q;
      const shift = (seed + qIdx) % origOpts.length;
      const rotated = origOpts.map((_, i) => origOpts[(i + shift) % origOpts.length]);
      const newCorrect = (origCorrect - shift + origOpts.length) % origOpts.length;
      return {
        ...q,
        content: { ...c, quizOpts: rotated, quizCorrect: newCorrect },
      };
    });
  })();

  const optLetters = ["أ", "ب", "ج", "د"];
  const answerKeyItems = renderedSlides
    .filter((s) => s.layout === "quiz")
    .map((q, i) => {
      const c = (q.content || {}) as Record<string, unknown>;
      const opts = Array.isArray(c.quizOpts) ? (c.quizOpts as string[]) : [];
      const correctIdx = Number(c.quizCorrect ?? 0);
      return {
        num: i + 1,
        letter: optLetters[correctIdx] || String(correctIdx + 1),
        answer: formatScientificText(String(opts[correctIdx] || "")),
      };
    });

  function copyAnswerKeyText() {
    if (answerKeyItems.length === 0) return;
    const header =
      examVersion === "handout"
        ? `مفتاح إجابات: ${lesson?.title || ""}`
        : `مفتاح إجابات (${lesson?.title || ""}) — نموذج ${examVersion}`;
    const body = answerKeyItems.map((it) => `${it.num}) (${it.letter}) ${it.answer}`).join("\n");
    navigator.clipboard?.writeText(`${header}\n${body}`);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  }

  return (
    <div className="min-h-screen bg-slate-200 text-slate-900 pb-12 print:bg-white print:pb-0">
      <header className="sticky top-0 z-30 bg-[#0b1120] text-white border-b border-[#1e2d4a] px-3 py-3 print:hidden">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2">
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
                ملزمة الطالب A4 (جاهزة للطباعة أو PDF)
              </div>
              <h1 className="text-sm font-black truncate">{lesson?.title}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setShowAnswers((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold border flex items-center gap-1 ${
                showAnswers
                  ? "bg-emerald-500 text-slate-950 border-emerald-400"
                  : "bg-[#16233d] text-slate-200 border-[#2a3f66]"
              }`}
            >
              {showAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {showAnswers ? "نموذج الإجابة: ظاهر" : "نسخة الطالب"}
            </button>

            <button
              onClick={() => setShowNotes((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold border flex items-center gap-1 ${
                showNotes
                  ? "bg-sky-500 text-slate-950 border-sky-400"
                  : "bg-[#16233d] text-slate-200 border-[#2a3f66]"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              {showNotes ? "شرح المدرس: ظاهر" : "إخفاء الشرح"}
            </button>

            <button
              onClick={() => setShowQr((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold border flex items-center gap-1 ${
                showQr
                  ? "bg-amber-500/20 text-amber-200 border-amber-400"
                  : "bg-[#16233d] text-slate-200 border-[#2a3f66]"
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              {showQr ? "كود QR: ظاهر" : "كود QR: مخفي"}
            </button>

            <div className="flex items-center gap-1 bg-[#16233d] p-1 rounded-xl border border-[#2a3f66]">
              {(
                [
                  ["handout", "ملزمة"],
                  ["A", "نموذج A"],
                  ["B", "نموذج B"],
                  ["C", "نموذج C"],
                ] as const
              ).map(([v, lbl]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setExamVersion(v)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-black ${
                    examVersion === v
                      ? "bg-amber-500 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setInkSaver((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border ${
                inkSaver
                  ? "bg-white text-slate-950 border-white"
                  : "bg-[#16233d] text-slate-200 border-[#2a3f66]"
              }`}
              title="طباعة أبيض وأسود لتوفير الحبر في المكتبة"
            >
              {inkSaver ? "توفير حبر: مفعّل" : "توفير حبر"}
            </button>

            <button
              type="button"
              onClick={() => setShowStudentBox((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border ${
                showStudentBox
                  ? "bg-sky-500/20 text-sky-200 border-sky-400"
                  : "bg-[#16233d] text-slate-200 border-[#2a3f66]"
              }`}
            >
              {showStudentBox ? "خانة الاسم: ظاهرة" : "خانة الاسم: مخفية"}
            </button>

            <div className="flex items-center gap-0.5 bg-[#16233d] p-0.5 rounded-xl border border-[#2a3f66]">
              {(
                [
                  ["sm", "أ-"],
                  ["md", "أ"],
                  ["lg", "أ+"],
                ] as const
              ).map(([sz, lbl]) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontScale(sz)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-black ${
                    fontScale === sz
                      ? "bg-amber-400 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                  title="حجم خط الطباعة"
                >
                  {lbl}
                </button>
              ))}
            </div>

            <button
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg"
            >
              <Printer className="w-4 h-4" /> طباعة / حفظ PDF
            </button>
          </div>
        </div>
      </header>

      <main
        className={`max-w-[210mm] mx-auto my-5 bg-white shadow-2xl rounded-2xl p-6 sm:p-10 print:shadow-none print:my-0 print:rounded-none print:p-6 ${
          inkSaver ? "grayscale" : ""
        } ${
          fontScale === "sm"
            ? "text-xs"
            : fontScale === "lg"
            ? "text-base"
            : "text-sm"
        }`}
      >
        <div className="border-2 border-slate-900 rounded-2xl p-5 mb-6 bg-slate-50 print:bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-slate-600 mb-2">
            <span>{brandName}</span>
            <span>
              {lesson?.subject} • {lesson?.grade}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-950 text-center my-2">
            {examVersion === "handout"
              ? lesson?.title
              : `اختبار (${lesson?.title || ""}) — نموذج ${examVersion}`}
          </h2>
          {showStudentBox && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4 pt-3 border-t border-slate-300 text-xs font-bold text-slate-800">
              <div>الاسم: ....................................</div>
              <div>المجموعة / الفصل: ....................</div>
              <div>الدرجة: ........ / ........</div>
            </div>
          )}

          {showQr && lesson?.share_code && (
            <div className="mt-4 pt-3 border-t border-slate-300 flex items-center justify-between gap-4">
              <div className="text-xs leading-relaxed text-slate-700">
                <div className="font-black text-slate-900 mb-0.5">
                  📱 امسح الكود لمشاهدة الشرح بالفيديو وحل الامتحان التفاعلي
                </div>
                <div className="text-[11px] font-bold text-slate-500" dir="ltr">
                  ostaz-motion-app.vercel.app/s/{lesson.share_code}
                </div>
              </div>
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(
                  `https://ostaz-motion-app.vercel.app/s/${lesson.share_code}`
                )}`}
                alt="QR Code"
                className="w-20 h-20 rounded-lg border border-slate-400 bg-white p-1 shrink-0"
              />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5">
          {renderedSlides.map((sl, idx) => {
            const c = sl.content || {};
            const bullets = Array.isArray(c.bullets) ? (c.bullets as string[]) : [];
            const leftItems = Array.isArray(c.leftItems) ? (c.leftItems as string[]) : [];
            const rightItems = Array.isArray(c.rightItems) ? (c.rightItems as string[]) : [];
            const steps = Array.isArray(c.steps) ? (c.steps as string[]) : [];
            const branches = Array.isArray(c.branches)
              ? (c.branches as string[]).filter((b) => b.trim())
              : [];
            const stats = Array.isArray(c.stats)
              ? (c.stats as Array<{ value: string; label: string }>)
              : [];
            const quizOpts = Array.isArray(c.quizOpts) ? (c.quizOpts as string[]) : [];
            const quizCorrect = Number(c.quizCorrect ?? 0);
            const imgSrc = typeof c.imageDataUrl === "string" ? c.imageDataUrl : "";

            if (sl.layout === "cover") {
              if (!imgSrc && !showNotes) return null;
              return (
                <section
                  key={sl.id}
                  className="border border-slate-300 rounded-xl p-4 break-inside-avoid"
                >
                  {sl.subtitle && (
                    <p className="text-sm font-bold text-slate-700 mb-2">
                      {formatScientificText(sl.subtitle)}
                    </p>
                  )}
                  {imgSrc && (
                    <img
                      src={imgSrc}
                      alt={sl.title}
                      className="max-h-64 mx-auto rounded-lg border border-slate-300 my-2 object-contain"
                    />
                  )}
                  {showNotes && sl.speaker_notes && (
                    <div className="mt-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-slate-800">
                      <strong>ملاحظة المدرس:</strong> {sl.speaker_notes}
                    </div>
                  )}
                </section>
              );
            }

            const rawFormula = String(c.formula || c.ruleMain || sl.title);
            const frac = sl.layout === "rule" ? extractStackedFraction(rawFormula) : null;
            const rawEx = String(c.example || c.ruleSub || "");

            return (
              <section
                key={sl.id}
                className="border border-slate-300 rounded-xl p-4 sm:p-5 break-inside-avoid"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2 mb-3">
                  <h3 className="text-base sm:text-lg font-black text-slate-900">
                    {idx}. {formatScientificText(sl.title)}
                  </h3>
                  {sl.subtitle && (
                    <span className="text-xs font-bold text-slate-500">
                      {formatScientificText(sl.subtitle)}
                    </span>
                  )}
                </div>

                {sl.layout === "bullets" && (
                  <ul className="space-y-1.5 list-disc pr-5 text-sm leading-relaxed text-slate-800">
                    {bullets.map((b, i) => (
                      <li key={i} className="font-semibold">
                        {formatScientificText(b)}
                      </li>
                    ))}
                  </ul>
                )}

                {sl.layout === "compare" && (
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="border border-slate-300 rounded-lg p-3">
                      <div className="font-black text-slate-900 border-b border-slate-200 pb-1 mb-2">
                        {formatScientificText(String(c.rightTitle || "أولاً"))}
                      </div>
                      <ul className="space-y-1 list-disc pr-4 text-xs sm:text-sm">
                        {rightItems.map((it, i) => (
                          <li key={i}>{formatScientificText(it)}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="border border-slate-300 rounded-lg p-3">
                      <div className="font-black text-slate-900 border-b border-slate-200 pb-1 mb-2">
                        {formatScientificText(String(c.leftTitle || "ثانياً"))}
                      </div>
                      <ul className="space-y-1 list-disc pr-4 text-xs sm:text-sm">
                        {leftItems.map((it, i) => (
                          <li key={i}>{formatScientificText(it)}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {sl.layout === "timeline" && (
                  <ol className="space-y-2 pr-1 text-sm">
                    {steps.map((st, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-black flex items-center justify-center shrink-0">
                          {i + 1}
                        </span>
                        <span className="font-semibold pt-0.5">
                          {formatScientificText(st)}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}

                {sl.layout === "rule" && (
                  <div className="rounded-xl border-2 border-slate-800 bg-slate-50 p-4 text-center">
                    {frac ? (
                      <div className="flex items-center justify-center gap-3 text-lg font-black text-slate-950 mb-2">
                        {frac.prefix && <span>{frac.prefix}</span>}
                        <span className="inline-flex flex-col items-center">
                          <span className="px-3 pb-1 border-b-2 border-slate-900">
                            {frac.numerator}
                          </span>
                          <span className="px-3 pt-1">{frac.denominator}</span>
                        </span>
                        {frac.suffix && <span>{frac.suffix}</span>}
                      </div>
                    ) : (
                      <div className="text-lg font-black text-slate-950 mb-1">
                        {formatScientificText(rawFormula)}
                      </div>
                    )}
                    {rawEx && (
                      <div className="text-sm font-semibold text-slate-700 mt-1">
                        مثال: {formatScientificText(rawEx)}
                      </div>
                    )}
                  </div>
                )}

                {sl.layout === "mindmap" && (
                  <div className="flex flex-col items-center gap-3">
                    <div className="px-5 py-2 rounded-full bg-slate-900 text-white font-black text-sm">
                      {formatScientificText(String(c.centerTopic || sl.title))}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 w-full">
                      {branches.map((br, i) => (
                        <div
                          key={i}
                          className="border-2 border-slate-400 rounded-xl px-3 py-2 text-center text-xs font-bold text-slate-800 bg-slate-50"
                        >
                          {i + 1}. {formatScientificText(br)}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {sl.layout === "bilingual" && (
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="border-2 border-slate-400 rounded-xl p-3 text-center" dir="rtl">
                      <div className="text-[11px] font-black text-slate-500 mb-1">العربية</div>
                      <div className="text-base font-black text-slate-950">
                        {formatScientificText(String(c.arText || ""))}
                      </div>
                      {typeof c.arNote === "string" && c.arNote && (
                        <div className="text-xs font-semibold text-slate-700 mt-1">
                          {formatScientificText(c.arNote)}
                        </div>
                      )}
                    </div>
                    <div className="border-2 border-slate-400 rounded-xl p-3 text-center" dir="ltr">
                      <div className="text-[11px] font-black text-slate-500 mb-1">English</div>
                      <div className="text-base font-black text-slate-950">
                        {String(c.enText || "")}
                      </div>
                      {typeof c.enNote === "string" && c.enNote && (
                        <div className="text-xs font-semibold text-slate-700 mt-1">
                          {c.enNote}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {sl.layout === "stats" && (
                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    {stats.map((st, i) => (
                      <div
                        key={i}
                        className="border border-slate-300 rounded-lg p-3 bg-slate-50"
                      >
                        <div className="text-xl font-black text-slate-950">
                          {formatScientificText(st.value)}
                        </div>
                        <div className="text-xs font-bold text-slate-600 mt-0.5">
                          {formatScientificText(st.label)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {sl.layout === "table" && Array.isArray(c.tableRows) && (
                  <div className="overflow-x-auto mt-1">
                    <table className="w-full text-xs border-collapse border border-slate-400">
                      <tbody>
                        {(c.tableRows as string[][]).map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className={rIdx === 0 ? "bg-slate-900 text-white font-black" : rIdx % 2 === 0 ? "bg-slate-50" : "bg-white"}
                          >
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="border border-slate-300 px-2.5 py-1.5 text-center font-bold">
                                {formatScientificText(String(cell || ""))}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {sl.layout === "chart" && Array.isArray(c.chartData) && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1">
                    {(c.chartData as Array<{ label: string; value: number }>).map((pt, i) => (
                      <div key={i} className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-center">
                        <div className="text-base font-black text-slate-900">{pt.value}</div>
                        <div className="text-[11px] font-bold text-slate-600">{pt.label}</div>
                      </div>
                    ))}
                  </div>
                )}

                {sl.layout === "quiz" && (
                  <div className="flex flex-col gap-2">
                    <div className="text-sm font-black text-slate-900">
                      س: {formatScientificText(String(c.quizQ || ""))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-1">
                      {quizOpts.map((opt, i) => {
                        const isRight = showAnswers && i === quizCorrect;
                        return (
                          <div
                            key={i}
                            className={`rounded-lg border px-3 py-2 text-xs font-bold ${
                              isRight
                                ? "bg-emerald-100 border-emerald-600 text-emerald-950"
                                : "border-slate-300 text-slate-800"
                            }`}
                          >
                            {isRight ? "✓ " : "◯ "} {formatScientificText(opt)}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {imgSrc && (
                  <img
                    src={imgSrc}
                    alt={sl.title}
                    className="max-h-60 mx-auto rounded-lg border border-slate-300 mt-3 object-contain"
                  />
                )}

                {showNotes && sl.speaker_notes && (
                  <div className="mt-3 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-slate-800">
                    <strong>شرح المدرس:</strong> {sl.speaker_notes}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {showAnswers && answerKeyItems.length > 0 && (
          <div className="mt-6 p-4 rounded-xl border-2 border-emerald-700 bg-emerald-50 break-inside-avoid">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="text-xs font-black text-emerald-900">
                ✅ مفتاح التصحيح السريع للمدرس{" "}
                {examVersion !== "handout" ? `(نموذج ${examVersion})` : ""}
              </div>
              <button
                type="button"
                onClick={copyAnswerKeyText}
                className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-[11px] font-black print:hidden"
              >
                {copiedKey ? "تم النسخ ✓" : "نسخ مفتاح الإجابة"}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {answerKeyItems.map((it) => (
                <div
                  key={it.num}
                  className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-bold text-emerald-950 flex items-center gap-1.5"
                >
                  <span className="px-1.5 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-black shrink-0">
                    س{it.num} • {it.letter}
                  </span>
                  <span className="truncate">{it.answer}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <footer className="mt-8 pt-3 border-t-2 border-slate-900 flex items-center justify-between text-xs font-extrabold text-slate-600">
          <span>إعداد: {brandName}</span>
          <span>بالتوفيق والنجاح الدائم ⭐</span>
        </footer>
      </main>
    </div>
  );
}
