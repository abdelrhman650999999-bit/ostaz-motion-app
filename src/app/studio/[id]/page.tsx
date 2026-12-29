"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { ArrowRight, Sparkles, Save, Plus, Loader2 } from "lucide-react";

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

export default function StudioPage() {
  const params = useParams();
  const router = useRouter();
  const lessonId = String(params.id || "");
  const [lessonTitle, setLessonTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [slides, setSlides] = useState<Slide[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    async function fetchLesson() {
      const { data: ls } = await supabase.from("lessons").select("*").eq("id", lessonId).single();
      if (!ls) {
        router.replace("/dashboard");
        return;
      }
      setLessonTitle(ls.title);
      setSubject(ls.subject || "");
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

  async function saveCurrentSlide() {
    const sl = slides[activeIdx];
    if (!sl) return;
    setSaving(true);
    await supabase
      .from("slides")
      .update({
        title: sl.title,
        subtitle: sl.subtitle,
        speaker_notes: sl.speaker_notes,
        duration: sl.duration,
        content: sl.content,
      })
      .eq("id", sl.id);
    setSaving(false);
    setStatusMsg("تم الحفظ في قاعدة البيانات بنجاح!");
    setTimeout(() => setStatusMsg(null), 2200);
  }

  async function generateWithAI() {
    setAiLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: lessonTitle, subject }),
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
        const { data: inserted } = await supabase.from("slides").insert(rows).select();
        if (inserted) {
          setSlides(inserted as Slide[]);
          setActiveIdx(0);
          setStatusMsg(`تم توليد ${inserted.length} شرائح كاملة بالذكاء الاصطناعي!`);
        }
      }
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "خطأ في التوليد");
    } finally {
      setAiLoading(false);
    }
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
        content: { bullets: ["النقطة الأولى", "النقطة الثانية"] },
      })
      .select()
      .single();
    if (data) {
      setSlides([...slides, data as Slide]);
      setActiveIdx(slides.length);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  const active = slides[activeIdx];

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 pb-10">
      <header className="sticky top-0 z-30 bg-[#0b1120]/95 backdrop-blur border-b border-[#1e2d4a] px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link href="/dashboard" className="p-2 rounded-xl bg-[#16233d] border border-[#2a3f66] text-slate-200">
              <ArrowRight className="w-4 h-4" />
            </Link>
            <h1 className="text-sm sm:text-base font-black text-white truncate">{lessonTitle}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={generateWithAI}
              disabled={aiLoading}
              className="px-3 py-2 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 text-slate-950 font-black text-xs flex items-center gap-1.5 disabled:opacity-60"
            >
              {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              توليد الدرس بـ AI
            </button>
            <button
              onClick={saveCurrentSlide}
              disabled={saving}
              className="px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center gap-1.5 disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" /> حفظ
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-4 flex flex-col gap-4">
        {statusMsg && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-4 py-2.5 text-xs font-bold text-emerald-300">
            {statusMsg}
          </div>
        )}

        {/* Slide Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => setActiveIdx(idx)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 border ${
                idx === activeIdx ? "bg-sky-500/20 border-sky-400 text-white" : "bg-[#111a2e] border-[#1e2d4a] text-slate-300"
              }`}
            >
              شريحة {idx + 1}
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
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">عنوان الشريحة</label>
              <input
                type="text"
                value={active.title}
                onChange={(e) => {
                  const copy = [...slides];
                  copy[activeIdx] = { ...active, title: e.target.value };
                  setSlides(copy);
                }}
                className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">العنوان الفرعي</label>
              <input
                type="text"
                value={active.subtitle}
                onChange={(e) => {
                  const copy = [...slides];
                  copy[activeIdx] = { ...active, subtitle: e.target.value };
                  setSlides(copy);
                }}
                className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-amber-300 mb-1">🎙️ سكريبت المدرس (ملقّن الشريحة)</label>
              <textarea
                rows={3}
                value={active.speaker_notes || ""}
                onChange={(e) => {
                  const copy = [...slides];
                  copy[activeIdx] = { ...active, speaker_notes: e.target.value };
                  setSlides(copy);
                }}
                className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] p-3 text-sm text-white"
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
