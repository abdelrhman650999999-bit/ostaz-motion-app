"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { exportLessonToPPTX } from "@/lib/pptxExport";
import { STUDIO_FONTS } from "@/lib/studioThemes";
import { CanvasSlide } from "@/components/WhiteboardCanvas";
import {
  ArrowRight,
  FileUp,
  Sparkles,
  Download,
  Rocket,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Presentation,
  FileText,
} from "lucide-react";

const DECK_THEMES = [
  {
    id: "royal",
    label: "ملكي ذهبي",
    desc: "كحلي داكن + ذهبي فاخر",
    surface: "cinema",
    paletteId: "royal",
    previewBg: "from-[#0b1120] to-[#1e293b]",
    previewAccent: "bg-amber-400",
    previewText: "text-amber-300",
  },
  {
    id: "modern",
    label: "عصري فاتح",
    desc: "أبيض نقي + أزرق تنفيذي",
    surface: "whiteboard",
    paletteId: "auto",
    previewBg: "from-slate-50 to-sky-100",
    previewAccent: "bg-sky-600",
    previewText: "text-slate-900",
  },
  {
    id: "academic",
    label: "أكاديمي زمردي",
    desc: "أخضر عميق + زمردي",
    surface: "chalkboard",
    paletteId: "emerald",
    previewBg: "from-[#0d2a1c] to-[#14532d]",
    previewAccent: "bg-emerald-400",
    previewText: "text-emerald-200",
  },
  {
    id: "cinema",
    label: "سينمائي حاد",
    desc: "داكن فخم + قرمزي حماسي",
    surface: "cinema",
    paletteId: "crimson",
    previewBg: "from-[#1a0509] to-[#3b0712]",
    previewAccent: "bg-rose-500",
    previewText: "text-rose-200",
  },
] as const;

const LAYOUT_NAMES: Record<string, string> = {
  cover: "غلاف العرض",
  bullets: "نقاط مركزة",
  compare: "مقارنة عمودين",
  timeline: "خط زمني",
  rule: "قاعدة ذهبية",
  stats: "إحصائيات",
  chart: "رسم بياني",
  table: "جدول ذكي",
  mindmap: "خريطة ذهنية",
  bilingual: "عربي + English",
  quiz: "سؤال تفاعلي",
  endscreen: "خاتمة",
};

