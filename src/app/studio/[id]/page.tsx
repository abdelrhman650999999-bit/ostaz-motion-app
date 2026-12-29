"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import WhiteboardCanvas, {
  AnnotationStroke,
  CanvasSlide,
} from "@/components/WhiteboardCanvas";
import VoiceRecorderBar from "@/components/VoiceRecorderBar";
import {
  ArrowRight,
  Sparkles,
  Save,
  Plus,
  Loader2,
  Camera,
  Trash2,
  Play,
  Square,
  ChevronRight,
  ChevronLeft,
  Volume2,
  VolumeX,
  PenTool,
  Highlighter,
  Undo2,
  Eraser,
} from "lucide-react";

const LAYOUT_LABELS: Record<string, string> = {
  cover: "غلاف الدرس",
  bullets: "نقاط شرح",
  compare: "مقارنة",
  timeline: "خطوات / تسلسل",
  rule: "قاعدة / قانون",
  stats: "حقائق وأرقام",
  quiz: "سؤال تفاعلي",
};

const SURFACES = [
  { id: "whiteboard", label: "سبورة بيضاء" },
  { id: "chalkboard", label: "سبورة خضراء" },
  { id: "cinema", label: "باوربوينت داكن" },
];

const PEN_COLORS = ["#ef4444", "#f59e0b", "#10b981", "#38bdf8"];

function playMarkerTick(audioCtx: AudioContext, isChalk: boolean) {
  try {
    const dur = 0.045;
    const bufferSize = Math.floor(audioCtx.sampleRate * dur);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = isChalk ? 2400 : 1450;
    filter.Q.value = isChalk ? 1.8 : 2.5;

    const gain = audioCtx.createGain();
    gain.gain.value = 0.04;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start();
  } catch {
    // Ignore autoplay restriction silently
  }
}

