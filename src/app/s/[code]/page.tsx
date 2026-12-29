"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { downloadStudentCertificatePNG } from "@/lib/certificateExport";
import WhiteboardCanvas, { CanvasSlide } from "@/components/WhiteboardCanvas";
import { formatScientificText } from "@/lib/formulaFormatter";
import { extractDeckStyle } from "@/lib/studioThemes";
import {
  Play,
  Square,
  ChevronRight,
  ChevronLeft,
  Trophy,
  CheckCircle2,
  Loader2,
  Share2,
  Layers,
  RotateCw,
  Shuffle,
  Film,
  Timer,
  Maximize2,
  Minimize2,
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

interface FlashcardItem {
  id: string;
  tag: string;
  front: string;
  back: string;
}

function buildFlashcardsFromSlides(slides: CanvasSlide[]): FlashcardItem[] {
  const cards: FlashcardItem[] = [];
  slides.forEach((sl, idx) => {
    const c = sl.content || {};
    if (sl.layout === "bullets") {
      const bullets = Array.isArray(c.bullets) ? (c.bullets as string[]).filter(Boolean) : [];
      if (bullets.length > 0) {
        cards.push({
          id: `${sl.id}-b`,
          tag: "نقاط مهمة",
          front: formatScientificText(sl.title || `نقاط الشريحة ${idx + 1}`),
          back: bullets.map((b, i) => `${i + 1}. ${formatScientificText(b)}`).join("\n"),
        });
      }
    } else if (sl.layout === "rule") {
      const formula = formatScientificText(
        String(c.formula || c.ruleMain || "").replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1 ÷ $2)")
      );
      const ex = formatScientificText(String(c.example || c.ruleSub || ""));
      if (formula) {
        cards.push({
          id: `${sl.id}-r`,
          tag: "قانون / قاعدة",
          front: `ما القاعدة الخاصة بـ: ${formatScientificText(sl.title)}؟`,
          back: ex ? `${formula}\n\nمثال: ${ex}` : formula,
        });
      }
    } else if (sl.layout === "mindmap") {
      const center = formatScientificText(String(c.centerTopic || sl.title));
      const branches = Array.isArray(c.branches) ? (c.branches as string[]).filter(Boolean) : [];
      if (branches.length > 0) {
        cards.push({
          id: `${sl.id}-m`,
          tag: "خريطة ذهنية",
          front: `اذكر العناصر المتفرعة من: ${center}`,
          back: branches.map((b, i) => `• ${i + 1}) ${formatScientificText(b)}`).join("\n"),
        });
      }
    } else if (sl.layout === "compare") {
      const lt = formatScientificText(String(c.leftTitle || "الطرف الأول"));
      const rt = formatScientificText(String(c.rightTitle || "الطرف الثاني"));
      const li = Array.isArray(c.leftItems) ? (c.leftItems as string[]).filter(Boolean) : [];
      const ri = Array.isArray(c.rightItems) ? (c.rightItems as string[]).filter(Boolean) : [];
      cards.push({
        id: `${sl.id}-c`,
        tag: "مقارنة",
        front: `قارن بين: ${lt} و ${rt}`,
        back: `▪ ${lt}:\n${li.map((x) => `- ${formatScientificText(x)}`).join("\n")}\n\n▪ ${rt}:\n${ri.map((x) => `- ${formatScientificText(x)}`).join("\n")}`,
      });
    } else if (sl.layout === "timeline") {
      const steps = Array.isArray(c.steps) ? (c.steps as string[]).filter(Boolean) : [];
      if (steps.length > 0) {
        cards.push({
          id: `${sl.id}-t`,
          tag: "تسلسل وخطوات",
          front: `رتّب خطوات: ${formatScientificText(sl.title)}`,
          back: steps.map((s, i) => `${i + 1}) ${formatScientificText(s)}`).join("\n"),
        });
      }
    } else if (sl.layout === "bilingual") {
      const ar = formatScientificText(String(c.arText || ""));
      const en = String(c.enText || "");
      if (ar && en) {
        cards.push({
          id: `${sl.id}-bi`,
          tag: "عربي / English",
          front: en,
          back: `${ar}${c.arNote ? `\n\n${formatScientificText(String(c.arNote))}` : ""}`,
        });
      }
    } else if (sl.layout === "stats") {
      const stats = Array.isArray(c.stats)
        ? (c.stats as Array<{ value: string; label: string }>)
        : [];
      stats.forEach((st, si) => {
        if (st.label && st.value) {
          cards.push({
            id: `${sl.id}-st-${si}`,
            tag: "حقيقة ورقم",
            front: formatScientificText(st.label),
            back: formatScientificText(st.value),
          });
        }
      });
    } else if (sl.layout === "quiz") {
      const q = formatScientificText(String(c.quizQ || ""));
      const opts = Array.isArray(c.quizOpts) ? (c.quizOpts as string[]) : [];
      const correct = Number(c.quizCorrect ?? 0);
      if (q && opts[correct]) {
        cards.push({
          id: `${sl.id}-q`,
          tag: "سؤال وإجابة",
          front: q,
          back: `✓ الإجابة الصحيحة: ${formatScientificText(opts[correct])}`,
        });
      }
    }
  });
  return cards;
}

