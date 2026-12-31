"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { exportLessonToPPTX } from "@/lib/pptxExport";
import { renderStorybookSlideHD } from "@/lib/storybookSlideRenderer";
import { renderCarouselSlidePNG } from "@/lib/carouselExport";
import { STUDIO_FONTS } from "@/lib/studioThemes";
import { CanvasSlide } from "@/components/WhiteboardCanvas";

type DeckSlide = CanvasSlide & { icon?: string };
import {
  ArrowRight,
  ArrowLeft,
  FileUp,
  Sparkles,
  Download,
  Rocket,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Presentation,
  FileText,
  Wand2,
  Copy,
  Trash2,
  Plus,
  Images,
  X,
  BookOpen,
  Flame,
  Briefcase,
  HelpCircle,
  Maximize2,
  RotateCcw,
  Shuffle,
  FileDown,
  Printer,
} from "lucide-react";

const DECK_THEMES = [
  {
    id: "royal",
    label: "ملكي ذهبي",
    desc: "كحلي داكن + ذهبي",
    surface: "cinema",
    paletteId: "royal",
    bgHex: "#0b1120",
    cardHex: "#16233d",
    inkHex: "#f8fafc",
    subHex: "#cbd5e1",
    accentHex: "#eab308",
    previewBg: "from-[#0b1120] to-[#1e293b]",
    previewAccent: "bg-amber-400",
    previewText: "text-amber-300",
  },
  {
    id: "modern",
    label: "عصري فاتح",
    desc: "أبيض نقي + أزرق",
    surface: "whiteboard",
    paletteId: "auto",
    bgHex: "#ffffff",
    cardHex: "#f1f5f9",
    inkHex: "#0f172a",
    subHex: "#475569",
    accentHex: "#ea580c",
    previewBg: "from-slate-50 to-sky-100",
    previewAccent: "bg-orange-500",
    previewText: "text-slate-900",
  },
  {
    id: "academic",
    label: "أكاديمي زمردي",
    desc: "أخضر عميق + زمردي",
    surface: "chalkboard",
    paletteId: "emerald",
    bgHex: "#103322",
    cardHex: "#0a2417",
    inkHex: "#fef9e7",
    subHex: "#a7f3d0",
    accentHex: "#10b981",
    previewBg: "from-[#0d2a1c] to-[#14532d]",
    previewAccent: "bg-emerald-400",
    previewText: "text-emerald-200",
  },
  {
    id: "cinema",
    label: "سينمائي حاد",
    desc: "داكن فخم + قرمزي",
    surface: "cinema",
    paletteId: "crimson",
    bgHex: "#14070b",
    cardHex: "#280f18",
    inkHex: "#fff1f2",
    subHex: "#fecdd3",
    accentHex: "#e11d48",
    previewBg: "from-[#1a0509] to-[#3b0712]",
    previewAccent: "bg-rose-500",
    previewText: "text-rose-200",
  },
  {
    id: "violet",
    label: "بنفسجي إبداعي",
    desc: "ليلي + بنفسجي حديث",
    surface: "cinema",
    paletteId: "violet",
    bgHex: "#110d26",
    cardHex: "#1e1740",
    inkHex: "#f5f3ff",
    subHex: "#ddd6fe",
    accentHex: "#8b5cf6",
    previewBg: "from-[#110d26] to-[#2e1065]",
    previewAccent: "bg-violet-400",
    previewText: "text-violet-200",
  },
  {
    id: "sand",
    label: "فيروزي دافئ",
    desc: "فاتح راقي + فيروزي",
    surface: "whiteboard",
    paletteId: "sand",
    bgHex: "#fcfaf5",
    cardHex: "#efe9dc",
    inkHex: "#1e293b",
    subHex: "#475569",
    accentHex: "#0d9488",
    previewBg: "from-[#fcfaf5] to-[#e6f5f3]",
    previewAccent: "bg-teal-600",
    previewText: "text-teal-900",
  },
  {
    id: "cyber",
    label: "فضاء نيون شبابي",
    desc: "بنفسجي + سماوي نيون",
    surface: "cinema",
    paletteId: "neon",
    bgHex: "#0b0820",
    cardHex: "#1b1145",
    inkHex: "#f8fafc",
    subHex: "#c4b5fd",
    accentHex: "#22d3ee",
    previewBg: "from-[#0b0820] to-[#3b0764]",
    previewAccent: "bg-cyan-400",
    previewText: "text-cyan-300",
  },
  {
    id: "sunset",
    label: "إنفوجرافيك شبابي",
    desc: "كريمي فاتح + برتقالي وتركواز",
    surface: "whiteboard",
    paletteId: "sunset",
    bgHex: "#fffbf5",
    cardHex: "#ffffff",
    inkHex: "#1e1b4b",
    subHex: "#57534e",
    accentHex: "#ea580c",
    previewBg: "from-amber-50 to-orange-100",
    previewAccent: "bg-orange-500",
    previewText: "text-orange-700",
  },
  {
    id: "pharaonic",
    label: "ملكي فرعوني",
    desc: "لازورد عميق + ذهب رملي",
    surface: "cinema",
    paletteId: "royal",
    bgHex: "#0a1733",
    cardHex: "#162c56",
    inkHex: "#fef9c3",
    subHex: "#bae6fd",
    accentHex: "#eab308",
    previewBg: "from-[#0a1733] to-[#1e3a8a]",
    previewAccent: "bg-yellow-400",
    previewText: "text-yellow-300",
  }
] as const;

const DECK_MODES = [
  { id: "lesson", label: "حصة شرح", desc: "متدرجة وممتعة", Icon: BookOpen },
  { id: "revision", label: "ليلة الامتحان", desc: "مركّزة وساخنة", Icon: Flame },
  { id: "exec", label: "عرض تنفيذي", desc: "أرقام وقرارات", Icon: Briefcase },
  { id: "quiz", label: "بنك أسئلة", desc: "تدريب وتقييم", Icon: HelpCircle },
] as const;

const DENSITY_OPTIONS = [
  { id: "visual", label: "بصري خفيف" },
  { id: "balanced", label: "متوازن" },
  { id: "detailed", label: "تفصيلي للمذاكرة" },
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

const ALL_LAYOUTS = Object.keys(LAYOUT_NAMES);

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface PdfJsLibLike {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (src: string) => {
    promise: Promise<{
      numPages: number;
      getPage: (n: number) => Promise<{
        getTextContent: () => Promise<{ items: Array<{ str?: string }> }>;
        getViewport: (opts: { scale: number }) => { width: number; height: number };
        render: (opts: {
          canvasContext: CanvasRenderingContext2D;
          viewport: { width: number; height: number };
        }) => { promise: Promise<void> };
      }>;
      destroy: () => Promise<void>;
    }>;
  };
}

function loadPdfJsFromCdn(): Promise<PdfJsLibLike> {
  return new Promise((resolve, reject) => {
    const win = window as unknown as { pdfjsLib?: PdfJsLibLike };
    if (win.pdfjsLib) {
      resolve(win.pdfjsLib);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-pdfjs="1"]'
    );
    if (existing) {
      existing.addEventListener("load", () => {
        if (win.pdfjsLib) resolve(win.pdfjsLib);
        else reject(new Error("تعذر تحميل قارئ الـ PDF."));
      });
      existing.addEventListener("error", () =>
        reject(new Error("تعذر تحميل مكتبة قراءة الـ PDF."))
      );
      return;
    }
    const script = document.createElement("script");
    script.src =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    script.async = true;
    script.dataset.pdfjs = "1";
    script.onload = () => {
      if (win.pdfjsLib) {
        win.pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        resolve(win.pdfjsLib);
      } else {
        reject(new Error("تعذر تهيئة قارئ الـ PDF."));
      }
    };
    script.onerror = () =>
      reject(new Error("تعذر تحميل مكتبة قراءة الـ PDF من الشبكة."));
    document.head.appendChild(script);
  });
}

function resolveTargetPages(rangeStr: string, totalPages: number): number[] {
  const cleaned = (rangeStr || "")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .trim();
  const picked = new Set<number>();
  if (cleaned) {
    const parts = cleaned.split(/[,،]+/);
    for (const part of parts) {
      const m = part.trim().match(/(\d+)\s*[-–—:إلى]+\s*(\d+)/);
      if (m) {
        const a = Math.max(1, Math.min(totalPages, Number(m[1])));
        const b = Math.max(1, Math.min(totalPages, Number(m[2])));
        const start = Math.min(a, b);
        const end = Math.max(a, b);
        for (let p = start; p <= end && picked.size < 60; p++) picked.add(p);
      } else {
        const numMatch = part.trim().match(/(\d+)/);
        const single = numMatch ? Number(numMatch[1]) : 0;
        if (single >= 1 && single <= totalPages && picked.size < 60) {
          picked.add(single);
        }
      }
    }
  }
  if (picked.size > 0) return Array.from(picked).sort((a, b) => a - b);
  // Skip typical Ministry cover/TOC pages (1-3) on large textbooks when no page numbers are typed
  const startPage = totalPages > 15 ? 4 : 1;
  const endPage = Math.min(totalPages, startPage + 11);
  const out: number[] = [];
  for (let p = startPage; p <= endPage; p++) out.push(p);
  return out;
}

