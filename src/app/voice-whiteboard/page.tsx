"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Mic,
  Square,
  Upload,
  Sparkles,
  Play,
  Pause,
  Download,
  Loader2,
  Hand,
  Subtitles,
  RotateCcw,
} from "lucide-react";
import { AVATAR_STYLE_OPTIONS, AvatarStyle } from "@/lib/teacherAvatarEngine";
import {
  renderLessonSummaryPoster,
  renderVoiceWhiteboardFrame,
  SKETCH_OPTIONS,
  VoiceWhiteboardScene,
  WhiteboardSurface,
} from "@/lib/whiteboardSketchEngine";

export default function VoiceWhiteboardPage() {
  const router = useRouter();
  const [lessonTitle, setLessonTitle] = useState("");
  const [subject, setSubject] = useState("دراسات اجتماعية");
  const [brandName, setBrandName] = useState("أ/ عبدالرحمن أحمد");
  const [surface, setSurface] = useState<WhiteboardSurface>("whiteboard");
  const [showHand, setShowHand] = useState(true);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [aspectMode, setAspectMode] = useState<"16:9" | "9:16">("16:9");
  const [cameraZoom, setCameraZoom] = useState(true);
  const [transitionMode, setTransitionMode] = useState<"eraser" | "slide_pan" | "fade">("eraser");
  const [penStyle, setPenStyle] = useState<"marker" | "highlighter">("marker");
  const [studioVoiceClean, setStudioVoiceClean] = useState(true);
  const [showWaveform, setShowWaveform] = useState(true);
  const [avatarStyle, setAvatarStyle] = useState<AvatarStyle>("classic");
  const [generatingAiArt, setGeneratingAiArt] = useState(false);
  const [teleSlides, setTeleSlides] = useState<Array<{ title: string; notes: string }>>([]);
  const [teleIdx, setTeleIdx] = useState(0);

  // Auto-load PowerPoint Teleprompter when sent from /pdf-to-pptx
  useEffect(() => {
    try {
      const raw = localStorage.getItem("ostaz_pptx_to_whiteboard_teleprompter");
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        deckTitle?: string;
        subject?: string;
        brandName?: string;
        slides?: Array<{ title: string; notes: string }>;
      };
      if (Array.isArray(parsed?.slides) && parsed.slides.length > 0) {
        setTeleSlides(parsed.slides);
        if (parsed.deckTitle) setLessonTitle(parsed.deckTitle);
        if (parsed.subject) setSubject(parsed.subject);
        if (parsed.brandName) setBrandName(parsed.brandName);
      }
    } catch {
      // ignore
    }
  }, []);

  // Audio recording / upload state
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string>("");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(0);

  // Generation & playback state
  const [analyzing, setAnalyzing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const [scenes, setScenes] = useState<VoiceWhiteboardScene[]>([]);
  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const recChunksRef = useRef<Blob[]>([]);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const freqBufRef = useRef<Uint8Array | null>(null);

  // Draw frame whenever time/settings/scenes change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let liveLevels: number[] | undefined;
    if (playing && analyserRef.current && freqBufRef.current) {
      analyserRef.current.getByteFrequencyData(freqBufRef.current as Parameters<AnalyserNode["getByteFrequencyData"]>[0]);
      liveLevels = Array.from(freqBufRef.current.slice(0, 22)).map((v) => v / 255);
    }
    renderVoiceWhiteboardFrame({
      ctx,
      W: canvas.width,
      H: canvas.height,
      scenes,
      currentSec,
      totalDuration: audioDuration || (scenes.length ? scenes[scenes.length - 1].endSec : 1),
      surface,
      brandName,
      showHand,
      showSubtitles,
      cameraZoom,
      transitionMode,
      penStyle,
      showWaveform,
      audioLevels: liveLevels,
      avatarStyle,
    });
  }, [scenes, currentSec, audioDuration, surface, brandName, showHand, showSubtitles, aspectMode, cameraZoom, transitionMode, penStyle, showWaveform, avatarStyle]);

  // Animation loop synced strictly to the teacher's real voice audio clock
  useEffect(() => {
    if (!playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    const tick = () => {
      const el = audioRef.current;
      if (el) {
        setCurrentSec(el.currentTime);
        if (el.ended) {
          setPlaying(false);
          return;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  async function startRecording() {
    setErrMsg(null);
    setOkMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";
      const mr = mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);
      recChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recChunksRef.current, {
          type: mr.mimeType || "audio/webm",
        });
        loadAudioBlob(blob);
      };
      mediaRecRef.current = mr;
      mr.start(300);
      setRecording(true);
      setRecSeconds(0);
      recTimerRef.current = setInterval(() => {
        setRecSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setErrMsg("تعذر فتح المايكروفون — تأكد من السماح للمتصفح بالوصول للمايكروفون أو ارفع ملفاً صوتياً.");
    }
  }

  function stopRecording() {
    if (recTimerRef.current) clearInterval(recTimerRef.current);
    if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
      mediaRecRef.current.stop();
    }
    setRecording(false);
  }

  function loadAudioBlob(blob: Blob) {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    const url = URL.createObjectURL(blob);
    setAudioBlob(blob);
    setAudioUrl(url);
    setScenes([]);
    setCurrentSec(0);
    setPlaying(false);
    const probe = new Audio(url);
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setAudioDuration(probe.duration);
      } else {
        setAudioDuration(Math.max(5, recSeconds));
      }
    };
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3.8 * 1024 * 1024) {
      setErrMsg("حجم الملف الصوتي كبير (الحد الأقصى 3.8MB للتحليل السريع — حوالي 3-5 دقائق بصيغة MP3/M4A/WebM).");
      return;
    }
    setErrMsg(null);
    loadAudioBlob(file);
  }

  async function handleGenerateWhiteboard() {
    if (!audioBlob) {
      setErrMsg("سجّل شرحك بصوتك أو ارفع ملفاً صوتياً أولاً.");
      return;
    }
    setAnalyzing(true);
    setErrMsg(null);
    setOkMsg(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () =>
          resolve(typeof reader.result === "string" ? reader.result : "");
        reader.onerror = () => reject(new Error("تعذر قراءة الملف الصوتي."));
        reader.readAsDataURL(audioBlob);
      });

      const dur =
        audioRef.current &&
        Number.isFinite(audioRef.current.duration) &&
        audioRef.current.duration > 0
          ? audioRef.current.duration
          : audioDuration || Math.max(8, recSeconds);
      setAudioDuration(dur);

      let data: { detectedTitle?: string; scenes?: VoiceWhiteboardScene[]; error?: string } = {};
      let lastVoiceErr = "تعذر تحويل الصوت إلى وايت بورد.";
      for (let attempt = 1; attempt <= 3; attempt++) {
        const res = await fetch("/api/ai/voice-to-whiteboard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            audioBase64: base64,
            mimeType: audioBlob.type || "audio/webm",
            durationSec: dur,
            subject,
            lessonTitle,
          }),
        });
        const rawTxt = await res.text();
        try {
          data = rawTxt ? JSON.parse(rawTxt) : {};
        } catch {
          if (attempt < 3) {
            await new Promise((r) => setTimeout(r, attempt * 2400));
            continue;
          }
          throw new Error("ضغط لحظي على السيرفر — جرّب إعادة المحاولة بعد لحظات.");
        }
        if (res.ok) break;
        lastVoiceErr = String(data?.error || `خطأ (${res.status})`);
        if ((res.status === 503 || res.status === 429 || /high demand|overloaded/i.test(lastVoiceErr)) && attempt < 3) {
          await new Promise((r) => setTimeout(r, attempt * 2400));
          continue;
        }
        throw new Error(lastVoiceErr);
      }

      if (data.detectedTitle && !lessonTitle.trim()) {
        setLessonTitle(data.detectedTitle);
      }
      setScenes(data.scenes || []);
      setSelectedSceneIdx(0);
      setCurrentSec(0);
      setOkMsg(`✅ تم تحويل صوتك إلى ${data.scenes?.length || 0} مشهد وايت بورد مرسوم يدوياً ومتزامن بالثانية!`);
    } catch (e: unknown) {
      setErrMsg(e instanceof Error ? e.message : "حدث خطأ أثناء التحليل.");
    } finally {
      setAnalyzing(false);
    }
  }

  function togglePlay() {
    const el = audioRef.current;
    if (!el || scenes.length === 0) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      if (el.ended) el.currentTime = 0;
      el.play().catch(() => {});
      setPlaying(true);
    }
  }

  function handleConvertToPowerPoint() {
    if (scenes.length === 0) return;
    try {
      const builtSlides = [
        {
          id: `wb-cover-${Date.now()}`,
          order_index: 0,
          layout: "cover",
          duration: 5,
          title: lessonTitle || scenes[0]?.headline || "شرح الدرس",
          subtitle: `${subject} • ${brandName}`,
          icon: "sparkles",
          speaker_notes: scenes[0]?.subtitle || "",
          content: {},
        },
        ...scenes.map((sc, idx) => ({
          id: `wb-slide-${Date.now()}-${idx + 1}`,
          order_index: idx + 1,
          layout: idx % 3 === 1 && (sc.arrowFlow?.length || 0) >= 2 ? "timeline" : "bullets",
          duration: Math.max(5, Math.round(sc.endSec - sc.startSec)),
          title: sc.headline,
          subtitle: sc.highlightWord || subject,
          icon: "bulb",
          speaker_notes: sc.subtitle || sc.keywords.join(" — "),
          content: {
            bullets: sc.keywords,
            steps: sc.arrowFlow?.length ? sc.arrowFlow : sc.keywords,
            sceneBgUrl: sc.customImageUrl || undefined,
          },
        })),
      ];
      localStorage.setItem(
        "ostaz_pdf_pptx_draft_v3",
        JSON.stringify({
          deckTitle: lessonTitle || scenes[0]?.headline || "عرض شرح صوتي",
          deckSummary: `عرض بوربوينت محوّل تلقائياً من شرحك الصوتي (${scenes.length} مشهد).`,
          subject,
          grade: "الثالث الإعدادي",
          brandName,
          slides: builtSlides,
        })
      );
      router.push("/pdf-to-pptx?from=whiteboard");
    } catch {
      setErrMsg("تعذر تحويل الشرح الصوتي إلى عرض بوربوينت.");
    }
  }

  async function handleExportVideo() {
    const canvas = canvasRef.current;
    const el = audioRef.current;
    if (!canvas || !el || scenes.length === 0 || exporting) return;

    setExporting(true);
    setExportPct(0);
    setErrMsg(null);
    setOkMsg(null);

    try {
      // Connect teacher's real audio element to MediaStreamDestination (ZERO background music)
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        await audioCtxRef.current.resume();
      }
      if (!audioSourceRef.current) {
        const ctxA = audioCtxRef.current;
        audioSourceRef.current = ctxA.createMediaElementSource(el);
        audioDestRef.current = ctxA.createMediaStreamDestination();
        const analyser = ctxA.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.78;
        analyserRef.current = analyser;
        freqBufRef.current = new Uint8Array(analyser.frequencyBinCount);
        if (studioVoiceClean) {
          // Real Broadcast Studio Voice Mastering (ZERO background music)
          const hp = ctxA.createBiquadFilter();
          hp.type = "highpass";
          hp.frequency.value = 85;
          const presence = ctxA.createBiquadFilter();
          presence.type = "peaking";
          presence.frequency.value = 3200;
          presence.Q.value = 1.1;
          presence.gain.value = 3.5;
          const comp = ctxA.createDynamicsCompressor();
          comp.threshold.value = -20;
          comp.knee.value = 18;
          comp.ratio.value = 3.5;
          comp.attack.value = 0.005;
          comp.release.value = 0.15;
          audioSourceRef.current.connect(hp);
          hp.connect(presence);
          presence.connect(comp);
          comp.connect(analyser);
          analyser.connect(audioDestRef.current);
          analyser.connect(ctxA.destination);
        } else {
          audioSourceRef.current.connect(analyser);
          analyser.connect(audioDestRef.current);
          analyser.connect(ctxA.destination);
        }
      }

      const canvasStream = canvas.captureStream(30);
      const audioTracks = audioDestRef.current?.stream.getAudioTracks() || [];
      const combined = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...audioTracks,
      ]);

      const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
        ? "video/webm;codecs=vp8,opus"
        : "video/webm";

      const recorder = new MediaRecorder(combined, {
        mimeType: mime,
        videoBitsPerSecond: 3_500_000,
      });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const totalDur = Math.max(
        1,
        audioDuration || scenes[scenes.length - 1].endSec
      );

      const donePromise = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });

      el.pause();
      el.currentTime = 0;
      setCurrentSec(0);
      recorder.start(250);
      await el.play();
      setPlaying(true);

      const ctx = canvas.getContext("2d");
      await new Promise<void>((resolve) => {
        const pump = () => {
          if (ctx) {
            let expLevels: number[] | undefined;
            if (analyserRef.current && freqBufRef.current) {
              analyserRef.current.getByteFrequencyData(freqBufRef.current as Parameters<AnalyserNode["getByteFrequencyData"]>[0]);
              expLevels = Array.from(freqBufRef.current.slice(0, 22)).map((v) => v / 255);
            }
            renderVoiceWhiteboardFrame({
              ctx,
              W: canvas.width,
              H: canvas.height,
              scenes,
              currentSec: el.currentTime,
              totalDuration: totalDur,
              surface,
              brandName,
              showHand,
              showSubtitles,
              cameraZoom,
              transitionMode,
              penStyle,
              showWaveform,
              audioLevels: expLevels,
              avatarStyle,
            });
          }
          setCurrentSec(el.currentTime);
          setExportPct(Math.min(99, Math.round((el.currentTime / totalDur) * 100)));
          if (el.ended || el.currentTime >= totalDur - 0.05) {
            resolve();
            return;
          }
          requestAnimationFrame(pump);
        };
        requestAnimationFrame(pump);
      });

      el.pause();
      setPlaying(false);
      recorder.stop();
      await donePromise;

      const outBlob = new Blob(chunks, { type: mime });
      const dlUrl = URL.createObjectURL(outBlob);
      const a = document.createElement("a");
      const safeTitle = (lessonTitle || "ostaz-whiteboard-voice")
        .replace(/[\\/:*?"<>|]/g, "")
        .slice(0, 40);
      a.href = dlUrl;
      a.download = `${safeTitle}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(dlUrl), 3000);
      setExportPct(100);
      setOkMsg("✅ تم تصدير فيديو الوايت بورد أنيميشن بصوتك الحقيقي بنجاح!");
    } catch (e: unknown) {
      setErrMsg(e instanceof Error ? e.message : "تعذر تصدير الفيديو.");
    } finally {
      setExporting(false);
    }
  }

  async function handleGenerateAiSceneArt() {
    const sc = scenes[selectedSceneIdx];
    if (!sc || generatingAiArt) return;
    setGeneratingAiArt(true);
    setErrMsg(null);
    setOkMsg(null);
    try {
      const res = await fetch("/api/ai/slide-scene", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: sc.headline,
          subtitle: (sc.keywords || []).join(" — "),
          subject: subject || "دراسات اجتماعية",
          imagePrompt: `${sc.headline} — ${(sc.keywords || []).slice(0, 2).join(", ")}`,
          isLight: surface !== "chalkboard",
        }),
      });
      const txt = await res.text();
      const data = JSON.parse(txt);
      if (!res.ok || !data.imageUrl) {
        throw new Error(data.error || "تعذر توليد الرسمة للمشهد.");
      }
      setScenes((prev) =>
        prev.map((item, i) =>
          i === selectedSceneIdx ? { ...item, customImageUrl: data.imageUrl } : item
        )
      );
      setOkMsg("🎨 تم توليد رسمة AI مخصصة لهذا المشهد وتكشفها اليد تدريجياً!");
    } catch (e: unknown) {
      setErrMsg(e instanceof Error ? e.message : "تعذر توليد الرسمة.");
    } finally {
      setGeneratingAiArt(false);
    }
  }

  function handleUploadScenePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      setScenes((prev) =>
        prev.map((item, i) =>
          i === selectedSceneIdx ? { ...item, customImageUrl: dataUrl } : item
        )
      );
      setOkMsg("🖼️ تم إضافة صورتك/خريطتك للمشهد بنجاح!");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function handleExportSummaryPoster() {
    if (scenes.length === 0) return;
    const pngUrl = renderLessonSummaryPoster({
      lessonTitle: lessonTitle || scenes[0]?.headline || "ملخص الدرس",
      subject,
      brandName,
      scenes,
      surface,
    });
    if (!pngUrl) return;
    const a = document.createElement("a");
    const safe = (lessonTitle || "ostaz-lesson-poster").replace(/[\\/:*?"<>|]/g, "").slice(0, 38);
    a.href = pngUrl;
    a.download = `${safe}-poster.png`;
    a.click();
    setOkMsg("🖼️ تم تحميل بوستر ملخص الدرس (1080×1920 HD) جاهز للواتساب والتليجرام!");
  }

  function handleAddScene() {
    const lastEnd = scenes.length ? scenes[scenes.length - 1].endSec : 0;
    const newSc: VoiceWhiteboardScene = {
      startSec: Number(lastEnd.toFixed(1)),
      endSec: Number((lastEnd + 6).toFixed(1)),
      headline: `محور جديد #${scenes.length + 1}`,
      keywords: ["نقطة شرح أولى", "نقطة شرح ثانية"],
      highlightWord: "معلومة هامة",
      sketchType: "lightbulb_idea",
      subtitle: "",
    };
    setScenes((prev) => [...prev, newSc]);
    setSelectedSceneIdx(scenes.length);
  }

  function handleDeleteScene() {
    if (scenes.length <= 1) return;
    setScenes((prev) => prev.filter((_, i) => i !== selectedSceneIdx));
    setSelectedSceneIdx((i) => Math.max(0, i - 1));
  }

  const activeEditScene = scenes[selectedSceneIdx];

  return (
    <main className="min-h-screen bg-[#070b14] text-white pb-16">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0b1120]/95 backdrop-blur border-b border-[#1e2d4a] px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard"
            className="w-9 h-9 rounded-xl bg-[#111a2e] border border-[#2a3f66] flex items-center justify-center text-slate-300 hover:text-amber-300"
          >
            <ArrowRight className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-black text-white">
                وايت بورد أنيميشن بصوتك
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black">
                v16.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              سجّل شرحك بصوتك ← رسم يدوي متزامن بالثانية (بدون موسيقى)
            </p>
          </div>
        </div>
        {scenes.length > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportSummaryPoster}
              className="px-3 py-2 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 font-black text-xs hidden sm:flex items-center gap-1"
              title="تصدير بوستر ملخص الدرس 1080x1920 للواتساب والتليجرام"
            >
              <span>🖼️ بوستر ملخص</span>
            </button>
            <button
              type="button"
              onClick={handleConvertToPowerPoint}
              className="px-3 py-2 rounded-xl bg-amber-400/20 border border-amber-400/50 text-amber-200 font-black text-xs hidden sm:flex items-center gap-1"
              title="حوّل نفس الشرح الصوتي لعرض بوربوينت جاهز للتنزيل"
            >
              <span>📊 حوّله لبوربوينت</span>
            </button>
          <button
            type="button"
            onClick={handleExportVideo}
            disabled={exporting}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-l from-emerald-500 to-teal-600 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg disabled:opacity-50"
          >
            {exporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{exportPct}%</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>تصدير الفيديو</span>
              </>
            )}
          </button>
          </div>
        )}
      </header>

      <div className="max-w-4xl mx-auto px-3 sm:px-6 pt-4 flex flex-col gap-4">
        {errMsg && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-xs text-rose-200 font-bold">
            {errMsg}
          </div>
        )}
        {okMsg && (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 px-4 py-3 text-xs text-emerald-200 font-bold">
            {okMsg}
          </div>
        )}

        {/* PowerPoint Live Teleprompter (auto-loaded when sent from /pdf-to-pptx) */}
        {teleSlides.length > 0 && (
          <section className="bg-gradient-to-l from-amber-500/15 via-[#111a2e] to-[#111a2e] border border-amber-400/45 rounded-3xl p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-black text-amber-300">
                📖 سكريبت البوربوينت الجاهز للقراءة أثناء التسجيل (شريحة {teleIdx + 1} من {teleSlides.length})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTeleIdx((i) => Math.max(0, i - 1))}
                  disabled={teleIdx === 0}
                  className="px-2.5 py-1 rounded-lg bg-[#0b1120] border border-[#2a3f66] text-[11px] font-bold disabled:opacity-40"
                >
                  السابق
                </button>
                <button
                  type="button"
                  onClick={() => setTeleIdx((i) => Math.min(teleSlides.length - 1, i + 1))}
                  disabled={teleIdx >= teleSlides.length - 1}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-black disabled:opacity-40"
                >
                  الشريحة التالية ←
                </button>
              </div>
            </div>
            <div className="rounded-2xl bg-[#0b1120] border border-[#1e2d4a] p-3">
              <div className="text-sm font-black text-white mb-1">{teleSlides[teleIdx]?.title}</div>
              <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                {teleSlides[teleIdx]?.notes || "اشرح هذه الشريحة بأسلوبك الطبيعي بصوتك!"}
              </p>
            </div>
          </section>
        )}

        {/* Step 1: Record or Upload Teacher Voice */}
        <section className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAspectMode("16:9")}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-black border ${
                aspectMode === "16:9"
                  ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                  : "bg-[#0b1120] border-[#2a3f66] text-slate-400"
              }`}
            >
              📺 16:9 يوتيوب (HD)
            </button>
            <button
              type="button"
              onClick={() => setAspectMode("9:16")}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-black border ${
                aspectMode === "9:16"
                  ? "bg-amber-500/20 border-amber-400 text-amber-200"
                  : "bg-[#0b1120] border-[#2a3f66] text-slate-400"
              }`}
            >
              📱 9:16 ريلز / تيك توك
            </button>
            <button
              type="button"
              onClick={() => setCameraZoom((z) => !z)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-black border ${
                cameraZoom
                  ? "bg-sky-500/20 border-sky-400 text-sky-200"
                  : "bg-[#0b1120] border-[#2a3f66] text-slate-400"
              }`}
            >
              🎥 كاميرا Pan & Zoom: {cameraZoom ? "مفعّلة" : "متوقفة"}
            </button>
            <button
              type="button"
              onClick={() =>
                setTransitionMode((m) =>
                  m === "eraser" ? "slide_pan" : m === "slide_pan" ? "fade" : "eraser"
                )
              }
              className="px-3 py-1.5 rounded-xl text-[11px] font-black border bg-purple-500/20 border-purple-400/50 text-purple-200"
            >
              {transitionMode === "eraser"
                ? "🧽 انتقال: مسح بالبشورة"
                : transitionMode === "slide_pan"
                ? "🎬 انتقال: سحب السبورة"
                : "✨ انتقال: ناعم"}
            </button>
            <button
              type="button"
              onClick={() => setPenStyle((s) => (s === "marker" ? "highlighter" : "marker"))}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-black border ${
                penStyle === "highlighter"
                  ? "bg-yellow-400/20 border-yellow-400 text-yellow-200"
                  : "bg-[#0b1120] border-[#2a3f66] text-slate-300"
              }`}
            >
              {penStyle === "highlighter" ? "✨ هايلايتر فوسفوري" : "🖊️ ماركر سبورة"}
            </button>
            <button
              type="button"
              onClick={() => setStudioVoiceClean((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-black border ${
                studioVoiceClean
                  ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                  : "bg-[#0b1120] border-[#2a3f66] text-slate-400"
              }`}
            >
              🎙️ تنقية صوت استوديو: {studioVoiceClean ? "مفعّلة" : "عادي"}
            </button>
            <button
              type="button"
              onClick={() => setShowWaveform((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-black border ${
                showWaveform
                  ? "bg-sky-500/20 border-sky-400 text-sky-200"
                  : "bg-[#0b1120] border-[#2a3f66] text-slate-400"
              }`}
            >
              〰️ موجات الصوت: {showWaveform ? "مفعّلة" : "مخفية"}
            </button>
            <select
              value={avatarStyle}
              onChange={(e) => setAvatarStyle(e.target.value as AvatarStyle)}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-black border bg-indigo-500/20 border-indigo-400/50 text-indigo-200 focus:outline-none"
              title="شخصية المدرس المتحركة المتزامنة مع صوتك"
            >
              {AVATAR_STYLE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-[#0b1120] text-white">
                  {opt.label}
                </option>
              ))}
            </select>
            {scenes.length > 0 && (
              <button
                type="button"
                onClick={handleExportSummaryPoster}
                className="sm:hidden px-3 py-1.5 rounded-xl text-[11px] font-black border bg-sky-500/20 border-sky-400 text-sky-200"
              >
                🖼️ بوستر ملخص HD
              </button>
            )}
            {scenes.length > 0 && (
              <button
                type="button"
                onClick={handleConvertToPowerPoint}
                className="sm:hidden px-3 py-1.5 rounded-xl text-[11px] font-black border bg-amber-400/20 border-amber-400 text-amber-200"
              >
                📊 حوّل لبوربوينت (.pptx)
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              placeholder="عنوان الدرس (اختياري — يُستنتج تلقائياً)"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            />
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="المادة (مثال: دراسات اجتماعية)"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            />
            <input
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="اسمك على السبورة"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!recording ? (
              <button
                type="button"
                onClick={startRecording}
                className="py-4 px-4 rounded-2xl bg-gradient-to-l from-rose-500 to-orange-500 hover:brightness-110 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xl transition"
              >
                <Mic className="w-5 h-5" />
                <span>🎙️ ابدأ تسجيل شرحك بصوتك</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="py-4 px-4 rounded-2xl bg-rose-600 animate-pulse text-white font-black text-sm flex items-center justify-center gap-2 shadow-xl"
              >
                <Square className="w-5 h-5 fill-white" />
                <span>
                  إيقاف التسجيل ({Math.floor(recSeconds / 60)}:
                  {String(recSeconds % 60).padStart(2, "0")})
                </span>
              </button>
            )}

            <label className="py-4 px-4 rounded-2xl bg-[#0b1120] border-2 border-dashed border-[#2a3f66] hover:border-amber-400 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition">
              <Upload className="w-4 h-4 text-amber-400" />
              <span>📁 أو ارفع تسجيل صوتي جاهز (MP3 / M4A / WAV)</span>
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {audioUrl && (
            <div className="bg-[#0b1120] border border-[#1e2d4a] rounded-2xl p-3 flex flex-col sm:flex-row items-center gap-3">
              <audio
                ref={audioRef}
                src={audioUrl}
                controls
                crossOrigin="anonymous"
                className="w-full sm:flex-1 h-10"
              />
              <button
                type="button"
                onClick={handleGenerateWhiteboard}
                disabled={analyzing}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-gradient-to-l from-amber-400 to-orange-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg disabled:opacity-50 shrink-0"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري سماع صوتك ورسم السبورة...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>✨ حوّل صوتي لوايت بورد أنيميشن</span>
                  </>
                )}
              </button>
            </div>
          )}
        </section>

        {/* Step 2: Live HD Whiteboard Animation Stage */}
        {scenes.length > 0 && (
          <section className="flex flex-col gap-3">
            <div className="rounded-3xl overflow-hidden border border-[#2a3f66] shadow-2xl bg-white relative">
              <canvas
                ref={canvasRef}
                width={aspectMode === "9:16" ? 720 : 1280}
                height={aspectMode === "9:16" ? 1280 : 720}
                className={
                  aspectMode === "9:16"
                    ? "w-full max-w-[380px] mx-auto aspect-[9/16] block"
                    : "w-full aspect-video block"
                }
              />
            </div>

            {/* Playback + Style Controls */}
            <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5"
                >
                  {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{playing ? "إيقاف مؤقت" : "تشغيل مع صوتك"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (audioRef.current) audioRef.current.currentTime = 0;
                    setCurrentSec(0);
                  }}
                  className="p-2 rounded-xl bg-[#0b1120] border border-[#2a3f66] text-slate-300"
                  title="إعادة من البداية"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: "whiteboard", label: "سبورة بيضاء" },
                    { id: "notebook", label: "ورقة دفتر" },
                    { id: "chalkboard", label: "سبورة سوداء" },
                  ] as Array<{ id: WhiteboardSurface; label: string }>
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSurface(s.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${
                      surface === s.id
                        ? "bg-amber-400/20 border-amber-400 text-amber-200"
                        : "bg-[#0b1120] border-[#1e2d4a] text-slate-400"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowHand((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 ${
                    showHand
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                      : "bg-[#0b1120] border-[#1e2d4a] text-slate-400"
                  }`}
                >
                  <Hand className="w-3.5 h-3.5" /> اليد
                </button>
                <button
                  type="button"
                  onClick={() => setShowSubtitles((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 ${
                    showSubtitles
                      ? "bg-sky-500/20 border-sky-400 text-sky-200"
                      : "bg-[#0b1120] border-[#1e2d4a] text-slate-400"
                  }`}
                >
                  <Subtitles className="w-3.5 h-3.5" /> النص
                </button>
              </div>
            </div>

            {/* Scene Timeline Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {scenes.map((sc, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedSceneIdx(idx);
                    const t = sc.startSec + (sc.endSec - sc.startSec) * 0.72;
                    setCurrentSec(t);
                    if (audioRef.current) audioRef.current.currentTime = sc.startSec;
                  }}
                  className={`shrink-0 px-3 py-2 rounded-2xl border text-right transition max-w-[190px] ${
                    selectedSceneIdx === idx
                      ? "bg-amber-500/20 border-amber-400 text-white"
                      : "bg-[#111a2e] border-[#1e2d4a] text-slate-300"
                  }`}
                >
                  <div className="text-[10px] text-amber-300 font-bold">
                    مشهد {idx + 1} ({sc.startSec.toFixed(0)}ث - {sc.endSec.toFixed(0)}ث)
                  </div>
                  <div className="text-xs font-black truncate">{sc.headline}</div>
                </button>
              ))}
            </div>

            {/* Quick Scene Customizer PRO */}
            {activeEditScene && (
              <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3.5 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-xs font-black text-amber-300">
                    تعديل المشهد #{selectedSceneIdx + 1} (اختياري)
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handleGenerateAiSceneArt}
                      disabled={generatingAiArt}
                      className="px-2.5 py-1.5 rounded-xl bg-gradient-to-l from-amber-400 to-orange-500 text-slate-950 font-black text-[11px] flex items-center gap-1 disabled:opacity-50"
                    >
                      {generatingAiArt ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>🎨 ولّد رسمة AI للمشهد</span>
                    </button>
                    <label className="px-2.5 py-1.5 rounded-xl bg-[#0b1120] border border-[#2a3f66] hover:border-sky-400 text-sky-200 font-bold text-[11px] cursor-pointer">
                      <span>🖼️ ارفع خريطة / صورة</span>
                      <input type="file" accept="image/*" onChange={handleUploadScenePhoto} className="hidden" />
                    </label>
                    {activeEditScene.customImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setScenes((prev) =>
                            prev.map((s, i) =>
                              i === selectedSceneIdx ? { ...s, customImageUrl: undefined } : s
                            )
                          )
                        }
                        className="px-2 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 font-bold text-[11px]"
                      >
                        ✕ إزالة الصورة
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleAddScene}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-bold text-[11px]"
                    >
                      + مشهد جديد
                    </button>
                    {scenes.length > 1 && (
                      <button
                        type="button"
                        onClick={handleDeleteScene}
                        className="px-2 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 font-bold text-[11px]"
                      >
                        🗑️ حذف
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={activeEditScene.headline}
                    onChange={(e) => {
                      const val = e.target.value;
                      setScenes((prev) =>
                        prev.map((s, i) =>
                          i === selectedSceneIdx ? { ...s, headline: val } : s
                        )
                      );
                    }}
                    placeholder="عنوان المشهد"
                    className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={activeEditScene.highlightWord || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setScenes((prev) =>
                        prev.map((s, i) =>
                          i === selectedSceneIdx ? { ...s, highlightWord: val } : s
                        )
                      );
                    }}
                    placeholder="الكلمة المحاطة بدائرة حمراء"
                    className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
                  />
                  <select
                    value={activeEditScene.sketchType}
                    onChange={(e) => {
                      const val = e.target.value;
                      setScenes((prev) =>
                        prev.map((s, i) =>
                          i === selectedSceneIdx ? { ...s, sketchType: val } : s
                        )
                      );
                    }}
                    className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
                  >
                    {SKETCH_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        رسمة: {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center justify-between gap-2 rounded-xl bg-[#0b1120] border border-[#1e2d4a] px-3 py-1.5 text-[11px] text-slate-300">
                    <span>بداية المشهد (ثانية):</span>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={activeEditScene.startSec}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setScenes((prev) =>
                          prev.map((s, i) => (i === selectedSceneIdx ? { ...s, startSec: val } : s))
                        );
                      }}
                      className="w-16 bg-transparent text-left text-amber-300 font-black focus:outline-none"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 rounded-xl bg-[#0b1120] border border-[#1e2d4a] px-3 py-1.5 text-[11px] text-slate-300">
                    <span>نهاية المشهد (ثانية):</span>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      value={activeEditScene.endSec}
                      onChange={(e) => {
                        const val = Math.max(activeEditScene.startSec + 1, Number(e.target.value) || 1);
                        setScenes((prev) =>
                          prev.map((s, i) => (i === selectedSceneIdx ? { ...s, endSec: val } : s))
                        );
                      }}
                      className="w-16 bg-transparent text-left text-amber-300 font-black focus:outline-none"
                    />
                  </label>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
