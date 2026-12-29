"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import WhiteboardCanvas, {
  AnnotationStroke,
  CanvasSlide,
  DrawToolType,
} from "@/components/WhiteboardCanvas";
import { QUICK_FORMULA_SYMBOLS, formatScientificText } from "@/lib/formulaFormatter";
import {
  STUDIO_FONTS,
  STUDIO_PALETTES,
  extractDeckStyle,
} from "@/lib/studioThemes";
import { renderBumperFrame } from "@/lib/videoBumpers";
import {
  SavedMediaAsset,
  loadMediaLibrary,
  removeFromMediaLibrary,
  saveToMediaLibrary,
} from "@/lib/mediaLibrary";
import {
  BrandProfilePreset,
  deleteBrandProfile,
  loadBrandProfiles,
  saveBrandProfile,
} from "@/lib/brandProfiles";
import { renderThumbnailPNG, ThumbnailStyleVariant } from "@/lib/thumbnailExport";
import { playStampSfx, playWhooshSfx } from "@/lib/studioSfx";
import VoiceRecorderBar from "@/components/VoiceRecorderBar";
import { ICON_CATALOG } from "@/lib/strokeIcons";
import { exportLessonToPPTX } from "@/lib/pptxExport";
import { renderCarouselSlidePNG } from "@/lib/carouselExport";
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
  Film,
  ImageDown,
  Share2,
  Trophy,
  ImagePlus,
  X,
  FileText,
  Copy,
  MoveRight,
  MoveLeft,
  Presentation,
  LayoutGrid,
  ListChecks,
  ArrowUpRight,
  Circle,
  Square as RectIcon,
  MessageSquarePlus,
  Palette,
  Subtitles,
  Clapperboard,
  FolderOpen,
  Image as ThumbIcon,
  Youtube,
  Mic2,
  Languages,
  UserPlus,
  ClipboardCopy,
} from "lucide-react";

const LAYOUT_LABELS: Record<string, string> = {
  cover: "غلاف الدرس",
  bullets: "نقاط شرح",
  compare: "مقارنة",
  timeline: "خطوات / تسلسل",
  rule: "قاعدة / قانون",
  mindmap: "خريطة ذهنية",
  bilingual: "عربي + English",
  chart: "رسم بياني متحرك",
  table: "جدول مقارنات ذكي",
  endscreen: "شاشة نهاية يوتيوب",
  stats: "حقائق وأرقام",
  quiz: "سؤال تفاعلي",
};

const SURFACES = [
  { id: "whiteboard", label: "سبورة بيضاء" },
  { id: "chalkboard", label: "سبورة خضراء" },
  { id: "cinema", label: "باوربوينت داكن" },
];

const PEN_COLORS = ["#ef4444", "#f59e0b", "#10b981", "#38bdf8"];

function playMarkerTick(
  audioCtx: AudioContext,
  isChalk: boolean,
  dest?: AudioNode
) {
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
    gain.connect(dest || audioCtx.destination);
    noise.start();
  } catch {
    // Ignore autoplay restriction silently
  }
}