export default function PdfToPptxPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [brandName, setBrandName] = useState("أستاذ موشن PRO");

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBase64, setPdfBase64] = useState<string>("");
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadPhase, setUploadPhase] = useState<string>("");
  const [dragActive, setDragActive] = useState(false);

  const [subject, setSubject] = useState("دراسات اجتماعية");
  const [grade, setGrade] = useState("الثالث الإعدادي");
  const [pageRange, setPageRange] = useState("");
  const [slideCount, setSlideCount] = useState(0);
  const [dialect, setDialect] = useState<"msa" | "egyptian">("msa");
  const [deckMode, setDeckMode] = useState<"lesson" | "revision" | "exec" | "quiz">("lesson");
  const [density, setDensity] = useState<"visual" | "balanced" | "detailed">("balanced");
  const [fontId, setFontId] = useState("cairo");
  const [themeId, setThemeId] = useState<string>("royal");
  const [focusNotes, setFocusNotes] = useState("");

  const [generating, setGenerating] = useState(false);
  const [rewriting, setRewriting] = useState<string | null>(null);
  const [exportingPptx, setExportingPptx] = useState(false);
  const [generatingScenes, setGeneratingScenes] = useState(false);
  const [sceneProgress, setSceneProgress] = useState("");
  const [generatingOneScene, setGeneratingOneScene] = useState(false);
  const [pptxRenderMode, setPptxRenderMode] = useState<"storybook_hd" | "editable">("storybook_hd");
  const [previewHdUrl, setPreviewHdUrl] = useState<string>("");
  const stopScenesRef = useRef(false);
  const [exportingCarousel, setExportingCarousel] = useState(false);
  const [savingStudio, setSavingStudio] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const [deckTitle, setDeckTitle] = useState("");
  const [deckSummary, setDeckSummary] = useState("");
  const [slides, setSlides] = useState<DeckSlide[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [presenterOpen, setPresenterOpen] = useState(false);
  const presenterTouchXRef = useRef<number | null>(null);
  const [showPresenterNotes, setShowPresenterNotes] = useState(true);
  const [hasSavedDraft, setHasSavedDraft] = useState(false);
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const activeTheme = DECK_THEMES.find((t) => t.id === themeId) || DECK_THEMES[0];
  const activeFont = STUDIO_FONTS.find((f) => f.id === fontId) || STUDIO_FONTS[0];
  const currentSlide = slides[selectedIdx];

  useEffect(() => {
    let cancelled = false;
    if (!currentSlide || pptxRenderMode !== "storybook_hd") {
      setPreviewHdUrl("");
      return;
    }
    renderStorybookSlideHD({
      slide: currentSlide,
      idx: selectedIdx,
      totalSlides: slides.length,
      lessonTitle: deckTitle || "عرض باوربوينت",
      subject,
      grade,
      brandName,
      fontFamily: `${activeFont.canvasFont}, Cairo, Tajawal, sans-serif`,
      themeId: activeTheme.id,
      fallbackSceneBgUrl: slides.map((s) => (s.content && typeof s.content === "object" ? String((s.content as Record<string, unknown>).sceneBgUrl || "") : "")).filter((u) => u.startsWith("data:image"))[selectedIdx % Math.max(1, slides.filter((s) => s.content && typeof s.content === "object" && String((s.content as Record<string, unknown>).sceneBgUrl || "").startsWith("data:image")).length)] || "",
    })
      .then((url) => {
        if (!cancelled && url) setPreviewHdUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPreviewHdUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [currentSlide, selectedIdx, slides.length, deckTitle, subject, grade, brandName, activeFont.canvasFont, activeTheme.id, pptxRenderMode]);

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
        setBrandName(
          (prof.brand_name as string) ||
            (prof.full_name as string) ||
            "أستاذ موشن PRO"
        );
      }
    }
    init();
  }, [router]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("ostaz_pdf_pptx_draft_v3");
      if (raw) {
        const parsed = JSON.parse(raw) as {
          deckTitle?: string;
          deckSummary?: string;
          subject?: string;
          grade?: string;
          brandName?: string;
          slides?: DeckSlide[];
        };
        if (Array.isArray(parsed?.slides) && parsed.slides.length > 0) {
          if (typeof window !== "undefined" && window.location.search.includes("from=whiteboard")) {
            setSlides(parsed.slides);
            if (parsed.deckTitle) setDeckTitle(parsed.deckTitle);
            if (parsed.deckSummary) setDeckSummary(parsed.deckSummary);
            if (parsed.subject) setSubject(parsed.subject);
            if (parsed.grade) setGrade(parsed.grade);
            if (parsed.brandName) setBrandName(parsed.brandName);
            setSelectedIdx(0);
            setOkMsg(`✅ تم تحويل شرحك الصوتي تلقائياً إلى ${parsed.slides.length} شريحة بوربوينت جاهزة للتنزيل!`);
          } else {
            setHasSavedDraft(true);
          }
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (slides.length === 0) return;
    try {
      localStorage.setItem(
        "ostaz_pdf_pptx_draft_v3",
        JSON.stringify({
          deckTitle,
          deckSummary,
          subject,
          grade,
          brandName,
          themeId,
          fontId,
          slides,
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [slides, deckTitle, deckSummary, subject, grade, brandName, themeId, fontId]);

  useEffect(() => {
    if (!presenterOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPresenterOpen(false);
      if (e.key === "ArrowLeft") {
        setSelectedIdx((i) => Math.min(slides.length - 1, i + 1));
      }
      if (e.key === "ArrowRight") {
        setSelectedIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [presenterOpen, slides.length]);

  function restoreSavedDraft() {
    try {
      const raw = localStorage.getItem("ostaz_pdf_pptx_draft_v3");
      if (!raw) return;
      const d = JSON.parse(raw) as {
        deckTitle?: string;
        deckSummary?: string;
        subject?: string;
        grade?: string;
        brandName?: string;
        themeId?: string;
        fontId?: string;
        slides?: DeckSlide[];
      };
      if (Array.isArray(d.slides) && d.slides.length > 0) {
        setDeckTitle(d.deckTitle || "");
        setDeckSummary(d.deckSummary || "");
        if (d.subject) setSubject(d.subject);
        if (d.grade) setGrade(d.grade);
        if (d.brandName) setBrandName(d.brandName);
        if (d.themeId) setThemeId(d.themeId);
        if (d.fontId) setFontId(d.fontId);
        setSlides(d.slides);
        setSelectedIdx(0);
        setHasSavedDraft(false);
        setOkMsg("تم استعادة آخر مسودة عرض محفوظة تلقائياً!");
      }
    } catch {
      setErrMsg("تعذر استعادة المسودة المحفوظة.");
    }
  }

  function clearSavedDraft() {
    try {
      localStorage.removeItem("ostaz_pdf_pptx_draft_v3");
    } catch {
      // ignore
    }
    setHasSavedDraft(false);
  }

  function processPdfFile(f: File | undefined | null) {
    if (!f) return;
    setErrMsg(null);
    setOkMsg(null);
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setErrMsg("من فضلك اختر ملف PDF فقط.");
      return;
    }
    if (f.size > 500 * 1024 * 1024) {
      setErrMsg("حجم الملف يتجاوز الحد الأقصى (500MB).");
      return;
    }
    setPdfFile(f);
    setUploadProgress(0);
    setUploadPhase("");
    // Fast inline base64 only for small files <= 2.5MB; larger files (up to 500MB) stream in 2MB chunks with zero RAM spike
    if (f.size <= 2.5 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        setPdfBase64(String(reader.result || ""));
      };
      reader.readAsDataURL(f);
    } else {
      setPdfBase64("");
    }
  }

  async function fetchPptxApi(
    payload: Record<string, unknown>,
    stageLabel: string
  ): Promise<Record<string, unknown>> {
    const maxAttempts = 3;
    let lastError = "تعذر الاتصال بمحرك البوربوينت.";
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await fetch("/api/ai/pdf-to-pptx", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const rawText = await res.text();
        let data: Record<string, unknown> = {};
        try {
          data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
        } catch {
          lastError = "انتهى وقت استجابة السيرفر لحظياً — جاري إعادة المحاولة...";
          if (attempt < maxAttempts) {
            setUploadPhase(`${stageLabel} — ضغط لحظي على السيرفر، محاولة (${attempt + 1}/${maxAttempts})...`);
            await new Promise((r) => setTimeout(r, attempt * 2400));
            continue;
          }
          throw new Error("السيرفر استغرق وقتاً أطول من المعتاد — جرّب تحديد عدد صفحات أقل (مثلاً 5-12) وأعد المحاولة.");
        }
        if (!res.ok) {
          const msg = String(data?.error || `خطأ (${res.status})`);
          const isRetryable =
            res.status === 503 ||
            res.status === 504 ||
            res.status === 429 ||
            Boolean(data?.retryable) ||
            /high demand|overloaded|ضغط لحظي|timeout/i.test(msg);
          if (isRetryable && attempt < maxAttempts) {
            setUploadPhase(`${stageLabel} — ضغط لحظي على محرك AI، إعادة المحاولة (${attempt + 1}/${maxAttempts})...`);
            await new Promise((r) => setTimeout(r, attempt * 2400));
            continue;
          }
          throw new Error(msg);
        }
        return data;
      } catch (e: unknown) {
        lastError = e instanceof Error ? e.message : lastError;
        if (attempt < maxAttempts && /Failed to fetch|NetworkError|ضغط|انتهى وقت/i.test(lastError)) {
          setUploadPhase(`${stageLabel} — جاري إعادة المحاولة (${attempt + 1}/${maxAttempts})...`);
          await new Promise((r) => setTimeout(r, attempt * 2200));
          continue;
        }
        throw e instanceof Error ? e : new Error(lastError);
      }
    }
    throw new Error(lastError);
  }

  async function handleGenerate() {
    if (!pdfFile) {
      setErrMsg("ارفع ملف PDF أولاً.");
      return;
    }
    setGenerating(true);
    setErrMsg(null);
    setOkMsg(null);
    setUploadProgress(0);
    setUploadPhase("");
    try {
      const mapRawSlide = (s: Record<string, unknown>, idx: number): DeckSlide => ({
        ...(s as unknown as DeckSlide),
        id: String(s?.id || `pdf-slide-${Date.now()}-${idx}`),
        order_index: idx,
        layout: String(s?.layout || (idx === 0 ? "cover" : "bullets")),
        duration: Number(s?.duration) || (idx === 0 ? 5 : 7),
        title: String(s?.title || `شريحة ${idx + 1}`),
        subtitle: String(s?.subtitle || ""),
        speaker_notes: String(s?.speaker_notes || ""),
        icon: s?.icon ? String(s.icon) : "bulb",
        content:
          s?.content && typeof s.content === "object"
            ? (s.content as Record<string, unknown>)
            : {},
      });

      const inlineB64 = pdfBase64;
      const useLocalPdfJs = pdfFile.size > 2.5 * 1024 * 1024 || !inlineB64;

      if (useLocalPdfJs) {
        setUploadPhase("جاري فتح الكتاب محلياً على جهازك (بدون استهلاك باقة)...");
        setUploadProgress(4);
        const pdfjsLib = await loadPdfJsFromCdn();
        const blobUrl = URL.createObjectURL(pdfFile);
        const allSlides: DeckSlide[] = [];
        let finalTitle = pdfFile.name.replace(/\.pdf$/i, "");
        let finalSummary = "";
        let failedBatches = 0;

        try {
          const pdfDoc = await pdfjsLib.getDocument(blobUrl).promise;
          const targetPages = resolveTargetPages(pageRange, pdfDoc.numPages);
          const batchSize = targetPages.length > 6 ? 6 : targetPages.length;
          const batches: number[][] = [];
          for (let i = 0; i < targetPages.length; i += batchSize) {
            batches.push(targetPages.slice(i, i + batchSize));
          }
          const totalBatches = batches.length;

          for (let b = 0; b < totalBatches; b++) {
            const batchPages = batches[b];
            const textChunks: string[] = [];
            const batchImages: string[] = [];
            let batchImageBytes = 0;
            const MAX_BATCH_IMAGE_BYTES = 1_150_000;

            for (let j = 0; j < batchPages.length; j++) {
              const pNum = batchPages[j];
              const overallStep = b * batchSize + j + 1;
              const pct = Math.min(92, 6 + Math.round((overallStep / targetPages.length) * 80));
              setUploadProgress(pct);
              setUploadPhase(
                `جاري قراءة دفعة ${b + 1} من ${totalBatches} — صفحة ${pNum} (إجمالي الكتاب ${pdfDoc.numPages} صفحة)...`
              );

              const page = await pdfDoc.getPage(pNum);
              const tc = await page.getTextContent().catch(() => ({ items: [] }));
              const pageStr = tc.items
                .map((it) => it.str || "")
                .join(" ")
                .replace(/\s+/g, " ")
                .trim();

              if (pageStr.length >= 90) {
                textChunks.push(`[صفحة ${pNum}] ${pageStr}`);
              } else if (batchImageBytes < MAX_BATCH_IMAGE_BYTES && batchImages.length < 6) {
                const baseVp = page.getViewport({ scale: 1 });
                const scale = Math.min(1.2, 840 / Math.max(1, baseVp.width));
                const vp = page.getViewport({ scale });
                const offCanvas = document.createElement("canvas");
                offCanvas.width = Math.round(vp.width);
                offCanvas.height = Math.round(vp.height);
                const offCtx = offCanvas.getContext("2d");
                if (offCtx) {
                  offCtx.fillStyle = "#ffffff";
                  offCtx.fillRect(0, 0, offCanvas.width, offCanvas.height);
                  await page.render({ canvasContext: offCtx, viewport: vp }).promise;
                  const jpegUrl = offCanvas.toDataURL("image/jpeg", 0.66);
                  if (batchImageBytes + jpegUrl.length <= MAX_BATCH_IMAGE_BYTES) {
                    batchImages.push(jpegUrl);
                    batchImageBytes += jpegUrl.length;
                  }
                }
              }
            }

            const batchText = textChunks.join("\n\n");
            if (!batchText && batchImages.length === 0) {
              continue;
            }

            setUploadPhase(
              `جاري توليد شرائح الدفعة ${b + 1} من ${totalBatches} بالذكاء الاصطناعي (${allSlides.length} شريحة جاهزة)...`
            );

            try {
              const data = await fetchPptxApi(
                {
                  action: "generate",
                  extractedText: batchText || undefined,
                  pageImages: batchImages.length > 0 ? batchImages : undefined,
                  fileName: pdfFile.name,
                  slideCount,
                  dialect,
                  subject,
                  grade,
                  focusNotes,
                  pageRange: `${batchPages[0]}-${batchPages[batchPages.length - 1]}`,
                  deckMode,
                  density,
                  batchIndex: b,
                  totalBatches,
                  batchPageCount: batchPages.length,
                },
                `الدفعة ${b + 1} من ${totalBatches}`
              );
              const rawSlides = Array.isArray(data.slides) ? data.slides : [];
              if (b === 0) {
                if (data.deckTitle) finalTitle = String(data.deckTitle);
                if (data.summary) finalSummary = String(data.summary);
              }
              for (const raw of rawSlides) {
                const sObj = (raw || {}) as Record<string, unknown>;
                const lay = String(sObj.layout || "bullets");
                if (b > 0 && lay === "cover") continue;
                if (b < totalBatches - 1 && lay === "endscreen") continue;
                allSlides.push(mapRawSlide(sObj, allSlides.length));
              }
              setDeckTitle(finalTitle);
              setDeckSummary(finalSummary);
              setSlides([...allSlides]);
              if (b === 0) setSelectedIdx(0);
            } catch (batchErr) {
              failedBatches += 1;
              if (allSlides.length === 0 && b === totalBatches - 1) {
                throw batchErr;
              }
            }
          }

          await pdfDoc.destroy();
        } finally {
          URL.revokeObjectURL(blobUrl);
        }

        if (allSlides.length === 0) {
          throw new Error("تعذر قراءة أو توليد شرائح من هذا الملف. تأكد إنه غير محمي بكلمة مرور.");
        }
        setUploadProgress(100);
        setSelectedIdx(0);
        setOkMsg(
          `تم بناء ${allSlides.length} شريحة بنجاح! جاري توليد رسومات توضيحية مخصصة للشرح لكل شريحة...`
        );
        void run3DSceneLoop(allSlides);
      } else {
        setUploadPhase("جاري تحليل الملف وبناء الشرائح بالذكاء الاصطناعي...");
        const data = await fetchPptxApi(
          {
            action: "generate",
            pdfBase64: inlineB64,
            fileName: pdfFile.name,
            slideCount,
            dialect,
            subject,
            grade,
            focusNotes,
            pageRange,
            deckMode,
            density,
          },
          "تحليل الملف وبناء الشرائح"
        );
        const rawSlides = Array.isArray(data.slides) ? data.slides : [];
        if (rawSlides.length === 0) throw new Error("لم يتم توليد شرائح من الملف.");
        setDeckTitle(String(data.deckTitle || pdfFile.name.replace(/\.pdf$/i, "")));
        setDeckSummary(String(data.summary || ""));
        const builtSmall = rawSlides.map((s: Record<string, unknown>, idx: number) =>
          mapRawSlide(s, idx)
        );
        setSlides(builtSmall);
        setSelectedIdx(0);
        setOkMsg(
          `تم بناء ${builtSmall.length} شريحة بنجاح! جاري توليد رسومات توضيحية مخصصة للشرح لكل شريحة...`
        );
        void run3DSceneLoop(builtSmall);
      }
    } catch (err: unknown) {
      setErrMsg(
        err instanceof Error ? err.message : "حدث خطأ أثناء تحليل الـ PDF."
      );
    } finally {
      setGenerating(false);
      setUploadPhase("");
      setUploadProgress(0);
    }
  }

  function handleSendToVoiceWhiteboard() {
    if (slides.length === 0) return;
    try {
      const payload = {
        deckTitle: deckTitle || "شرح الدرس",
        subject,
        brandName,
        slides: slides.map((s) => ({
          title: s.title,
          notes:
            s.speaker_notes ||
            (Array.isArray((s.content as Record<string, unknown>)?.bullets)
              ? ((s.content as Record<string, unknown>).bullets as string[]).join("\n• ")
              : s.subtitle || s.title),
        })),
      };
      localStorage.setItem("ostaz_pptx_to_whiteboard_teleprompter", JSON.stringify(payload));
      router.push("/voice-whiteboard?from=pptx");
    } catch {
      setErrMsg("تعذر نقل العرض إلى استوديو الوايت بورد.");
    }
  }

  async function handleExportYouTubeThumbnail() {
    if (slides.length === 0) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // High-CTR YouTube Thumbnail Gradient Backdrop
      const grad = ctx.createLinearGradient(0, 0, 1280, 720);
      grad.addColorStop(0, "#090F1F");
      grad.addColorStop(0.55, "#1E293B");
      grad.addColorStop(1, "#0F172A");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);

      // Glowing radial burst behind title
      const glow = ctx.createRadialGradient(940, 340, 40, 940, 340, 520);
      glow.addColorStop(0, "rgba(245, 158, 11, 0.34)");
      glow.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1280, 720);

      // Draw cover illustration on left if present
      const coverUrl = String((slides[0]?.content as Record<string, unknown>)?.sceneBgUrl || "");
      if (coverUrl.startsWith("data:image")) {
        const img = await new Promise<HTMLImageElement | null>((res) => {
          const im = new Image();
          im.onload = () => res(im);
          im.onerror = () => res(null);
          im.src = coverUrl;
        });
        if (img) {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(44, 68, 460, 584, 34);
          ctx.clip();
          const sc = Math.max(460 / img.width, 584 / img.height);
          const dw = img.width * sc;
          const dh = img.height * sc;
          ctx.drawImage(img, 44 + (460 - dw) / 2, 68 + (584 - dh) / 2, dw, dh);
          ctx.restore();
          ctx.strokeStyle = "#F59E0B";
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.roundRect(44, 68, 460, 584, 34);
          ctx.stroke();
        }
      }

      // Right Side Bold Arabic Typography (High CTR)
      ctx.direction = "rtl";
      ctx.textAlign = "right";
      ctx.textBaseline = "top";

      // Top Pill Badge
      const badgeTxt = `${subject || "شرح مبسط"} • ${grade || "الترم الثاني"}`;
      ctx.font = "900 28px Cairo, sans-serif";
      const bw = Math.min(640, ctx.measureText(badgeTxt).width + 56);
      ctx.fillStyle = "#F59E0B";
      ctx.beginPath();
      ctx.roundRect(1224 - bw, 76, bw, 58, 29);
      ctx.fill();
      ctx.fillStyle = "#0F172A";
      ctx.fillText(badgeTxt, 1224 - 28, 86);

      // Giant Title (wrapped up to 3 lines)
      const mainTitle = (deckTitle || slides[0]?.title || "أقوى شرح في مصر").trim();
      ctx.font = "900 72px Cairo, sans-serif";
      const words = mainTitle.split(/\s+/);
      const lines: string[] = [];
      let cur = "";
      for (const w of words) {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width <= 660) cur = test;
        else {
          if (cur) lines.push(cur);
          cur = w;
          if (lines.length >= 3) break;
        }
      }
      if (cur && lines.length < 3) lines.push(cur);

      lines.forEach((ln, idx) => {
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.75)";
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 6;
        ctx.fillStyle = idx === 0 ? "#FFFFFF" : "#FDE047";
        ctx.fillText(ln, 1224, 178 + idx * 96, 670);
        ctx.restore();
      });

      // Bottom Teacher Authority Ribbon
      ctx.fillStyle = "rgba(16, 185, 129, 0.22)";
      ctx.strokeStyle = "#10B981";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(560, 560, 664, 86, 22);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 34px Cairo, sans-serif";
      ctx.fillText(`★ ${brandName || "أ/ عبدالرحمن أحمد"}`, 1196, 582, 610);

      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `thumbnail-${(deckTitle || "youtube").replace(/[\\/:*?"<>|]/g, "").slice(0, 30)}.png`;
      a.click();
      setOkMsg("✅ تم تنزيل الصورة المصغرة لليوتيوب (1280×720 HD) بنجاح!");
    } catch {
      setErrMsg("تعذر إنشاء الصورة المصغرة.");
    }
  }

  function handleUploadSlideImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !currentSlide) return;
    if (!file.type.startsWith("image/")) {
      setErrMsg("اختر ملف صورة صالح (JPG / PNG / WebP).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      if (!dataUrl.startsWith("data:image")) return;
      setSlides((prev) =>
        prev.map((s, idx) =>
          idx === selectedIdx
            ? { ...s, content: { ...(s.content || {}), sceneBgUrl: dataUrl } }
            : s
        )
      );
      setOkMsg("تم إدراج الصورة/الخريطة داخل إطار الشرح بنجاح!");
    };
    reader.readAsDataURL(file);
  }

  function handleClearSlideImage() {
    if (!currentSlide) return;
    setSlides((prev) =>
      prev.map((s, idx) => {
        if (idx !== selectedIdx) return s;
        const nextContent = { ...(s.content || {}) };
        delete nextContent.sceneBgUrl;
        return { ...s, content: nextContent };
      })
    );
  }

  async function handleAiRewrite(
    instruction: "shorten" | "expand" | "compare" | "mindmap" | "table" | "quiz"
  ) {
    if (!currentSlide) return;
    setRewriting(instruction);
    setErrMsg(null);
    setOkMsg(null);
    try {
      const data = await fetchPptxApi(
        {
          action: "rewrite",
          slide: currentSlide,
          instruction,
          dialect,
          subject,
        },
        "تعديل الشريحة بالذكاء الاصطناعي"
      );
      if (data?.slide) {
        setSlides((prev) =>
          prev.map((s, i) => (i === selectedIdx ? { ...(data.slide as DeckSlide), id: s.id, order_index: s.order_index } : s))
        );
        setOkMsg("تم تطوير الشريحة الحالية بالذكاء الاصطناعي!");
      }
    } catch (err: unknown) {
      setErrMsg(
        err instanceof Error ? err.message : "تعذر تنفيذ أمر الذكاء الاصطناعي."
      );
    } finally {
      setRewriting(null);
    }
  }

  async function generateSceneForSlide(sl: DeckSlide): Promise<string> {
    const sc = (sl.content || {}) as Record<string, unknown>;
    const promptText = String(sc.imagePrompt || `${sl.title} ${sl.subtitle || ""}`);
    const rawBullets = Array.isArray(sc.bullets)
      ? sc.bullets
      : Array.isArray(sc.items)
        ? sc.items
        : Array.isArray(sc.points)
          ? sc.points
          : Array.isArray(sc.steps)
            ? sc.steps
            : [];
    const bullets = rawBullets
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (item && typeof item === "object") {
          const o = item as Record<string, unknown>;
          return String(o.text || o.desc || o.title || o.label || "").trim();
        }
        return "";
      })
      .filter(Boolean)
      .slice(0, 5);

    const res = await fetch("/api/ai/slide-scene", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imagePrompt: promptText,
        title: sl.title,
        subtitle: sl.subtitle || "",
        subject,
        layout: sl.layout || "bullets",
        bullets,
        speakerNotes: sl.speaker_notes || "",
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.dataUrl) {
      return String(data.dataUrl);
    }
    if (data?.code === "NO_IMAGE_QUOTA" || res.status === 402) {
      throw new Error("NO_IMAGE_QUOTA:" + String(data?.error || "يلزم مفتاح صور مجاني HF_TOKEN."));
    }
    throw new Error(String(data?.error || "تعذر توليد مشهد 3D"));
  }

  async function run3DSceneLoop(targetSlides: DeckSlide[]) {
    if (targetSlides.length === 0 || generatingScenes) return;
    stopScenesRef.current = false;
    setGeneratingScenes(true);
    setErrMsg(null);
    const total = targetSlides.length;
    let okCount = targetSlides.filter(
      (s) =>
        typeof (s.content as Record<string, unknown>)?.sceneBgUrl === "string" &&
        String((s.content as Record<string, unknown>)?.sceneBgUrl).startsWith("data:image/")
    ).length;

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    setSceneProgress(`جاري رسم مشهد 3D للشريحة 1 من ${total}...`);

    for (let i = 0; i < total; i++) {
      if (stopScenesRef.current) break;
      const existing = String(
        (targetSlides[i].content as Record<string, unknown>)?.sceneBgUrl || ""
      );
      if (existing.startsWith("data:image/")) {
        continue;
      }
      setSceneProgress(
        `🎨 رسم مشهد 3D Pixar للشريحة ${i + 1} من ${total} (جاهز ${okCount})...`
      );
      let url = "";
      let quotaStopped = false;
      for (let attempt = 0; attempt < 2; attempt++) {
        if (stopScenesRef.current) break;
        try {
          url = await generateSceneForSlide(targetSlides[i]);
          if (url) break;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : "";
          if (msg.startsWith("NO_IMAGE_QUOTA:")) {
            setErrMsg(msg.replace("NO_IMAGE_QUOTA:", ""));
            stopScenesRef.current = true;
            quotaStopped = true;
            break;
          }
          if (attempt === 0) await sleep(1500);
        }
      }
      if (quotaStopped) break;
      if (url) {
        okCount += 1;
        setSlides((prev) =>
          prev.map((item, k) =>
            k === i
              ? {
                  ...item,
                  content: { ...(item.content || {}), sceneBgUrl: url },
                }
              : item
          )
        );
      }
      if (i < total - 1 && !stopScenesRef.current) {
        await sleep(1200);
      }
    }

    setGeneratingScenes(false);
    setSceneProgress("");
    if (okCount === total) {
      setOkMsg(`✅ تم رسم كل الـ ${okCount} مشهد 3D Pixar فائق الدقة! اضغط "تنزيل PowerPoint" الآن.`);
    } else if (okCount > 0) {
      setOkMsg(
        `✅ تم رسم ${okCount} من ${total} مشهد 3D Pixar! باقي الشرائح ستأخذ خلفية قصصية مرسومة تلقائياً أو اضغط الزر لإكمالها.`
      );
    } else {
      setOkMsg("تم تجهيز الشرائح بتصميم قصصي مرسوم — يمكنك الضغط على رسم مشاهد 3D في أي وقت.");
    }
  }

  async function handleGenerateAll3DScenes() {
    await run3DSceneLoop(slides);
  }

  async function handleGenerateSingle3DScene(idx: number) {
    if (!slides[idx] || generatingOneScene) return;
    setGeneratingOneScene(true);
    setErrMsg("");
    try {
      const url = await generateSceneForSlide(slides[idx]);
      setSlides((prev) =>
        prev.map((item, k) =>
          k === idx
            ? {
                ...item,
                content: { ...(item.content || {}), sceneBgUrl: url },
              }
            : item
        )
      );
      setOkMsg(`تم رسم مشهد 3D Pixar للشريحة #${idx + 1} بنجاح!`);
    } catch (e: unknown) {
      setErrMsg(e instanceof Error ? e.message : "تعذر رسم مشهد 3D لهذه الشريحة.");
    } finally {
      setGeneratingOneScene(false);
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
        renderMode: pptxRenderMode,
        themeId: activeTheme.id,
      });
      setOkMsg("تم تنزيل ملف الباوربوينت (.pptx) مع ملاحظات المذيع!");
    } catch (err: unknown) {
      setErrMsg(
        err instanceof Error ? err.message : "تعذر تصدير ملف الباوربوينت."
      );
    } finally {
      setExportingPptx(false);
    }
  }

  async function handleDownloadCarousel() {
    if (slides.length === 0) return;
    setExportingCarousel(true);
    setErrMsg(null);
    setOkMsg(null);
    try {
      for (let i = 0; i < slides.length; i++) {
        const dataUrl = await renderCarouselSlidePNG({
          slide: slides[i],
          index: i,
          total: slides.length,
          subject: subject || deckTitle,
          surface: activeTheme.surface,
          brandName,
          fontId,
          paletteId: activeTheme.paletteId,
        });
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `slide-${String(i + 1).padStart(2, "0")}.png`;
        a.click();
        await new Promise((r) => setTimeout(r, 180));
      }
      setOkMsg(`تم تنزيل ${slides.length} صورة كاروسيل عالية الجودة (1080×1080)!`);
    } catch (err: unknown) {
      setErrMsg(
        err instanceof Error ? err.message : "تعذر تصدير صور الكاروسيل."
      );
    } finally {
      setExportingCarousel(false);
    }
  }

  async function handleOpenInStudio() {
    if (slides.length === 0 || !userId) return;
    setSavingStudio(true);
    setErrMsg(null);

    const compressSceneForStudio = (dataUrl: string): Promise<string> =>
      new Promise((resolve) => {
        if (!dataUrl || !dataUrl.startsWith("data:image/")) {
          resolve(dataUrl);
          return;
        }
        const img = new window.Image();
        img.onload = () => {
          try {
            const targetW = 960;
            const targetH = 540;
            const c = document.createElement("canvas");
            c.width = targetW;
            c.height = targetH;
            const cx = c.getContext("2d");
            if (!cx) {
              resolve(dataUrl);
              return;
            }
            const ir = img.width / Math.max(1, img.height);
            const tr = targetW / targetH;
            let dw = targetW;
            let dh = targetH;
            let dx = 0;
            let dy = 0;
            if (ir > tr) {
              dw = targetH * ir;
              dx = (targetW - dw) / 2;
            } else {
              dh = targetW / ir;
              dy = (targetH - dh) / 2;
            }
            cx.drawImage(img, dx, dy, dw, dh);
            resolve(c.toDataURL("image/jpeg", 0.72));
          } catch {
            resolve(dataUrl);
          }
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
      });

    try {
      const { data: created, error } = await supabase
        .from("lessons")
        .insert({
          user_id: userId,
          title: deckTitle || "عرض من PDF",
          subject: subject || "عام",
          grade: grade || "",
          surface: activeTheme.surface,
        })
        .select()
        .single();
      if (error || !created) throw new Error(error?.message || "تعذر إنشاء الدرس");

      const compressedScenes: (string | null)[] = [];
      for (let idx = 0; idx < slides.length; idx++) {
        const raw =
          slides[idx].content && typeof slides[idx].content === "object"
            ? (slides[idx].content as Record<string, unknown>).sceneBgUrl
            : null;
        if (typeof raw === "string" && raw.startsWith("data:image/")) {
          compressedScenes.push(await compressSceneForStudio(raw));
        } else {
          compressedScenes.push(null);
        }
      }
      const availableScenes = compressedScenes.filter((u): u is string => Boolean(u));

      const rows = [];
      for (let idx = 0; idx < slides.length; idx++) {
        const s = slides[idx];
        const baseContent =
          s.content && typeof s.content === "object"
            ? { ...(s.content as Record<string, unknown>) }
            : {};
        const ownScene = compressedScenes[idx];
        if (ownScene) {
          baseContent.sceneBgUrl = ownScene;
        } else if (availableScenes.length > 0) {
          // Guarantee 100% of video slides have a crisp 3D image (zero blank slides)
          baseContent.sceneBgUrl = availableScenes[idx % availableScenes.length];
        }
        if (idx === 0) {
          baseContent.deckStyle = {
            fontId,
            paletteId: activeTheme.paletteId,
            showSubtitles: true,
            enableBumpers: true,
            highlightSweep: true,
            kenBurns: true,
            showProgressBar: true,
            sfxEnabled: true,
          };
        }
        rows.push({
          lesson_id: created.id,
          order_index: idx,
          layout: s.layout || (idx === 0 ? "cover" : "bullets"),
          duration: Number(s.duration) || 6,
          title: s.title || `شريحة ${idx + 1}`,
          subtitle: s.subtitle || "",
          icon: s.icon || "bulb",
          speaker_notes: s.speaker_notes || "",
          content: baseContent,
        });
      }

      const BATCH = 8;
      for (let i = 0; i < rows.length; i += BATCH) {
        const chunk = rows.slice(i, i + BATCH);
        const { error: slideErr } = await supabase.from("slides").insert(chunk);
        if (slideErr) throw new Error(slideErr.message);
      }

      router.push(`/studio/${created.id}`);
    } catch (err: unknown) {
      setErrMsg(
        err instanceof Error ? err.message : "تعذر حفظ العرض في الاستوديو."
      );
      setSavingStudio(false);
    }
  }

  function handlePrintHandout() {
    if (slides.length === 0) return;
    const esc = (s: string) =>
      s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const cardsHtml = slides
      .map((sl, idx) => {
        const sc = (sl.content && typeof sl.content === "object" ? sl.content : {}) as Record<string, unknown>;
        let body = "";
        if (Array.isArray(sc.bullets)) {
          body += "<ul>" + (sc.bullets as string[]).map((b) => `<li>${esc(String(b))}</li>`).join("") + "</ul>";
        }
        if (sc.rule) {
          body += `<div class="rule"><strong>القاعدة:</strong> ${esc(String(sc.rule))}${sc.example ? `<br/><small>مثال: ${esc(String(sc.example))}</small>` : ""}</div>`;
        }
        if (Array.isArray(sc.tableRows)) {
          body += "<table>" + (sc.tableRows as string[][]).map((r, ri) => "<tr>" + r.map((cell) => (ri === 0 ? `<th>${esc(String(cell))}</th>` : `<td>${esc(String(cell))}</td>`)).join("") + "</tr>").join("") + "</table>";
        }
        if (sc.quizQ) {
          const opts = Array.isArray(sc.quizOpts) ? (sc.quizOpts as string[]).map((o, oi) => `<li>${oi + 1}. ${esc(String(o))}</li>`).join("") : "";
          body += `<p><strong>سؤال:</strong> ${esc(String(sc.quizQ))}</p><ul>${opts}</ul>`;
        }
        const notes = sl.speaker_notes?.trim() ? `<div class="notes"><strong>شرح المدرس:</strong> ${esc(sl.speaker_notes.trim())}</div>` : "";
        return `<section class="card"><div class="meta">شريحة ${idx + 1} • ${esc(LAYOUT_NAMES[sl.layout] || sl.layout)}</div><h2>${esc(sl.title)}</h2>${sl.subtitle ? `<p class="sub">${esc(sl.subtitle)}</p>` : ""}${body}${notes}</section>`;
      })
      .join("");

    const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"/><title>${esc(deckTitle || "ملزمة العرض")}</title><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&display=swap" rel="stylesheet"/><style>body{font-family:'Cairo',sans-serif;background:#fff;color:#0f172a;margin:24px;line-height:1.7}header{border-bottom:3px solid #f59e0b;padding-bottom:12px;margin-bottom:18px}h1{margin:0;font-size:24px}h2{margin:6px 0;font-size:17px;color:#0f172a}.meta{font-size:11px;color:#d97706;font-weight:700}.sub{margin:0 0 8px;color:#475569;font-size:13px}.card{border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;margin-bottom:14px;page-break-inside:avoid}.rule{background:#fffbeb;border-right:4px solid #f59e0b;padding:8px 12px;border-radius:8px;margin:8px 0}.notes{background:#f8fafc;border-radius:8px;padding:8px 10px;margin-top:8px;font-size:12px;color:#334155}table{width:100%;border-collapse:collapse;margin:8px 0;font-size:12px}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:right}th{background:#f1f5f9}footer{text-align:center;font-size:11px;color:#64748b;margin-top:20px}@media print{body{margin:10mm}}</style></head><body><header><h1>${esc(deckTitle || "ملزمة العرض")}</h1><div>${esc(subject)}${grade ? ` • ${esc(grade)}` : ""} — ${esc(brandName)}</div></header>${cardsHtml}<footer>${esc(brandName)} • تم الإنشاء بواسطة أستاذ موشن PRO</footer><script>window.onload=function(){window.print();}</script></body></html>`;
    const w = window.open("", "_blank");
    if (w) {
      w.document.open();
      w.document.write(html);
      w.document.close();
    } else {
      setErrMsg("اسمح للمتصفح بفتح النوافذ المنبثقة لطباعة الملزمة.");
    }
  }

  function handleShuffleStyle() {
    const nextThemeIdx = (DECK_THEMES.findIndex((t) => t.id === themeId) + 1) % DECK_THEMES.length;
    const nextFontIdx = (STUDIO_FONTS.findIndex((f) => f.id === fontId) + 1) % STUDIO_FONTS.length;
    setThemeId(DECK_THEMES[nextThemeIdx].id);
    setFontId(STUDIO_FONTS[nextFontIdx].id);
    setOkMsg(`تم تطبيق ثيم «${DECK_THEMES[nextThemeIdx].label}» بخط «${STUDIO_FONTS[nextFontIdx].label}»!`);
  }

  function handleDownloadScriptMd() {
    if (slides.length === 0) return;
    const lines: string[] = [
      `# ${deckTitle || "عرض باوربوينت"}`,
      "",
      deckSummary ? `> ${deckSummary}` : "",
      `- **المادة:** ${subject || "عام"}${grade ? ` • **الصف:** ${grade}` : ""}`,
      `- **عدد الشرائح:** ${slides.length}`,
      `- **الهوية:** ${brandName}`,
      "",
    ];
    slides.forEach((sl, idx) => {
      const sc = (sl.content && typeof sl.content === "object" ? sl.content : {}) as Record<string, unknown>;
      lines.push(`## شريحة ${idx + 1}: ${sl.title} (${LAYOUT_NAMES[sl.layout] || sl.layout})`);
      if (sl.subtitle) lines.push(`*${sl.subtitle}*`);
      if (Array.isArray(sc.bullets)) {
        (sc.bullets as string[]).forEach((b) => lines.push(`- ${b}`));
      }
      if (sc.rule) lines.push(`**القاعدة:** ${String(sc.rule)}`);
      if (sc.example) lines.push(`**مثال:** ${String(sc.example)}`);
      if (sc.quizQ) lines.push(`**سؤال:** ${String(sc.quizQ)}`);
      if (sl.speaker_notes?.trim()) {
        lines.push("", `**ملاحظات المذيع:** ${sl.speaker_notes.trim()}`);
      }
      lines.push("");
    });
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(deckTitle || "presentation").replace(/[^\w\u0600-\u06FF-]+/g, "_")}_script.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setOkMsg("تم تنزيل ملخص العرض وسكريبت المدرس (.md) بنجاح!");
  }

  function updateSelected(patch: Partial<DeckSlide>) {
    setSlides((prev) =>
      prev.map((s, i) => (i === selectedIdx ? { ...s, ...patch } : s))
    );
  }

  function updateSelectedContent(patch: Record<string, unknown>) {
    setSlides((prev) =>
      prev.map((s, i) =>
        i === selectedIdx
          ? {
              ...s,
              content: {
                ...(s.content && typeof s.content === "object"
                  ? (s.content as Record<string, unknown>)
                  : {}),
                ...patch,
              },
            }
          : s
      )
    );
  }

  function moveSlide(dir: -1 | 1) {
    const target = selectedIdx + dir;
    if (target < 0 || target >= slides.length) return;
    setSlides((prev) => {
      const next = [...prev];
      const temp = next[selectedIdx];
      next[selectedIdx] = next[target];
      next[target] = temp;
      return next;
    });
    setSelectedIdx(target);
  }

  function duplicateSlide() {
    if (!currentSlide) return;
    const copy: DeckSlide = { ...(JSON.parse(JSON.stringify(currentSlide)) as DeckSlide), id: `pdf-copy-${Date.now()}` };
    setSlides((prev) => {
      const next = [...prev];
      next.splice(selectedIdx + 1, 0, copy);
      return next;
    });
    setSelectedIdx(selectedIdx + 1);
  }

  function deleteSlide() {
    if (slides.length <= 1) return;
    setSlides((prev) => prev.filter((_, i) => i !== selectedIdx));
    setSelectedIdx((prev) => Math.max(0, prev - 1));
  }

  function addBlankSlide() {
    const blank: DeckSlide = {
      id: `pdf-blank-${Date.now()}`,
      order_index: selectedIdx + 1,
      layout: "bullets",
      duration: 6,
      title: "عنوان الشريحة الجديدة",
      subtitle: "فكرة فرعية مختصرة",
      icon: "bulb",
      speaker_notes: "",
      content: { bullets: ["النقطة الأولى", "النقطة الثانية", "النقطة الثالثة"] },
    };
    setSlides((prev) => {
      const next = [...prev];
      next.splice(selectedIdx + 1, 0, blank);
      return next;
    });
    setSelectedIdx(selectedIdx + 1);
  }

  const c =
    currentSlide?.content && typeof currentSlide.content === "object"
      ? (currentSlide.content as Record<string, unknown>)
      : {};

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 pb-16">
      <header className="sticky top-0 z-30 bg-[#0b1120] border-b border-[#1e2d4a] px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="p-2 rounded-xl bg-[#16233d] border border-[#2a3f66] text-slate-200 hover:bg-[#1e2d4a]"
              title="العودة للوحة التحكم"
            >
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-slate-950 shrink-0">
              <Presentation className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-black text-white flex items-center gap-1.5">
                PDF → PowerPoint PRO
                <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-300 text-[10px] font-black">
                  v14.0
                </span>
              </h1>
              <p className="text-[11px] text-slate-400">
                تحويل ذكي للملازم والكتب الممسوحة ضوئياً لعرض فاخر + تعديل AI + كاروسيل + فيديو
              </p>
            </div>
          </div>
          {slides.length > 0 && (
            <button
              onClick={handleDownloadPptx}
              disabled={exportingPptx}
              className="px-3 py-2 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 text-slate-950 font-black text-xs flex items-center gap-1.5 shrink-0 disabled:opacity-60"
            >
              {exportingPptx ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">تنزيل PPTX</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-5 flex flex-col gap-5">
        {errMsg && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-xs sm:text-sm font-bold text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{errMsg}</span>
          </div>
        )}
        {hasSavedDraft && slides.length === 0 && (
          <div className="rounded-2xl bg-sky-500/15 border border-sky-400/40 px-4 py-3 text-xs font-bold text-sky-200 flex items-center justify-between gap-2 flex-wrap">
            <span className="flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4 text-sky-300" />
              عندك مسودة عرض محفوظة تلقائياً من آخر جلسة.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={restoreSavedDraft}
                className="px-3 py-1.5 rounded-xl bg-sky-400 text-slate-950 font-black"
              >
                استعادة المسودة
              </button>
              <button
                type="button"
                onClick={clearSavedDraft}
                className="px-2.5 py-1.5 rounded-xl bg-[#0b1120] border border-[#2a3f66] text-slate-300"
              >
                تجاهل
              </button>
            </div>
          </div>
        )}
        {okMsg && (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            <span>{okMsg}</span>
          </div>
        )}

        {/* Step 1: Upload PDF & Pro Configuration */}
        <section className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-4 sm:p-5 flex flex-col gap-4 shadow-xl">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-sm sm:text-base font-black text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> 1. ارفع ملف PDF واضبط هوية العرض
            </h2>
            <span className="text-[11px] text-slate-400">
              يدعم العربي + الكتب المصورة حتى 500MB (ضغط ذكي محلي سريع)
            </span>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              processPdfFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer border-2 border-dashed rounded-2xl p-5 flex flex-col items-center justify-center gap-2 text-center transition ${
              dragActive
                ? "border-amber-300 bg-amber-500/15"
                : pdfFile
                ? "border-emerald-400/60 bg-emerald-500/10"
                : "border-[#2a3f66] bg-[#0b1120] hover:border-amber-400/60"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => processPdfFile(e.target.files?.[0])}
              className="hidden"
            />
            {pdfFile ? (
              <div className="flex items-center justify-center gap-3 flex-wrap">
                <FileText className="w-7 h-7 text-emerald-400" />
                <div className="text-right">
                  <div className="text-xs sm:text-sm font-black text-emerald-200 break-all">
                    {pdfFile.name}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {formatFileSize(pdfFile.size)} • جاهز للتحليل بالذكاء الاصطناعي
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPdfFile(null);
                    setPdfBase64("");
                  }}
                  className="p-1.5 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30"
                  title="حذف الملف"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <FileUp className="w-8 h-8 text-amber-400" />
                <span className="text-xs sm:text-sm font-black text-white">
                  اضغط لاختيار ملف PDF أو اسحبه هنا
                </span>
                <span className="text-[11px] text-slate-400">
                  مذكرات، دروس، ملخصات، كتب مصورة، أو تقارير عربية وإنجليزية
                </span>
              </>
            )}
          </div>

          {generating && uploadPhase && (
            <div className="rounded-2xl bg-[#0b1120] border border-amber-400/40 p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-black text-amber-300">
                <span>{uploadPhase}</span>
                {uploadProgress > 0 && <span>{uploadProgress}%</span>}
              </div>
              {uploadProgress > 0 && (
                <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-l from-amber-400 to-orange-500 transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Deck Mode */}
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-2">
              نوع وهدف العرض
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DECK_MODES.map(({ id, label, desc, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDeckMode(id)}
                  className={`p-3 rounded-2xl border text-right transition flex items-start gap-2 ${
                    deckMode === id
                      ? "bg-amber-500/15 border-amber-400 text-white"
                      : "bg-[#0b1120] border-[#2a3f66] text-slate-300 hover:border-slate-500"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      deckMode === id ? "text-amber-300" : "text-slate-400"
                    }`}
                  />
                  <div>
                    <div className="text-xs font-black">{label}</div>
                    <div className="text-[10px] text-slate-400">{desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Fields Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="المادة / المجال"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400"
            />
            <input
              type="text"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder="الصف / المستوى"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400"
            />
            <input
              type="text"
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
              placeholder="نطاق الصفحات (اختياري: 1-6)"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-sky-400"
            />
            <input
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="اسمك / البراند على الشرائح"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          {/* Count, Density, Dialect */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={slideCount}
              onChange={(e) => setSlideCount(Number(e.target.value))}
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400"
            >
              <option value={0}>✨ تلقائي حسب حجم الملف (مفتوح)</option>
              <option value={8}>8 شرائح (سريع)</option>
              <option value={12}>12 شريحة (متوسط)</option>
              <option value={18}>18 شريحة (موسّع)</option>
              <option value={25}>25 شريحة (درس طويل)</option>
              <option value={35}>35 شريحة (وحدة كاملة)</option>
            </select>

            <select
              value={density}
              onChange={(e) =>
                setDensity(e.target.value as "visual" | "balanced" | "detailed")
              }
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400"
            >
              {DENSITY_OPTIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  كثافة النص: {d.label}
                </option>
              ))}
            </select>

            <select
              value={dialect}
              onChange={(e) => setDialect(e.target.value as "msa" | "egyptian")}
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400"
            >
              <option value="msa">الأسلوب: فصحى أكاديمية</option>
              <option value="egyptian">الأسلوب: مصري مشوّق (للمذيع)</option>
            </select>
          </div>

          {/* Theme Picker (6 Luxury Themes) */}
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-2">
              ثيم العرض الفاخر (يتطبق فوراً على المعاينة و PPTX وكاروسيل)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {DECK_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  className={`rounded-2xl p-2 border text-right transition ${
                    themeId === t.id
                      ? "border-amber-400 ring-2 ring-amber-400/40"
                      : "border-[#2a3f66] opacity-85 hover:opacity-100"
                  }`}
                >
                  <div
                    className={`h-11 rounded-xl bg-gradient-to-br ${t.previewBg} p-2 flex flex-col justify-between mb-1.5`}
                  >
                    <div className={`w-6 h-1.5 rounded-full ${t.previewAccent}`} />
                    <div className={`text-[9px] font-black ${t.previewText}`}>
                      عنوان
                    </div>
                  </div>
                  <div className="text-[11px] font-black text-white">{t.label}</div>
                  <div className="text-[10px] text-slate-400">{t.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Fonts */}
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs font-bold text-slate-300">الخط العربي:</span>
            {STUDIO_FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFontId(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  fontId === f.id
                    ? "bg-amber-400 text-slate-950 border-amber-300"
                    : "bg-[#0b1120] text-slate-300 border-[#2a3f66] hover:border-slate-500"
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
            placeholder="تعليمات خاصة (اختياري): ركّز على التعاريف، أضف مقارنات أكثر، اجعل الأسئلة صعبة..."
            className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-sky-400"
          />

          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating || !pdfFile}
            className="sm:self-start px-6 py-3 rounded-2xl bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                جاري قراءة الـ PDF وتصميم العرض الفاخر...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                حوّل الـ PDF لعرض باوربوينت استثنائي الآن
              </>
            )}
          </button>
        </section>

        {/* Step 2: Live 16:9 Preview + AI Editor + Multi-Export */}
        {slides.length > 0 && currentSlide && (
          <section className="flex flex-col gap-4">
            {/* Deck Header & 3-in-1 Export Bar */}
            <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-4 flex flex-col gap-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex-1">
                  <label className="text-[11px] font-bold text-slate-400 block mb-1">
                    عنوان العرض ({slides.length} شريحة)
                  </label>
                  <input
                    type="text"
                    value={deckTitle}
                    onChange={(e) => setDeckTitle(e.target.value)}
                    className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-sm sm:text-base font-black text-white focus:outline-none focus:border-amber-400"
                  />
                  {deckSummary && (
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                      {deckSummary}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleShuffleStyle}
                    className="px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 hover:bg-amber-500/25 font-black text-xs flex items-center gap-1.5"
                    title="جرّب ثيم وخط جديد بضغطة"
                  >
                    <Shuffle className="w-4 h-4" />
                    تبديل الشكل
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadScriptMd}
                    className="px-3.5 py-2.5 rounded-xl bg-[#16233d] border border-[#2a3f66] text-slate-200 hover:border-slate-400 font-black text-xs flex items-center gap-1.5"
                    title="تنزيل سكريبت المدرس وملخص العرض"
                  >
                    <FileDown className="w-4 h-4" />
                    سكريبت (.md)
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintHandout}
                    className="px-3.5 py-2.5 rounded-xl bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 hover:bg-indigo-500/30 font-black text-xs flex items-center gap-1.5"
                    title="طباعة أو حفظ كملزمة A4 PDF"
                  >
                    <Printer className="w-4 h-4" />
                    طباعة A4
                  </button>
                  <button
                    type="button"
                    onClick={() => setPresenterOpen(true)}
                    className="px-4 py-2.5 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 hover:bg-sky-500/30 font-black text-xs flex items-center gap-1.5"
                  >
                    <Maximize2 className="w-4 h-4" />
                    معاينة العرض الكامل
                  </button>
                  <button
                    type="button"
                    onClick={
                      generatingScenes
                        ? () => {
                            stopScenesRef.current = true;
                          }
                        : handleGenerateAll3DScenes
                    }
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-l from-fuchsia-600 via-pink-500 to-amber-500 text-white font-black text-xs flex items-center gap-1.5 shadow-lg"
                  >
                    {generatingScenes ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    {generatingScenes
                      ? `${sceneProgress || "جاري رسم 3D..."} (اضغط للإيقاف)`
                      : "🎨 ارسم رسومات الشرح بالـ AI"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPptxRenderMode((m) =>
                        m === "storybook_hd" ? "editable" : "storybook_hd"
                      )
                    }
                    className="px-3 py-2.5 rounded-xl bg-slate-800 border border-amber-400/40 text-amber-200 font-black text-xs"
                    title="تبديل وضع تصدير البوربوينت"
                  >
                    {pptxRenderMode === "storybook_hd"
                      ? "🎬 تصدير سينمائي 3D (بدون تشوه)"
                      : "✏️ تصدير نصوص قابلة للتعديل"}
                  </button>
                  <button
                    onClick={handleDownloadPptx}
                    disabled={exportingPptx}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow disabled:opacity-60"
                  >
                    {exportingPptx ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    تنزيل PowerPoint (.pptx)
                  </button>
                  <button
                    type="button"
                    onClick={handleSendToVoiceWhiteboard}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-l from-emerald-500 to-teal-500 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg"
                    title="افتح هذا العرض كسكريبت وسجّل عليه صوتك لتحويله لفيديو وايت بورد أنيميشن"
                  >
                    <span>🎙️ اشرحه وايت بورد بصوتك</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportYouTubeThumbnail}
                    className="px-3.5 py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-200 hover:bg-rose-500/30 font-black text-xs flex items-center gap-1.5"
                    title="توليد صورة مصغرة احترافية لليوتيوب (1280x720 HD)"
                  >
                    <span>🖼️ صورة مصغرة يوتيوب</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPromoModalOpen(true)}
                    className="px-3.5 py-2.5 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 hover:bg-sky-500/30 font-black text-xs flex items-center gap-1.5"
                    title="توليد عنوان ووصف يوتيوب SEO وبوست واتساب/تليجرام جاهز للنسخ"
                  >
                    <span>🚀 حزمة النشر (SEO + واتساب)</span>
                  </button>
                  <button
                    onClick={handleDownloadCarousel}
                    disabled={exportingCarousel}
                    className="px-4 py-2.5 rounded-xl bg-violet-500/20 border border-violet-400/50 text-violet-200 hover:bg-violet-500/30 font-black text-xs flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {exportingCarousel ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Images className="w-4 h-4" />
                    )}
                    كاروسيل PNG
                  </button>
                  <button
                    onClick={handleOpenInStudio}
                    disabled={savingStudio}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30 font-black text-xs flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {savingStudio ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Rocket className="w-4 h-4" />
                    )}
                    افتحه كفيديو في الاستوديو
                  </button>
                </div>
              </div>
            </div>

            {/* Slide Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {slides.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`shrink-0 w-36 rounded-2xl p-2.5 border text-right transition ${
                    selectedIdx === idx
                      ? "bg-amber-500/15 border-amber-400 text-white"
                      : "bg-[#111a2e] border-[#1e2d4a] text-slate-300 hover:border-slate-500"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] mb-1">
                    <span className="font-black text-amber-300">#{idx + 1}</span>
                    <span className="text-slate-400 truncate max-w-[85px]">
                      {LAYOUT_NAMES[s.layout] || s.layout}
                    </span>
                  </div>
                  <div className="text-xs font-bold line-clamp-2 leading-snug">
                    {s.title}
                  </div>
                </button>
              ))}
              <button
                type="button"
                onClick={addBlankSlide}
                className="shrink-0 w-28 h-[74px] rounded-2xl border border-dashed border-[#2a3f66] hover:border-amber-400 text-slate-400 hover:text-amber-300 flex flex-col items-center justify-center gap-1 text-xs font-bold"
              >
                <Plus className="w-4 h-4" />
                شريحة جديدة
              </button>
            </div>

            {/* Main Workspace: Live 16:9 Preview + Editor */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Live 16:9 Slide Preview */}
              <div className="lg:col-span-7 flex flex-col gap-3">
                <div
                  style={{
                    backgroundColor: activeTheme.bgHex,
                    color: activeTheme.inkHex,
                    fontFamily: activeFont.canvasFont,
                  }}
                  className="aspect-video rounded-3xl border border-[#2a3f66] shadow-2xl p-5 sm:p-7 flex flex-col justify-between overflow-hidden relative"
                >
                  {pptxRenderMode === "storybook_hd" && previewHdUrl && (
                    <div className="absolute inset-0 z-30 bg-slate-950">
                      <img
                        src={previewHdUrl}
                        alt={currentSlide.title}
                        className="w-full h-full object-cover"
                      />

                    </div>
                  )}
                  {typeof c.sceneBgUrl === "string" && c.sceneBgUrl.startsWith("data:image") && (
                    <>
                      <img
                        src={c.sceneBgUrl}
                        alt={currentSlide.title}
                        className="absolute inset-0 w-full h-full object-cover z-0"
                      />
                      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-slate-950/40 to-slate-950/20 z-0" />
                    </>
                  )}
                  {/* Top Bar */}
                  <div className="relative z-10 flex items-center justify-between text-[10px] sm:text-xs opacity-95">
                    <span
                      style={{ color: activeTheme.accentHex }}
                      className="font-black"
                    >
                      {subject || brandName}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleGenerateSingle3DScene(selectedIdx)}
                        disabled={generatingOneScene}
                        className="px-2 py-0.5 rounded-lg bg-fuchsia-600/80 hover:bg-fuchsia-500 text-white text-[10px] font-black disabled:opacity-50"
                      >
                        {generatingOneScene ? "جاري الرسم..." : "🎨 رسم 3D"}
                      </button>
                      <span style={{ color: activeTheme.subHex }}>
                        شريحة {selectedIdx + 1} / {slides.length}
                      </span>
                    </div>
                  </div>

                  {/* Center Body by Layout */}
                  <div className="relative z-10 my-auto py-2 flex flex-col gap-2.5 overflow-hidden">
                    {currentSlide.layout === "cover" ? (
                      <div className="text-center flex flex-col items-center gap-2">
                        <span
                          style={{ backgroundColor: activeTheme.accentHex }}
                          className="w-16 h-1.5 rounded-full"
                        />
                        <h3 className="text-xl sm:text-3xl font-black leading-tight">
                          {currentSlide.title}
                        </h3>
                        {currentSlide.subtitle && (
                          <p
                            style={{ color: activeTheme.subHex }}
                            className="text-xs sm:text-sm font-semibold max-w-md"
                          >
                            {currentSlide.subtitle}
                          </p>
                        )}
                      </div>
                    ) : (
                      <>
                        <div>
                          <h3 className="text-base sm:text-xl font-black leading-snug">
                            {currentSlide.title}
                          </h3>
                          {currentSlide.subtitle && (
                            <p
                              style={{ color: activeTheme.subHex }}
                              className="text-[11px] sm:text-xs mt-0.5"
                            >
                              {currentSlide.subtitle}
                            </p>
                          )}
                        </div>

                        {currentSlide.layout === "bullets" && (
                          <ul className="flex flex-col gap-1.5 text-xs sm:text-sm">
                            {((c.bullets as string[]) || []).slice(0, 5).map((b, bi) => (
                              <li key={bi} className="flex items-start gap-2">
                                <span
                                  style={{ backgroundColor: activeTheme.accentHex }}
                                  className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                                />
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {currentSlide.layout === "compare" && (
                          <div className="grid grid-cols-2 gap-2.5 text-[11px] sm:text-xs">
                            <div
                              style={{ backgroundColor: activeTheme.cardHex }}
                              className="rounded-xl p-2.5"
                            >
                              <div
                                style={{ color: activeTheme.accentHex }}
                                className="font-black mb-1"
                              >
                                {String(c.leftTitle || "أولاً")}
                              </div>
                              {((c.leftItems as string[]) || []).slice(0, 3).map((x, i) => (
                                <div key={i} className="opacity-90">
                                  • {x}
                                </div>
                              ))}
                            </div>
                            <div
                              style={{ backgroundColor: activeTheme.cardHex }}
                              className="rounded-xl p-2.5"
                            >
                              <div
                                style={{ color: activeTheme.accentHex }}
                                className="font-black mb-1"
                              >
                                {String(c.rightTitle || "ثانياً")}
                              </div>
                              {((c.rightItems as string[]) || []).slice(0, 3).map((x, i) => (
                                <div key={i} className="opacity-90">
                                  • {x}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {currentSlide.layout === "stats" && (
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {((c.stats as Array<{ value: string; label: string }>) || [])
                              .slice(0, 3)
                              .map((st, i) => (
                                <div
                                  key={i}
                                  style={{ backgroundColor: activeTheme.cardHex }}
                                  className="rounded-xl p-2.5 text-center"
                                >
                                  <div
                                    style={{ color: activeTheme.accentHex }}
                                    className="text-lg sm:text-xl font-black"
                                  >
                                    {st.value}
                                  </div>
                                  <div className="text-[10px] opacity-85">{st.label}</div>
                                </div>
                              ))}
                          </div>
                        )}

                        {currentSlide.layout === "rule" && (
                          <div
                            style={{
                              backgroundColor: activeTheme.cardHex,
                              borderRightColor: activeTheme.accentHex,
                            }}
                            className="rounded-xl p-3 border-r-4"
                          >
                            <div className="text-xs sm:text-sm font-black">
                              {String(c.rule || "")}
                            </div>
                            {Boolean(c.example) && (
                              <div
                                style={{ color: activeTheme.subHex }}
                                className="text-[11px] mt-1"
                              >
                                مثال: {String(c.example)}
                              </div>
                            )}
                          </div>
                        )}

                        {currentSlide.layout === "timeline" && (
                          <div className="flex flex-col gap-1.5 text-[11px] sm:text-xs">
                            {((c.steps as Array<{ year: string; text: string }>) || [])
                              .slice(0, 4)
                              .map((st, i) => (
                                <div key={i} className="flex items-center gap-2">
                                  <span
                                    style={{ backgroundColor: activeTheme.accentHex }}
                                    className="px-2 py-0.5 rounded-md text-slate-950 font-black text-[10px] shrink-0"
                                  >
                                    {st.year}
                                  </span>
                                  <span>{st.text}</span>
                                </div>
                              ))}
                          </div>
                        )}

                        {currentSlide.layout === "mindmap" && (
                          <div className="flex flex-col items-center gap-2">
                            <span
                              style={{ backgroundColor: activeTheme.accentHex }}
                              className="px-3 py-1 rounded-full text-slate-950 font-black text-xs"
                            >
                              {String(c.centerTopic || currentSlide.title)}
                            </span>
                            <div className="grid grid-cols-2 gap-1.5 w-full text-[11px]">
                              {((c.branches as string[]) || []).slice(0, 4).map((b, i) => (
                                <div
                                  key={i}
                                  style={{ backgroundColor: activeTheme.cardHex }}
                                  className="rounded-lg px-2.5 py-1.5 text-center font-bold"
                                >
                                  {b}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {currentSlide.layout === "table" && (
                          <div className="overflow-hidden rounded-xl border border-slate-500/30 text-[10px] sm:text-[11px]">
                            <table className="w-full text-right border-collapse">
                              <tbody>
                                {((c.tableRows as string[][]) || []).slice(0, 4).map((row, ri) => (
                                  <tr
                                    key={ri}
                                    style={{
                                      backgroundColor:
                                        ri === 0 ? activeTheme.accentHex : activeTheme.cardHex,
                                      color: ri === 0 ? "#0f172a" : activeTheme.inkHex,
                                    }}
                                  >
                                    {row.slice(0, 4).map((cell, ci) => (
                                      <td
                                        key={ci}
                                        className={`px-2 py-1 border border-slate-500/20 ${
                                          ri === 0 ? "font-black" : ""
                                        }`}
                                      >
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {currentSlide.layout === "chart" && (
                          <div className="flex items-end gap-2 h-24 pt-2">
                            {((c.chartData as Array<{ label: string; value: number }>) || [])
                              .slice(0, 5)
                              .map((item, i) => {
                                const maxVal = Math.max(
                                  1,
                                  ...((c.chartData as Array<{ value: number }>) || []).map(
                                    (d) => Number(d.value) || 0
                                  )
                                );
                                const pct = Math.max(12, Math.round(((Number(item.value) || 0) / maxVal) * 100));
                                return (
                                  <div
                                    key={i}
                                    className="flex-1 flex flex-col items-center justify-end h-full gap-1"
                                  >
                                    <span className="text-[10px] font-bold">{item.value}</span>
                                    <div
                                      style={{
                                        height: `${pct}%`,
                                        backgroundColor: activeTheme.accentHex,
                                      }}
                                      className="w-full rounded-t-md"
                                    />
                                    <span className="text-[9px] truncate max-w-full opacity-80">
                                      {item.label}
                                    </span>
                                  </div>
                                );
                              })}
                          </div>
                        )}

                        {currentSlide.layout === "bilingual" && (
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div
                              style={{ backgroundColor: activeTheme.cardHex }}
                              className="rounded-xl p-2.5"
                            >
                              <div className="font-black">{String(c.arText || "")}</div>
                              <div className="text-[10px] opacity-80 mt-0.5">
                                {String(c.arNote || "")}
                              </div>
                            </div>
                            <div
                              style={{ backgroundColor: activeTheme.cardHex }}
                              dir="ltr"
                              className="rounded-xl p-2.5 text-left"
                            >
                              <div
                                style={{ color: activeTheme.accentHex }}
                                className="font-black"
                              >
                                {String(c.enText || "")}
                              </div>
                              <div className="text-[10px] opacity-80 mt-0.5">
                                {String(c.enNote || "")}
                              </div>
                            </div>
                          </div>
                        )}

                        {currentSlide.layout === "quiz" && (
                          <div className="flex flex-col gap-1.5 text-xs">
                            <div className="font-black">{String(c.quizQ || "")}</div>
                            {((c.quizOpts as string[]) || []).slice(0, 4).map((opt, i) => (
                              <div
                                key={i}
                                style={{ backgroundColor: activeTheme.cardHex }}
                                className={`rounded-lg px-2.5 py-1 text-[11px] ${
                                  Number(c.quizCorrect) === i
                                    ? "ring-2 ring-emerald-400 font-black"
                                    : ""
                                }`}
                              >
                                {opt}
                              </div>
                            ))}
                          </div>
                        )}

                        {currentSlide.layout === "endscreen" && (
                          <div className="text-center py-4 flex flex-col items-center gap-2">
                            <span
                              style={{ backgroundColor: activeTheme.accentHex }}
                              className="px-4 py-1 rounded-full text-slate-950 font-black text-xs"
                            >
                              {String(c.nextLabel || "شكراً للمتابعة")}
                            </span>
                            {Boolean(c.playlistLabel) && (
                              <span className="text-xs opacity-85">
                                {String(c.playlistLabel)}
                              </span>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Footer Brand */}
                  <div className="flex items-center justify-between text-[10px] opacity-70 pt-1">
                    <span>{brandName}</span>
                    <span>{grade}</span>
                  </div>
                </div>

                {/* Dedicated Visual Media Bar (Zero Overlap on Slide Title!) */}
                <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl px-3 py-2.5 flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleGenerateSingle3DScene(selectedIdx)}
                      disabled={generatingOneScene}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-l from-amber-500/25 to-orange-500/20 hover:from-amber-500/35 border border-amber-400/50 text-amber-200 text-xs font-black flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {generatingOneScene ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>🎨</span>}
                      <span>{generatingOneScene ? "جاري توليد الرسمة..." : "رسمة شرح AI جديدة"}</span>
                    </button>
                    <label className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/45 text-sky-200 text-xs font-black flex items-center gap-1.5 cursor-pointer">
                      <span>🖼️ ارفع خريطة / صورة</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadSlideImage}
                        className="hidden"
                      />
                    </label>
                    {typeof c.sceneBgUrl === "string" && c.sceneBgUrl.startsWith("data:image") && (
                      <button
                        type="button"
                        onClick={handleClearSlideImage}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-rose-500/20 border border-slate-700 text-slate-300 hover:text-rose-200 text-[11px] font-bold"
                      >
                        ✕ إزالة الرسمة
                      </button>
                    )}
                  </div>
                  <span className="text-[11px] font-bold text-slate-400">
                    شريحة {selectedIdx + 1} من {slides.length}
                  </span>
                </div>

                {/* Slide Controls & AI Magic Bar */}
                <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => moveSlide(-1)}
                        disabled={selectedIdx === 0}
                        className="p-1.5 rounded-lg bg-[#0b1120] border border-[#2a3f66] text-slate-200 disabled:opacity-40"
                        title="تحريك لليمين"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSlide(1)}
                        disabled={selectedIdx === slides.length - 1}
                        className="p-1.5 rounded-lg bg-[#0b1120] border border-[#2a3f66] text-slate-200 disabled:opacity-40"
                        title="تحريك لليسار"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={duplicateSlide}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0b1120] border border-[#2a3f66] text-slate-200 text-xs font-bold flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" /> نسخ
                      </button>
                      <button
                        type="button"
                        onClick={addBlankSlide}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-black flex items-center gap-1"
                        title="إضافة شريحة جديدة بعد الحالية"
                      >
                        <Plus className="w-3.5 h-3.5" /> شريحة
                      </button>
                      <button
                        type="button"
                        onClick={deleteSlide}
                        disabled={slides.length <= 1}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1 disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> حذف
                      </button>
                    </div>
                    <span className="text-[11px] font-bold text-slate-400">
                      أوامر AI السريعة للشريحة #{selectedIdx + 1}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: "shorten", label: "اختصرها" },
                        { id: "expand", label: "وسّع الشرح" },
                        { id: "compare", label: "→ مقارنة" },
                        { id: "mindmap", label: "→ خريطة ذهنية" },
                        { id: "table", label: "→ جدول" },
                        { id: "quiz", label: "→ سؤال تفاعلي" },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.id}
                        type="button"
                        disabled={rewriting !== null}
                        onClick={() => handleAiRewrite(btn.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 hover:bg-amber-500/25 text-[11px] font-black flex items-center gap-1 disabled:opacity-50"
                      >
                        {rewriting === btn.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Wand2 className="w-3 h-3" />
                        )}
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Inline Slide Content Editor */}
              <div className="lg:col-span-5 bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-amber-400">
                    تعديل شريحة #{selectedIdx + 1}
                  </span>
                  <select
                    value={currentSlide.layout}
                    onChange={(e) =>
                      updateSelected({
                        layout: e.target.value,
                      })
                    }
                    className="rounded-lg bg-[#0b1120] border border-[#2a3f66] px-2.5 py-1 text-[11px] text-white font-bold"
                  >
                    {ALL_LAYOUTS.map((l) => (
                      <option key={l} value={l}>
                        {LAYOUT_NAMES[l]}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  type="text"
                  value={currentSlide.title}
                  onChange={(e) => updateSelected({ title: e.target.value })}
                  placeholder="عنوان الشريحة"
                  className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs sm:text-sm font-bold text-white"
                />
                <input
                  type="text"
                  value={currentSlide.subtitle}
                  onChange={(e) => updateSelected({ subtitle: e.target.value })}
                  placeholder="عنوان فرعي"
                  className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-slate-200"
                />

                {currentSlide.layout === "bullets" && (
                  <textarea
                    rows={4}
                    value={((c.bullets as string[]) || []).join("\n")}
                    onChange={(e) =>
                      updateSelectedContent({
                        bullets: e.target.value
                          .split("\n")
                          .map((x) => x.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="اكتب كل نقطة في سطر منفصل..."
                    className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-slate-100 leading-relaxed"
                  />
                )}

                {currentSlide.layout === "rule" && (
                  <>
                    <textarea
                      rows={2}
                      value={String(c.rule || "")}
                      onChange={(e) =>
                        updateSelectedContent({ rule: e.target.value })
                      }
                      placeholder="نص القاعدة أو القانون"
                      className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-slate-100"
                    />
                    <input
                      type="text"
                      value={String(c.example || "")}
                      onChange={(e) =>
                        updateSelectedContent({ example: e.target.value })
                      }
                      placeholder="مثال تطبيقي"
                      className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-slate-200"
                    />
                  </>
                )}

                {currentSlide.layout === "compare" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1.5">
                      <input
                        type="text"
                        value={String(c.leftTitle || "")}
                        onChange={(e) => updateSelectedContent({ leftTitle: e.target.value })}
                        placeholder="عنوان العمود الأول"
                        className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-2.5 py-1.5 text-xs font-bold text-amber-300"
                      />
                      <textarea
                        rows={3}
                        value={((c.leftItems as string[]) || []).join("\n")}
                        onChange={(e) =>
                          updateSelectedContent({
                            leftItems: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean),
                          })
                        }
                        placeholder="نقاط العمود الأول (كل نقطة في سطر)"
                        className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-2.5 py-1.5 text-xs text-slate-100"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <input
                        type="text"
                        value={String(c.rightTitle || "")}
                        onChange={(e) => updateSelectedContent({ rightTitle: e.target.value })}
                        placeholder="عنوان العمود الثاني"
                        className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-2.5 py-1.5 text-xs font-bold text-sky-300"
                      />
                      <textarea
                        rows={3}
                        value={((c.rightItems as string[]) || []).join("\n")}
                        onChange={(e) =>
                          updateSelectedContent({
                            rightItems: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean),
                          })
                        }
                        placeholder="نقاط العمود الثاني (كل نقطة في سطر)"
                        className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-2.5 py-1.5 text-xs text-slate-100"
                      />
                    </div>
                  </div>
                )}

                {currentSlide.layout === "mindmap" && (
                  <div className="flex flex-col gap-2">
                    <input
                      type="text"
                      value={String(c.centerTopic || "")}
                      onChange={(e) => updateSelectedContent({ centerTopic: e.target.value })}
                      placeholder="الفكرة المركزية"
                      className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs font-bold text-amber-300"
                    />
                    <textarea
                      rows={3}
                      value={((c.branches as string[]) || []).join("\n")}
                      onChange={(e) =>
                        updateSelectedContent({
                          branches: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean),
                        })
                      }
                      placeholder="اكتب كل فرع من الخريطة الذهنية في سطر..."
                      className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-slate-100"
                    />
                  </div>
                )}

                {currentSlide.layout === "timeline" && (
                  <div className="flex flex-col gap-2">
                    {((c.steps as Array<{ year: string; text: string }>) || []).map((st, idx) => (
                      <div key={idx} className="flex gap-1.5">
                        <input
                          type="text"
                          value={st.year || ""}
                          onChange={(e) => {
                            const next = [ ...((c.steps as Array<{ year: string; text: string }>) || []) ];
                            next[idx] = { ...next[idx], year: e.target.value };
                            updateSelectedContent({ steps: next });
                          }}
                          placeholder="السنة/الخطوة"
                          className="w-24 rounded-lg bg-[#0b1120] border border-[#2a3f66] px-2 py-1.5 text-xs font-bold text-amber-300"
                        />
                        <input
                          type="text"
                          value={st.text || ""}
                          onChange={(e) => {
                            const next = [ ...((c.steps as Array<{ year: string; text: string }>) || []) ];
                            next[idx] = { ...next[idx], text: e.target.value };
                            updateSelectedContent({ steps: next });
                          }}
                          placeholder="الحدث أو الوصف"
                          className="flex-1 rounded-lg bg-[#0b1120] border border-[#2a3f66] px-2 py-1.5 text-xs text-slate-100"
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedContent({
                          steps: [
                            ...((c.steps as Array<{ year: string; text: string }>) || []),
                            { year: "خطوة", text: "وصف الخطوة الجديدة" },
                          ],
                        })
                      }
                      className="self-start text-[11px] font-bold text-sky-300 hover:underline"
                    >
                      + إضافة خطوة
                    </button>
                  </div>
                )}

                {currentSlide.layout === "stats" && (
                  <div className="flex flex-col gap-2">
                    {((c.stats as Array<{ value: string; label: string }>) || []).map((st, idx) => (
                      <div key={idx} className="flex gap-1.5">
                        <input
                          type="text"
                          value={st.value || ""}
                          onChange={(e) => {
                            const next = [ ...((c.stats as Array<{ value: string; label: string }>) || []) ];
                            next[idx] = { ...next[idx], value: e.target.value };
                            updateSelectedContent({ stats: next });
                          }}
                          placeholder="الرقم (مثال: 95%)"
                          className="w-24 rounded-lg bg-[#0b1120] border border-[#2a3f66] px-2 py-1.5 text-xs font-black text-amber-300"
                        />
                        <input
                          type="text"
                          value={st.label || ""}
                          onChange={(e) => {
                            const next = [ ...((c.stats as Array<{ value: string; label: string }>) || []) ];
                            next[idx] = { ...next[idx], label: e.target.value };
                            updateSelectedContent({ stats: next });
                          }}
                          placeholder="الوصف"
                          className="flex-1 rounded-lg bg-[#0b1120] border border-[#2a3f66] px-2 py-1.5 text-xs text-slate-100"
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedContent({
                          stats: [
                            ...((c.stats as Array<{ value: string; label: string }>) || []),
                            { value: "100%", label: "مؤشر جديد" },
                          ],
                        })
                      }
                      className="self-start text-[11px] font-bold text-sky-300 hover:underline"
                    >
                      + إضافة رقم
                    </button>
                  </div>
                )}

                {currentSlide.layout === "chart" && (
                  <div className="flex flex-col gap-2">
                    {((c.chartData as Array<{ label: string; value: number }>) || []).map((d, idx) => (
                      <div key={idx} className="flex gap-1.5">
                        <input
                          type="text"
                          value={d.label || ""}
                          onChange={(e) => {
                            const next = [ ...((c.chartData as Array<{ label: string; value: number }>) || []) ];
                            next[idx] = { ...next[idx], label: e.target.value };
                            updateSelectedContent({ chartData: next });
                          }}
                          placeholder="التسمية"
                          className="flex-1 rounded-lg bg-[#0b1120] border border-[#2a3f66] px-2 py-1.5 text-xs text-slate-100"
                        />
                        <input
                          type="number"
                          value={Number(d.value) || 0}
                          onChange={(e) => {
                            const next = [ ...((c.chartData as Array<{ label: string; value: number }>) || []) ];
                            next[idx] = { ...next[idx], value: Number(e.target.value) || 0 };
                            updateSelectedContent({ chartData: next });
                          }}
                          className="w-20 rounded-lg bg-[#0b1120] border border-[#2a3f66] px-2 py-1.5 text-xs font-bold text-amber-300 text-center"
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedContent({
                          chartData: [
                            ...((c.chartData as Array<{ label: string; value: number }>) || []),
                            { label: "عنصر", value: 50 },
                          ],
                        })
                      }
                      className="self-start text-[11px] font-bold text-sky-300 hover:underline"
                    >
                      + إضافة عمود بياني
                    </button>
                  </div>
                )}

                {currentSlide.layout === "table" && (
                  <textarea
                    rows={4}
                    value={((c.tableRows as string[][]) || []).map((r) => r.join(" | ")).join("\n")}
                    onChange={(e) =>
                      updateSelectedContent({
                        tableRows: e.target.value
                          .split("\n")
                          .map((line) => line.split("|").map((cell) => cell.trim()))
                          .filter((r) => r.some(Boolean)),
                      })
                    }
                    placeholder="سطر لكل صف — افصل الأعمدة بعلامة |"
                    className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-slate-100 leading-relaxed"
                  />
                )}

                {currentSlide.layout === "bilingual" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1.5">
                      <input
                        type="text"
                        value={String(c.arText || "")}
                        onChange={(e) => updateSelectedContent({ arText: e.target.value })}
                        placeholder="المصطلح العربي"
                        className="rounded-lg bg-[#0b1120] border border-[#2a3f66] px-2.5 py-1.5 text-xs font-bold text-white"
                      />
                      <input
                        type="text"
                        value={String(c.arNote || "")}
                        onChange={(e) => updateSelectedContent({ arNote: e.target.value })}
                        placeholder="الشرح العربي"
                        className="rounded-lg bg-[#0b1120] border border-[#2a3f66] px-2.5 py-1.5 text-xs text-slate-200"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5" dir="ltr">
                      <input
                        type="text"
                        value={String(c.enText || "")}
                        onChange={(e) => updateSelectedContent({ enText: e.target.value })}
                        placeholder="English Term"
                        className="rounded-lg bg-[#0b1120] border border-[#2a3f66] px-2.5 py-1.5 text-xs font-bold text-amber-300"
                      />
                      <input
                        type="text"
                        value={String(c.enNote || "")}
                        onChange={(e) => updateSelectedContent({ enNote: e.target.value })}
                        placeholder="English note"
                        className="rounded-lg bg-[#0b1120] border border-[#2a3f66] px-2.5 py-1.5 text-xs text-slate-200"
                      />
                    </div>
                  </div>
                )}

                {currentSlide.layout === "quiz" && (
                  <div className="flex flex-col gap-2">
                    <input
                      type="text"
                      value={String(c.quizQ || "")}
                      onChange={(e) => updateSelectedContent({ quizQ: e.target.value })}
                      placeholder="نص السؤال"
                      className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs font-bold text-white"
                    />
                    <textarea
                      rows={3}
                      value={((c.quizOpts as string[]) || []).join("\n")}
                      onChange={(e) =>
                        updateSelectedContent({
                          quizOpts: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean),
                        })
                      }
                      placeholder="اكتب كل اختيار في سطر..."
                      className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-slate-100"
                    />
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400 font-bold">الإجابة الصحيحة:</span>
                      <select
                        value={Number(c.quizCorrect) || 0}
                        onChange={(e) => updateSelectedContent({ quizCorrect: Number(e.target.value) })}
                        className="rounded-lg bg-[#0b1120] border border-[#2a3f66] px-2 py-1 text-emerald-300 font-bold"
                      >
                        {((c.quizOpts as string[]) || ["1", "2", "3"]).map((opt, oi) => (
                          <option key={oi} value={oi}>
                            رقم {oi + 1}: {opt.slice(0, 24)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {currentSlide.layout === "endscreen" && (
                  <div className="flex flex-col gap-2">
                    <input
                      type="text"
                      value={String(c.nextLabel || "")}
                      onChange={(e) => updateSelectedContent({ nextLabel: e.target.value })}
                      placeholder="نص الختام الرئيسي"
                      className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs font-bold text-white"
                    />
                    <input
                      type="text"
                      value={String(c.playlistLabel || "")}
                      onChange={(e) => updateSelectedContent({ playlistLabel: e.target.value })}
                      placeholder="سطر فرعي (مثال: الدرس القادم)"
                      className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-slate-200"
                    />
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] font-bold text-slate-400">
                      ملاحظات المذيع (Presenter View + صوت الفيديو)
                    </label>
                    {currentSlide.speaker_notes && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(currentSlide.speaker_notes || "");
                          setOkMsg("تم نسخ ملاحظات المذيع لهذه الشريحة!");
                        }}
                        className="text-[10px] font-black text-amber-300 hover:underline flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" /> نسخ النص
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={4}
                    value={currentSlide.speaker_notes || ""}
                    onChange={(e) =>
                      updateSelected({ speaker_notes: e.target.value })
                    }
                    placeholder="اكتب نص الشرح اللي هتقوله في هذه الشريحة..."
                    className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-slate-200 leading-relaxed"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400 font-bold">مدة الشريحة (ثانية):</span>
                  <input
                    type="number"
                    min={3}
                    max={25}
                    value={currentSlide.duration || 6}
                    onChange={(e) =>
                      updateSelected({ duration: Number(e.target.value) || 6 })
                    }
                    className="w-20 rounded-lg bg-[#0b1120] border border-[#2a3f66] px-2.5 py-1 text-center font-bold text-white"
                  />
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {presenterOpen && currentSlide && (
        <div
          onTouchStart={(e) => {
            presenterTouchXRef.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (presenterTouchXRef.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? presenterTouchXRef.current;
            const dx = endX - presenterTouchXRef.current;
            presenterTouchXRef.current = null;
            if (Math.abs(dx) < 48) return;
            if (dx > 0) {
              setSelectedIdx((i) => Math.min(slides.length - 1, i + 1));
            } else {
              setSelectedIdx((i) => Math.max(0, i - 1));
            }
          }}
          className="fixed inset-0 z-50 bg-[#050811] flex flex-col justify-between p-3 sm:p-6"
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-black text-amber-300">
                شريحة {selectedIdx + 1} / {slides.length}
              </span>
              <span className="text-slate-400 hidden sm:inline">• {deckTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPresenterNotes((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-[#16233d] border border-[#2a3f66] text-slate-200 font-bold"
              >
                {showPresenterNotes ? "إخفاء الملاحظات" : "إظهار الملاحظات"}
              </button>
              <button
                type="button"
                onClick={() => setPresenterOpen(false)}
                className="p-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200"
                title="إغلاق المعاينة"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center py-4 min-h-0">
            <div
              style={{
                backgroundColor: activeTheme.bgHex,
                color: activeTheme.inkHex,
                fontFamily: activeFont.canvasFont,
              }}
              className="w-full max-w-5xl aspect-video rounded-3xl border border-[#2a3f66] shadow-2xl p-6 sm:p-10 flex flex-col justify-between overflow-hidden"
            >
              <div className="flex items-center justify-between text-xs opacity-80">
                <span style={{ color: activeTheme.accentHex }} className="font-black">
                  {subject || brandName}
                </span>
                <span style={{ color: activeTheme.subHex }}>{grade}</span>
              </div>
              <div className="my-auto flex flex-col gap-3">
                <h2 className="text-2xl sm:text-4xl font-black leading-tight">
                  {currentSlide.title}
                </h2>
                {currentSlide.subtitle && (
                  <p style={{ color: activeTheme.subHex }} className="text-sm sm:text-lg font-semibold">
                    {currentSlide.subtitle}
                  </p>
                )}
                {currentSlide.layout === "bullets" && (
                  <ul className="flex flex-col gap-2 text-sm sm:text-xl mt-2">
                    {((c.bullets as string[]) || []).map((b, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span
                          style={{ backgroundColor: activeTheme.accentHex }}
                          className="w-2.5 h-2.5 rounded-full mt-2 shrink-0"
                        />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {currentSlide.layout === "rule" && (
                  <div
                    style={{
                      backgroundColor: activeTheme.cardHex,
                      borderRightColor: activeTheme.accentHex,
                    }}
                    className="rounded-2xl p-4 sm:p-6 border-r-4 text-base sm:text-2xl font-black"
                  >
                    {String(c.rule || "")}
                  </div>
                )}
                {currentSlide.layout === "stats" && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-2">
                    {((c.stats as Array<{ value: string; label: string }>) || []).map((st, i) => (
                      <div
                        key={i}
                        style={{ backgroundColor: activeTheme.cardHex }}
                        className="rounded-2xl p-4 text-center"
                      >
                        <div style={{ color: activeTheme.accentHex }} className="text-2xl sm:text-4xl font-black">
                          {st.value}
                        </div>
                        <div className="text-xs sm:text-sm opacity-85 mt-1">{st.label}</div>
                      </div>
                    ))}
                  </div>
                )}
                {currentSlide.layout === "quiz" && (
                  <div className="flex flex-col gap-2 text-sm sm:text-xl mt-2">
                    <div className="font-black">{String(c.quizQ || "")}</div>
                    {((c.quizOpts as string[]) || []).map((opt, i) => (
                      <div
                        key={i}
                        style={{ backgroundColor: activeTheme.cardHex }}
                        className={`rounded-xl px-4 py-2 ${
                          Number(c.quizCorrect) === i ? "ring-2 ring-emerald-400 font-black" : ""
                        }`}
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between text-xs opacity-70">
                <span>{brandName}</span>
                <span>{selectedIdx + 1} / {slides.length}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 max-w-5xl w-full mx-auto">
            {showPresenterNotes && currentSlide.speaker_notes && (
              <div className="rounded-2xl bg-[#111a2e] border border-[#2a3f66] px-4 py-2.5 text-xs sm:text-sm text-slate-200 max-h-24 overflow-y-auto leading-relaxed">
                <span className="font-black text-amber-300 ml-1.5">ملاحظات المذيع:</span>
                {currentSlide.speaker_notes}
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={selectedIdx === 0}
                onClick={() => setSelectedIdx((i) => Math.max(0, i - 1))}
                className="px-5 py-2.5 rounded-2xl bg-[#16233d] border border-[#2a3f66] text-white font-black text-xs flex items-center gap-1.5 disabled:opacity-40"
              >
                <ArrowRight className="w-4 h-4" /> السابقة
              </button>
              <div className="flex-1 h-1.5 bg-[#1e2d4a] rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{ width: `${Math.round(((selectedIdx + 1) / slides.length) * 100)}%` }}
                />
              </div>
              <button
                type="button"
                disabled={selectedIdx === slides.length - 1}
                onClick={() => setSelectedIdx((i) => Math.min(slides.length - 1, i + 1))}
                className="px-5 py-2.5 rounded-2xl bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 disabled:opacity-40"
              >
                التالية <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* YouTube SEO & WhatsApp/Telegram Promo Pack Modal (v14.0) */}
      {promoModalOpen && slides.length > 0 && (() => {
        const cleanTitle = deckTitle || slides[0]?.title || "شرح الدرس";
        const ytTitle = `شرح ${cleanTitle} | ${subject} ${grade} بأبسط أسلوب — ${brandName}`;
        const chapters = slides
          .slice(0, 12)
          .map((s, i) => `${String(i + 1).padStart(2, "0")} - ${s.title}`)
          .join("\n");
        const tags = `#${subject.replace(/\s+/g, "_")} #${grade.replace(/\s+/g, "_")} #ثانوية_عامة #مذاكرة #شرح_اونلاين #${brandName.replace(/[^\u0600-\u06FFa-zA-Z0-9]+/g, "_")}`;
        const ytDesc = `أهلاً بكم أبطالي في شرح شامل ومبسط لدرس: ${cleanTitle} (${subject} — ${grade}).\n\n📌 محاور الحصة (${slides.length} شريحة):\n${chapters}\n\n✨ لا تنسَ الاشتراك في القناة ومشاركة الفيديو مع زملائك!\nإعداد وتقديم: ${brandName}\n\n${tags}`;
        const waPost = `🔥 أبطالي طلاب ${grade} جاهزين للتفوق؟\n\nنزل دلوقتي شرح درس: *${cleanTitle}* في مادة *${subject}* بأقوى عرض تفاعلي وملخص شامل (${slides.length} شريحة منظمة) ✅\n\n🎯 أهم النقاط في الحصة:\n${slides.slice(1, 5).map((s) => `• ${s.title}`).join("\n")}\n\nبالتوفيق يا أبطال 💪\n— ${brandName}`;
        const copyText = (key: string, text: string) => {
          navigator.clipboard?.writeText(text).catch(() => {});
          setCopiedKey(key);
          setTimeout(() => setCopiedKey(null), 1800);
        };
        return (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
            <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-[#0f172a] border border-[#2a3f66] rounded-3xl p-4 sm:p-5 flex flex-col gap-3.5 text-right">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-black text-amber-300">
                  🚀 حزمة النشر الجاهزة (يوتيوب SEO + واتساب وتليجرام)
                </h3>
                <button
                  type="button"
                  onClick={() => setPromoModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-[#1e293b] text-slate-300 text-xs font-bold"
                >
                  ✕ إغلاق
                </button>
              </div>

              <div className="rounded-2xl bg-[#0b1120] border border-[#1e2d4a] p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-rose-300">📺 عنوان يوتيوب (SEO)</span>
                  <button
                    type="button"
                    onClick={() => copyText("ytTitle", ytTitle)}
                    className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-[11px]"
                  >
                    {copiedKey === "ytTitle" ? "✅ تم النسخ" : "نسخ العنوان"}
                  </button>
                </div>
                <p className="text-xs text-white font-bold select-all">{ytTitle}</p>
              </div>

              <div className="rounded-2xl bg-[#0b1120] border border-[#1e2d4a] p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-sky-300">📝 وصف يوتيوب + الفصول + الهاشتاجات</span>
                  <button
                    type="button"
                    onClick={() => copyText("ytDesc", ytDesc)}
                    className="px-2.5 py-1 rounded-lg bg-sky-400 text-slate-950 font-black text-[11px]"
                  >
                    {copiedKey === "ytDesc" ? "✅ تم النسخ" : "نسخ الوصف"}
                  </button>
                </div>
                <pre className="text-[11px] text-slate-200 whitespace-pre-wrap font-sans leading-relaxed max-h-40 overflow-y-auto select-all">{ytDesc}</pre>
              </div>

              <div className="rounded-2xl bg-[#0b1120] border border-[#1e2d4a] p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-300">💬 بوست واتساب / تليجرام للطلاب</span>
                  <button
                    type="button"
                    onClick={() => copyText("waPost", waPost)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 font-black text-[11px]"
                  >
                    {copiedKey === "waPost" ? "✅ تم النسخ" : "نسخ البوست"}
                  </button>
                </div>
                <pre className="text-[11px] text-slate-200 whitespace-pre-wrap font-sans leading-relaxed max-h-40 overflow-y-auto select-all">{waPost}</pre>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