export default function StudioPage() {
  const params = useParams();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeAudioElRef = useRef<HTMLAudioElement | null>(null);
  const lessonId = String(params.id || "");

  const [lessonTitle, setLessonTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [grade, setGrade] = useState("");
  const [surface, setSurface] = useState("whiteboard");
  const [aspect, setAspect] = useState<"16:9" | "9:16">("16:9");
  const [pointerMode, setPointerMode] = useState<"hand" | "laser" | "none">("hand");
  const [transitionMode, setTransitionMode] = useState<"zoom" | "pan" | "focus">("zoom");
  const [dialect, setDialect] = useState<"egyptian" | "msa">("egyptian");
  const [sfxEnabled, setSfxEnabled] = useState(true);

  // Day 5: Freehand annotation + per-slide voiceover map
  const [drawTool, setDrawTool] = useState<"off" | "pen" | "highlighter">("off");
  const [drawColor, setDrawColor] = useState("#ef4444");
  const [voiceMap, setVoiceMap] = useState<Record<string, string>>({});

  const [slides, setSlides] = useState<CanvasSlide[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [slideProgress, setSlideProgress] = useState(1);
  const [statusMsg, setStatusMsg] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);

  useEffect(() => {
    async function fetchLesson() {
      const { data: ls } = await supabase
        .from("lessons")
        .select("*")
        .eq("id", lessonId)
        .single();
      if (!ls) {
        router.replace("/dashboard");
        return;
      }
      setLessonTitle(ls.title);
      setSubject(ls.subject || "");
      setGrade(ls.grade || "");
      setSurface(ls.surface || "whiteboard");
      setAspect(ls.aspect === "9:16" ? "9:16" : "16:9");
      setPointerMode(
        ls.pointer_mode === "laser" || ls.pointer_mode === "none"
          ? ls.pointer_mode
          : "hand"
      );
      setTransitionMode(
        ls.transition_mode === "pan" || ls.transition_mode === "focus"
          ? ls.transition_mode
          : "zoom"
      );

      const { data: sl } = await supabase
        .from("slides")
        .select("*")
        .eq("lesson_id", lessonId)
        .order("order_index", { ascending: true });
      setSlides((sl as CanvasSlide[]) || []);
      setLoading(false);
    }
    fetchLesson();
  }, [lessonId, router]);

  // 60fps playback + synced teacher voiceover per slide (zero music)
  useEffect(() => {
    if (activeAudioElRef.current) {
      activeAudioElRef.current.pause();
      activeAudioElRef.current = null;
    }
    if (!isPlaying || slides.length === 0) return;

    const current = slides[activeIdx];
    const durMs = Math.max(2, Number(current?.duration) || 6) * 1000;
    const startedAt = performance.now();
    let lastTick = 0;
    let rafId = 0;

    // Play recorded teacher voiceover for this slide if present
    const vUrl = current ? voiceMap[current.id] : undefined;
    if (vUrl) {
      const audio = new Audio(vUrl);
      activeAudioElRef.current = audio;
      audio.play().catch(() => {});
    }

    const step = (now: number) => {
      const elapsed = now - startedAt;
      const p = Math.min(1, elapsed / durMs);
      setSlideProgress(p);

      // Marker SFX only when no voiceover or very subtle
      if (sfxEnabled && !vUrl && pointerMode === "hand" && p < 0.85 && now - lastTick > 130) {
        lastTick = now;
        if (!audioCtxRef.current && typeof window !== "undefined") {
          const Ctx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          if (Ctx) audioCtxRef.current = new Ctx();
        }
        if (audioCtxRef.current) {
          playMarkerTick(audioCtxRef.current, surface === "chalkboard");
        }
      }

      if (elapsed >= durMs) {
        if (activeIdx + 1 < slides.length) {
          setActiveIdx((i) => i + 1);
        } else {
          setIsPlaying(false);
          setSlideProgress(1);
        }
        return;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      if (activeAudioElRef.current) {
        activeAudioElRef.current.pause();
        activeAudioElRef.current = null;
      }
    };
  }, [isPlaying, activeIdx, slides, sfxEnabled, pointerMode, surface, voiceMap]);

  async function patchLessonSettings(patch: Record<string, string>) {
    await supabase.from("lessons").update(patch).eq("id", lessonId);
  }

  async function saveCurrentSlide() {
    const sl = slides[activeIdx];
    if (!sl) return;
    setSaving(true);
    const { error } = await supabase
      .from("slides")
      .update({
        layout: sl.layout,
        title: sl.title,
        subtitle: sl.subtitle,
        speaker_notes: sl.speaker_notes,
        duration: sl.duration,
        content: sl.content,
      })
      .eq("id", sl.id);
    setSaving(false);
    if (error) {
      setStatusMsg({ text: error.message, isError: true });
    } else {
      setStatusMsg({ text: "تم حفظ الشريحة والرسومات على السحابة بنجاح!" });
      setTimeout(() => setStatusMsg(null), 2200);
    }
  }

  async function runAIGenerate(imageBase64?: string, imageMimeType?: string) {
    setIsPlaying(false);
    setDrawTool("off");
    setAiLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: lessonTitle,
          subject,
          grade,
          dialect,
          imageBase64,
          imageMimeType,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "تعذر التوليد");
      if (Array.isArray(json.slides) && json.slides.length > 0) {
        await supabase.from("slides").delete().eq("lesson_id", lessonId);
        const rows = json.slides.map((s: Record<string, unknown>, idx: number) => ({
          lesson_id: lessonId,
          order_index: idx,
          layout: String(s.layout || "bullets"),
          duration: Number(s.duration) || 6,
          title: String(s.title || ""),
          subtitle: String(s.subtitle || ""),
          speaker_notes: String(s.speaker_notes || ""),
          content: (s.content as Record<string, unknown>) || {},
        }));
        const { data: inserted, error } = await supabase
          .from("slides")
          .insert(rows)
          .select();
        if (error) throw new Error(error.message);
        if (inserted) {
          setSlides(inserted as CanvasSlide[]);
          setActiveIdx(0);
          setSlideProgress(0.01);
          setIsPlaying(true);
          setStatusMsg({
            text: imageBase64
              ? `تم قراءة صفحة الكتاب وتوليد ${inserted.length} شرائح احترافية!`
              : `تم توليد ${inserted.length} شرائح كاملة بالذكاء الاصطناعي!`,
          });
        }
      }
    } catch (err: unknown) {
      setStatusMsg({
        text: err instanceof Error ? err.message : "خطأ في التوليد",
        isError: true,
      });
    } finally {
      setAiLoading(false);
    }
  }

  function handleBookPhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const parts = dataUrl.split(",");
      if (parts.length === 2) {
        runAIGenerate(parts[1], file.type || "image/jpeg");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  async function addSlide() {
    const { data } = await supabase
      .from("slides")
      .insert({
        lesson_id: lessonId,
        order_index: slides.length,
        layout: "bullets",
        duration: 6,
        title: `شريحة ${slides.length + 1}`,
        subtitle: "شرح مبسط",
        speaker_notes: "",
        content: { bullets: ["النقطة الأولى", "النقطة الثانية"] },
      })
      .select()
      .single();
    if (data) {
      setSlides([...slides, data as CanvasSlide]);
      setActiveIdx(slides.length);
      setSlideProgress(1);
    }
  }

  async function deleteActiveSlide() {
    if (slides.length <= 1) return;
    const target = slides[activeIdx];
    if (!target) return;
    await supabase.from("slides").delete().eq("id", target.id);
    const next = slides.filter((s) => s.id !== target.id);
    setSlides(next);
    setActiveIdx(Math.max(0, activeIdx - 1));
  }

  function updateActive(patch: Partial<CanvasSlide>) {
    const copy = [...slides];
    copy[activeIdx] = { ...copy[activeIdx], ...patch };
    setSlides(copy);
  }

  function updateContent(patch: Record<string, unknown>) {
    if (!slides[activeIdx]) return;
    updateActive({
      content: { ...(slides[activeIdx].content || {}), ...patch },
    });
  }

  function handleAddAnnotation(stroke: AnnotationStroke) {
    const prev = Array.isArray(slides[activeIdx]?.content?.annotations)
      ? (slides[activeIdx].content.annotations as AnnotationStroke[])
      : [];
    updateContent({ annotations: [...prev, stroke] });
  }

  function undoAnnotation() {
    const prev = Array.isArray(slides[activeIdx]?.content?.annotations)
      ? (slides[activeIdx].content.annotations as AnnotationStroke[])
      : [];
    if (prev.length === 0) return;
    updateContent({ annotations: prev.slice(0, -1) });
  }

  function clearAnnotations() {
    updateContent({ annotations: [] });
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1120]">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  const active = slides[activeIdx];
  const bullets = Array.isArray(active?.content?.bullets)
    ? (active.content.bullets as string[])
    : [];
  const leftItems = Array.isArray(active?.content?.leftItems)
    ? (active.content.leftItems as string[])
    : [];
  const rightItems = Array.isArray(active?.content?.rightItems)
    ? (active.content.rightItems as string[])
    : [];
  const steps = Array.isArray(active?.content?.steps)
    ? (active.content.steps as string[])
    : [];
  const quizOpts = Array.isArray(active?.content?.quizOpts)
    ? (active.content.quizOpts as string[])
    : ["الاختيار الأول", "الاختيار الثاني", "الاختيار الثالث"];
  const annotationCount = Array.isArray(active?.content?.annotations)
    ? (active.content.annotations as AnnotationStroke[]).length
    : 0;

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 pb-12">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleBookPhotoSelect}
        className="hidden"
      />

      <header className="sticky top-0 z-30 bg-[#0b1120]/95 backdrop-blur border-b border-[#1e2d4a] px-3 py-2.5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href="/dashboard"
              className="p-2 rounded-xl bg-[#16233d] border border-[#2a3f66] text-slate-200"
            >
              <ArrowRight className="w-4 h-4" />
            </Link>
            <h1 className="text-sm font-black text-white truncate max-w-[130px] sm:max-w-xs">
              {lessonTitle}
            </h1>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                if (isPlaying) {
                  setIsPlaying(false);
                } else {
                  setDrawTool("off");
                  setSlideProgress(0);
                  setIsPlaying(true);
                }
              }}
              className={`px-3 py-2 rounded-xl font-black text-xs flex items-center gap-1 ${
                isPlaying ? "bg-rose-500 text-white" : "bg-indigo-500 text-white"
              }`}
            >
              {isPlaying ? (
                <Square className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              {isPlaying ? "إيقاف" : "رسم وتشغيل"}
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={aiLoading}
              className="p-2 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 disabled:opacity-50"
              title="صوّر صفحة كتاب وحولها لشرائح"
            >
              <Camera className="w-4 h-4" />
            </button>
            <button
              onClick={() => runAIGenerate()}
              disabled={aiLoading}
              className="px-2.5 py-2 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 text-slate-950 font-black text-xs flex items-center gap-1 disabled:opacity-50"
            >
              {aiLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              AI
            </button>
            <button
              onClick={saveCurrentSlide}
              disabled={saving}
              className="px-2.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center gap-1 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" /> حفظ
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-3 sm:px-4 pt-3 flex flex-col gap-3.5">
        {statusMsg && (
          <div
            className={`rounded-xl px-4 py-2.5 text-xs font-bold border ${
              statusMsg.isError
                ? "bg-rose-500/15 border-rose-500/40 text-rose-200"
                : "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* 1080p Whiteboard Canvas Stage */}
        {active && (
          <div className="flex flex-col gap-2">
            <WhiteboardCanvas
              slide={active}
              slideIndex={activeIdx}
              totalSlides={slides.length}
              subject={subject}
              surface={surface}
              aspect={aspect}
              pointerMode={pointerMode}
              transitionMode={transitionMode}
              progress={slideProgress}
              drawTool={drawTool}
              drawColor={drawColor}
              onAddAnnotation={handleAddAnnotation}
            />

            {/* Day 5: Freehand Pen & Highlighter Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#111a2e] border border-[#1e2d4a] rounded-2xl px-3 py-2">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setSlideProgress(1);
                    setDrawTool((t) => (t === "pen" ? "off" : "pen"));
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1 ${
                    drawTool === "pen"
                      ? "bg-rose-500 text-white border-rose-400"
                      : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" /> قلم حر
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setSlideProgress(1);
                    setDrawTool((t) =>
                      t === "highlighter" ? "off" : "highlighter"
                    );
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1 ${
                    drawTool === "highlighter"
                      ? "bg-amber-400 text-slate-950 border-amber-300"
                      : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                  }`}
                >
                  <Highlighter className="w-3.5 h-3.5" /> تظليل
                </button>

                {drawTool !== "off" && (
                  <div className="flex items-center gap-1.5 mr-1">
                    {PEN_COLORS.map((c) => (
                      <button
                        key={c}
                        onClick={() => setDrawColor(c)}
                        style={{ backgroundColor: c }}
                        className={`w-5 h-5 rounded-full border-2 ${
                          drawColor === c
                            ? "border-white scale-110"
                            : "border-transparent opacity-75"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {annotationCount > 0 && (
                  <>
                    <button
                      onClick={undoAnnotation}
                      className="p-1.5 rounded-xl bg-[#0b1120] border border-[#2a3f66] text-slate-300"
                      title="تراجع خطوة"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={clearAnnotations}
                      className="p-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300"
                      title="مسح كل الشخبطة"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <button
                  onClick={() => setSfxEnabled((v) => !v)}
                  className={`p-1.5 rounded-xl border text-xs ${
                    sfxEnabled
                      ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
                      : "bg-[#0b1120] border-[#2a3f66] text-slate-500"
                  }`}
                  title="صوت القلم / الطباشير (بدون موسيقى)"
                >
                  {sfxEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Live Drawing Scrubber */}
            <div className="flex items-center gap-2.5 bg-[#111a2e] border border-[#1e2d4a] rounded-2xl px-3 py-2">
              <span className="text-[11px] font-bold text-slate-400 shrink-0">
                الرسم {Math.round(slideProgress * 100)}%
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(slideProgress * 100)}
                onChange={(e) => {
                  setIsPlaying(false);
                  setSlideProgress(Number(e.target.value) / 100);
                }}
                className="flex-1 accent-amber-500"
              />
            </div>

            {/* Day 5: Per-Slide Voiceover Recorder & Live Teleprompter */}
            <VoiceRecorderBar
              slideId={active.id}
              speakerNotes={active.speaker_notes || ""}
              audioUrl={voiceMap[active.id]}
              onRecorded={(sid, url, durSec) => {
                setVoiceMap((prev) => ({ ...prev, [sid]: url }));
                updateActive({ duration: durSec });
                setStatusMsg({
                  text: `تم تسجيل صوتك (${durSec} ثانية) ومزامنة مدة الشريحة تلقائياً!`,
                });
              }}
              onDeleteAudio={(sid) => {
                setVoiceMap((prev) => {
                  const copy = { ...prev };
                  delete copy[sid];
                  return copy;
                });
              }}
            />
          </div>
        )}

        {/* Compact Studio Controls */}
        <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {SURFACES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setSurface(s.id);
                    patchLessonSettings({ surface: s.id });
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border ${
                    surface === s.id
                      ? "bg-amber-500 text-slate-950 border-amber-400"
                      : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 bg-[#0b1120] p-1 rounded-xl border border-[#2a3f66]">
              {(["16:9", "9:16"] as const).map((a) => (
                <button
                  key={a}
                  onClick={() => {
                    setAspect(a);
                    patchLessonSettings({ aspect: a });
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    aspect === a
                      ? "bg-sky-500 text-slate-950"
                      : "text-slate-400"
                  }`}
                >
                  {a === "16:9" ? "16:9 يوتيوب" : "9:16 ريلز"}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-[#0b1120] p-1 rounded-xl border border-[#2a3f66]">
              {(
                [
                  ["hand", "✍️ يد وقلم"],
                  ["laser", "🔴 ليزر"],
                  ["none", "✨ باوربوينت"],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => {
                    setPointerMode(m);
                    patchLessonSettings({ pointer_mode: m });
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold ${
                    pointerMode === m
                      ? "bg-amber-500 text-slate-950"
                      : "text-slate-400"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-[#0b1120] p-1 rounded-xl border border-[#2a3f66]">
              {(
                [
                  ["zoom", "🔍 زووم"],
                  ["pan", "🎥 بان"],
                  ["focus", "🎯 فوكس"],
                ] as const
              ).map(([t, label]) => (
                <button
                  key={t}
                  onClick={() => {
                    setTransitionMode(t);
                    patchLessonSettings({ transition_mode: t });
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold ${
                    transitionMode === t
                      ? "bg-indigo-500 text-white"
                      : "text-slate-400"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-[#0b1120] p-1 rounded-xl border border-[#2a3f66]">
              <button
                onClick={() => setDialect("egyptian")}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold ${
                  dialect === "egyptian"
                    ? "bg-sky-500 text-slate-950"
                    : "text-slate-400"
                }`}
              >
                مصري
              </button>
              <button
                onClick={() => setDialect("msa")}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold ${
                  dialect === "msa"
                    ? "bg-sky-500 text-slate-950"
                    : "text-slate-400"
                }`}
              >
                فصحى
              </button>
            </div>
          </div>
        </div>

        {/* Slide Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => {
              setIsPlaying(false);
              setActiveIdx((i) => Math.max(0, i - 1));
              setSlideProgress(1);
            }}
            disabled={activeIdx === 0}
            className="p-2 rounded-xl bg-[#111a2e] border border-[#1e2d4a] text-slate-300 disabled:opacity-40 shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          {slides.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => {
                setIsPlaying(false);
                setActiveIdx(idx);
                setSlideProgress(1);
              }}
              className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 border flex items-center gap-1 ${
                idx === activeIdx
                  ? "bg-sky-500/20 border-sky-400 text-white"
                  : "bg-[#111a2e] border-[#1e2d4a] text-slate-300"
              }`}
            >
              {voiceMap[s.id] ? "🎙️ " : ""}
              {idx + 1}. {LAYOUT_LABELS[s.layout] || "شريحة"}
            </button>
          ))}
          <button
            onClick={() => {
              setIsPlaying(false);
              setActiveIdx((i) => Math.min(slides.length - 1, i + 1));
              setSlideProgress(1);
            }}
            disabled={activeIdx >= slides.length - 1}
            className="p-2 rounded-xl bg-[#111a2e] border border-[#1e2d4a] text-slate-300 disabled:opacity-40 shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={addSlide}
            className="px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-extrabold shrink-0 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> شريحة
          </button>
        </div>

        {/* Full Cloud Slide Editor */}
        {active && (
          <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-4 sm:p-5 flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <select
                  value={active.layout}
                  onChange={(e) => updateActive({ layout: e.target.value })}
                  className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs font-bold text-amber-300"
                >
                  {Object.entries(LAYOUT_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      قالب: {v}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1.5 bg-[#0b1120] border border-[#2a3f66] rounded-xl px-2.5 py-1.5 text-xs">
                  <span className="text-slate-400">المدة:</span>
                  <input
                    type="number"
                    min={2}
                    max={45}
                    value={active.duration}
                    onChange={(e) =>
                      updateActive({ duration: Number(e.target.value) || 6 })
                    }
                    className="w-10 bg-transparent text-amber-300 font-black text-center focus:outline-none"
                  />
                  <span className="text-slate-400">ث</span>
                </div>
              </div>
              {slides.length > 1 && (
                <button
                  onClick={deleteActiveSlide}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> حذف
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                عنوان الشريحة
              </label>
              <input
                type="text"
                value={active.title}
                onChange={(e) => updateActive({ title: e.target.value })}
                className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                العنوان الفرعي
              </label>
              <input
                type="text"
                value={active.subtitle}
                onChange={(e) => updateActive({ subtitle: e.target.value })}
                className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            {active.layout === "bullets" && (
              <div>
                <label className="block text-xs font-bold text-sky-300 mb-1">
                  نقاط الشريحة (كل نقطة في سطر)
                </label>
                <textarea
                  rows={3}
                  value={bullets.join("\n")}
                  onChange={(e) =>
                    updateContent({ bullets: e.target.value.split("\n") })
                  }
                  className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] p-3 text-sm text-white"
                />
              </div>
            )}

            {active.layout === "compare" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    value={String(active.content?.leftTitle || "")}
                    onChange={(e) => updateContent({ leftTitle: e.target.value })}
                    placeholder="عنوان الطرف الأول"
                    className="rounded-xl bg-[#0b1120] border border-amber-500/40 px-3 py-2 text-xs text-amber-300 font-bold"
                  />
                  <textarea
                    rows={3}
                    value={leftItems.join("\n")}
                    onChange={(e) =>
                      updateContent({ leftItems: e.target.value.split("\n") })
                    }
                    placeholder="نقاط الطرف الأول (سطر لكل نقطة)"
                    className="rounded-xl bg-[#0b1120] border border-[#2a3f66] p-2.5 text-xs text-white"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    value={String(active.content?.rightTitle || "")}
                    onChange={(e) =>
                      updateContent({ rightTitle: e.target.value })
                    }
                    placeholder="عنوان الطرف الثاني"
                    className="rounded-xl bg-[#0b1120] border border-sky-500/40 px-3 py-2 text-xs text-sky-300 font-bold"
                  />
                  <textarea
                    rows={3}
                    value={rightItems.join("\n")}
                    onChange={(e) =>
                      updateContent({ rightItems: e.target.value.split("\n") })
                    }
                    placeholder="نقاط الطرف الثاني (سطر لكل نقطة)"
                    className="rounded-xl bg-[#0b1120] border border-[#2a3f66] p-2.5 text-xs text-white"
                  />
                </div>
              </div>
            )}

            {active.layout === "timeline" && (
              <div>
                <label className="block text-xs font-bold text-sky-300 mb-1">
                  خطوات التسلسل (كل خطوة في سطر — حتى 3 خطوات)
                </label>
                <textarea
                  rows={3}
                  value={steps.join("\n")}
                  onChange={(e) =>
                    updateContent({ steps: e.target.value.split("\n") })
                  }
                  className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] p-3 text-sm text-white"
                />
              </div>
            )}

            {active.layout === "rule" && (
              <div className="flex flex-col gap-2">
                <input
                  type="text"
                  value={String(active.content?.formula || "")}
                  onChange={(e) => updateContent({ formula: e.target.value })}
                  placeholder="القاعدة أو القانون أو الخلاصة الذهبية"
                  className="rounded-xl bg-[#0b1120] border border-amber-500/40 px-3.5 py-2.5 text-sm text-white"
                />
                <input
                  type="text"
                  value={String(active.content?.example || "")}
                  onChange={(e) => updateContent({ example: e.target.value })}
                  placeholder="مثال تطبيقي مباشر"
                  className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2 text-xs text-slate-200"
                />
              </div>
            )}

            {active.layout === "quiz" && (
              <div className="flex flex-col gap-2">
                <input
                  type="text"
                  value={String(active.content?.quizQ || "")}
                  onChange={(e) => updateContent({ quizQ: e.target.value })}
                  placeholder="نص السؤال"
                  className="rounded-xl bg-[#0b1120] border border-sky-500/40 px-3.5 py-2.5 text-sm text-white"
                />
                {quizOpts.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateContent({ quizCorrect: idx })}
                      className={`px-2.5 py-2 rounded-xl text-xs font-black border shrink-0 ${
                        Number(active.content?.quizCorrect) === idx
                          ? "bg-emerald-500 text-slate-950 border-emerald-400"
                          : "bg-[#0b1120] text-slate-400 border-[#2a3f66]"
                      }`}
                    >
                      {Number(active.content?.quizCorrect) === idx
                        ? "✓ صح"
                        : `خيار ${idx + 1}`}
                    </button>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const nextOpts = [...quizOpts];
                        nextOpts[idx] = e.target.value;
                        updateContent({ quizOpts: nextOpts });
                      }}
                      className="flex-1 rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
                    />
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-amber-300 mb-1">
                🎙️ سكريبت المدرس (ملقّن الشريحة)
              </label>
              <textarea
                rows={3}
                value={active.speaker_notes || ""}
                onChange={(e) => updateActive({ speaker_notes: e.target.value })}
                className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] p-3 text-sm text-white"
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
