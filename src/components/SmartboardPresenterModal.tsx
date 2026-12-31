"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X, Mic, Square, Eraser, Undo2, Eye, EyeOff } from "lucide-react";
import { AVATAR_STYLE_OPTIONS, AvatarStyle, drawTeacherAvatar } from "@/lib/teacherAvatarEngine";

type ToolMode = "laser" | "pen" | "highlighter";

interface InkStroke {
  tool: "pen" | "highlighter";
  color: string;
  width: number;
  points: Array<[number, number]>;
}

interface LaserPoint {
  x: number;
  y: number;
  t: number;
}

export interface SmartboardSlideLike {
  layout: string;
  title: string;
  subtitle?: string;
  speaker_notes?: string;
  content?: Record<string, unknown>;
}

interface SmartboardPresenterModalProps {
  slides: SmartboardSlideLike[];
  selectedIdx: number;
  setSelectedIdx: React.Dispatch<React.SetStateAction<number>>;
  deckTitle: string;
  brandName: string;
  previewHdUrl: string;
  activeTheme: {
    bgHex: string;
    cardHex: string;
    accentHex: string;
    inkHex: string;
    subHex: string;
  };
  onClose: () => void;
}

const PEN_COLORS = [
  { id: "red", hex: "#EF4444", label: "أحمر" },
  { id: "gold", hex: "#F59E0B", label: "ذهبي" },
  { id: "cyan", hex: "#38BDF8", label: "سماوي" },
  { id: "emerald", hex: "#10B981", label: "أخضر" },
];