export default function StudioPage() {
  const params = useParams();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const slideImgInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeAudioElRef = useRef<HTMLAudioElement | null>(null);
  const exportCancelRef = useRef(false);
  const lessonId = String(params.id || "");

  const [lessonTitle, setLessonTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [grade, setGrade] = useState("");
  const [shareCode, setShareCode] = useState("");
  const [teacherBrand, setTeacherBrand] = useState("أستاذ موشن PRO");
  const [surface, setSurface] = useState("whiteboard");
  const [aspect, setAspect] = useState<"16:9" | "9:16">("16:9");
  const [pointerMode, setPointerMode] = useState<"hand" | "laser" | "none">("hand");
  const [transitionMode, setTransitionMode] = useState<"zoom" | "pan" | "focus" | "wipe" | "fade" | "flip">("zoom");
  // Days 43-45: Cinematic Motion toggles (ON by default for instant WOW)
  const [highlightSweep, setHighlightSweep] = useState(true);
  const [kenBurns, setKenBurns] = useState(true);
  const [showProgressBar, setShowProgressBar] = useState(true);
  const [dialect, setDialect] = useState<"egyptian" | "msa">("egyptian");
  const [sfxEnabled, setSfxEnabled] = useState(true);

  const [drawTool, setDrawTool] = useState<DrawToolType>("off");
  const [drawColor, setDrawColor] = useState("#ef4444");
  const [calloutText, setCalloutText] = useState("مهم جداً!");
  const [fontId, setFontId] = useState("cairo");
  const [paletteId, setPaletteId] = useState("auto");
  const [showSubtitles, setShowSubtitles] = useState(false);
  const [enableBumpers, setEnableBumpers] = useState(true);
  const [showStylePanel, setShowStylePanel] = useState(false);
  const [mediaLibrary, setMediaLibrary] = useState<SavedMediaAsset[]>([]);
  const [showMediaDrawer, setShowMediaDrawer] = useState(false);
  const [exportQuality, setExportQuality] = useState<"1080p" | "720p">("1080p");
  const [previewingIntro, setPreviewingIntro] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const dirtySlideIdsRef = useRef<Set<string>>(new Set());

  // Day 31: Multi-Client Brand Profiles
  const [brandProfiles, setBrandProfiles] = useState<BrandProfilePreset[]>([]);
  const [newBrandInput, setNewBrandInput] = useState("");
  // Day 32: YouTube/Reels Thumbnail Generator
  const [thumbLoading, setThumbLoading] = useState(false);
  // Day 53: YouTube Thumbnail PRO Style Variant
  const [thumbStyle, setThumbStyle] = useState<ThumbnailStyleVariant>("gold");
  const [thumbPreview, setThumbPreview] = useState<{ mode: "youtube" | "reels"; url: string } | null>(null);
  // Day 33: Studio Voice Enhancer (Web Audio API)
  const [enhanceVoice, setEnhanceVoice] = useState(true);
  // Day 35: AI YouTube SEO Pack
  const [seoLoading, setSeoLoading] = useState(false);
  const [seoPack, setSeoPack] = useState<{
    ytTitle: string;
    description: string;
    hashtags: string[];
    reelHook: string;
    chaptersText: string;
  } | null>(null);
  const [voiceMap, setVoiceMap] = useState<Record<string, string>>({});

  const [slides, setSlides] = useState<CanvasSlide[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [slideProgress, setSlideProgress] = useState(1);

  // Day 6: Real Video Export State
  const [exporting, setExporting] = useState(false);
  const [pptxLoading, setPptxLoading] = useState(false);
  const [carouselLoading, setCarouselLoading] = useState(false);
  const [carouselImages, setCarouselImages] = useState<string[]>([]);
  const [exportDrawerOpen, setExportDrawerOpen] = useState(false);
  const [rewritingSlideOp, setRewritingSlideOp] = useState<string | null>(null);
  const [examLoading, setExamLoading] = useState(false);
  const [exportStatus, setExportStatus] = useState("");
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const [statusMsg, setStatusMsg] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);

  // Track which slides have unsaved edits so tapping "حفظ" once saves ALL modified slides
  useEffect(() => {
    if (hasUnsavedChanges && slides[activeIdx]?.id) {
      dirtySlideIdsRef.current.add(slides[activeIdx].id);
    }
  }, [hasUnsavedChanges, activeIdx, slides]);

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
      setShareCode(ls.share_code || "");
      setSurface(ls.surface || "whiteboard");
      setAspect(ls.aspect === "9:16" ? "9:16" : "16:9");
      setPointerMode(
        ls.pointer_mode === "laser" || ls.pointer_mode === "none"
          ? ls.pointer_mode
          : "hand"
      );
      setTransitionMode(
        ls.transition_mode === "pan" ||
          ls.transition_mode === "focus" ||
          ls.transition_mode === "wipe" ||
          ls.transition_mode === "fade" ||
          ls.transition_mode === "flip"
          ? ls.transition_mode
          : "zoom"
      );

      const { data: sl } = await supabase
        .from("slides")
        .select("*")
        .eq("lesson_id", lessonId)
        .order("order_index", { ascending: true });
      const loadedSlides = (sl as CanvasSlide[]) || [];
      setSlides(loadedSlides);
      const hydratedVoice: Record<string, string> = {};
      for (const item of loadedSlides) {
        if (typeof item.content?.audioDataUrl === "string" && item.content.audioDataUrl) {
          hydratedVoice[item.id] = item.content.audioDataUrl;
        }
      }
      setVoiceMap(hydratedVoice);
      const ds = extractDeckStyle(loadedSlides);
      setFontId(ds.fontId);
      setPaletteId(ds.paletteId);
      setShowSubtitles(ds.showSubtitles);
      setEnableBumpers(ds.enableBumpers);
      setHighlightSweep(ds.highlightSweep);
      setKenBurns(ds.kenBurns);
      setShowProgressBar(ds.showProgressBar);
      setSfxEnabled(ds.sfxEnabled);
      setMediaLibrary(loadMediaLibrary());
      setBrandProfiles(loadBrandProfiles());
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.id) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("brand_name, full_name")
          .eq("id", session.user.id)
          .maybeSingle();
        if (prof) {
          const bn = (prof.brand_name as string)?.trim() || (prof.full_name as string)?.trim();
          if (bn) setTeacherBrand(bn);
        }
      }
      setLoading(false);
    }
    fetchLesson();
  }, [lessonId, router]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!hasUnsavedChanges) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (activeAudioElRef.current) {
      activeAudioElRef.current.pause();
      activeAudioElRef.current = null;
    }
    if (!isPlaying || exporting || slides.length === 0) return;

    const current = slides[activeIdx];
    const durMs = Math.max(2, Number(current?.duration) || 6) * 1000;
    const startedAt = performance.now();
    let lastTick = 0;
    let rafId = 0;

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
  }, [isPlaying, exporting, activeIdx, slides, sfxEnabled, pointerMode, surface, voiceMap]);

  async function patchLessonSettings(patch: Record<string, unknown>) {
    await supabase.from("lessons").update(patch).eq("id", lessonId);
  }

  // Day 19: Persist 5 Arabic Fonts + 6 Pro Palettes in slides[0].content.deckStyle (zero DB migration)
  async function updateDeckStyle(patch: {
    fontId?: string;
    paletteId?: string;
    showSubtitles?: boolean;
    enableBumpers?: boolean;
    highlightSweep?: boolean;
    kenBurns?: boolean;
    showProgressBar?: boolean;
    sfxEnabled?: boolean;
  }) {
    const nextFont = patch.fontId ?? fontId;
    const nextPal = patch.paletteId ?? paletteId;
    const nextSub = patch.showSubtitles ?? showSubtitles;
    const nextBump = patch.enableBumpers ?? enableBumpers;
    const nextHl = patch.highlightSweep ?? highlightSweep;
    const nextKb = patch.kenBurns ?? kenBurns;
    const nextPb = patch.showProgressBar ?? showProgressBar;
    const nextSfx = patch.sfxEnabled ?? sfxEnabled;
    setFontId(nextFont);
    setPaletteId(nextPal);
    setShowSubtitles(nextSub);
    setEnableBumpers(nextBump);
    setHighlightSweep(nextHl);
    setKenBurns(nextKb);
    setShowProgressBar(nextPb);
    setSfxEnabled(nextSfx);
    if (slides.length === 0) return;
    const first = slides[0];
    const nextContent = {
      ...(first.content || {}),
      deckStyle: {
        fontId: nextFont,
        paletteId: nextPal,
        showSubtitles: nextSub,
        enableBumpers: nextBump,
        highlightSweep: nextHl,
        kenBurns: nextKb,
        showProgressBar: nextPb,
        sfxEnabled: nextSfx,
      },
    };
    const copy = [...slides];
    copy[0] = { ...first, content: nextContent };
    setSlides(copy);
    await supabase
      .from("slides")
      .update({ content: nextContent })
      .eq("id", first.id);
  }

  // Day 6: 1-Tap High-Res PNG Export
  function exportSlidePNG() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `ostaz-slide-${activeIdx + 1}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    setStatusMsg({ text: `تم تحميل الشريحة ${activeIdx + 1} كصورة PNG فائقة الدقة!` });
    setTimeout(() => setStatusMsg(null), 2500);
  }

  // Day 28 Bonus: Live Preview of Animated Intro Bumper on Canvas
  function previewIntroBumper() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || previewingIntro || exporting) return;
    setIsPlaying(false);
    setDrawTool("off");
    setPreviewingIntro(true);
    const dur = 2400;
    const started = performance.now();
    const step = (now: number) => {
      const elapsed = now - started;
      const prog = Math.min(1, elapsed / dur);
      renderBumperFrame({
        ctx,
        W: canvas.width,
        H: canvas.height,
        kind: "intro",
        progress: prog,
        brandName: teacherBrand,
        lessonTitle,
        subject,
        grade,
        shareCode,
        fontId,
        paletteId,
      });
      if (elapsed < dur) {
        requestAnimationFrame(step);
      } else {
        setPreviewingIntro(false);
        setSlideProgress((v) => (v === 1 ? 0.999 : 1));
      }
    };
    requestAnimationFrame(step);
  }

  // Day 6: Real 1080p Video Export with Synced Teacher Voiceover & Zero Music
  async function exportLessonVideo() {
    const canvas = canvasRef.current;
    if (!canvas || slides.length === 0) return;

    setIsPlaying(false);
    setDrawTool("off");
    setExporting(true);
    exportCancelRef.current = false;
    setStatusMsg(null);

    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const exportAudioCtx = new Ctx();
      const audioDest = exportAudioCtx.createMediaStreamDestination();

      const fps = exportQuality === "720p" ? 24 : 30;
      const bitrate = exportQuality === "720p" ? 2_200_000 : 4_500_000;
      const videoStream = canvas.captureStream(fps);
      const combined = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...audioDest.stream.getAudioTracks(),
      ]);

      const mimeCandidates = [
        "video/mp4;codecs=avc1,mp4a.40.2",
        "video/mp4",
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
      ];
      const chosenMime =
        mimeCandidates.find(
          (m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)
        ) || "";

      const recorder = chosenMime
        ? new MediaRecorder(combined, { mimeType: chosenMime, videoBitsPerSecond: bitrate })
        : new MediaRecorder(combined);

      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const stopPromise = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });

      recorder.start(250);

      // Day 21: Animated Intro Bumper (2.4s, zero background music)
      const exportCtx2d = canvas.getContext("2d");
      if (enableBumpers && exportCtx2d && !exportCancelRef.current) {
        const introDur = 2400;
        const introStart = performance.now();
        await new Promise<void>((resolveIntro) => {
          const tickIntro = (now: number) => {
            if (exportCancelRef.current) {
              resolveIntro();
              return;
            }
            const elapsed = now - introStart;
            const p = Math.min(1, elapsed / introDur);
            renderBumperFrame({
              ctx: exportCtx2d,
              W: canvas.width,
              H: canvas.height,
              kind: "intro",
              progress: p,
              brandName: teacherBrand,
              lessonTitle,
              subject,
              grade,
              shareCode,
              fontId,
              paletteId,
            });
            setExportStatus(`جاري تصدير مقدمة الفيديو (${Math.round(p * 100)}%)...`);
            if (elapsed >= introDur) {
              resolveIntro();
              return;
            }
            requestAnimationFrame(tickIntro);
          };
          requestAnimationFrame(tickIntro);
        });
      }

      for (let i = 0; i < slides.length; i++) {
        if (exportCancelRef.current) break;
        const sl = slides[i];
        setActiveIdx(i);
        const durMs = Math.max(2, Number(sl.duration) || 6) * 1000;

        // Decode & schedule teacher voiceover for this slide if recorded
        let voiceSource: AudioBufferSourceNode | null = null;
        const vUrl = voiceMap[sl.id];
        if (vUrl) {
          try {
            const arr = await (await fetch(vUrl)).arrayBuffer();
            const decoded = await exportAudioCtx.decodeAudioData(arr);
            voiceSource = exportAudioCtx.createBufferSource();
            voiceSource.buffer = decoded;
            if (enhanceVoice) {
              const hp = exportAudioCtx.createBiquadFilter();
              hp.type = "highpass";
              hp.frequency.value = 85;
              const presence = exportAudioCtx.createBiquadFilter();
              presence.type = "peaking";
              presence.frequency.value = 3200;
              presence.Q.value = 1.1;
              presence.gain.value = 3.5;
              const comp = exportAudioCtx.createDynamicsCompressor();
              comp.threshold.value = -20;
              comp.knee.value = 18;
              comp.ratio.value = 4;
              comp.attack.value = 0.006;
              comp.release.value = 0.16;
              voiceSource.connect(hp);
              hp.connect(presence);
              presence.connect(comp);
              comp.connect(audioDest);
            } else {
              voiceSource.connect(audioDest);
            }
            voiceSource.start();
          } catch {
            // Continue silently if audio decode fails
          }
        }

        if (sfxEnabled) {
          playWhooshSfx(exportAudioCtx, audioDest);
        }
        const hasStamp = Boolean(sl.content?.stamp && sl.content.stamp !== "none");
        let stampPlayed = false;
        const start = performance.now();
        let lastTick = 0;
        await new Promise<void>((resolveSlide) => {
          const frame = (now: number) => {
            if (exportCancelRef.current) {
              resolveSlide();
              return;
            }
            const elapsed = now - start;
            const p = Math.min(1, elapsed / durMs);
            setSlideProgress(p);
            const overall = Math.round(((i + p) / slides.length) * 100);
            setExportStatus(`جاري تصدير الفيديو... شريحة ${i + 1}/${slides.length} (${overall}%)`);

            if (sfxEnabled && hasStamp && !stampPlayed && p >= 0.30) {
              stampPlayed = true;
              playStampSfx(exportAudioCtx, audioDest);
            }
            if (sfxEnabled && !vUrl && pointerMode === "hand" && p < 0.85 && now - lastTick > 140) {
              lastTick = now;
              playMarkerTick(exportAudioCtx, surface === "chalkboard", audioDest);
            }

            if (elapsed >= durMs) {
              resolveSlide();
              return;
            }
            requestAnimationFrame(frame);
          };
          requestAnimationFrame(frame);
        });

        if (voiceSource) {
          try {
            voiceSource.stop();
          } catch {
            // already ended
          }
        }
      }

      // Day 21: Animated Outro Bumper (2.6s, zero background music)
      if (enableBumpers && exportCtx2d && !exportCancelRef.current) {
        const outroDur = 2600;
        const outroStart = performance.now();
        await new Promise<void>((resolveOutro) => {
          const tickOutro = (now: number) => {
            if (exportCancelRef.current) {
              resolveOutro();
              return;
            }
            const elapsed = now - outroStart;
            const p = Math.min(1, elapsed / outroDur);
            renderBumperFrame({
              ctx: exportCtx2d,
              W: canvas.width,
              H: canvas.height,
              kind: "outro",
              progress: p,
              brandName: teacherBrand,
              lessonTitle,
              subject,
              grade,
              shareCode,
              fontId,
              paletteId,
            });
            setExportStatus(`جاري تصدير خاتمة الفيديو (${Math.round(p * 100)}%)...`);
            if (elapsed >= outroDur) {
              resolveOutro();
              return;
            }
            requestAnimationFrame(tickOutro);
          };
          requestAnimationFrame(tickOutro);
        });
      }

      recorder.stop();
      await stopPromise;
      await exportAudioCtx.close();

      if (!exportCancelRef.current && chunks.length > 0) {
        const isMp4 = (recorder.mimeType || chosenMime).includes("mp4");
        const blob = new Blob(chunks, {
          type: recorder.mimeType || (isMp4 ? "video/mp4" : "video/webm"),
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ostaz-motion-${exportQuality}.${isMp4 ? "mp4" : "webm"}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        setStatusMsg({
          text: `تم تصدير وتحميل فيديو الدرس بنجاح (${isMp4 ? "MP4" : "WebM"} • ${exportQuality})!`,
        });
      }
    } catch (err: unknown) {
      setStatusMsg({
        text: err instanceof Error ? `تعذر التصدير: ${err.message}` : "تعذر تصدير الفيديو حالياً.",
        isError: true,
      });
    } finally {
      setExporting(false);
      setExportStatus("");
      setSlideProgress(1);
    }
  }

  // Day 6: Publish & Share Student Portal Link
  async function handleShareStudentLink() {
    await patchLessonSettings({ is_published: true });
    const origin = typeof window !== "undefined" ? window.location.origin : "https://ostaz-motion-app.vercel.app";
    const fullUrl = `${origin}/s/${shareCode}`;
    setShareUrl(fullUrl);
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(fullUrl);
      }
    } catch {
      // Ignore clipboard denial
    }
    setStatusMsg({
      text: "تم نشر الدرس للطلاب ونسخ الرابط التفاعلي!",
    });
  }

  function buildStudentAnnouncementText(fullUrl: string) {
    const meta = [subject, grade].filter(Boolean).join(" • ");
    return [
      `📚 *درس جديد: ${lessonTitle || "درس شرح تفاعلي"}*`,
      meta ? `📌 ${meta}` : "",
      "🎬 شاهد الشرح التفاعلي بالسبورة وحل الامتحان واحصل على شهادة التفوق فوراً:",
      fullUrl,
      `— ${teacherBrand || "أستاذ موشن PRO"}`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  async function handleShareWhatsApp() {
    await patchLessonSettings({ is_published: true });
    const origin = typeof window !== "undefined" ? window.location.origin : "https://ostaz-motion-app.vercel.app";
    const fullUrl = `${origin}/s/${shareCode}`;
    setShareUrl(fullUrl);
    const msg = buildStudentAnnouncementText(fullUrl);
    const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    if (typeof window !== "undefined") {
      window.open(waUrl, "_blank", "noopener,noreferrer");
    }
    setStatusMsg({ text: "تم فتح واتساب برسالة الدرس الجاهزة!" });
  }

  async function handleCopyWhatsAppAnnouncement() {
    await patchLessonSettings({ is_published: true });
    const origin = typeof window !== "undefined" ? window.location.origin : "https://ostaz-motion-app.vercel.app";
    const fullUrl = `${origin}/s/${shareCode}`;
    setShareUrl(fullUrl);
    const msg = buildStudentAnnouncementText(fullUrl);
    try {
      await navigator.clipboard?.writeText(msg);
    } catch {}
    setStatusMsg({ text: "تم نسخ إعلان الدرس الجاهز لواتساب وتليجرام!" });
  }

  // Pack AE (v98): 1-Tap Cloud Slide Reorder (swaps order_index in Supabase)
  async function reorderActiveSlide(dir: -1 | 1) {
    const targetIdx = activeIdx + dir;
    if (targetIdx < 0 || targetIdx >= slides.length) return;
    setIsPlaying(false);
    const next = [...slides];
    const [moved] = next.splice(activeIdx, 1);
    next.splice(targetIdx, 0, moved);
    const reindexed = next.map((sl, i) => ({ ...sl, order_index: i }));
    setSlides(reindexed);
    setActiveIdx(targetIdx);

    const a = reindexed[activeIdx];
    const b = reindexed[targetIdx];
    const res = await Promise.all([
      supabase.from("slides").update({ order_index: a.order_index }).eq("id", a.id),
      supabase.from("slides").update({ order_index: b.order_index }).eq("id", b.id),
    ]);
    const err = res.find((r) => r.error)?.error;
    if (err) {
      setStatusMsg({ text: err.message, isError: true });
    } else {
      setStatusMsg({ text: `تم نقل الشريحة إلى الترتيب ${targetIdx + 1}` });
      setTimeout(() => setStatusMsg(null), 1600);
    }
  }

  async function saveCurrentSlide() {
    const activeSl = slides[activeIdx];
    if (!activeSl) return;
    const idsToSave = new Set<string>(dirtySlideIdsRef.current);
    idsToSave.add(activeSl.id);
    const targets = slides.filter((s) => idsToSave.has(s.id));
    if (targets.length === 0) return;

    setSaving(true);
    const results = await Promise.all(
      targets.map((sl) =>
        supabase
          .from("slides")
          .update({
            layout: sl.layout,
            title: sl.title,
            subtitle: sl.subtitle,
            speaker_notes: sl.speaker_notes,
            duration: sl.duration,
            content: sl.content,
          })
          .eq("id", sl.id)
      )
    );
    setSaving(false);

    const firstErr = results.find((r) => r.error)?.error;
    if (firstErr) {
      setStatusMsg({ text: firstErr.message, isError: true });
    } else {
      dirtySlideIdsRef.current.clear();
      setHasUnsavedChanges(false);
      setStatusMsg({
        text:
          targets.length > 1
            ? `تم حفظ ${targets.length} شرائح معدّلة على السحابة بنجاح!`
            : "تم حفظ الشريحة والرسومات على السحابة بنجاح!",
      });
      setTimeout(() => setStatusMsg(null), 2400);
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

  // Day 12: Native PowerPoint (.pptx) Export
  async function handleExportPPTX() {
    if (slides.length === 0) return;
    setPptxLoading(true);
    setStatusMsg({ text: "جاري تجهيز ملف الباوربوينت (.pptx)..." });
    try {
      await exportLessonToPPTX({
        lessonTitle,
        subject,
        grade,
        surface,
        brandName: teacherBrand,
        slides,
        fontId,
        paletteId,
      });
      setStatusMsg({ text: "تم تحميل ملف الباوربوينت (.pptx) بنجاح! قابل للتعديل بالكامل." });
      setTimeout(() => setStatusMsg(null), 3500);
    } catch (err: unknown) {
      setStatusMsg({
        text: err instanceof Error ? err.message : "تعذر تصدير ملف الباوربوينت.",
        isError: true,
      });
    } finally {
      setPptxLoading(false);
    }
  }

  // Day 13: Square 1080x1080 Carousel PNG Pack Export
  async function handleExportCarousel() {
    if (slides.length === 0) return;
    setCarouselLoading(true);
    setStatusMsg({ text: "جاري توليد صور الكاروسيل المربعة (1080×1080)..." });
    try {
      const imgs: string[] = [];
      for (let i = 0; i < slides.length; i++) {
        const dataUrl = await renderCarouselSlidePNG({
          slide: slides[i],
          index: i,
          total: slides.length,
          subject,
          surface,
          brandName: teacherBrand,
          fontId,
          paletteId,
        });
        if (dataUrl) imgs.push(dataUrl);
      }
      setCarouselImages(imgs);
      setStatusMsg({ text: `تم تجهيز ${imgs.length} صورة كاروسيل جاهزة للنشر!` });
      setTimeout(() => setStatusMsg(null), 3000);
    } catch {
      setStatusMsg({ text: "تعذر توليد صور الكاروسيل.", isError: true });
    } finally {
      setCarouselLoading(false);
    }
  }

  function downloadSingleCarousel(dataUrl: string, idx: number) {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `carousel-${idx + 1}.png`;
    a.click();
  }

  function downloadAllCarousel() {
    carouselImages.forEach((url, i) => {
      setTimeout(() => downloadSingleCarousel(url, i), i * 320);
    });
  }

  // Day 14: AI 5-Question Exam Builder (appends interactive quiz slides)
  async function handleGenerateAIExam() {
    setExamLoading(true);
    setStatusMsg({ text: "جاري توليد امتحان 5 أسئلة بالذكاء الاصطناعي..." });
    try {
      const res = await fetch("/api/ai/exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: lessonTitle,
          subject,
          grade,
          count: 5,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "تعذر توليد الامتحان");
      const qs = Array.isArray(json.questions) ? json.questions : [];
      if (qs.length === 0) throw new Error("لم يتم توليد أسئلة");

      const baseOrder = slides.length;
      const rows = qs.map((q: Record<string, unknown>, idx: number) => ({
        lesson_id: lessonId,
        order_index: baseOrder + idx,
        layout: "quiz",
        duration: 7,
        title: String(q.title || `سؤال امتحان (${idx + 1})`),
        subtitle: String(q.subtitle || "اختبر فهمك"),
        speaker_notes: String(q.speaker_notes || ""),
        content: {
          customIcon: "target",
          quizQ: String(q.quizQ || ""),
          quizOpts: Array.isArray(q.quizOpts)
            ? q.quizOpts
            : ["الاختيار الأول", "الاختيار الثاني", "الاختيار الثالث"],
          quizCorrect: Number(q.quizCorrect ?? 0),
        },
      }));

      const { data: inserted, error } = await supabase
        .from("slides")
        .insert(rows)
        .select();
      if (error || !inserted) throw new Error(error?.message || "تعذر حفظ الأسئلة");

      const nextSlides = [...slides, ...(inserted as CanvasSlide[])];
      setSlides(nextSlides);
      setActiveIdx(baseOrder);
      setSlideProgress(1);
      setStatusMsg({
        text: `تمت إضافة امتحان من ${inserted.length} أسئلة تفاعلية للدرس! جاهز لبوابة الطالب وملزمة الـ PDF.`,
      });
    } catch (err: unknown) {
      setStatusMsg({
        text: err instanceof Error ? err.message : "تعذر توليد الامتحان.",
        isError: true,
      });
    } finally {
      setExamLoading(false);
    }
  }

  // Day 31: Save & Apply Multi-Client Brand Profile Preset
  function handleSaveBrandPreset() {
    const clean = (newBrandInput || teacherBrand).trim();
    if (!clean) return;
    const next = saveBrandProfile({
      brandName: clean,
      fontId,
      paletteId,
      surface,
    });
    setBrandProfiles(next);
    setTeacherBrand(clean);
    setNewBrandInput("");
    setStatusMsg({ text: `تم حفظ هوية «${clean}» في بروفايلات المصنع!` });
    setTimeout(() => setStatusMsg(null), 2600);
  }

  function applyBrandPreset(bp: BrandProfilePreset) {
    setTeacherBrand(bp.brandName);
    setSurface(bp.surface || "whiteboard");
    patchLessonSettings({ surface: bp.surface || "whiteboard" });
    updateDeckStyle({ fontId: bp.fontId, paletteId: bp.paletteId });
    setStatusMsg({ text: `تم التبديل لهوية «${bp.brandName}» بالكامل!` });
    setTimeout(() => setStatusMsg(null), 2400);
  }

  // Day 56: 1-Tap Production Pacing Presets (Reels / Calm Study / Exam Night)
  function applyPacingPreset(preset: "reels" | "study" | "exam") {
    if (preset === "reels") {
      setAspect("9:16");
      setTransitionMode("wipe");
      patchLessonSettings({ aspect: "9:16", transition_mode: "wipe" });
      setSlides((prev) => prev.map((s) => ({ ...s, duration: 3 })));
      setHighlightSweep(true);
      setKenBurns(true);
      setShowProgressBar(true);
      setHasUnsavedChanges(true);
      setStatusMsg({ text: "⚡ تم تطبيق وضع «ريلز سريع» (9:16 • 3ث/شريحة)!" });
    } else if (preset === "study") {
      setAspect("16:9");
      setTransitionMode("zoom");
      patchLessonSettings({ aspect: "16:9", transition_mode: "zoom" });
      setSlides((prev) => prev.map((s) => ({ ...s, duration: 7 })));
      setHighlightSweep(true);
      setKenBurns(true);
      setShowProgressBar(true);
      setHasUnsavedChanges(true);
      setStatusMsg({ text: "🎓 تم تطبيق وضع «شرح هادي» (16:9 • 7ث/شريحة)!" });
    } else {
      setAspect("16:9");
      setTransitionMode("flip");
      patchLessonSettings({ aspect: "16:9", transition_mode: "flip" });
      setSlides((prev) => prev.map((s) => ({ ...s, duration: 5 })));
      setHighlightSweep(true);
      setKenBurns(true);
      setShowProgressBar(true);
      setSfxEnabled(true);
      setHasUnsavedChanges(true);
      setStatusMsg({ text: "🔥 تم تطبيق وضع «مراجعة ليلة الامتحان» (16:9 • 5ث/شريحة)!" });
    }
    setTimeout(() => setStatusMsg(null), 2600);
  }

  // Day 57: Quick +/- 1s duration nudge on active slide
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName || "";
      const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveCurrentSlide();
        return;
      }
      if (e.key === "Escape" && exportDrawerOpen) {
        setExportDrawerOpen(false);
        return;
      }
      if (isTyping || exporting) return;
      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((v) => !v);
      } else if (e.key === "ArrowLeft") {
        setIsPlaying(false);
        setActiveIdx((i) => Math.min(slides.length - 1, i + 1));
        setSlideProgress(1);
      } else if (e.key === "ArrowRight") {
        setIsPlaying(false);
        setActiveIdx((i) => Math.max(0, i - 1));
        setSlideProgress(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [exportDrawerOpen, exporting, slides.length]);

  function buildFullScriptText() {
    const header = `# ${lessonTitle || "درس شرح"}
