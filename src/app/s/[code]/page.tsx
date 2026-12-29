"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import WhiteboardCanvas, { CanvasSlide } from "@/components/WhiteboardCanvas";
import {
  Play,
  Square,
  ChevronRight,
  ChevronLeft,
  Trophy,
  CheckCircle2,
  Loader2,
  Share2,
} from "lucide-react";

interface PublicLesson {
  id: string;
  title: string;
  subject: string;
  grade: string;
  surface: string;
  aspect: string;
  pointer_mode: string;
  transition_mode: string;
}

export default function StudentLessonPage() {
  const params = useParams();
  const code = String(params.code || "").trim();

  const [lesson, setLesson] = useState<PublicLesson | null>(null);
  const [slides, setSlides] = useState<CanvasSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(1);
  const [playRate, setPlayRate] = useState<number>(1.0);
  const studentAudioRef = useRef<HTMLAudioElement | null>(null);

  // Interactive Quiz State
  const [studentName, setStudentName] = useState("");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState<{ score: number; total: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      const { data: ls } = await supabase
        .from("lessons")
        .select("*")
        .eq("share_code", code)
        .eq("is_published", true)
        .maybeSingle();

      if (ls) {
        setLesson(ls as PublicLesson);
        const { data: sl } = await supabase
          .from("slides")
          .select("*")
          .eq("lesson_id", ls.id)
          .order("order_index", { ascending: true });
        setSlides((sl as CanvasSlide[]) || []);
      }
      setLoading(false);
    }
    load();
  }, [code]);

  useEffect(() => {
    if (studentAudioRef.current) {
      studentAudioRef.current.pause();
      studentAudioRef.current = null;
    }
    if (!isPlaying || slides.length === 0) return;
    const current = slides[activeIdx];
    const durMs = (Math.max(2, Number(current?.duration) || 6) * 1000) / playRate;
    const startedAt = performance.now();
    let rafId = 0;

    const audioSrc =
      typeof current?.content?.audioDataUrl === "string"
        ? current.content.audioDataUrl
        : "";
    if (audioSrc) {
      const audio = new Audio(audioSrc);
      audio.playbackRate = playRate;
      studentAudioRef.current = audio;
      audio.play().catch(() => {});
    }

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const p = Math.min(1, elapsed / durMs);
      setProgress(p);
      if (elapsed >= durMs) {
        if (activeIdx + 1 < slides.length) {
          setActiveIdx((i) => i + 1);
        } else {
          setIsPlaying(false);
          setProgress(1);
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (studentAudioRef.current) {
        studentAudioRef.current.pause();
        studentAudioRef.current = null;
      }
    };
  }, [isPlaying, activeIdx, slides, playRate]);

  const quizSlides = slides.filter((s) => s.layout === "quiz");

  async function handleSubmitQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!lesson || !studentName.trim() || quizSlides.length === 0) return;
    setSubmitting(true);
    let score = 0;
    for (const qs of quizSlides) {
      const correct = Number(qs.content?.quizCorrect ?? 0);
      if (answers[qs.id] === correct) score += 1;
    }

    await supabase.from("quiz_attempts").insert({
      lesson_id: lesson.id,
      student_name: studentName.trim(),
      score,
      total: quizSlides.length,
    });

    setSubmitted({ score, total: quizSlides.length });
    setSubmitting(false);
  }

  function shareWhatsAppResult() {
    if (!lesson || !submitted) return;
    const txt = `🏆 شهادة تفوق من أستاذ موشن PRO\nالطالب: ${studentName}\nالدرس: ${lesson.title}\nالدرجة: ${submitted.score} من ${submitted.total} ⭐`;
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, "_blank");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1120]">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="min-h-screen bg-[#0b1120] text-slate-200 flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-6">
          <h1 className="text-lg font-black text-amber-400 mb-2">
            الدرس غير متاح حالياً
          </h1>
          <p className="text-xs text-slate-400">
            تأكد من رابط الدرس مع معلمك أو اطلب منه تفعيل زر «مشاركة للطلاب».
          </p>
        </div>
      </div>
    );
  }

  const active = slides[activeIdx];

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 pb-12">
      <header className="bg-[#0b1120]/95 border-b border-[#1e2d4a] px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold text-amber-400">
              {lesson.subject} • {lesson.grade}
            </div>
            <h1 className="text-sm sm:text-base font-black text-white">
              {lesson.title}
            </h1>
          </div>
          <button
            onClick={() => {
              if (isPlaying) setIsPlaying(false);
              else {
                setProgress(0);
                setIsPlaying(true);
              }
            }}
            className={`px-3.5 py-2 rounded-xl font-black text-xs flex items-center gap-1.5 ${
              isPlaying ? "bg-rose-500 text-white" : "bg-amber-500 text-slate-950"
            }`}
          >
            {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? "إيقاف" : "شغّل الشرح"}
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-3 sm:px-4 pt-4 flex flex-col gap-4">
        {active && (
          <>
            <WhiteboardCanvas
              slide={active}
              slideIndex={activeIdx}
              totalSlides={slides.length}
              subject={lesson.subject}
              surface={lesson.surface || "whiteboard"}
              aspect={lesson.aspect === "9:16" ? "9:16" : "16:9"}
              pointerMode={
                lesson.pointer_mode === "laser" || lesson.pointer_mode === "none"
                  ? lesson.pointer_mode
                  : "hand"
              }
              transitionMode={
                lesson.transition_mode === "pan" || lesson.transition_mode === "focus"
                  ? lesson.transition_mode
                  : "zoom"
              }
              progress={progress}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#111a2e] border border-[#1e2d4a] rounded-2xl px-3.5 py-2 text-xs">
              <span className="font-bold text-emerald-300">
                {typeof active.content?.audioDataUrl === "string" && active.content.audioDataUrl
                  ? "🎙️ صوت المدرس مفعّل لهذه الشريحة"
                  : "✍️ شرح تفاعلي بالسبورة"}
              </span>
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-slate-400 ml-1">السرعة:</span>
                {[0.85, 1.0, 1.25].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPlayRate(r)}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-black ${
                      playRate === r
                        ? "bg-amber-500 text-slate-950"
                        : "bg-[#0b1120] text-slate-300 border border-[#2a3f66]"
                    }`}
                  >
                    {r}x
                  </button>
                ))}
              </div>
            </div>

            {active.speaker_notes && (
              <div className="rounded-2xl bg-[#111a2e] border border-[#1e2d4a] px-4 py-3 text-xs sm:text-sm text-amber-100 leading-relaxed">
                💡 {active.speaker_notes}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setActiveIdx((i) => Math.max(0, i - 1));
                  setProgress(1);
                }}
                disabled={activeIdx === 0}
                className="px-4 py-2 rounded-xl bg-[#111a2e] border border-[#2a3f66] text-xs font-bold disabled:opacity-40 flex items-center gap-1"
              >
                <ChevronRight className="w-4 h-4" /> السابقة
              </button>
              <span className="text-xs font-bold text-slate-400">
                شريحة {activeIdx + 1} من {slides.length}
              </span>
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setActiveIdx((i) => Math.min(slides.length - 1, i + 1));
                  setProgress(1);
                }}
                disabled={activeIdx >= slides.length - 1}
                className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-black disabled:opacity-40 flex items-center gap-1"
              >
                التالية <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </>
        )}

        {/* Interactive Student Quiz & Honor Roll Card */}
        {quizSlides.length > 0 && (
          <section className="bg-[#111a2e] border border-amber-500/30 rounded-3xl p-4 sm:p-5 flex flex-col gap-4 mt-2">
            <h2 className="text-sm sm:text-base font-black text-amber-400 flex items-center gap-1.5">
              <Trophy className="w-5 h-5" /> اختبر نفسك وسجّل اسمك في لوحة الشرف
            </h2>

            {submitted ? (
              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 p-5 text-center flex flex-col items-center gap-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                <div className="text-base font-black text-white">
                  أحسنت يا {studentName}!
                </div>
                <div className="text-2xl font-black text-amber-400">
                  درجتك: {submitted.score} / {submitted.total}
                </div>
                <button
                  onClick={shareWhatsAppResult}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center gap-1.5"
                >
                  <Share2 className="w-4 h-4" /> مشاركة النتيجة على واتساب
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitQuiz} className="flex flex-col gap-4">
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="اكتب اسمك الثلاثي هنا..."
                  className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-sm text-white"
                />

                {quizSlides.map((qs, qIdx) => {
                  const opts = Array.isArray(qs.content?.quizOpts)
                    ? (qs.content.quizOpts as string[])
                    : [];
                  return (
                    <div
                      key={qs.id}
                      className="rounded-2xl bg-[#0b1120] border border-[#1e2d4a] p-3.5 flex flex-col gap-2"
                    >
                      <div className="text-xs sm:text-sm font-black text-white">
                        {qIdx + 1}. {String(qs.content?.quizQ || qs.title)}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {opts.map((opt, oIdx) => (
                          <button
                            type="button"
                            key={oIdx}
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, [qs.id]: oIdx }))
                            }
                            className={`text-right px-3.5 py-2.5 rounded-xl text-xs font-bold border transition ${
                              answers[qs.id] === oIdx
                                ? "bg-sky-500 text-slate-950 border-sky-400"
                                : "bg-[#111a2e] text-slate-200 border-[#2a3f66]"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}

                <button
                  type="submit"
                  disabled={submitting}
                  className="py-3 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 text-slate-950 font-black text-sm disabled:opacity-60"
                >
                  {submitting ? "جاري التصحيح..." : "تصحيح الإجابات وظهور الدرجة"}
                </button>
              </form>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