export default function StudentLessonPage() {
  const params = useParams();
  const code = String(params.code || "").trim();

  const [lesson, setLesson] = useState<PublicLesson | null>(null);
  const [slides, setSlides] = useState<CanvasSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [offlineCached, setOfflineCached] = useState(false);
  const [viewMode, setViewMode] = useState<"lesson" | "flashcards">("lesson");
  const [bookmarkedSlides, setBookmarkedSlides] = useState<number[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const boardWrapRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (viewMode !== "lesson") return;
      const tag = (e.target as HTMLElement | null)?.tagName || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((v) => !v);
      } else if (e.key === "ArrowLeft") {
        setIsPlaying(false);
        setActiveIdx((i) => Math.min(slides.length - 1, i + 1));
        setProgress(1);
      } else if (e.key === "ArrowRight") {
        setIsPlaying(false);
        setActiveIdx((i) => Math.max(0, i - 1));
        setProgress(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewMode, slides.length]);

  function toggleFullscreenBoard() {
    if (typeof document === "undefined") return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (boardWrapRef.current?.requestFullscreen) {
      boardWrapRef.current.requestFullscreen().catch(() => {});
    }
  }
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(1);
  const [playRate, setPlayRate] = useState<number>(1.0);
  const studentAudioRef = useRef<HTMLAudioElement | null>(null);

  // Day 18: Interactive Flashcards State
  const [cardOrder, setCardOrder] = useState<number[]>([]);
  const [cardPos, setCardPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState<Record<string, boolean>>({});

  // Interactive Quiz State
  const [studentName, setStudentName] = useState("");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState<{
    score: number;
    total: number;
    elapsedSec?: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Day 23: Timed Exam Mode State
  const [timedMode, setTimedMode] = useState(false);
  const [secPerQ, setSecPerQ] = useState(45);
  const [examStarted, setExamStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalExamSec, setTotalExamSec] = useState(0);

  useEffect(() => {
    async function load() {
      const cacheKey = `ostaz_student_cache_${code}`;
      try {
        const { data: ls, error } = await supabase
          .from("lessons")
          .select("*")
          .eq("share_code", code)
          .eq("is_published", true)
          .maybeSingle();

        if (!error && ls) {
          setLesson(ls as PublicLesson);
          const { data: sl } = await supabase
            .from("slides")
            .select("*")
            .eq("lesson_id", ls.id)
            .order("order_index", { ascending: true });
          const slideList = (sl as CanvasSlide[]) || [];
          setSlides(slideList);
          try {
            const lightSlides = slideList.map((s) => ({
              ...s,
              content: { ...(s.content || {}), audioDataUrl: undefined },
            }));
            window.localStorage.setItem(
              cacheKey,
              JSON.stringify({ lesson: ls, slides: lightSlides, cachedAt: Date.now() })
            );
          } catch {
            // ignore storage quota
          }
          setLoading(false);
          return;
        }
      } catch {
        // Fallback to offline cache below
      }

      try {
        const cachedRaw = window.localStorage.getItem(cacheKey);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          if (parsed?.lesson && Array.isArray(parsed?.slides)) {
            setLesson(parsed.lesson as PublicLesson);
            setSlides(parsed.slides as CanvasSlide[]);
            setOfflineCached(true);
          }
        }
      } catch {
        // ignore
      }
      setLoading(false);
    }
    load();
  }, [code]);

  const deckStyle = useMemo(() => extractDeckStyle(slides), [slides]);
  const flashcards = useMemo(() => buildFlashcardsFromSlides(slides), [slides]);

  useEffect(() => {
    setCardOrder(flashcards.map((_, i) => i));
    setCardPos(0);
    setFlipped(false);
  }, [flashcards]);

  useEffect(() => {
    if (studentAudioRef.current) {
      studentAudioRef.current.pause();
      studentAudioRef.current = null;
    }
    if (!isPlaying || slides.length === 0 || viewMode !== "lesson") return;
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
  }, [isPlaying, activeIdx, slides, playRate, viewMode]);

  const quizSlides = slides.filter((s) => s.layout === "quiz");

  async function submitQuizInternal(autoFromTimer = false) {
    if (!lesson || quizSlides.length === 0 || submitting || submitted) return;
    const finalName = studentName.trim() || (autoFromTimer ? "طالب مجتهد" : "");
    if (!finalName) return;
    setSubmitting(true);
    let score = 0;
    for (const qs of quizSlides) {
      const correct = Number(qs.content?.quizCorrect ?? 0);
      if (answers[qs.id] === correct) score += 1;
    }

    await supabase.from("quiz_attempts").insert({
      lesson_id: lesson.id,
      student_name: finalName,
      score,
      total: quizSlides.length,
    });

    const elapsedSec =
      timedMode && totalExamSec > 0 ? Math.max(1, totalExamSec - timeLeft) : undefined;
    setExamStarted(false);
    setSubmitted({ score, total: quizSlides.length, elapsedSec });
    setSubmitting(false);
  }

  async function handleSubmitQuiz(e: React.FormEvent) {
    e.preventDefault();
    await submitQuizInternal(false);
  }

  // Countdown tick for Day 23 Timed Exam Mode
  useEffect(() => {
    if (!timedMode || !examStarted || submitted) return;
    if (timeLeft <= 0) {
      submitQuizInternal(true);
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timedMode, examStarted, timeLeft, submitted]);

  function startTimedExam() {
    const total = Math.max(30, quizSlides.length * secPerQ);
    setTotalExamSec(total);
    setTimeLeft(total);
    setExamStarted(true);
  }

  function formatMMSS(sec: number) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function shareWhatsAppResult() {
    if (!lesson || !submitted) return;
    const txt = `🏆 شهادة تفوق من أستاذ موشن PRO\nالطالب: ${studentName}\nالدرس: ${lesson.title}\nالدرجة: ${submitted.score} من ${submitted.total} ⭐`;
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, "_blank");
  }

  function shuffleFlashcards() {
    const copy = [...cardOrder];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setCardOrder(copy);
    setCardPos(0);
    setFlipped(false);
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
  useEffect(() => {
    if (!code) return;
    try {
      const saved = localStorage.getItem(`ostaz_bm_${code}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setBookmarkedSlides(parsed as number[]);
      }
    } catch {
      // ignore
    }
  }, [code]);

  function toggleBookmarkSlide(idx: number) {
    setBookmarkedSlides((prev) => {
      const next = prev.includes(idx)
        ? prev.filter((x) => x !== idx)
        : [...prev, idx].sort((a, b) => a - b);
      try {
        localStorage.setItem(`ostaz_bm_${code}`, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  const currentCard = flashcards[cardOrder[cardPos] ?? 0];
  const masteredCount = Object.values(masteredIds).filter(Boolean).length;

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
          {viewMode === "lesson" && (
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
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-3 sm:px-4 pt-4 flex flex-col gap-4">
        {offlineCached && (
          <div className="rounded-2xl bg-sky-500/15 border border-sky-400/40 px-3.5 py-2 text-xs font-bold text-sky-200 text-center">
            📶 وضع أوفلاين — تم تحميل الدرس والبطاقات من ذاكرة جهازك بدون إنترنت
          </div>
        )}
        {/* Day 18: Mode Switcher (Interactive Lesson vs. Flashcards Study Mode) */}
        {flashcards.length > 0 && (
          <div className="grid grid-cols-2 gap-2 bg-[#111a2e] border border-[#1e2d4a] p-1.5 rounded-2xl">
            <button
              type="button"
              onClick={() => setViewMode("lesson")}
              className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 ${
                viewMode === "lesson"
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-300"
              }`}
            >
              <Film className="w-4 h-4" /> الشرح التفاعلي
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setViewMode("flashcards");
              }}
              className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 ${
                viewMode === "flashcards"
                  ? "bg-sky-500 text-slate-950"
                  : "text-slate-300"
              }`}
            >
              <Layers className="w-4 h-4" /> بطاقات المراجعة ({flashcards.length})
            </button>
          </div>
        )}

        {viewMode === "lesson" && active && (
          <>
            <div
              ref={boardWrapRef}
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartXRef.current === null) return;
                const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
                const dx = endX - touchStartXRef.current;
                touchStartXRef.current = null;
                if (Math.abs(dx) < 48) return;
                setIsPlaying(false);
                if (dx > 0) {
                  // Swipe right in RTL -> next slide
                  setActiveIdx((i) => Math.min(slides.length - 1, i + 1));
                } else {
                  // Swipe left in RTL -> previous slide
                  setActiveIdx((i) => Math.max(0, i - 1));
                }
                setProgress(1);
              }}
              className={`relative ${isFullscreen ? "bg-[#0b1120] flex items-center justify-center p-2" : ""}`}
            >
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
                lesson.transition_mode === "pan" ||
                lesson.transition_mode === "focus" ||
                lesson.transition_mode === "wipe" ||
                lesson.transition_mode === "fade" ||
                lesson.transition_mode === "flip"
                  ? lesson.transition_mode
                  : "zoom"
              }
              fontId={deckStyle.fontId}
              paletteId={deckStyle.paletteId}
              showSubtitles={deckStyle.showSubtitles}
              highlightSweep={deckStyle.highlightSweep}
              kenBurns={deckStyle.kenBurns}
              showProgressBar={deckStyle.showProgressBar}
              progress={progress}
            />
            </div>

            {slides.length > 1 && (
              <div className="flex items-center gap-1 px-1">
                {slides.map((sl, idx) => (
                  <button
                    key={sl.id || idx}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveIdx(idx);
                      setProgress(1);
                    }}
                    title={`شريحة ${idx + 1}: ${sl.title}`}
                    className={`h-1.5 flex-1 rounded-full transition-all ${
                      idx === activeIdx
                        ? "bg-amber-400"
                        : idx < activeIdx
                        ? "bg-sky-500/70"
                        : "bg-[#1e2d4a]"
                    }`}
                  />
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#111a2e] border border-[#1e2d4a] rounded-2xl px-3.5 py-2 text-xs">
              <span className="font-bold text-emerald-300">
                {typeof active.content?.audioDataUrl === "string" && active.content.audioDataUrl
                  ? "🎙️ صوت المدرس مفعّل لهذه الشريحة"
                  : "✍️ شرح تفاعلي بالسبورة"}
              </span>
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-slate-400 ml-1">السرعة:</span>
                {[0.85, 1.0, 1.25, 1.5].map((r) => (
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
                <button
                  type="button"
                  onClick={toggleFullscreenBoard}
                  className="mr-1 p-1 rounded-lg bg-[#0b1120] border border-[#2a3f66] text-slate-300 hover:text-amber-300"
                  title={isFullscreen ? "خروج من ملء الشاشة" : "ملء الشاشة"}
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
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
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400">
                  شريحة {activeIdx + 1} من {slides.length}
                </span>
                <button
                  type="button"
                  onClick={() => toggleBookmarkSlide(activeIdx)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-black border ${
                    bookmarkedSlides.includes(activeIdx)
                      ? "bg-amber-400 text-slate-950 border-amber-300"
                      : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                  }`}
                  title="حفظ الشريحة للمراجعة السريعة"
                >
                  {bookmarkedSlides.includes(activeIdx) ? "★ محفوظة" : "☆ احفظ"}
                </button>
              </div>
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

            {bookmarkedSlides.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap bg-[#111a2e] border border-amber-400/30 rounded-2xl px-3 py-2 text-[11px]">
                <span className="font-black text-amber-300">★ شرائحك المحفوظة:</span>
                {bookmarkedSlides.map((bIdx) => (
                  <button
                    key={bIdx}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveIdx(bIdx);
                      setProgress(1);
                    }}
                    className={`px-2 py-0.5 rounded-lg font-black ${
                      activeIdx === bIdx
                        ? "bg-amber-400 text-slate-950"
                        : "bg-[#0b1120] text-amber-200 border border-amber-400/30"
                    }`}
                  >
                    #{bIdx + 1}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* Day 18: Interactive Flashcards Deck */}
        {viewMode === "flashcards" && currentCard && (
          <section className="bg-[#111a2e] border border-sky-500/35 rounded-3xl p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-black text-emerald-400">
                متقَن: {masteredCount} / {flashcards.length} بطاقة
              </span>
              <button
                type="button"
                onClick={shuffleFlashcards}
                className="px-3 py-1.5 rounded-xl bg-[#0b1120] border border-[#2a3f66] text-slate-200 font-bold flex items-center gap-1"
              >
                <Shuffle className="w-3.5 h-3.5" /> خلط البطاقات
              </button>
            </div>

            <div className="w-full h-2 bg-[#0b1120] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-emerald-400 to-sky-400 transition-all"
                style={{
                  width: `${Math.round((masteredCount / Math.max(1, flashcards.length)) * 100)}%`,
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className={`min-h-[240px] w-full rounded-3xl border-2 p-6 text-center flex flex-col items-center justify-center gap-3 transition-all ${
                flipped
                  ? "bg-emerald-950/40 border-emerald-400/60"
                  : "bg-[#0b1120] border-sky-400/50"
              }`}
            >
              <span className="px-3 py-1 rounded-full text-[11px] font-black bg-sky-500/20 text-sky-300">
                {flipped ? "الإجابة / الشرح" : currentCard.tag}
              </span>
              <div className="text-base sm:text-xl font-black text-white whitespace-pre-line leading-relaxed">
                {flipped ? currentCard.back : currentCard.front}
              </div>
              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mt-2">
                <RotateCw className="w-3.5 h-3.5" />
                {flipped ? "اضغط للرجوع للسؤال" : "اضغط لقلب البطاقة وإظهار الإجابة"}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMasteredIds((prev) => ({ ...prev, [currentCard.id]: true }));
                  setFlipped(false);
                  if (cardPos + 1 < flashcards.length) setCardPos((p) => p + 1);
                }}
                className="py-2.5 rounded-2xl bg-emerald-500 text-slate-950 font-black text-xs"
              >
                حفظتها تمام ✅
              </button>
              <button
                type="button"
                onClick={() => {
                  setMasteredIds((prev) => ({ ...prev, [currentCard.id]: false }));
                  setFlipped(false);
                  if (cardPos + 1 < flashcards.length) setCardPos((p) => p + 1);
                }}
                className="py-2.5 rounded-2xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-black text-xs"
              >
                هراجعها تاني 🔁
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={cardPos === 0}
                onClick={() => {
                  setFlipped(false);
                  setCardPos((p) => Math.max(0, p - 1));
                }}
                className="px-4 py-2 rounded-xl bg-[#0b1120] border border-[#2a3f66] text-xs font-bold disabled:opacity-40 flex items-center gap-1"
              >
                <ChevronRight className="w-4 h-4" /> السابقة
              </button>
              <span className="text-xs font-bold text-slate-400">
                بطاقة {cardPos + 1} من {flashcards.length}
              </span>
              <button
                type="button"
                disabled={cardPos >= flashcards.length - 1}
                onClick={() => {
                  setFlipped(false);
                  setCardPos((p) => Math.min(flashcards.length - 1, p + 1));
                }}
                className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-black disabled:opacity-40 flex items-center gap-1"
              >
                التالية <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* Interactive Student Quiz & Honor Roll Card */}
        {quizSlides.length > 0 && (
          <section className="bg-[#111a2e] border border-amber-500/30 rounded-3xl p-4 sm:p-5 flex flex-col gap-4 mt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-black text-amber-400 flex items-center gap-1.5">
                <Trophy className="w-5 h-5" /> اختبر نفسك وسجّل اسمك في لوحة الشرف
              </h2>
              {!submitted && (
                <button
                  type="button"
                  onClick={() => {
                    setTimedMode((v) => !v);
                    setExamStarted(false);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black border flex items-center gap-1 ${
                    timedMode
                      ? "bg-rose-500/20 border-rose-400 text-rose-200"
                      : "bg-[#0b1120] border-[#2a3f66] text-slate-300"
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  {timedMode ? "وضع الامتحان المؤقّت: مفعّل" : "تفعيل عدّاد الوقت ⏱️"}
                </button>
              )}
            </div>

            {timedMode && !submitted && !examStarted && (
              <div className="rounded-2xl bg-[#0b1120] border border-rose-500/40 p-4 flex flex-col gap-3 text-center">
                <div className="text-xs font-bold text-slate-200">
                  اختر زمن كل سؤال وابدأ التحدي ({quizSlides.length} أسئلة):
                </div>
                <div className="flex items-center justify-center gap-2">
                  {[30, 45, 60].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSecPerQ(s)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black border ${
                        secPerQ === s
                          ? "bg-amber-500 text-slate-950 border-amber-400"
                          : "bg-[#111a2e] text-slate-300 border-[#2a3f66]"
                      }`}
                    >
                      {s} ث/سؤال
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={startTimedExam}
                  className="py-2.5 rounded-xl bg-rose-500 text-white font-black text-xs"
                >
                  🚀 ابدأ الامتحان المؤقّت ({formatMMSS(quizSlides.length * secPerQ)})
                </button>
              </div>
            )}

            {timedMode && examStarted && !submitted && (
              <div className="sticky top-2 z-20 rounded-2xl bg-[#0b1120]/95 border border-rose-500/60 px-4 py-2.5 flex items-center justify-between gap-3 shadow-lg">
                <span className="text-xs font-black text-rose-300 flex items-center gap-1.5">
                  <Timer className="w-4 h-4 animate-pulse" /> الوقت المتبقي
                </span>
                <div className="flex-1 h-2 bg-[#16233d] rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      timeLeft / Math.max(1, totalExamSec) < 0.2
                        ? "bg-rose-500"
                        : "bg-amber-400"
                    }`}
                    style={{
                      width: `${Math.round((timeLeft / Math.max(1, totalExamSec)) * 100)}%`,
                    }}
                  />
                </div>
                <span
                  className={`text-sm font-black tabular-nums ${
                    timeLeft <= 15 ? "text-rose-400 animate-pulse" : "text-amber-300"
                  }`}
                >
                  {formatMMSS(timeLeft)}
                </span>
              </div>
            )}

            {submitted ? (
              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 p-5 text-center flex flex-col items-center gap-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                <div className="text-base font-black text-white">
                  أحسنت يا {studentName}!
                </div>
                <div className="text-2xl font-black text-amber-400">
                  درجتك: {submitted.score} / {submitted.total}
                </div>
                {typeof submitted.elapsedSec === "number" && (
                  <div className="text-xs font-bold text-sky-300">
                    ⏱️ الزمن المستغرق: {formatMMSS(submitted.elapsedSec)}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadStudentCertificatePNG({
                        studentName: studentName || "طالب متفوق",
                        lessonTitle: lesson?.title || "الدرس",
                        subject: lesson?.subject || "",
                        score: submitted.score,
                        total: submitted.total,
                        teacherBrand: "أستاذ موشن PRO",
                      })
                    }
                    className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5"
                  >
                    🏆 تحميل شهادة التقدير (PNG)
                  </button>
                  <button
                    type="button"
                    onClick={shareWhatsAppResult}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center gap-1.5"
                  >
                    <Share2 className="w-4 h-4" /> مشاركة النتيجة على واتساب
                  </button>
                </div>
              </div>
            ) : !timedMode || examStarted ? (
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
                        {qIdx + 1}. {formatScientificText(String(qs.content?.quizQ || qs.title))}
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
                            {formatScientificText(opt)}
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
            ) : null}
          </section>
        )}
      </main>
    </div>
  );
}