المادة: ${subject}${grade ? ` • الصف: ${grade}` : ""}
— ${teacherBrand || "أستاذ موشن PRO"}
`;
    const body = slides
      .map(
        (sl, idx) =>
          `
## شريحة ${idx + 1}: ${sl.title} (${sl.duration || 6}ث)
${
            sl.speaker_notes?.trim() || sl.subtitle || "—"
          }`
      )
      .join("\n");
    return `${header}${body}
`;
  }

  function handleCopyFullScript() {
    const text = buildFullScriptText();
    navigator.clipboard?.writeText(text);
    setStatusMsg({ text: "تم نسخ سكريبت الدرس بالكامل للحافظة!" });
  }

  function handleDownloadLessonScriptMd() {
    const text = buildFullScriptText();
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(lessonTitle || "lesson").replace(/[^\w\u0600-\u06FF-]+/g, "_")}_script.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusMsg({ text: "تم تنزيل سكريبت الدرس الكامل (.md) بنجاح!" });
  }

  function formatSrtTime(totalSec: number) {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = Math.floor(totalSec % 60);
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},000`;
  }

  function formatChapterTime(totalSec: number) {
    const mins = Math.floor(totalSec / 60);
    const secs = Math.floor(totalSec % 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function handleDownloadSrtSubtitles() {
    let cursor = enableBumpers ? 3 : 0;
    const blocks = slides.map((sl, idx) => {
      const dur = Math.max(3, Number(sl.duration) || 6);
      const start = formatSrtTime(cursor);
      const end = formatSrtTime(cursor + dur);
      cursor += dur;
      const caption = (sl.speaker_notes || "").trim() || `${sl.title}${sl.subtitle ? " — " + sl.subtitle : ""}`;
      return `${idx + 1}\n${start} --> ${end}\n${caption}\n`;
    });
    const srt = blocks.join("\n");
    const blob = new Blob(["\uFEFF" + srt], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(lessonTitle || "lesson").replace(/[^\w\u0600-\u06FF-]+/g, "_")}_subtitles.srt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusMsg({ text: "تم تنزيل ملف الترجمة (.srt) جاهز ليوتيوب وكاب كت!" });
  }

  function handleCopyYoutubeChapters() {
    let cursor = enableBumpers ? 3 : 0;
    const lines: string[] = [];
    if (enableBumpers) {
      lines.push(`00:00 المقدمة — ${lessonTitle || "بداية الدرس"}`);
    }
    slides.forEach((sl, idx) => {
      const dur = Math.max(3, Number(sl.duration) || 6);
      lines.push(`${formatChapterTime(cursor)} ${sl.title || `الشريحة ${idx + 1}`}`);
      cursor += dur;
    });
    navigator.clipboard?.writeText(lines.join("\n"));
    setStatusMsg({ text: "تم نسخ فصول وتوقيتات يوتيوب (Chapters) للحافظة!" });
  }

  async function handleStudioAiRewrite(
    instruction: "shorten" | "expand" | "compare" | "table" | "quiz"
  ) {
    const cur = slides[activeIdx];
    if (!cur || rewritingSlideOp) return;
    setRewritingSlideOp(instruction);
    setStatusMsg({ text: "جاري تطوير الشريحة بالذكاء الاصطناعي..." });
    try {
      const res = await fetch("/api/ai/pdf-to-pptx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rewrite",
          slide: cur,
          instruction,
          dialect,
          subject,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.slide) {
        throw new Error(data?.error || "تعذر تطوير الشريحة.");
      }
      const updated = data.slide as Record<string, unknown>;
      const prevContent =
        cur.content && typeof cur.content === "object"
          ? (cur.content as Record<string, unknown>)
          : {};
      const nextContent =
        updated.content && typeof updated.content === "object"
          ? { ...(updated.content as Record<string, unknown>) }
          : {};
      // Preserve deckStyle, audioDataUrl, annotations, customImage, stamp
      if (prevContent.deckStyle) nextContent.deckStyle = prevContent.deckStyle;
      if (prevContent.audioDataUrl) nextContent.audioDataUrl = prevContent.audioDataUrl;
      if (prevContent.annotations) nextContent.annotations = prevContent.annotations;
      if (prevContent.customImage) nextContent.customImage = prevContent.customImage;
      if (prevContent.stamp) nextContent.stamp = prevContent.stamp;

      setSlides((prev) =>
        prev.map((s, idx) =>
          idx === activeIdx
            ? {
                ...s,
                layout: String(updated.layout || s.layout),
                title: String(updated.title || s.title),
                subtitle: String(updated.subtitle ?? s.subtitle),
                speaker_notes: String(updated.speaker_notes ?? s.speaker_notes),
                duration: Number(updated.duration) || s.duration,
                content: nextContent,
              }
            : s
        )
      );
      setHasUnsavedChanges(true);
      setStatusMsg({ text: "تم تطوير الشريحة بالذكاء الاصطناعي بنجاح! اضغط حفظ." });
    } catch (err: unknown) {
      setStatusMsg({
        text: err instanceof Error ? err.message : "تعذر تطوير الشريحة.",
        isError: true,
      });
    } finally {
      setRewritingSlideOp(null);
    }
  }

  function autoTimeSlidesFromNotes() {
    if (slides.length === 0) return;
    setSlides((prev) =>
      prev.map((sl, idx) => {
        const text = (sl.speaker_notes || "").trim() || `${sl.title} ${sl.subtitle || ""}`;
        const words = text.split(/\s+/).filter(Boolean).length;
        const est = idx === 0 ? Math.max(4, Math.min(8, Math.round(words / 2.2) + 2)) : Math.max(4, Math.min(18, Math.round(words / 2.2) + 2));
        return { ...sl, duration: est };
      })
    );
    setHasUnsavedChanges(true);
    setStatusMsg({ text: "تم ضبط مدة كل الشرائح تلقائياً حسب طول سكريبت الشرح! اضغط حفظ." });
  }

  function nudgeActiveDuration(delta: number) {
    setSlides((prev) =>
      prev.map((s, i) =>
        i === activeIdx
          ? { ...s, duration: Math.min(30, Math.max(2, (s.duration || 5) + delta)) }
          : s
      )
    );
    setHasUnsavedChanges(true);
  }

  // Days 32 & 53: Generate YouTube (1280x720) or Reels (1080x1920) Thumbnail PRO PNG
  async function handleGenerateThumbnail(
    mode: "youtube" | "reels",
    overrideStyle?: ThumbnailStyleVariant
  ) {
    const activeStyle = overrideStyle || thumbStyle;
    if (overrideStyle) setThumbStyle(overrideStyle);
    setThumbLoading(true);
    try {
      const firstImg =
        slides.find((s) => typeof s.content?.imageDataUrl === "string" && s.content.imageDataUrl)
          ?.content?.imageDataUrl as string | undefined;
      const url = await renderThumbnailPNG({
        mode,
        title: lessonTitle,
        subject,
        grade,
        brandName: teacherBrand,
        fontId,
        paletteId,
        imageDataUrl: firstImg,
        styleVariant: activeStyle,
      });
      if (url) {
        setThumbPreview({ mode, url });
        setStatusMsg({
          text: mode === "youtube" ? "تم تصميم صورة مصغرة يوتيوب (1280×720)!" : "تم تصميم غلاف ريلز (1080×1920)!",
        });
      }
    } catch {
      setStatusMsg({ text: "تعذر توليد الصورة المصغرة.", isError: true });
    } finally {
      setThumbLoading(false);
    }
  }

  // Day 35: Generate AI YouTube SEO Pack (Title + Description + Chapters + Hashtags)
  async function handleGenerateSeoPack() {
    setSeoLoading(true);
    setStatusMsg({ text: "جاري تجهيز باقة يوتيوب (عنوان + وصف + فصول + هاشتاجات)..." });
    try {
      let elapsed = enableBumpers ? 2 : 0;
      const chapters = slides.map((s, idx) => {
        const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
        const ss = String(Math.floor(elapsed % 60)).padStart(2, "0");
        elapsed += Math.max(2, Number(s.duration) || 6);
        return `${mm}:${ss} ${s.title || `شريحة ${idx + 1}`}`;
      });
      const res = await fetch("/api/ai/seo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: lessonTitle,
          subject,
          grade,
          brandName: teacherBrand,
          chapters,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "تعذر توليد الباقة");
      setSeoPack(json);
      setStatusMsg({ text: "تم تجهيز باقة النشر الاحترافية لليوتيوب والريلز!" });
    } catch (err: unknown) {
      setStatusMsg({
        text: err instanceof Error ? err.message : "تعذر توليد باقة النشر.",
        isError: true,
      });
    } finally {
      setSeoLoading(false);
    }
  }

  async function copyText(txt: string, label: string) {
    try {
      await navigator.clipboard.writeText(txt);
      setStatusMsg({ text: `تم نسخ ${label} بنجاح!` });
      setTimeout(() => setStatusMsg(null), 2000);
    } catch {
      // ignore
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

  // Day 11: Reorder active slide left/right & persist order_index to cloud
  async function moveActiveSlide(dir: -1 | 1) {
    const newIdx = activeIdx + dir;
    if (newIdx < 0 || newIdx >= slides.length) return;
    const copy = [...slides];
    const [moved] = copy.splice(activeIdx, 1);
    copy.splice(newIdx, 0, moved);
    const reindexed = copy.map((s, idx) => ({ ...s, order_index: idx }));
    setSlides(reindexed);
    setActiveIdx(newIdx);
    await Promise.all(
      reindexed.map((s) =>
        supabase.from("slides").update({ order_index: s.order_index }).eq("id", s.id)
      )
    );
    setStatusMsg({ text: `تم نقل الشريحة إلى الترتيب رقم ${newIdx + 1} وحفظه.` });
    setTimeout(() => setStatusMsg(null), 1800);
  }

  // Day 11: Duplicate active slide right after current position
  async function duplicateActiveSlide() {
    const src = slides[activeIdx];
    if (!src) return;
    const insertIdx = activeIdx + 1;
    const { data } = await supabase
      .from("slides")
      .insert({
        lesson_id: lessonId,
        order_index: insertIdx,
        layout: src.layout,
        duration: src.duration,
        title: `${src.title} (نسخة)`,
        subtitle: src.subtitle,
        speaker_notes: src.speaker_notes,
        content: src.content || {},
      })
      .select()
      .single();
    if (data) {
      const cloned = data as CanvasSlide;
      const copy = [...slides];
      copy.splice(insertIdx, 0, cloned);
      const reindexed = copy.map((s, idx) => ({ ...s, order_index: idx }));
      setSlides(reindexed);
      setActiveIdx(insertIdx);
      setSlideProgress(1);
      if (typeof cloned.content?.audioDataUrl === "string" && cloned.content.audioDataUrl) {
        setVoiceMap((prev) => ({ ...prev, [cloned.id]: String(cloned.content.audioDataUrl) }));
      }
      await Promise.all(
        reindexed.map((s) =>
          supabase.from("slides").update({ order_index: s.order_index }).eq("id", s.id)
        )
      );
      setStatusMsg({ text: "تم نسخ الشريحة بالكامل بنجاح!" });
      setTimeout(() => setStatusMsg(null), 2000);
    }
  }

  function updateActive(patch: Partial<CanvasSlide>) {
    const copy = [...slides];
    copy[activeIdx] = { ...copy[activeIdx], ...patch };
    setSlides(copy);
    setHasUnsavedChanges(true);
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

  // Day 8: Upload & auto-compress custom diagram/map image for active slide
  async function handleSlideImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("تعذر قراءة الصورة"));
        reader.readAsDataURL(file);
      });
      const compressed = await new Promise<string>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const maxW = 960;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const c = document.createElement("canvas");
          c.width = Math.round(img.width * scale);
          c.height = Math.round(img.height * scale);
          const ctx = c.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL("image/jpeg", 0.78));
          } else {
            resolve(dataUrl);
          }
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
      });
      updateContent({ imageDataUrl: compressed });
      const updatedLib = saveToMediaLibrary(
        file.name.replace(/\.[^.]+$/, "") || active?.title || "صورة / خريطة",
        compressed
      );
      setMediaLibrary(updatedLib);
      setStatusMsg({
        text: "تمت إضافة الصورة وحفظها في مكتبة الصور لإعادة استخدامها في أي درس! اضغط «حفظ».",
        isError: false,
      });
    } catch {
      setStatusMsg({ text: "تعذر معالجة الصورة المختارة.", isError: true });
    } finally {
      if (slideImgInputRef.current) slideImgInputRef.current.value = "";
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1120]">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  const active = slides[activeIdx];
  const bullets = Array.isArray(active?.content?.bullets) ? (active.content.bullets as string[]) : [];
  const leftItems = Array.isArray(active?.content?.leftItems) ? (active.content.leftItems as string[]) : [];
  const rightItems = Array.isArray(active?.content?.rightItems) ? (active.content.rightItems as string[]) : [];
  const steps = Array.isArray(active?.content?.steps) ? (active.content.steps as string[]) : [];
  const branches = Array.isArray(active?.content?.branches) ? (active.content.branches as string[]) : [];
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
      <input
        ref={slideImgInputRef}
        type="file"
        accept="image/*"
        onChange={handleSlideImageUpload}
        className="hidden"
      />

      <header className="sticky top-0 z-30 bg-[#0b1120] border-b border-[#1e2d4a] px-3 py-2.5">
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
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => {
                if (isPlaying) setIsPlaying(false);
                else {
                  setDrawTool("off");
                  setSlideProgress(0);
                  setIsPlaying(true);
                }
              }}
              disabled={exporting}
              className={`px-3 py-2 rounded-xl font-black text-xs flex items-center gap-1 disabled:opacity-50 ${
                isPlaying ? "bg-rose-500 text-white" : "bg-indigo-500 text-white"
              }`}
            >
              {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? "إيقاف" : "تشغيل"}
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={aiLoading || exporting}
              className="p-2 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 disabled:opacity-50"
              title="صوّر صفحة كتاب وحولها لشرائح"
            >
              <Camera className="w-4 h-4" />
            </button>
            <button
              onClick={() => runAIGenerate()}
              disabled={aiLoading || exporting}
              className="px-2.5 py-2 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 text-slate-950 font-black text-xs flex items-center gap-1 disabled:opacity-50"
            >
              {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              AI
            </button>
            <button
              onClick={saveCurrentSlide}
              disabled={saving || exporting}
              className={`relative px-2.5 py-2 rounded-xl font-black text-xs flex items-center gap-1 disabled:opacity-50 transition ${
                hasUnsavedChanges
                  ? "bg-amber-400 text-slate-950 ring-2 ring-amber-300/70"
                  : "bg-emerald-500 text-slate-950"
              }`}
            >
              <Save className="w-3.5 h-3.5" /> {hasUnsavedChanges ? "حفظ*" : "حفظ"}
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

        {/* De-Cluttered 1-Row Quick Action Bar + Organized Export Drawer */}
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={exporting ? () => { exportCancelRef.current = true; } : exportLessonVideo}
            className={`py-2.5 px-2 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 border shadow ${
              exporting
                ? "bg-rose-500/20 border-rose-500 text-rose-200 animate-pulse"
                : "bg-gradient-to-l from-amber-500 to-orange-500 border-amber-400 text-slate-950"
            }`}
          >
            <Film className="w-4 h-4 shrink-0" />
            <span>{exporting ? "إلغاء التصدير" : "تصدير فيديو"}</span>
          </button>

          <button
            type="button"
            onClick={() => setExportDrawerOpen(true)}
            className="py-2.5 px-2 rounded-2xl bg-[#111a2e] hover:bg-[#16233d] border border-amber-400/40 text-amber-200 font-black text-xs flex items-center justify-center gap-1.5 shadow"
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span>التصدير والمشاركة</span>
          </button>

          <button
            onClick={handleShareStudentLink}
            disabled={exporting}
            className="py-2.5 px-2 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>رابط الطلاب</span>
          </button>
        </div>

        {/* Organized Bottom Sheet Drawer for All Export, Share & AI Marketing Tools */}
        {exportDrawerOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setExportDrawerOpen(false)}
          >
            <div
              className="w-full sm:max-w-lg bg-[#0f172a] border-t sm:border border-[#2a3f66] rounded-t-3xl sm:rounded-3xl p-4 sm:p-5 flex flex-col gap-4 max-h-[85vh] overflow-y-auto shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#1e2d4a] pb-3">
                <div>
                  <h3 className="text-sm font-black text-white">مركز التصدير والمشاركة والـ AI</h3>
                  <p className="text-[11px] font-bold text-amber-300 mt-0.5">
                    ⏱️ إجمالي الفيديو: ~{(() => {
                      const total = slides.reduce((acc, s) => acc + Math.max(3, Number(s.duration) || 6), 0) + (enableBumpers ? 6 : 0);
                      const m = Math.floor(total / 60);
                      const s = total % 60;
                      return m > 0 ? `${m}د ${s}ث` : `${s}ث`;
                    })()} • {slides.length} شريحة
                  </p>
                  <p className="text-[11px] text-slate-400">كل أدواتك مرتبة في مكان واحد من غير زحمة</p>
                </div>
                <button
                  type="button"
                  onClick={() => setExportDrawerOpen(false)}
                  className="p-2 rounded-xl bg-[#16233d] text-slate-300 hover:text-white"
                  title="إغلاق"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Group 1: Files & Decks */}
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-black text-amber-300">ملفات وعروض جاهزة</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); handleExportPPTX(); }}
                    disabled={pptxLoading || exporting}
                    className="py-2.5 px-3 rounded-2xl bg-orange-500/15 border border-orange-400/40 text-orange-200 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {pptxLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Presentation className="w-3.5 h-3.5 shrink-0" />}
                    <span>باوربوينت PPTX</span>
                  </button>
                  <Link
                    href={`/handout/${lessonId}`}
                    onClick={() => setExportDrawerOpen(false)}
                    className="py-2.5 px-3 rounded-2xl bg-indigo-500/15 border border-indigo-400/40 text-indigo-200 font-black text-xs flex items-center justify-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>ملزمة A4 PDF</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); handleExportCarousel(); }}
                    disabled={carouselLoading || exporting}
                    className="py-2.5 px-3 rounded-2xl bg-fuchsia-500/15 border border-fuchsia-400/40 text-fuchsia-200 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {carouselLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LayoutGrid className="w-3.5 h-3.5 shrink-0" />}
                    <span>صور كاروسيل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); exportSlidePNG(); }}
                    disabled={exporting}
                    className="py-2.5 px-3 rounded-2xl bg-[#111a2e] border border-[#2a3f66] text-sky-300 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <ImageDown className="w-3.5 h-3.5 shrink-0" />
                    <span>صورة الشريحة PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); handleCopyFullScript(); }}
                    className="py-2.5 px-3 rounded-2xl bg-[#111a2e] border border-[#2a3f66] text-amber-200 font-black text-xs flex items-center justify-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    <span>نسخ سكريبت الدرس</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); handleDownloadLessonScriptMd(); }}
                    className="py-2.5 px-3 rounded-2xl bg-[#111a2e] border border-[#2a3f66] text-emerald-200 font-black text-xs flex items-center justify-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>تنزيل سكريبت (.md)</span>
                  </button>
                </div>
              </div>

              {/* Group 2: Students & Sharing */}
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-black text-emerald-300">الطلاب والمشاركة</span>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={`/results/${lessonId}`}
                    onClick={() => setExportDrawerOpen(false)}
                    className="py-2.5 px-3 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-300 font-black text-xs flex items-center justify-center gap-1.5"
                  >
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    <span>نتائج ولوحة الشرف</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); handleShareStudentLink(); }}
                    disabled={exporting}
                    className="py-2.5 px-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" />
                    <span>نسخ رابط الطلاب</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); handleShareWhatsApp(); }}
                    disabled={exporting}
                    className="py-2.5 px-3 rounded-2xl bg-green-500/20 border border-green-400/50 text-green-200 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" />
                    <span>مشاركة واتساب</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); handleCopyWhatsAppAnnouncement(); }}
                    disabled={exporting}
                    className="py-2.5 px-3 rounded-2xl bg-[#111a2e] border border-[#2a3f66] text-emerald-200 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <ClipboardCopy className="w-3.5 h-3.5 shrink-0" />
                    <span>نسخ إعلان الدرس</span>
                  </button>
                </div>
                {shareCode && (
                  <button
                    type="button"
                    onClick={() => {
                      setExportDrawerOpen(false);
                      const link = `${window.location.origin}/s/${shareCode}`;
                      const txt = `📚 درس جديد جاهز للمذاكرة والامتحان!

العنوان: ${lessonTitle}
المادة: ${subject}${grade ? ` • ${grade}` : ""}

🎬 شاهد الشرح التفاعلي وحل الامتحان واحصل على شهادة التقدير فوراً من هنا:
${link}

— ${teacherBrand || "أستاذ موشن PRO"}`;
                      window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, "_blank");
                    }}
                    className="w-full py-2.5 px-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 font-black text-xs flex items-center justify-center gap-1.5"
                  >
                    📲 إرسال رابط الدرس والامتحان للطلاب على واتساب
                  </button>
                )}
              </div>

              {/* Group 3: AI & Publishing */}
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-black text-sky-300">أدوات الذكاء الاصطناعي والنشر</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); handleGenerateAIExam(); }}
                    disabled={examLoading || exporting}
                    className="py-2.5 px-3 rounded-2xl bg-teal-500/15 border border-teal-400/40 text-teal-200 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {examLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ListChecks className="w-3.5 h-3.5 shrink-0" />}
                    <span>امتحان 5 أسئلة AI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); handleGenerateSeoPack(); }}
                    disabled={seoLoading || exporting}
                    className="py-2.5 px-3 rounded-2xl bg-red-500/15 border border-red-400/40 text-red-200 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {seoLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Youtube className="w-3.5 h-3.5 shrink-0" />}
                    <span>باقة يوتيوب AI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); handleGenerateThumbnail("youtube"); }}
                    disabled={thumbLoading || exporting}
                    className="py-2.5 px-3 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-200 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <ThumbIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>مصغرة يوتيوب</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); handleGenerateThumbnail("reels"); }}
                    disabled={thumbLoading || exporting}
                    className="py-2.5 px-3 rounded-2xl bg-pink-500/15 border border-pink-400/40 text-pink-200 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <ThumbIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>غلاف ريلز</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); handleDownloadSrtSubtitles(); }}
                    disabled={exporting}
                    className="py-2.5 px-3 rounded-2xl bg-sky-500/15 border border-sky-400/40 text-sky-200 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Subtitles className="w-3.5 h-3.5 shrink-0" />
                    <span>ملف ترجمة (.srt)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setExportDrawerOpen(false); handleCopyYoutubeChapters(); }}
                    disabled={exporting}
                    className="py-2.5 px-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    <span>فصول يوتيوب</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {thumbPreview && (
          <div className="bg-[#111a2e] border border-amber-500/50 rounded-3xl p-4 flex flex-col items-center gap-3">
            <div className="w-full flex items-center justify-between text-xs">
              <span className="font-black text-amber-300">
                🖼️ {thumbPreview.mode === "youtube" ? "صورة مصغرة يوتيوب (1280×720)" : "غلاف ريلز وتيك توك (1080×1920)"}
              </span>
              <button type="button" onClick={() => setThumbPreview(null)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {(
                [
                  ["gold", "👑 كلاسيكي ذهبي"],
                  ["viral", "🔥 فيرال أحمر"],
                  ["science", "🧪 علمي أزرق"],
                ] as const
              ).map(([sv, slbl]) => (
                <button
                  key={sv}
                  type="button"
                  onClick={() => handleGenerateThumbnail(thumbPreview.mode, sv)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-black border ${
                    thumbStyle === sv
                      ? "bg-amber-500 text-slate-950 border-amber-400"
                      : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                  }`}
                >
                  {slbl}
                </button>
              ))}
            </div>
            <img
              src={thumbPreview.url}
              alt="Thumbnail"
              className={`rounded-2xl border border-[#2a3f66] shadow-xl ${thumbPreview.mode === "reels" ? "max-h-72" : "w-full max-w-md"}`}
            />
            <button
              type="button"
              onClick={() => {
                const a = document.createElement("a");
                a.href = thumbPreview.url;
                a.download = `thumbnail-${thumbPreview.mode}.png`;
                a.click();
              }}
              className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs"
            >
              تحميل الصورة المصغرة (PNG)
            </button>
          </div>
        )}

        {seoPack && (
          <div className="bg-[#111a2e] border border-red-400/40 rounded-3xl p-4 flex flex-col gap-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-black text-red-300 flex items-center gap-1.5">
                <Youtube className="w-4 h-4" /> باقة نشر يوتيوب وريلز الجاهزة
              </span>
              <button type="button" onClick={() => setSeoPack(null)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#0b1120] border border-[#2a3f66] rounded-2xl p-3 flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] text-amber-400 font-bold mb-0.5">عنوان اليوتيوب:</div>
                <div className="font-black text-white">{seoPack.ytTitle}</div>
              </div>
              <button type="button" onClick={() => copyText(seoPack.ytTitle, "العنوان")} className="p-1.5 rounded-lg bg-[#16233d] text-sky-300 shrink-0">
                <ClipboardCopy className="w-3.5 h-3.5" />
              </button>
            </div>
            {seoPack.reelHook && (
              <div className="bg-[#0b1120] border border-[#2a3f66] rounded-2xl p-3 flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] text-pink-400 font-bold mb-0.5">جملة أول 3 ثوانٍ للريلز (Hook):</div>
                  <div className="font-bold text-slate-100">{seoPack.reelHook}</div>
                </div>
                <button type="button" onClick={() => copyText(seoPack.reelHook, "الهوك")} className="p-1.5 rounded-lg bg-[#16233d] text-sky-300 shrink-0">
                  <ClipboardCopy className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <div className="bg-[#0b1120] border border-[#2a3f66] rounded-2xl p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-emerald-400 font-bold">الوصف الكامل + الفصول الزمنية + الهاشتاجات:</span>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `${seoPack.description}\n\n⏱️ فصول الفيديو:\n${seoPack.chaptersText}\n\n${seoPack.hashtags.join(" ")}`,
                      "الوصف بالكامل"
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-[11px] flex items-center gap-1"
                >
                  <ClipboardCopy className="w-3 h-3" /> نسخ الكل
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-slate-200 leading-relaxed text-[11px]">
{`${seoPack.description}

⏱️ فصول الفيديو:
${seoPack.chaptersText}

${seoPack.hashtags.join(" ")}`}
              </pre>
            </div>
          </div>
        )}

        {/* Day 13: Carousel PNG Pack Preview & Download Drawer */}
        {carouselImages.length > 0 && (
          <div className="bg-[#111a2e] border border-fuchsia-500/40 rounded-3xl p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-fuchsia-300">
                🖼️ باقة صور الكاروسيل ({carouselImages.length} صور • 1080×1080)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={downloadAllCarousel}
                  className="px-3 py-1.5 rounded-xl bg-fuchsia-500 text-slate-950 font-black text-xs"
                >
                  تحميل كل الصور
                </button>
                <button
                  type="button"
                  onClick={() => setCarouselImages([])}
                  className="p-1.5 rounded-xl bg-[#0b1120] border border-[#2a3f66] text-slate-300"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {carouselImages.map((imgUrl, idx) => (
                <div
                  key={idx}
                  className="shrink-0 w-36 bg-[#0b1120] border border-[#2a3f66] rounded-2xl p-1.5 flex flex-col gap-1.5"
                >
                  <img
                    src={imgUrl}
                    alt={`Slide ${idx + 1}`}
                    className="w-full aspect-square rounded-xl object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => downloadSingleCarousel(imgUrl, idx)}
                    className="w-full py-1 rounded-lg bg-fuchsia-500/20 text-fuchsia-200 text-[11px] font-bold"
                  >
                    تحميل ({idx + 1})
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {exporting && exportStatus && (
          <div className="rounded-xl bg-amber-500/15 border border-amber-400/50 px-4 py-2.5 text-xs font-black text-amber-200 text-center">
            🎬 {exportStatus}
          </div>
        )}

        {shareUrl && (
          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/40 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="truncate text-emerald-200 font-bold" dir="ltr">
              {shareUrl}
            </span>
            <Link
              href={`/s/${shareCode}`}
              target="_blank"
              className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black shrink-0"
            >
              فتح كطالب
            </Link>
          </div>
        )}

        {/* 1080p Whiteboard Canvas Stage */}
        {active && (
          <div className="flex flex-col gap-2">
            <WhiteboardCanvas
              brandName={teacherBrand}
              externalCanvasRef={canvasRef}
              slide={active}
              slideIndex={activeIdx}
              totalSlides={slides.length}
              subject={subject}
              surface={surface}
              aspect={aspect}
              pointerMode={pointerMode}
              transitionMode={transitionMode}
              progress={slideProgress}
              fontId={fontId}
              paletteId={paletteId}
              showSubtitles={showSubtitles}
              highlightSweep={highlightSweep}
              kenBurns={kenBurns}
              showProgressBar={showProgressBar}
              drawTool={drawTool}
              drawColor={drawColor}
              calloutText={calloutText}
              onAddAnnotation={handleAddAnnotation}
            />

            {/* Freehand Pen, Shapes & Callout Toolbar (Single-Row Smooth Scroll) */}
            <div className="flex items-center justify-between gap-2 bg-[#111a2e] border border-[#1e2d4a] rounded-2xl px-3 py-2 overflow-x-auto flex-nowrap">
              <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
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
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setSlideProgress(1);
                    setDrawTool((t) => (t === "arrow" ? "off" : "arrow"));
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1 ${
                    drawTool === "arrow"
                      ? "bg-sky-500 text-slate-950 border-sky-400"
                      : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                  }`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" /> سهم
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setSlideProgress(1);
                    setDrawTool((t) => (t === "circle" ? "off" : "circle"));
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1 ${
                    drawTool === "circle"
                      ? "bg-emerald-500 text-slate-950 border-emerald-400"
                      : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                  }`}
                >
                  <Circle className="w-3.5 h-3.5" /> دائرة
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setSlideProgress(1);
                    setDrawTool((t) => (t === "rect" ? "off" : "rect"));
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1 ${
                    drawTool === "rect"
                      ? "bg-indigo-500 text-white border-indigo-400"
                      : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                  }`}
                >
                  <RectIcon className="w-3.5 h-3.5" /> مربع
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setSlideProgress(1);
                    setDrawTool((t) => (t === "callout" ? "off" : "callout"));
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1 ${
                    drawTool === "callout"
                      ? "bg-fuchsia-500 text-slate-950 border-fuchsia-400"
                      : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                  }`}
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" /> ملاحظة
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
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={clearAnnotations}
                      className="p-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300"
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
                >
                  {sfxEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {drawTool === "callout" && (
              <div className="flex items-center gap-2 bg-[#111a2e] border border-fuchsia-500/40 rounded-2xl px-3 py-2 text-xs">
                <span className="font-black text-fuchsia-300 shrink-0">نص الملاحظة:</span>
                <input
                  type="text"
                  value={calloutText}
                  onChange={(e) => setCalloutText(e.target.value)}
                  placeholder="مثلاً: نهر النيل أو مهم جداً!"
                  className="flex-1 bg-[#0b1120] border border-[#2a3f66] rounded-xl px-2.5 py-1 text-white text-xs"
                />
                <span className="text-[10px] text-slate-400 hidden sm:inline">اضغط على أي مكان بالسبورة لوضعها</span>
              </div>
            )}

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

            {/* Per-Slide Voiceover Recorder */}
            <VoiceRecorderBar
              slideId={active.id}
              speakerNotes={active.speaker_notes || ""}
              audioUrl={voiceMap[active.id]}
              onRecorded={(sid, url, durSec) => {
                setVoiceMap((prev) => ({ ...prev, [sid]: url }));
                updateActive({
                  duration: durSec,
                  content: { ...(active.content || {}), audioDataUrl: url },
                });
                setStatusMsg({
                  text: `تم تسجيل صوتك (${durSec} ثانية) ومزامنته — اضغط «حفظ» لتثبيته للطلاب على السحابة!`,
                });
                setTimeout(() => setStatusMsg(null), 3200);
              }}
              onDeleteAudio={(sid) => {
                setVoiceMap((prev) => {
                  const copy = { ...prev };
                  delete copy[sid];
                  return copy;
                });
                updateContent({ audioDataUrl: "" });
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
                    aspect === a ? "bg-sky-500 text-slate-950" : "text-slate-400"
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
                    pointerMode === m ? "bg-amber-500 text-slate-950" : "text-slate-400"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 sm:flex items-center gap-1 bg-[#0b1120] p-1 rounded-xl border border-[#2a3f66] w-full sm:w-auto">
              {(
                [
                  ["zoom", "🔍 زووم"],
                  ["pan", "🎥 بان"],
                  ["focus", "🎯 فوكس"],
                  ["wipe", "⚡ مسح"],
                  ["fade", "🌫 تلاشي"],
                  ["flip", "🔄 قلب"],
                ] as const
              ).map(([t, label]) => (
                <button
                  key={t}
                  onClick={() => {
                    setTransitionMode(t);
                    patchLessonSettings({ transition_mode: t });
                    if (sfxEnabled) playWhooshSfx();
                  }}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-bold text-center ${
                    transitionMode === t ? "bg-indigo-500 text-white" : "text-slate-400"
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
                  dialect === "egyptian" ? "bg-sky-500 text-slate-950" : "text-slate-400"
                }`}
              >
                مصري
              </button>
              <button
                onClick={() => setDialect("msa")}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold ${
                  dialect === "msa" ? "bg-sky-500 text-slate-950" : "text-slate-400"
                }`}
              >
                فصحى
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowStylePanel((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1 ${
                showStylePanel || fontId !== "cairo" || paletteId !== "auto"
                  ? "bg-fuchsia-500/20 border-fuchsia-400/60 text-fuchsia-200"
                  : "bg-[#0b1120] border-[#2a3f66] text-slate-300"
              }`}
            >
              <Palette className="w-3.5 h-3.5" /> الخط والألوان
            </button>
          </div>

          {showStylePanel && (
            <div className="pt-2 border-t border-[#1e2d4a] flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-400 ml-1">الخط العربي:</span>
                {STUDIO_FONTS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updateDeckStyle({ fontId: f.id })}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border ${
                      fontId === f.id
                        ? "bg-sky-500 text-slate-950 border-sky-400"
                        : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-400 ml-1">باليت الألوان:</span>
                {STUDIO_PALETTES.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => updateDeckStyle({ paletteId: pl.id })}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border flex items-center gap-1.5 ${
                      paletteId === pl.id
                        ? "bg-amber-500/20 text-amber-200 border-amber-400"
                        : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full inline-block"
                      style={{ backgroundColor: pl.swatch }}
                    />
                    {pl.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => updateDeckStyle({ showSubtitles: !showSubtitles })}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1.5 ${
                    showSubtitles
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                      : "bg-[#0b1120] border-[#2a3f66] text-slate-300"
                  }`}
                >
                  <Subtitles className="w-3.5 h-3.5" />
                  {showSubtitles ? "ترجمة الفيديو: مفعّلة ✓" : "تفعيل ترجمة الفيديو (Subtitles)"}
                </button>
                <button
                  type="button"
                  onClick={() => updateDeckStyle({ enableBumpers: !enableBumpers })}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1.5 ${
                    enableBumpers
                      ? "bg-amber-500/20 border-amber-400 text-amber-200"
                      : "bg-[#0b1120] border-[#2a3f66] text-slate-300"
                  }`}
                >
                  <Clapperboard className="w-3.5 h-3.5" />
                  {enableBumpers ? "مقدمة وخاتمة الفيديو: مفعّلة ✓" : "مقدمة وخاتمة الفيديو: مغلقة"}
                </button>
                <button
                  type="button"
                  onClick={previewIntroBumper}
                  disabled={previewingIntro || exporting}
                  className="px-3 py-1.5 rounded-xl text-[11px] font-black border bg-sky-500/20 border-sky-400/60 text-sky-200 disabled:opacity-50"
                >
                  {previewingIntro ? "جاري العرض..." : "🎬 معاينة المقدمة"}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] font-bold text-slate-400 ml-1">دقة تصدير الفيديو:</span>
                {(
                  [
                    ["1080p", "1080p HD (يوتيوب)"],
                    ["720p", "720p خفيف (واتساب)"],
                  ] as const
                ).map(([q, lbl]) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setExportQuality(q)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border ${
                      exportQuality === q
                        ? "bg-amber-500 text-slate-950 border-amber-400"
                        : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEnhanceVoice((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1.5 ${
                    enhanceVoice
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                      : "bg-[#0b1120] border-[#2a3f66] text-slate-300"
                  }`}
                >
                  <Mic2 className="w-3.5 h-3.5" />
                  {enhanceVoice ? "تحسين صوت المدرس (Studio): مفعّل ✓" : "تحسين صوت المدرس: مغلق"}
                </button>
                <button
                  type="button"
                  onClick={() => updateDeckStyle({ highlightSweep: !highlightSweep })}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black border ${
                    highlightSweep
                      ? "bg-yellow-500/20 border-yellow-400 text-yellow-200"
                      : "bg-[#0b1120] border-[#2a3f66] text-slate-300"
                  }`}
                >
                  {highlightSweep ? "🖍 تظليل فوسفوري حي: مفعّل ✓" : "تظليل فوسفوري حي: مغلق"}
                </button>
                <button
                  type="button"
                  onClick={() => updateDeckStyle({ kenBurns: !kenBurns })}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black border ${
                    kenBurns
                      ? "bg-sky-500/20 border-sky-400 text-sky-200"
                      : "bg-[#0b1120] border-[#2a3f66] text-slate-300"
                  }`}
                >
                  {kenBurns ? "🎬 زووم الخرائط (Ken Burns): مفعّل ✓" : "زووم الخرائط: مغلق"}
                </button>
                <button
                  type="button"
                  onClick={() => updateDeckStyle({ showProgressBar: !showProgressBar })}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black border ${
                    showProgressBar
                      ? "bg-purple-500/20 border-purple-400 text-purple-200"
                      : "bg-[#0b1120] border-[#2a3f66] text-slate-300"
                  }`}
                >
                  {showProgressBar ? "📊 شريط تقدم الحلقة: مفعّل ✓" : "شريط تقدم الحلقة: مغلق"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !sfxEnabled;
                    updateDeckStyle({ sfxEnabled: next });
                    if (next) playWhooshSfx();
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black border ${
                    sfxEnabled
                      ? "bg-amber-500/20 border-amber-400 text-amber-200"
                      : "bg-[#0b1120] border-[#2a3f66] text-slate-300"
                  }`}
                >
                  {sfxEnabled ? "🔊 مؤثرات صوتية ناعمة: مفعّلة ✓" : "مؤثرات صوتية: مغلقة"}
                </button>
              </div>
              <div className="pt-2 border-t border-[#1e2d4a] flex flex-col gap-2">
                <div className="text-[11px] font-black text-amber-300">
                  🏷️ بروفايلات العملاء والقنوات (بدّل الهوية بضغطة واحدة):
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newBrandInput}
                    onChange={(e) => setNewBrandInput(e.target.value)}
                    placeholder="اسم قناة / مدرس عميل جديد..."
                    className="flex-1 rounded-xl bg-[#0b1120] border border-[#2a3f66] px-2.5 py-1.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={handleSaveBrandPreset}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs flex items-center gap-1 shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> حفظ
                  </button>
                </div>
                {brandProfiles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {brandProfiles.map((bp) => (
                      <div key={bp.id} className="flex items-center gap-1 bg-[#0b1120] border border-[#2a3f66] rounded-xl px-2 py-1 text-[11px]">
                        <button
                          type="button"
                          onClick={() => applyBrandPreset(bp)}
                          className={`font-black ${teacherBrand === bp.brandName ? "text-amber-300" : "text-slate-200"}`}
                        >
                          {bp.brandName}
                        </button>
                        <button
                          type="button"
                          onClick={() => setBrandProfiles(deleteBrandProfile(bp.id))}
                          className="text-rose-400 hover:text-rose-300 pr-1"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Slide Strip */}
                {/* Days 56 & 57: 1-Tap Pacing Presets + Visual Lesson Timeline Strip */}
        {slides.length > 0 && (
          <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-black text-amber-300">🎬 إخراج سريع:</span>
                <button
                  type="button"
                  onClick={() => applyPacingPreset("reels")}
                  className="px-2.5 py-1 rounded-xl bg-pink-500/15 border border-pink-400/40 text-pink-200 text-[11px] font-black"
                >
                  ⚡ ريلز سريع
                </button>
                <button
                  type="button"
                  onClick={() => applyPacingPreset("study")}
                  className="px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-200 text-[11px] font-black"
                >
                  🎓 شرح هادي
                </button>
                <button
                  type="button"
                  onClick={() => applyPacingPreset("exam")}
                  className="px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px] font-black"
                >
                  🔥 ليلة الامتحان
                </button>
                <button
                  type="button"
                  onClick={autoTimeSlidesFromNotes}
                  className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-[11px] font-black"
                  title="حساب المدة المثالية لكل شريحة تلقائياً حسب طول الكلام"
                >
                  ⏱️ ضبط المدة تلقائياً
                </button>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-200">
                <span>
                  ⏱️{" "}
                  {(() => {
                    const tot = slides.reduce((acc, s) => acc + (s.duration || 5), 0);
                    const mm = Math.floor(tot / 60);
                    const ss2 = tot % 60;
                    return `${mm}:${String(ss2).padStart(2, "0")}`;
                  })()}
                </span>
                <button
                  type="button"
                  onClick={() => nudgeActiveDuration(-1)}
                  className="px-2 py-0.5 rounded-lg bg-[#0b1120] border border-[#2a3f66] text-slate-300"
                >
                  -1ث
                </button>
                <button
                  type="button"
                  onClick={() => nudgeActiveDuration(1)}
                  className="px-2 py-0.5 rounded-lg bg-[#0b1120] border border-[#2a3f66] text-amber-300"
                >
                  +1ث
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1 w-full h-3 rounded-full overflow-hidden bg-[#0b1120] p-0.5">
              {slides.map((s, idx) => (
                <button
                  key={`tl-${s.id}`}
                  type="button"
                  title={`شريحة ${idx + 1}: ${s.duration || 5} ثوانٍ`}
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveIdx(idx);
                    setSlideProgress(1);
                  }}
                  style={{ flexGrow: Math.max(2, s.duration || 5) }}
                  className={`h-full rounded-full transition ${
                    idx === activeIdx
                      ? "bg-amber-400"
                      : voiceMap[s.id]
                      ? "bg-emerald-500/70"
                      : "bg-sky-500/40"
                  }`}
                />
              ))}
            </div>
          </div>
        )}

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
          {slides.length > 1 && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => reorderActiveSlide(-1)}
                disabled={activeIdx === 0}
                title="تقديم الشريحة خطوة"
                className="px-2 py-2 rounded-xl bg-[#111a2e] border border-[#1e2d4a] text-sky-300 text-xs font-black disabled:opacity-35"
              >
                → نقل
              </button>
              <button
                type="button"
                onClick={() => reorderActiveSlide(1)}
                disabled={activeIdx >= slides.length - 1}
                title="تأخير الشريحة خطوة"
                className="px-2 py-2 rounded-xl bg-[#111a2e] border border-[#1e2d4a] text-sky-300 text-xs font-black disabled:opacity-35"
              >
                نقل ←
              </button>
            </div>
          )}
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
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => moveActiveSlide(-1)}
                  disabled={activeIdx === 0}
                  className="p-1.5 rounded-xl bg-[#0b1120] border border-[#2a3f66] text-slate-300 disabled:opacity-35"
                  title="تقديم الشريحة للأمام"
                >
                  <MoveRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveActiveSlide(1)}
                  disabled={activeIdx >= slides.length - 1}
                  className="p-1.5 rounded-xl bg-[#0b1120] border border-[#2a3f66] text-slate-300 disabled:opacity-35"
                  title="تأخير الشريحة للخلف"
                >
                  <MoveLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={duplicateActiveSlide}
                  className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 border border-sky-500/40 text-sky-300 text-xs font-bold flex items-center gap-1"
                  title="نسخ الشريحة"
                >
                  <Copy className="w-3.5 h-3.5" /> نسخ
                </button>
                {slides.length > 1 && (
                  <button
                    onClick={deleteActiveSlide}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> حذف
                  </button>
                )}
              </div>
            </div>

            {/* Day 8: 28-Icon Hand-Drawn Picker + Custom Slide Diagram/Map Uploader */}
            <div className="flex flex-wrap items-center gap-2 bg-[#0b1120] border border-[#2a3f66] rounded-2xl p-2.5">
              <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
                <span className="text-[11px] font-bold text-slate-400 shrink-0">
                  الرسمة:
                </span>
                <select
                  value={String(active.content?.customIcon || "auto")}
                  onChange={(e) => updateContent({ customIcon: e.target.value })}
                  className="flex-1 rounded-xl bg-[#111a2e] border border-[#2a3f66] px-2.5 py-1.5 text-xs font-bold text-sky-300"
                >
                  {ICON_CATALOG.map((ic) => (
                    <option key={ic.id} value={ic.id}>
                      {ic.emoji} {ic.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => slideImgInputRef.current?.click()}
                className="px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-500/40 text-sky-300 text-xs font-extrabold flex items-center gap-1.5"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                {active.content?.imageDataUrl ? "تغيير الصورة/الخريطة" : "إضافة صورة / خريطة"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMediaLibrary(loadMediaLibrary());
                  setShowMediaDrawer((v) => !v);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 ${
                  showMediaDrawer
                    ? "bg-amber-500 text-slate-950 border-amber-400"
                    : "bg-[#111a2e] border-[#2a3f66] text-amber-300"
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" /> مكتبة الصور ({mediaLibrary.length})
              </button>

              {typeof active.content?.imageDataUrl === "string" &&
                active.content.imageDataUrl && (
                  <button
                    type="button"
                    onClick={() => updateContent({ imageDataUrl: "" })}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> إزالة الصورة
                  </button>
                )}
            </div>

            {showMediaDrawer && (
              <div className="rounded-2xl bg-[#0b1120] border border-amber-500/40 p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black text-amber-300">
                    📚 مكتبة الصور والخرائط المحفوظة (اضغط لاختيارها فوراً)
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowMediaDrawer(false)}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {mediaLibrary.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    لم تحفظ أي صور بعد — أي صورة أو خريطة ترفعها ستُحفظ هنا تلقائياً لتستخدمها في أي درس آخر بضغطة واحدة!
                  </p>
                ) : (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {mediaLibrary.map((asset) => (
                      <div
                        key={asset.id}
                        className="shrink-0 w-28 rounded-xl bg-[#111a2e] border border-[#2a3f66] p-1.5 flex flex-col gap-1"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            updateContent({ imageDataUrl: asset.dataUrl });
                            setShowMediaDrawer(false);
                            setStatusMsg({
                              text: `تمت إضافة «${asset.name}» من مكتبتك بنجاح! اضغط «حفظ».`,
                            });
                          }}
                          className="w-full"
                        >
                          <img
                            src={asset.dataUrl}
                            alt={asset.name}
                            className="w-full h-16 object-contain rounded-lg bg-white p-0.5"
                          />
                          <div className="text-[10px] font-bold text-slate-200 truncate mt-1">
                            {asset.name}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMediaLibrary(removeFromMediaLibrary(asset.id))}
                          className="text-[10px] text-rose-400 font-bold"
                        >
                          حذف
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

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
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[11px] font-bold text-amber-300 ml-1">
                    رموز علمية سريعة:
                  </span>
                  {QUICK_FORMULA_SYMBOLS.map((sym) => (
                    <button
                      key={sym.label}
                      type="button"
                      onClick={() =>
                        updateContent({
                          formula: `${String(active.content?.formula || "")}${sym.insert}`,
                        })
                      }
                      className="px-2 py-1 rounded-lg bg-[#0b1120] border border-[#2a3f66] text-[11px] font-black text-sky-300 hover:border-amber-400"
                    >
                      {sym.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={String(active.content?.formula || "")}
                  onChange={(e) => updateContent({ formula: e.target.value })}
                  placeholder="مثلاً: 2H2 + O2 -> 2H2O أو السرعة = \frac{المسافة}{الزمن}"
                  className="rounded-xl bg-[#0b1120] border border-amber-500/40 px-3.5 py-2.5 text-sm text-white"
                />
                {typeof active.content?.formula === "string" && active.content.formula && (
                  <div className="text-[11px] font-bold text-emerald-300 px-2">
                    معاينة علمية: {formatScientificText(active.content.formula)}
                  </div>
                )}
                <input
                  type="text"
                  value={String(active.content?.example || "")}
                  onChange={(e) => updateContent({ example: e.target.value })}
                  placeholder="مثال تطبيقي مباشر"
                  className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2 text-xs text-slate-200"
                />
              </div>
            )}

            {active.layout === "mindmap" && (
              <div className="flex flex-col gap-2">
                <label className="block text-xs font-bold text-amber-300">
                  🧠 الفكرة الرئيسية (في منتصف الخريطة الذهنية)
                </label>
                <input
                  type="text"
                  value={String(active.content?.centerTopic || active.title || "")}
                  onChange={(e) => updateContent({ centerTopic: e.target.value })}
                  placeholder="مثلاً: تضاريس قارة أفريقيا"
                  className="rounded-xl bg-[#0b1120] border border-amber-500/40 px-3.5 py-2.5 text-sm text-white"
                />
                <label className="block text-xs font-bold text-sky-300">
                  فروع الخريطة الذهنية (كل فرع في سطر — حتى 6 فروع)
                </label>
                <textarea
                  rows={4}
                  value={branches.join("\n")}
                  onChange={(e) =>
                    updateContent({ branches: e.target.value.split("\n") })
                  }
                  placeholder={"الجبال\nالهضاب\nالسهول الفيضية\nالسهول الساحلية"}
                  className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] p-3 text-sm text-white"
                />
              </div>
            )}

            {/* Day 46: Animated Educational Stamp Badge Picker */}
            <div className="flex flex-wrap items-center gap-1.5 bg-[#0b1120]/70 border border-[#1e2d4a] rounded-2xl p-2.5">
              <span className="text-[11px] font-black text-amber-300 ml-1">🔖 ختم تعليمي:</span>
              {(
                [
                  ["none", "بدون"],
                  ["exam", "سؤال امتحان!"],
                  ["important", "مهم جداً ★"],
                  ["warning", "انتبه!"],
                  ["golden", "الخلاصة الذهبية"],
                  ["tip", "معلومة سريعة"],
                ] as const
              ).map(([sk, slbl]) => {
                const cur = String(active.content?.stamp || "none");
                return (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => {
                      updateContent({ stamp: sk });
                      if (sk !== "none" && sfxEnabled) playStampSfx();
                    }}
                    className={`px-2 py-1 rounded-xl text-[10px] font-extrabold border ${
                      cur === sk
                        ? "bg-rose-500 text-white border-rose-400"
                        : "bg-[#111a2e] text-slate-300 border-[#2a3f66]"
                    }`}
                  >
                    {slbl}
                  </button>
                );
              })}
            </div>

            {active.layout === "table" && (
              <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                صفوف الجدول (سطر لكل صف، وافصل بين الأعمدة بعلامة |):
                <textarea
                  rows={5}
                  defaultValue={(
                    (Array.isArray(active.content?.tableRows) && active.content.tableRows.length > 0
                      ? (active.content.tableRows as string[][])
                      : [
                          ["وجه المقارنة", "أمريكا الشمالية", "أمريكا الجنوبية"],
                          ["الجبال", "روكي والأبالاش", "الأنديز"],
                          ["السهول الفيضية", "المسيسيبي", "الأمازون ولابلاتا"],
                          ["الهضاب", "لبرادور والمكسيك", "البرازيل وبتاجونيا"],
                        ])
                  )
                    .map((r) => r.join(" | "))
                    .join("\n")}
                  onChange={(e) => {
                    const parsed = e.target.value
                      .split("\n")
                      .map((line) => line.trim())
                      .filter(Boolean)
                      .slice(0, 6)
                      .map((line) => line.split("|").map((c) => c.trim()));
                    updateContent({ tableRows: parsed });
                  }}
                  className="rounded-xl bg-[#0b1120] border border-[#2a3f66] p-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </label>
            )}

            {active.layout === "endscreen" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={String(active.content?.nextLabel || "")}
                  onChange={(e) => updateContent({ nextLabel: e.target.value })}
                  placeholder="نص مربع الفيديو التالي..."
                  className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  value={String(active.content?.playlistLabel || "")}
                  onChange={(e) => updateContent({ playlistLabel: e.target.value })}
                  placeholder="نص مربع قائمة التشغيل..."
                  className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
                />
              </div>
            )}

            {active.layout === "chart" && (
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-extrabold text-amber-300">نوع الرسم البياني:</span>
                  {(
                    [
                      ["bar", "📊 أعمدة"],
                      ["pie", "🥧 دائرة نسب"],
                      ["line", "📈 منحنى"],
                    ] as const
                  ).map(([ct, lbl]) => {
                    const cur = String(active.content?.chartType || "bar");
                    return (
                      <button
                        key={ct}
                        type="button"
                        onClick={() =>
                          updateContent({ chartType: ct })
                        }
                        className={`px-2.5 py-1 rounded-xl text-xs font-black border ${
                          cur === ct
                            ? "bg-amber-500 text-slate-950 border-amber-400"
                            : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                        }`}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>
                <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                  البيانات (سطر لكل قيمة بصيغة: الاسم,الرقم):
                  <textarea
                    rows={4}
                    defaultValue={(
                      (Array.isArray(active.content?.chartData) && active.content.chartData.length > 0
                        ? (active.content.chartData as Array<{ label: string; value: number }>)
                        : [
                            { label: "مصر", value: 85 },
                            { label: "السعودية", value: 72 },
                            { label: "المغرب", value: 64 },
                            { label: "الإمارات", value: 91 },
                          ])
                    )
                      .map((it) => `${it.label},${it.value}`)
                      .join("\n")}
                    onChange={(e) => {
                      const parsed = e.target.value
                        .split("\n")
                        .map((line) => line.trim())
                        .filter(Boolean)
                        .slice(0, 6)
                        .map((line) => {
                          const [label, val] = line.split(/[,،:]/);
                          return {
                            label: (label || "عنصر").trim(),
                            value: Math.max(0, Number(String(val || "0").replace(/[^\d.]/g, "")) || 0),
                          };
                        });
                      updateContent({ chartData: parsed });
                    }}
                    className="rounded-xl bg-[#0b1120] border border-[#2a3f66] p-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </label>
              </div>
            )}

            {active.layout === "bilingual" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <div className="text-[11px] font-black text-amber-300 flex items-center gap-1">
                    <Languages className="w-3.5 h-3.5" /> الجانب العربي (يمين)
                  </div>
                  <input
                    type="text"
                    value={String(active.content?.arText || "")}
                    onChange={(e) => updateContent({ arText: e.target.value })}
                    placeholder="المصطلح أو الجملة بالعربية"
                    className="rounded-xl bg-[#0b1120] border border-amber-500/40 px-3 py-2 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={String(active.content?.arNote || "")}
                    onChange={(e) => updateContent({ arNote: e.target.value })}
                    placeholder="توضيح أو مثال مختصر"
                    className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-slate-200"
                  />
                </div>
                <div className="flex flex-col gap-2" dir="ltr">
                  <div className="text-[11px] font-black text-sky-300">English Side (Left)</div>
                  <input
                    type="text"
                    value={String(active.content?.enText || "")}
                    onChange={(e) => updateContent({ enText: e.target.value })}
                    placeholder="Term or sentence in English"
                    className="rounded-xl bg-[#0b1120] border border-sky-500/40 px-3 py-2 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={String(active.content?.enNote || "")}
                    onChange={(e) => updateContent({ enNote: e.target.value })}
                    placeholder="Short example or phonetic note"
                    className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-slate-200"
                  />
                </div>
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

            {/* Pack J (v77): Compact Single-Row Per-Slide AI Magic Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap py-1">
              <span className="shrink-0 text-[11px] font-black text-amber-300">✨ AI للشريحة:</span>
              {(
                [
                  { id: "shorten", label: "اختصرها" },
                  { id: "expand", label: "وسّع الشرح" },
                  { id: "compare", label: "→ مقارنة" },
                  { id: "table", label: "→ جدول" },
                  { id: "quiz", label: "→ سؤال" },
                ] as const
              ).map((op) => (
                <button
                  key={op.id}
                  type="button"
                  disabled={rewritingSlideOp !== null}
                  onClick={() => handleStudioAiRewrite(op.id)}
                  className="shrink-0 px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 hover:bg-amber-500/25 text-[11px] font-black flex items-center gap-1 disabled:opacity-50"
                >
                  {rewritingSlideOp === op.id ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : null}
                  {op.label}
                </button>
              ))}
            </div>

            <div>
              {(() => {
                const words = (active.speaker_notes || "").trim().split(/\s+/).filter(Boolean).length;
                const estSec = words > 0 ? Math.max(4, Math.min(18, Math.round(words / 2.2) + 2)) : active.duration || 6;
                return (
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-xs font-bold text-amber-300">
                      🎙️ سكريبت المدرس (ملقّن الشريحة)
                    </label>
                    <div className="flex items-center gap-1.5 text-[10px] font-black">
                      <span className="text-slate-400">
                        {words} كلمة • ~{estSec}ث
                      </span>
                      {words > 0 && estSec !== active.duration && (
                        <button
                          type="button"
                          onClick={() => updateActive({ duration: estSec })}
                          className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-300"
                        >
                          ضبط {estSec}ث
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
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