export default function PdfToPptxPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [brandName, setBrandName] = useState("أستاذ موشن PRO");

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBase64, setPdfBase64] = useState<string>("");
  const [subject, setSubject] = useState("دراسات اجتماعية");
  const [grade, setGrade] = useState("الثالث الإعدادي");
  const [slideCount, setSlideCount] = useState(8);
  const [dialect, setDialect] = useState<"msa" | "egyptian">("msa");
  const [fontId, setFontId] = useState("cairo");
  const [themeId, setThemeId] = useState<string>("royal");
  const [focusNotes, setFocusNotes] = useState("");

  const [generating, setGenerating] = useState(false);
  const [exportingPptx, setExportingPptx] = useState(false);
  const [savingStudio, setSavingStudio] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const [deckTitle, setDeckTitle] = useState("");
  const [slides, setSlides] = useState<CanvasSlide[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const activeTheme =
    DECK_THEMES.find((t) => t.id === themeId) || DECK_THEMES[0];

  useEffect(() => {
    async function init() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/");
        return;
      }
      setUserId(session.user.id);
      const { data: prof } = await supabase
        .from("profiles")
        .select("brand_name, full_name")
        .eq("id", session.user.id)
        .maybeSingle();
      if (prof) {
        const bn =
          (prof.brand_name as string)?.trim() ||
          (prof.full_name as string)?.trim();
        if (bn) setBrandName(bn);
      }
    }
    init();
  }, [router]);

  function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    setErrMsg(null);
    setOkMsg(null);
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setErrMsg("اختار ملف بصيغة PDF فقط.");
      return;
    }
    if (f.size > 15 * 1024 * 1024) {
      setErrMsg("حجم الملف كبير — اختار ملف PDF أصغر من 15 ميجابايت.");
      return;
    }
    setPdfFile(f);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPdfBase64(reader.result);
      }
    };
    reader.readAsDataURL(f);
  }

  async function handleGenerateDeck() {
    if (!pdfBase64 || !pdfFile) {
      setErrMsg("ارفع ملف PDF أولاً.");
      return;
    }
    setErrMsg(null);
    setOkMsg(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/pdf-to-pptx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pdfBase64,
          fileName: pdfFile.name,
          slideCount,
          dialect,
          subject,
          grade,
          focusNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.slides) || data.slides.length === 0) {
        throw new Error(data.error || "تعذر تحليل ملف الـ PDF.");
      }

      const mapped: CanvasSlide[] = data.slides.map(
        (s: Record<string, unknown>, idx: number) => ({
          id: `pdf-sl-${idx}-${Date.now()}`,
          order_index: idx,
          layout: String(s.layout || "bullets"),
          duration: Number(s.duration) || 6,
          title: String(s.title || `شريحة ${idx + 1}`),
          subtitle: String(s.subtitle || ""),
          speaker_notes: String(s.speaker_notes || ""),
          content: (s.content as Record<string, unknown>) || {},
        })
      );

      setDeckTitle(String(data.deckTitle || pdfFile.name.replace(/\.pdf$/i, "")));
      setSlides(mapped);
      setSelectedIdx(0);
      setOkMsg(
        `تم تصميم عرض احترافي من ${mapped.length} شرائح متنوعة! راجعها أو حمّل الباوربوينت فوراً.`
      );
    } catch (err: unknown) {
      setErrMsg(
        err instanceof Error ? err.message : "حدث خطأ أثناء تحويل ملف الـ PDF."
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleDownloadPptx() {
    if (slides.length === 0) return;
    setExportingPptx(true);
    setErrMsg(null);
    try {
      await exportLessonToPPTX({
        lessonTitle: deckTitle || "عرض باوربوينت",
        subject,
        grade,
        surface: activeTheme.surface,
        brandName,
        slides,
        fontId,
        paletteId: activeTheme.paletteId,
      });
      setOkMsg("تم تنزيل ملف الباوربوينت (.pptx) بنجاح!");
    } catch (err: unknown) {
      setErrMsg(
        err instanceof Error ? err.message : "تعذر تصدير ملف الباوربوينت."
      );
    } finally {
      setExportingPptx(false);
    }
  }

  async function handleOpenInStudio() {
    if (!userId || slides.length === 0) return;
    setSavingStudio(true);
    setErrMsg(null);
    try {
      const shareCode = Math.random().toString(36).slice(2, 8).toUpperCase();
      const { data: created, error } = await supabase
        .from("lessons")
        .insert({
          user_id: userId,
          title: (deckTitle || "درس من PDF").slice(0, 120),
          subject,
          grade,
          surface: activeTheme.surface,
          share_code: shareCode,
        })
        .select()
        .single();
      if (error || !created) {
        throw new Error(error?.message || "تعذر حفظ الدرس في السحابة.");
      }

      const rows = slides.map((s, idx) => ({
        lesson_id: created.id,
        order_index: idx,
        layout: s.layout,
        duration: s.duration || 6,
        title: s.title,
        subtitle: s.subtitle,
        icon: "crown",
        speaker_notes: s.speaker_notes,
        content:
          idx === 0
            ? {
                ...(s.content || {}),
                deckStyle: {
                  fontId,
                  paletteId: activeTheme.paletteId,
                  showSubtitles: false,
                  enableBumpers: true,
                  highlightSweep: true,
                  kenBurns: true,
                  showProgressBar: true,
                  sfxEnabled: true,
                },
              }
            : s.content || {},
      }));

      const { error: slErr } = await supabase.from("slides").insert(rows);
      if (slErr) throw new Error(slErr.message);

      router.push(`/studio/${created.id}`);
    } catch (err: unknown) {
      setErrMsg(
        err instanceof Error ? err.message : "تعذر فتح العرض في الاستوديو."
      );
    } finally {
      setSavingStudio(false);
    }
  }

  const activeSlide = slides[selectedIdx];

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 pb-14" dir="rtl">
      <header className="sticky top-0 z-30 bg-[#0b1120]/95 backdrop-blur border-b border-[#1e2d4a] px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="p-2 rounded-xl bg-[#16233d] border border-[#2a3f66] text-slate-200 hover:text-amber-300"
            >
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-sm sm:text-base font-black text-white flex items-center gap-1.5">
                <Presentation className="w-4 h-4 text-amber-400" />
                تحويل PDF إلى باوربوينت فخم PRO
              </h1>
              <p className="text-[11px] text-slate-400">
                يدعم الكتب المصورة والعربية والمعادلات والجداول والخرائط
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-black">
            Gemini Vision PDF
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-6 flex flex-col gap-5">
        {errMsg && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-xs font-bold text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{errMsg}</span>
          </div>
        )}
        {okMsg && (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-3 text-xs font-bold text-emerald-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            <span>{okMsg}</span>
          </div>
        )}

        {/* Step 1: Upload PDF + Settings */}
        <section className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-5 flex flex-col gap-4">
          <label className="cursor-pointer border-2 border-dashed border-amber-400/50 hover:border-amber-400 rounded-2xl p-6 bg-[#0b1120] flex flex-col items-center justify-center gap-2 text-center transition">
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFilePick}
              className="hidden"
            />
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
              {pdfFile ? (
                <FileText className="w-6 h-6" />
              ) : (
                <FileUp className="w-6 h-6" />
              )}
            </div>
            {pdfFile ? (
              <>
                <div className="text-sm font-black text-white">{pdfFile.name}</div>
                <div className="text-[11px] text-emerald-300 font-bold">
                  جاهز للتحويل ({(pdfFile.size / (1024 * 1024)).toFixed(2)} MB) • اضغط لتغيير الملف
                </div>
              </>
            ) : (
              <>
                <div className="text-sm font-black text-white">
                  اضغط لرفع ملف الـ PDF (حتى 15 ميجابايت)
                </div>
                <div className="text-[11px] text-slate-400">
                  ملزمة، فصل كتاب، بحث، أو PDF مصوّر — بنقرأه بدقة عالية بدون تكسير الحروف العربية
                </div>
              </>
            )}
          </label>

          {/* 4 Luxury Design Themes */}
          <div className="flex flex-col gap-2">
            <div className="text-xs font-black text-amber-300">
              اختر ستايل التصميم الفخم للعرض:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {DECK_THEMES.map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setThemeId(th.id)}
                  className={`rounded-2xl p-3 border text-right transition flex flex-col gap-2 ${
                    themeId === th.id
                      ? "border-amber-400 ring-2 ring-amber-400/30 bg-[#16233d]"
                      : "border-[#2a3f66] bg-[#0b1120]"
                  }`}
                >
                  <div
                    className={`h-10 w-full rounded-xl bg-gradient-to-l ${th.previewBg} p-2 flex items-end justify-between`}
                  >
                    <span className={`w-8 h-2 rounded-full ${th.previewAccent}`} />
                    <span className={`text-[10px] font-black ${th.previewText}`}>
                      عنوان
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-black text-white">{th.label}</div>
                    <div className="text-[10px] text-slate-400">{th.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="المادة أو المجال"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-xs text-white"
            />
            <input
              type="text"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder="الصف أو المستوى (اختياري)"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-xs text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400">عدد الشرائح:</span>
            {[6, 8, 10, 12].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setSlideCount(n)}
                className={`px-3 py-1 rounded-xl text-xs font-black border ${
                  slideCount === n
                    ? "bg-amber-500 text-slate-950 border-amber-400"
                    : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                }`}
              >
                {n}
              </button>
            ))}

            <span className="text-[11px] font-bold text-slate-400 mr-2">الأسلوب:</span>
            {(
              [
                ["msa", "فصحى أكاديمية"],
                ["egyptian", "مصري مشوّق"],
              ] as const
            ).map(([d, lbl]) => (
              <button
                key={d}
                type="button"
                onClick={() => setDialect(d)}
                className={`px-3 py-1 rounded-xl text-xs font-black border ${
                  dialect === d
                    ? "bg-sky-500 text-slate-950 border-sky-400"
                    : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400">الخط:</span>
            {STUDIO_FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFontId(f.id)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-black border ${
                  fontId === f.id
                    ? "bg-purple-500 text-white border-purple-400"
                    : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={focusNotes}
            onChange={(e) => setFocusNotes(e.target.value)}
            placeholder="تعليمات إضافية اختيارية (مثال: ركّز على القوانين والمقارنات وأضف سؤالين في الآخر)..."
            className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-xs text-white"
          />

          <button
            type="button"
            onClick={handleGenerateDeck}
            disabled={generating || !pdfFile}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl disabled:opacity-50"
          >
            {generating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                جاري قراءة الـ PDF وتصميم العرض الفخم...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                تحويل الـ PDF إلى باوربوينت مبهر الآن
              </>
            )}
          </button>
        </section>

        {/* Step 2: Interactive Deck Preview & Export */}
        {slides.length > 0 && (
          <section className="bg-[#111a2e] border border-amber-500/40 rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-bold text-amber-300 mb-1">
                  عنوان العرض ({slides.length} شريحة جاهزة):
                </div>
                <input
                  type="text"
                  value={deckTitle}
                  onChange={(e) => setDeckTitle(e.target.value)}
                  className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-sm font-black text-white"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadPptx}
                  disabled={exportingPptx}
                  className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 disabled:opacity-50"
                >
                  {exportingPptx ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  تحميل باوربوينت (.pptx)
                </button>
                <button
                  type="button"
                  onClick={handleOpenInStudio}
                  disabled={savingStudio}
                  className="px-4 py-2.5 rounded-2xl bg-sky-500/20 border border-sky-400/50 text-sky-200 font-black text-xs flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingStudio ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Rocket className="w-4 h-4" />
                  )}
                  فتح في الاستوديو كفيديو
                </button>
              </div>
            </div>

            {/* Slide Preview Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {slides.map((sl, idx) => (
                <button
                  key={sl.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`rounded-2xl p-3 text-right border transition flex flex-col gap-1 bg-gradient-to-l ${
                    activeTheme.previewBg
                  } ${
                    selectedIdx === idx
                      ? "border-amber-400 ring-2 ring-amber-400/40"
                      : "border-[#2a3f66]"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className={`font-black ${activeTheme.previewText}`}>
                      {idx + 1}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-black/30 text-white font-bold">
                      {LAYOUT_NAMES[sl.layout] || sl.layout}
                    </span>
                  </div>
                  <div
                    className={`text-xs font-black line-clamp-2 ${
                      activeTheme.id === "modern" ? "text-slate-900" : "text-white"
                    }`}
                  >
                    {sl.title}
                  </div>
                </button>
              ))}
            </div>

            {/* Quick Inline Editor for Selected Slide */}
            {activeSlide && (
              <div className="rounded-2xl bg-[#0b1120] border border-[#2a3f66] p-4 flex flex-col gap-2.5">
                <div className="text-xs font-black text-amber-300">
                  تعديل سريع للشريحة {selectedIdx + 1} ({LAYOUT_NAMES[activeSlide.layout] || activeSlide.layout}):
                </div>
                <input
                  type="text"
                  value={activeSlide.title}
                  onChange={(e) =>
                    setSlides((prev) =>
                      prev.map((s, i) =>
                        i === selectedIdx ? { ...s, title: e.target.value } : s
                      )
                    )
                  }
                  className="rounded-xl bg-[#111a2e] border border-[#2a3f66] px-3 py-2 text-xs font-bold text-white"
                />
                <input
                  type="text"
                  value={activeSlide.subtitle}
                  onChange={(e) =>
                    setSlides((prev) =>
                      prev.map((s, i) =>
                        i === selectedIdx ? { ...s, subtitle: e.target.value } : s
                      )
                    )
                  }
                  placeholder="العنوان الفرعي"
                  className="rounded-xl bg-[#111a2e] border border-[#2a3f66] px-3 py-2 text-xs text-slate-200"
                />
                <textarea
                  rows={2}
                  value={activeSlide.speaker_notes}
                  onChange={(e) =>
                    setSlides((prev) =>
                      prev.map((s, i) =>
                        i === selectedIdx
                          ? { ...s, speaker_notes: e.target.value }
                          : s
                      )
                    )
                  }
                  placeholder="ملاحظات المتحدث / الشرح"
                  className="rounded-xl bg-[#111a2e] border border-[#2a3f66] px-3 py-2 text-xs text-slate-200"
                />
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
