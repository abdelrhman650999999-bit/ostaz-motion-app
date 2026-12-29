"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  ArrowRight,
  Sparkles,
  Save,
  Plus,
  Loader2,
  Camera,
  Trash2,
  CheckCircle2,
} from "lucide-react";

interface Slide {
  id: string;
  order_index: number;
  layout: string;
  duration: number;
  title: string;
  subtitle: string;
  speaker_notes: string;
  content: Record<string, unknown>;
}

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
  { id: "whiteboard", label: "سبورة بيضاء", bg: "bg-white text-slate-900 border-slate-300", sub: "text-slate-600", card: "bg-slate-100 border-slate-200" },
  { id: "chalkboard", label: "سبورة خضراء", bg: "bg-[#123524] text-amber-50 border-emerald-700", sub: "text-emerald-200", card: "bg-emerald-950/60 border-emerald-700/60" },
  { id: "cinema", label: "باوربوينت داكن", bg: "bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] text-white border-amber-500/40", sub: "text-amber-300", card: "bg-slate-800/70 border-slate-700" },
];

export default function StudioPage() {
  const params = useParams();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lessonId = String(params.id || "");
  const [lessonTitle, setLessonTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [grade, setGrade] = useState("");
  const [surface, setSurface] = useState("whiteboard");
  const [dialect, setDialect] = useState<"egyptian" | "msa">("egyptian");
  const [slides, setSlides] = useState<Slide[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; isError?: boolean } | null>(null);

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
      const { data: sl } = await supabase
        .from("slides")
        .select("*")
        .eq("lesson_id", lessonId)
        .order("order_index", { ascending: true });
      setSlides((sl as Slide[]) || []);
      setLoading(false);
    }
    fetchLesson();
  }, [lessonId, router]);

  async function handleSurfaceChange(nextSurface: string) {
    setSurface(nextSurface);
    await supabase.from("lessons").update({ surface: nextSurface }).eq("id", lessonId);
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
      setStatusMsg({ text: "تم حفظ الشريحة على السحابة بنجاح!" });
      setTimeout(() => setStatusMsg(null), 2200);
    }
  }

  async function runAIGenerate(imageBase64?: string, imageMimeType?: string) {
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
          setSlides(inserted as Slide[]);
          setActiveIdx(0);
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
      setSlides([...slides, data as Slide]);
      setActiveIdx(slides.length);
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

  function updateActive(patch: Partial<Slide>) {
    const copy = [...slides];
    copy[activeIdx] = { ...copy[activeIdx], ...patch };
    setSlides(copy);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1120]">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  const active = slides[activeIdx];
  const theme = SURFACES.find((s) => s.id === surface) || SURFACES[0];
  const bullets = Array.isArray(active?.content?.bullets)
    ? (active.content.bullets as string[])
    : [];
  const steps = Array.isArray(active?.content?.steps)
    ? (active.content.steps as string[])
    : [];
  const stats = Array.isArray(active?.content?.stats)
    ? (active.content.stats as Array<{ value: string; label: string }>)
    : [];
  const quizOpts = Array.isArray(active?.content?.quizOpts)
    ? (active.content.quizOpts as string[])
    : [];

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
            <h1 className="text-sm font-black text-white truncate max-w-[160px] sm:max-w-xs">
              {lessonTitle}
            </h1>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={aiLoading}
              className="px-2.5 py-2 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 font-extrabold text-xs flex items-center gap-1 disabled:opacity-50"
              title="صوّر صفحة كتاب وحولها لشرائح"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">من صورة كتاب</span>
            </button>
            <button
              onClick={() => runAIGenerate()}
              disabled={aiLoading}
              className="px-3 py-2 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 text-slate-950 font-black text-xs flex items-center gap-1 disabled:opacity-50"
            >
              {aiLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              توليد بـ AI
            </button>
            <button
              onClick={saveCurrentSlide}
              disabled={saving}
              className="px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center gap-1 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" /> حفظ
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-3 sm:px-4 pt-4 flex flex-col gap-4">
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

        {/* Quick Controls: Surface & AI Dialect */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-2.5">
          <div className="flex items-center gap-1.5">
            {SURFACES.map((s) => (
              <button
                key={s.id}
                onClick={() => handleSurfaceChange(s.id)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border transition ${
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
            <button
              onClick={() => setDialect("egyptian")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                dialect === "egyptian" ? "bg-sky-500 text-slate-950" : "text-slate-400"
              }`}
            >
              شرح مصري
            </button>
            <button
              onClick={() => setDialect("msa")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                dialect === "msa" ? "bg-sky-500 text-slate-950" : "text-slate-400"
              }`}
            >
              فصحى مبسطة
            </button>
          </div>
        </div>

        {/* Live 16:9 Slide Stage Preview */}
        {active && (
          <div
            className={`w-full aspect-video rounded-3xl border-2 p-5 sm:p-8 flex flex-col justify-between shadow-2xl overflow-hidden ${theme.bg}`}
          >
            <div className="flex items-center justify-between text-[11px] font-bold opacity-75">
              <span>{subject || "أستاذ موشن PRO"}</span>
              <span>
                شريحة {activeIdx + 1} / {slides.length} • {LAYOUT_LABELS[active.layout] || active.layout}
              </span>
            </div>

            <div className="my-auto flex flex-col gap-3">
              <div className={active.layout === "cover" ? "text-center" : ""}>
                <h2 className="text-lg sm:text-2xl font-black leading-snug">
                  {active.title}
                </h2>
                {active.subtitle && (
                  <p className={`text-xs sm:text-sm font-bold mt-1 ${theme.sub}`}>
                    {active.subtitle}
                  </p>
                )}
              </div>

              {active.layout === "bullets" && bullets.length > 0 && (
                <ul className="space-y-1.5 text-xs sm:text-sm font-bold">
                  {bullets.map((b, i) => (
                    <li key={i} className={`rounded-xl border px-3 py-1.5 ${theme.card}`}>
                      • {b}
                    </li>
                  ))}
                </ul>
              )}

              {active.layout === "compare" && (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className={`rounded-xl border p-2.5 ${theme.card}`}>
                    <div className="font-black mb-1 text-amber-500">
                      {String(active.content?.leftTitle || "الطرف الأول")}
                    </div>
                    {((active.content?.leftItems as string[]) || []).map((it, i) => (
                      <div key={i}>• {it}</div>
                    ))}
                  </div>
                  <div className={`rounded-xl border p-2.5 ${theme.card}`}>
                    <div className="font-black mb-1 text-sky-500">
                      {String(active.content?.rightTitle || "الطرف الثاني")}
                    </div>
                    {((active.content?.rightItems as string[]) || []).map((it, i) => (
                      <div key={i}>• {it}</div>
                    ))}
                  </div>
                </div>
              )}

              {active.layout === "timeline" && steps.length > 0 && (
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {steps.slice(0, 3).map((st, i) => (
                    <div key={i} className={`rounded-xl border p-2.5 text-center ${theme.card}`}>
                      <div className="w-6 h-6 mx-auto mb-1 rounded-full bg-amber-500 text-slate-950 font-black flex items-center justify-center">
                        {i + 1}
                      </div>
                      <div className="font-bold">{st}</div>
                    </div>
                  ))}
                </div>
              )}

              {active.layout === "rule" && (
                <div className={`rounded-2xl border-2 border-amber-500/60 p-3.5 text-center ${theme.card}`}>
                  <div className="text-sm sm:text-base font-black">
                    {String(active.content?.formula || "")}
                  </div>
                  {Boolean(active.content?.example) && (
                    <div className="text-xs opacity-80 mt-1">
                      مثال: {String(active.content?.example)}
                    </div>
                  )}
                </div>
              )}

              {active.layout === "stats" && stats.length > 0 && (
                <div className="grid grid-cols-3 gap-2 text-center">
                  {stats.slice(0, 3).map((st, i) => (
                    <div key={i} className={`rounded-xl border p-2.5 ${theme.card}`}>
                      <div className="text-base sm:text-xl font-black text-amber-500">
                        {st.value}
                      </div>
                      <div className="text-[11px] font-bold opacity-85">{st.label}</div>
                    </div>
                  ))}
                </div>
              )}

              {active.layout === "quiz" && (
                <div className="space-y-1.5 text-xs">
                  <div className="font-black">{String(active.content?.quizQ || "")}</div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {quizOpts.map((opt, i) => (
                      <div
                        key={i}
                        className={`rounded-xl border px-3 py-1.5 font-bold flex items-center justify-between ${theme.card}`}
                      >
                        <span>{opt}</span>
                        {Number(active.content?.quizCorrect) === i && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="text-[10px] font-bold opacity-60 flex justify-between">
              <span>أستاذ موشن PRO</span>
              <span>{active.duration} ثانية</span>
            </div>
          </div>
        )}

        {/* Slide Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => setActiveIdx(idx)}
              className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 border ${
                idx === activeIdx
                  ? "bg-sky-500/20 border-sky-400 text-white"
                  : "bg-[#111a2e] border-[#1e2d4a] text-slate-300"
              }`}
            >
              {idx + 1}. {LAYOUT_LABELS[s.layout] || "شريحة"}
            </button>
          ))}
          <button
            onClick={addSlide}
            className="px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-extrabold shrink-0 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> شريحة
          </button>
        </div>

        {/* Cloud Slide Editor */}
        {active && (
          <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-4 sm:p-5 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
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
              {slides.length > 1 && (
                <button
                  onClick={deleteActiveSlide}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> حذف الشريحة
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
                    updateActive({
                      content: {
                        ...active.content,
                        bullets: e.target.value.split("\n"),
                      },
                    })
                  }
                  className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] p-3 text-sm text-white"
                />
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