export default function SmartboardPresenterModal({
  slides,
  selectedIdx,
  setSelectedIdx,
  deckTitle,
  brandName,
  previewHdUrl,
  activeTheme,
  onClose,
}: SmartboardPresenterModalProps) {
  const currentSlide = slides[selectedIdx];
  const [tool, setTool] = useState<ToolMode>("laser");
  const [penColor, setPenColor] = useState("#EF4444");
  const [showNotes, setShowNotes] = useState(true);
  const [revealQuiz, setRevealQuiz] = useState(false);
  const [avatarStyle, setAvatarStyle] = useState<AvatarStyle>("classic");
  const analyserRef = useRef<AnalyserNode | null>(null);
  const freqBufRef = useRef<Uint8Array | null>(null);

  // Per-slide ink persistence so teacher can flip back and forth without losing notes
  const strokesMapRef = useRef<Record<number, InkStroke[]>>({});
  const [, setStrokeVersion] = useState(0);
  const activeStrokeRef = useRef<InkStroke | null>(null);
  const laserTrailRef = useRef<LaserPoint[]>([]);
  const bgImgRef = useRef<HTMLImageElement | null>(null);

  // Live HD Lesson Video Recording (Canvas + Mastered Mic Voice, ZERO background music)
  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [recNotice, setRecNotice] = useState<string | null>(null);
  const masterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const recChunksRef = useRef<Blob[]>([]);
  const recStreamRef = useRef<MediaStream | null>(null);
  const recAudioCtxRef = useRef<AudioContext | null>(null);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rafRef = useRef<number | null>(null);

  // Load HD slide image whenever previewHdUrl updates
  useEffect(() => {
    setRevealQuiz(false);
    if (!previewHdUrl) {
      bgImgRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      bgImgRef.current = img;
    };
    img.src = previewHdUrl;
  }, [previewHdUrl, selectedIdx]);

  // 30fps Compositor Loop: renders HD Slide + Ink Annotations + Fading Glowing Laser Pointer
  useEffect(() => {
    let alive = true;
    const drawLoop = () => {
      if (!alive) return;
      const canvas = masterCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const W = canvas.width;
          const H = canvas.height;
          ctx.clearRect(0, 0, W, H);

          // 1. Base HD Slide
          if (bgImgRef.current && bgImgRef.current.complete && bgImgRef.current.naturalWidth > 0) {
            ctx.drawImage(bgImgRef.current, 0, 0, W, H);
          } else {
            ctx.fillStyle = activeTheme.bgHex || "#0B1120";
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = activeTheme.inkHex || "#FFFFFF";
            ctx.font = "900 44px Cairo, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.direction = "rtl";
            ctx.fillText(currentSlide?.title || deckTitle || "", W / 2, H / 2, W - 120);
          }

          // 2. Quiz Correct Answer Live Overlay (when teacher clicks Reveal on quiz slide)
          if (currentSlide?.layout === "quiz" && revealQuiz) {
            const c = (currentSlide.content || {}) as Record<string, unknown>;
            const opts = Array.isArray(c.quizOpts) ? (c.quizOpts as string[]) : [];
            const ansIdx = Number(c.quizCorrect || 0);
            const ansText = opts[ansIdx] || "";
            if (ansText) {
              ctx.save();
              ctx.fillStyle = "rgba(6, 95, 70, 0.94)";
              ctx.strokeStyle = "#34D399";
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.roundRect(W / 2 - 360, H - 110, 720, 74, 20);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = "#ECFDF5";
              ctx.font = "900 26px Cairo, sans-serif";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.direction = "rtl";
              ctx.fillText(`✅ الإجابة الصحيحة: ${ansText}`, W / 2, H - 73, 680);
              ctx.restore();
            }
          }

          // 3. Persistent Pen & Highlighter Strokes for current slide
          const list = strokesMapRef.current[selectedIdx] || [];
          const drawStroke = (st: InkStroke) => {
            if (st.points.length < 2) return;
            ctx.save();
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.strokeStyle = st.color;
            ctx.lineWidth = st.width;
            ctx.globalAlpha = st.tool === "highlighter" ? 0.38 : 0.96;
            ctx.beginPath();
            ctx.moveTo(st.points[0][0], st.points[0][1]);
            for (let i = 1; i < st.points.length; i++) {
              ctx.lineTo(st.points[i][0], st.points[i][1]);
            }
            ctx.stroke();
            ctx.restore();
          };
          for (const st of list) drawStroke(st);
          if (activeStrokeRef.current) drawStroke(activeStrokeRef.current);

          // 3.5 Live Lip-Sync Animated Teacher Avatar (reacts to live mic while recording)
          if (avatarStyle !== "none") {
            let energy = 0;
            if (analyserRef.current && freqBufRef.current) {
              analyserRef.current.getByteFrequencyData(freqBufRef.current as Parameters<AnalyserNode["getByteFrequencyData"]>[0]);
              let s = 0;
              for (let b = 0; b < 14; b++) s += freqBufRef.current[b];
              energy = Math.min(1, s / (14 * 155));
            }
            drawTeacherAvatar({
              ctx,
              cx: 86,
              cy: H - 86,
              radius: 56,
              style: avatarStyle,
              voiceEnergy: energy,
              timeSec: performance.now() / 1000,
              isDarkBoard: true,
            });
          }

          // 4. Glowing Red Laser Pointer with Fading Comet Trail (650ms decay)
          const now = performance.now();
          laserTrailRef.current = laserTrailRef.current.filter((pt) => now - pt.t < 650);
          const trail = laserTrailRef.current;
          if (trail.length > 0) {
            ctx.save();
            ctx.lineCap = "round";
            for (let i = 1; i < trail.length; i++) {
              const age = (now - trail[i].t) / 650;
              const alpha = Math.max(0, 1 - age);
              ctx.strokeStyle = `rgba(239, 68, 68, ${alpha * 0.85})`;
              ctx.lineWidth = 4 + alpha * 8;
              ctx.beginPath();
              ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
              ctx.lineTo(trail[i].x, trail[i].y);
              ctx.stroke();
            }
            const head = trail[trail.length - 1];
            const headAlpha = Math.max(0, 1 - (now - head.t) / 650);
            ctx.shadowColor = "#EF4444";
            ctx.shadowBlur = 24;
            ctx.fillStyle = `rgba(255, 255, 255, ${headAlpha})`;
            ctx.beginPath();
            ctx.arc(head.x, head.y, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `rgba(239, 68, 68, ${headAlpha})`;
            ctx.lineWidth = 5;
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      rafRef.current = requestAnimationFrame(drawLoop);
    };
    rafRef.current = requestAnimationFrame(drawLoop);
    return () => {
      alive = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [selectedIdx, currentSlide, deckTitle, activeTheme, revealQuiz, avatarStyle]);

  // Cleanup recorder on unmount
  useEffect(() => {
    return () => {
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      if (recStreamRef.current) recStreamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function getCanvasCoords(clientX: number, clientY: number): [number, number] | null {
    const canvas = masterCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    return [x, y];
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasCoords(e.clientX, e.clientY);
    if (!pt) return;
    if (tool === "laser") {
      laserTrailRef.current.push({ x: pt[0], y: pt[1], t: performance.now() });
      return;
    }
    activeStrokeRef.current = {
      tool,
      color: tool === "highlighter" ? "#FACC15" : penColor,
      width: tool === "highlighter" ? 28 : 6,
      points: [pt],
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.buttons === 0 && e.pointerType === "mouse") return;
    const pt = getCanvasCoords(e.clientX, e.clientY);
    if (!pt) return;
    if (tool === "laser") {
      laserTrailRef.current.push({ x: pt[0], y: pt[1], t: performance.now() });
      return;
    }
    if (activeStrokeRef.current) {
      activeStrokeRef.current.points.push(pt);
    }
  }

  function handlePointerUp() {
    if (activeStrokeRef.current && activeStrokeRef.current.points.length > 1) {
      const existing = strokesMapRef.current[selectedIdx] || [];
      strokesMapRef.current[selectedIdx] = [...existing, activeStrokeRef.current];
      setStrokeVersion((v) => v + 1);
    }
    activeStrokeRef.current = null;
  }

  function handleUndo() {
    const existing = strokesMapRef.current[selectedIdx] || [];
    if (existing.length === 0) return;
    strokesMapRef.current[selectedIdx] = existing.slice(0, -1);
    setStrokeVersion((v) => v + 1);
  }

  function handleClear() {
    strokesMapRef.current[selectedIdx] = [];
    setStrokeVersion((v) => v + 1);
  }

  async function startLiveLessonRecording() {
    const canvas = masterCanvasRef.current;
    if (!canvas) return;
    setRecNotice(null);
    try {
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recStreamRef.current = micStream;

      // Real Broadcast Studio Voice Mastering (ZERO background music)
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctxA = new AudioCtx();
      recAudioCtxRef.current = ctxA;
      const src = ctxA.createMediaStreamSource(micStream);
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
      comp.ratio.value = 3.5;
      const analyser = ctxA.createAnalyser();
      analyser.fftSize = 64;
      analyserRef.current = analyser;
      freqBufRef.current = new Uint8Array(analyser.frequencyBinCount);
      const dest = ctxA.createMediaStreamDestination();
      src.connect(hp);
      hp.connect(presence);
      presence.connect(comp);
      comp.connect(analyser);
      analyser.connect(dest);

      const videoStream = canvas.captureStream(30);
      const combined = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...dest.stream.getAudioTracks(),
      ]);

      const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
        ? "video/webm;codecs=vp8,opus"
        : "video/webm";

      const mr = new MediaRecorder(combined, {
        mimeType: mime,
        videoBitsPerSecond: 3_600_000,
      });
      recChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        micStream.getTracks().forEach((t) => t.stop());
        ctxA.close().catch(() => {});
        const blob = new Blob(recChunksRef.current, { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const safe = (deckTitle || "ostaz-live-lesson").replace(/[\\/:*?"<>|]/g, "").slice(0, 40);
        a.href = url;
        a.download = `${safe}-smartboard.webm`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        setRecNotice("✅ تم حفظ فيديو الحصة المسجّل بالسبورة التفاعلية وصوتك النقي بنجاح!");
      };

      mediaRecRef.current = mr;
      mr.start(250);
      setRecording(true);
      setRecSec(0);
      recTimerRef.current = setInterval(() => setRecSec((s) => s + 1), 1000);
    } catch {
      setRecNotice("⚠️ يرجى السماح بصلاحية الميكروفون لتسجيل الحصة فيديو بصوتك.");
    }
  }

  function stopLiveLessonRecording() {
    if (recTimerRef.current) clearInterval(recTimerRef.current);
    if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
      mediaRecRef.current.stop();
    }
    setRecording(false);
  }

  if (!currentSlide) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#050811] flex flex-col justify-between p-2.5 sm:p-5 select-none">
      {/* Top Smartboard Studio Bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-xl bg-amber-400/20 border border-amber-400/40 font-black text-amber-300">
            شريحة {selectedIdx + 1} / {slides.length}
          </span>
          <span className="text-slate-400 hidden sm:inline truncate max-w-xs">• {deckTitle}</span>
        </div>

        {/* Live Annotation Tools */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setTool("laser")}
            className={`px-2.5 py-1.5 rounded-xl font-black border ${
              tool === "laser"
                ? "bg-rose-500/25 border-rose-400 text-rose-200"
                : "bg-[#111a2e] border-[#2a3f66] text-slate-300"
            }`}
          >
            🔴 ليزر
          </button>
          <button
            type="button"
            onClick={() => setTool("pen")}
            className={`px-2.5 py-1.5 rounded-xl font-black border ${
              tool === "pen"
                ? "bg-sky-500/25 border-sky-400 text-sky-200"
                : "bg-[#111a2e] border-[#2a3f66] text-slate-300"
            }`}
          >
            🖊️ قلم
          </button>
          <button
            type="button"
            onClick={() => setTool("highlighter")}
            className={`px-2.5 py-1.5 rounded-xl font-black border ${
              tool === "highlighter"
                ? "bg-yellow-400/25 border-yellow-400 text-yellow-200"
                : "bg-[#111a2e] border-[#2a3f66] text-slate-300"
            }`}
          >
            ✨ هايلايتر
          </button>

          {tool === "pen" && (
            <div className="flex items-center gap-1 px-1.5 py-1 rounded-xl bg-[#111a2e] border border-[#2a3f66]">
              {PEN_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setPenColor(c.hex)}
                  style={{ backgroundColor: c.hex }}
                  className={`w-4 h-4 rounded-full transition ${
                    penColor === c.hex ? "ring-2 ring-white scale-110" : "opacity-70"
                  }`}
                  title={c.label}
                />
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleUndo}
            className="p-1.5 rounded-xl bg-[#111a2e] border border-[#2a3f66] text-slate-300 hover:text-white"
            title="تراجع"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <select
            value={avatarStyle}
            onChange={(e) => setAvatarStyle(e.target.value as AvatarStyle)}
            className="px-2 py-1.5 rounded-xl bg-indigo-500/20 border border-indigo-400/50 text-indigo-200 font-black text-[11px]"
            title="شخصية المدرس المتحركة"
          >
            {AVATAR_STYLE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id} className="bg-[#0b1120] text-white">
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleClear}
            className="p-1.5 rounded-xl bg-[#111a2e] border border-[#2a3f66] text-slate-300 hover:text-rose-300"
            title="مسح رسومات الشريحة"
          >
            <Eraser className="w-4 h-4" />
          </button>

          {currentSlide.layout === "quiz" && (
            <button
              type="button"
              onClick={() => setRevealQuiz((v) => !v)}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-200 font-black flex items-center gap-1"
            >
              {revealQuiz ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{revealQuiz ? "إخفاء الإجابة" : "كشف الإجابة"}</span>
            </button>
          )}

          {!recording ? (
            <button
              type="button"
              onClick={startLiveLessonRecording}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-l from-rose-500 to-orange-500 text-white font-black flex items-center gap-1.5 shadow-lg"
              title="سجّل شرحك الآن فيديو HD بالليزر والقلم وصوتك النقي"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>سجّل الحصة فيديو</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopLiveLessonRecording}
              className="px-3 py-1.5 rounded-xl bg-rose-600 animate-pulse text-white font-black flex items-center gap-1.5 shadow-lg"
            >
              <Square className="w-3.5 h-3.5 fill-white" />
              <span>
                إيقاف ({Math.floor(recSec / 60)}:{String(recSec % 60).padStart(2, "0")})
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className="px-2.5 py-1.5 rounded-xl bg-[#16233d] border border-[#2a3f66] text-slate-200 font-bold hidden md:inline"
          >
            {showNotes ? "إخفاء الملاحظات" : "الملاحظات"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (recording) stopLiveLessonRecording();
              onClose();
            }}
            className="p-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200"
            title="إغلاق السبورة التفاعلية"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {recNotice && (
        <div className="mt-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-3 py-1.5 text-center text-xs font-bold text-emerald-200">
          {recNotice}
        </div>
      )}

      {/* Interactive HD 16:9 Smartboard Canvas Stage */}
      <div className="flex-1 flex items-center justify-center py-2 min-h-0">
        <div className="w-full max-w-5xl aspect-video rounded-2xl overflow-hidden border border-[#2a3f66] shadow-2xl bg-black relative">
          <canvas
            ref={masterCanvasRef}
            width={1280}
            height={720}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full h-full block touch-none cursor-crosshair"
          />
          <div className="absolute bottom-2 left-3 pointer-events-none text-[10px] font-bold text-white/50">
            {brandName} • Smartboard Studio
          </div>
        </div>
      </div>

      {/* Bottom Teleprompter + Slide Navigation */}
      <div className="flex flex-col gap-2 max-w-5xl w-full mx-auto">
        {showNotes && currentSlide.speaker_notes && (
          <div className="rounded-2xl bg-[#111a2e] border border-[#2a3f66] px-4 py-2 text-xs sm:text-sm text-slate-200 max-h-20 overflow-y-auto leading-relaxed">
            <span className="font-black text-amber-300 ml-1.5">🎙️ سكريبت الشرح:</span>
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
  );
}
