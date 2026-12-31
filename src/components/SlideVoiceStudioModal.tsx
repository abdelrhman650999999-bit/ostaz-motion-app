"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, Play, Trash2, Film, Loader2, X, CheckCircle2 } from "lucide-react";
import { renderStorybookSlideHD } from "@/lib/storybookSlideRenderer";
import { AVATAR_STYLE_OPTIONS, AvatarStyle, drawTeacherAvatar } from "@/lib/teacherAvatarEngine";
import { CanvasSlide } from "@/components/WhiteboardCanvas";

type DeckSlide = CanvasSlide & { icon?: string };
type TransitionType = "zoom_3d" | "slide_push" | "crossfade";

interface SlideVoiceStudioModalProps {
  slides: DeckSlide[];
  deckTitle: string;
  subject: string;
  grade: string;
  brandName: string;
  fontFamily: string;
  themeId: string;
  onClose: () => void;
}

interface SlideClip {
  blob: Blob;
  url: string;
  durationSec: number;
}

export default function SlideVoiceStudioModal({
  slides,
  deckTitle,
  subject,
  grade,
  brandName,
  fontFamily,
  themeId,
  onClose,
}: SlideVoiceStudioModalProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [clips, setClips] = useState<Record<number, SlideClip>>({});
  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [transition, setTransition] = useState<TransitionType>("zoom_3d");
  const [avatarStyle, setAvatarStyle] = useState<AvatarStyle>("classic");
  const [assembling, setAssembling] = useState(false);
  const [assemblePct, setAssemblePct] = useState(0);
  const [assembleMsg, setAssembleMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");

  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const recChunksRef = useRef<Blob[]>([]);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recStartRef = useRef<number>(0);

  const curSlide = slides[activeIdx];
  const recordedCount = Object.keys(clips).length;

  useEffect(() => {
    let cancelled = false;
    if (!curSlide) return;
    renderStorybookSlideHD({
      slide: curSlide,
      idx: activeIdx,
      totalSlides: slides.length,
      lessonTitle: deckTitle || "عرض باوربوينت",
      subject,
      grade,
      brandName,
      fontFamily,
      themeId,
    })
      .then((url) => {
        if (!cancelled && url) setPreviewUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [curSlide, activeIdx, slides.length, deckTitle, subject, grade, brandName, fontFamily, themeId]);

  useEffect(() => {
    return () => {
      if (recTimerRef.current) clearInterval(recTimerRef.current);
    };
  }, []);

  async function startSlideRecord() {
    setErrMsg(null);
    setAssembleMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      recChunksRef.current = [];
      recStartRef.current = performance.now();
      const targetIdx = activeIdx;

      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recChunksRef.current, { type: mr.mimeType || "audio/webm" });
        const url = URL.createObjectURL(blob);
        const dur = Math.max(1.5, (performance.now() - recStartRef.current) / 1000);
        setClips((prev) => {
          if (prev[targetIdx]?.url) URL.revokeObjectURL(prev[targetIdx].url);
          return { ...prev, [targetIdx]: { blob, url, durationSec: dur } };
        });
      };
      mediaRecRef.current = mr;
      mr.start(200);
      setRecording(true);
      setRecSec(0);
      recTimerRef.current = setInterval(() => setRecSec((s) => s + 1), 1000);
    } catch {
      setErrMsg("⚠️ يرجى السماح بصلاحية الميكروفون لتسجيل صوتك على الشريحة.");
    }
  }

  function stopSlideRecord() {
    if (recTimerRef.current) clearInterval(recTimerRef.current);
    if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
      mediaRecRef.current.stop();
    }
    setRecording(false);
  }

  function deleteClip(idx: number) {
    setClips((prev) => {
      const next = { ...prev };
      if (next[idx]?.url) URL.revokeObjectURL(next[idx].url);
      delete next[idx];
      return next;
    });
  }

  async function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Image load failed"));
      img.src = src;
    });
  }

  async function handleAssembleFullVideo() {
    if (assembling || slides.length === 0) return;
    setAssembling(true);
    setAssemblePct(2);
    setErrMsg(null);
    setAssembleMsg("🎨 جاري تجهيز شرائح العرض بجودة HD...");

    try {
      // 1. Pre-render all slides to HD Images
      const slideImgs: HTMLImageElement[] = [];
      for (let i = 0; i < slides.length; i++) {
        const dataUrl = await renderStorybookSlideHD({
          slide: slides[i],
          idx: i,
          totalSlides: slides.length,
          lessonTitle: deckTitle || "عرض باوربوينت",
          subject,
          grade,
          brandName,
          fontFamily,
          themeId,
        });
        slideImgs.push(await loadImage(dataUrl));
        setAssemblePct(Math.round(((i + 1) / slides.length) * 25));
      }

      // 2. Setup 1280x720 Canvas + Web Audio Mastering Chain (ZERO background music)
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("تعذر تهيئة الكانفاس.");

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      if (audioCtx.state === "suspended") await audioCtx.resume();

      const hp = audioCtx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 85;
      const presence = audioCtx.createBiquadFilter();
      presence.type = "peaking";
      presence.frequency.value = 3200;
      presence.Q.value = 1.1;
      presence.gain.value = 3.5;
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.ratio.value = 3.5;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      const freqBuf = new Uint8Array(analyser.frequencyBinCount);
      const dest = audioCtx.createMediaStreamDestination();

      hp.connect(presence);
      presence.connect(comp);
      comp.connect(analyser);
      analyser.connect(dest);

      // Decode recorded audio buffers
      const decodedBuffers: Array<AudioBuffer | null> = [];
      for (let i = 0; i < slides.length; i++) {
        const clip = clips[i];
        if (clip) {
          try {
            const arr = await clip.blob.arrayBuffer();
            decodedBuffers.push(await audioCtx.decodeAudioData(arr));
          } catch {
            decodedBuffers.push(null);
          }
        } else {
          decodedBuffers.push(null);
        }
      }

      const durations = slides.map((s, i) => {
        const buf = decodedBuffers[i];
        if (buf) return Math.max(2, buf.duration + 0.35);
        return Math.max(3, Number(s.duration) || 4);
      });
      const totalDur = durations.reduce((a, b) => a + b, 0);

      // 3. Start MediaRecorder
      const stream = new MediaStream([
        ...canvas.captureStream(30).getVideoTracks(),
        ...dest.stream.getAudioTracks(),
      ]);
      const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
        ? "video/webm;codecs=vp8,opus"
        : "video/webm";

      const recorder = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: 3_600_000,
      });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      const donePromise = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });

      recorder.start(250);
      setAssembleMsg("🎬 جاري تجميع الفيديو بالانتقالات السينمائية 3D وصوتك النقي...");

      // 4. Schedule all audio buffers sequentially on the AudioContext clock
      const startAudioTime = audioCtx.currentTime + 0.1;
      let offset = 0;
      const slideStarts: number[] = [];
      for (let i = 0; i < slides.length; i++) {
        slideStarts.push(offset);
        const buf = decodedBuffers[i];
        if (buf) {
          const src = audioCtx.createBufferSource();
          src.buffer = buf;
          src.connect(hp);
          src.start(startAudioTime + offset);
        }
        offset += durations[i];
      }

      // 5. Real-time 30fps Cinema Render Loop
      const startPerf = performance.now();
      await new Promise<void>((resolve) => {
        const tick = () => {
          const elapsed = (performance.now() - startPerf) / 1000;
          if (elapsed >= totalDur) {
            resolve();
            return;
          }

          // Find current slide index
          let idx = 0;
          for (let i = 0; i < slideStarts.length; i++) {
            if (elapsed >= slideStarts[i]) idx = i;
          }
          const localT = elapsed - slideStarts[idx];
          const curImg = slideImgs[idx];
          const prevImg = idx > 0 ? slideImgs[idx - 1] : null;
          const transDur = 0.65;

          ctx.clearRect(0, 0, 1280, 720);

          if (prevImg && localT < transDur) {
            const tp = localT / transDur;
            const ease = tp * tp * (3 - 2 * tp);
            if (transition === "zoom_3d") {
              ctx.save();
              ctx.globalAlpha = 1 - ease;
              const scOut = 1 + ease * 0.08;
              ctx.translate(640, 360);
              ctx.scale(scOut, scOut);
              ctx.drawImage(prevImg, -640, -360, 1280, 720);
              ctx.restore();

              ctx.save();
              ctx.globalAlpha = ease;
              const scIn = 0.92 + ease * 0.08;
              ctx.translate(640, 360);
              ctx.scale(scIn, scIn);
              ctx.drawImage(curImg, -640, -360, 1280, 720);
              ctx.restore();
            } else if (transition === "slide_push") {
              const shift = ease * 1280;
              ctx.drawImage(prevImg, shift, 0, 1280, 720);
              ctx.drawImage(curImg, shift - 1280, 0, 1280, 720);
            } else {
              ctx.globalAlpha = 1;
              ctx.drawImage(prevImg, 0, 0, 1280, 720);
              ctx.globalAlpha = ease;
              ctx.drawImage(curImg, 0, 0, 1280, 720);
              ctx.globalAlpha = 1;
            }
          } else {
            // Gentle living Ken Burns breathing zoom
            const dur = durations[idx];
            const k = Math.min(1, localT / dur);
            const sc = 1 + Math.sin(k * Math.PI) * 0.018;
            ctx.save();
            ctx.translate(640, 360);
            ctx.scale(sc, sc);
            ctx.drawImage(curImg, -640, -360, 1280, 720);
            ctx.restore();
          }

          // Live Lip-Sync Teacher Avatar in bottom-left corner
          if (avatarStyle !== "none") {
            analyser.getByteFrequencyData(freqBuf as Parameters<AnalyserNode["getByteFrequencyData"]>[0]);
            let sum = 0;
            for (let b = 0; b < 14; b++) sum += freqBuf[b];
            const energy = Math.min(1, sum / (14 * 170));
            drawTeacherAvatar({
              ctx,
              cx: 88,
              cy: 622,
              radius: 58,
              style: avatarStyle,
              voiceEnergy: energy,
              timeSec: elapsed,
              isDarkBoard: true,
            });
          }

          // Cinema Progress Hairline
          ctx.fillStyle = "#F59E0B";
          ctx.fillRect(0, 714, 1280 * Math.min(1, elapsed / totalDur), 6);

          setAssemblePct(25 + Math.min(74, Math.round((elapsed / totalDur) * 74)));
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

      recorder.stop();
      await donePromise;
      audioCtx.close().catch(() => {});

      const outBlob = new Blob(chunks, { type: mime });
      const dlUrl = URL.createObjectURL(outBlob);
      const a = document.createElement("a");
      const safe = (deckTitle || "ostaz-cinema-lesson").replace(/[\\/:*?"<>|]/g, "").slice(0, 40);
      a.href = dlUrl;
      a.download = `${safe}-3d-cinema.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(dlUrl), 3000);
      setAssemblePct(100);
      setAssembleMsg("✅ تم تجميع وتنزيل فيديو الحصة السينمائي 3D الكامل بصوتك النقي بنجاح!");
    } catch (e: unknown) {
      setErrMsg(e instanceof Error ? e.message : "تعذر تجميع الفيديو.");
    } finally {
      setAssembling(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[#0b1120] border border-[#2a3f66] rounded-3xl p-4 sm:p-5 flex flex-col gap-4 text-right">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h3 className="text-sm sm:text-base font-black text-amber-300">
              🎙️ استوديو تسجيل شريحة بشريحة + المونتاج السينمائي 3D
            </h3>
            <p className="text-[11px] text-slate-400">
              سجّل صوتك على كل شريحة لوحدها (وأعد أي شريحة بسهولة) ← نجمعلك الفيديو كامل بالانتقالات 3D وشخصية المدرس
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (recording) stopSlideRecord();
              onClose();
            }}
            className="p-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errMsg && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-200 font-bold">
            {errMsg}
          </div>
        )}
        {assembleMsg && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-3 py-2 text-xs text-emerald-200 font-bold">
            {assembleMsg}
          </div>
        )}

        {/* Settings Bar: Transition + Avatar */}
        <div className="flex flex-wrap items-center gap-2 bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-2.5">
          <span className="text-[11px] font-black text-slate-300">الانتقال:</span>
          {(
            [
              { id: "zoom_3d", label: "🎬 زوم سينمائي 3D" },
              { id: "slide_push", label: "➡️ سحب انسيابي" },
              { id: "crossfade", label: "✨ تلاشي ناعم" },
            ] as Array<{ id: TransitionType; label: string }>
          ).map((tr) => (
            <button
              key={tr.id}
              type="button"
              onClick={() => setTransition(tr.id)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                transition === tr.id
                  ? "bg-amber-400/20 border-amber-400 text-amber-200"
                  : "bg-[#0b1120] border-[#2a3f66] text-slate-400"
              }`}
            >
              {tr.label}
            </button>
          ))}

          <span className="text-[11px] font-black text-slate-300 mr-2">شخصية المدرس:</span>
          <select
            value={avatarStyle}
            onChange={(e) => setAvatarStyle(e.target.value as AvatarStyle)}
            className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-2.5 py-1 text-[11px] font-bold text-amber-200"
          >
            {AVATAR_STYLE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Slide Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {slides.map((s, idx) => {
            const hasClip = Boolean(clips[idx]);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`shrink-0 w-36 rounded-2xl p-2 border text-right transition ${
                  activeIdx === idx
                    ? "bg-amber-500/20 border-amber-400 text-white"
                    : "bg-[#111a2e] border-[#1e2d4a] text-slate-300"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] mb-1">
                  <span className="font-black text-amber-300">#{idx + 1}</span>
                  {hasClip ? (
                    <span className="text-emerald-300 font-black flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3" /> {clips[idx].durationSec.toFixed(0)}ث
                    </span>
                  ) : (
                    <span className="text-slate-500">بدون صوت</span>
                  )}
                </div>
                <div className="text-[11px] font-bold truncate">{s.title}</div>
              </button>
            );
          })}
        </div>

        {/* Active Slide Preview + Per-Slide Recorder */}
        {curSlide && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
            <div className="rounded-2xl overflow-hidden border border-[#2a3f66] bg-black aspect-video">
              {previewUrl ? (
                <img src={previewUrl} alt={curSlide.title} className="w-full h-full object-contain" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                  جاري تجهيز المعاينة...
                </div>
              )}
            </div>

            <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3.5 flex flex-col gap-3">
              <div className="text-xs font-black text-amber-300">
                📖 سكريبت الشريحة #{activeIdx + 1}: {curSlide.title}
              </div>
              <p className="text-xs text-slate-200 leading-relaxed max-h-28 overflow-y-auto bg-[#0b1120] border border-[#1e2d4a] rounded-xl p-2.5">
                {curSlide.speaker_notes || "اشرح هذه الشريحة بأسلوبك الطبيعي بصوتك!"}
              </p>

              <div className="flex items-center gap-2 flex-wrap">
                {!recording ? (
                  <button
                    type="button"
                    onClick={startSlideRecord}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-l from-rose-500 to-orange-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-lg"
                  >
                    <Mic className="w-4 h-4" />
                    <span>{clips[activeIdx] ? "إعادة تسجيل الشريحة" : "سجّل صوتك لهذه الشريحة"}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopSlideRecord}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-rose-600 animate-pulse text-white font-black text-xs flex items-center justify-center gap-1.5"
                  >
                    <Square className="w-4 h-4 fill-white" />
                    <span>
                      إيقاف التسجيل ({Math.floor(recSec / 60)}:{String(recSec % 60).padStart(2, "0")})
                    </span>
                  </button>
                )}

                {clips[activeIdx] && (
                  <button
                    type="button"
                    onClick={() => deleteClip(activeIdx)}
                    className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300"
                    title="حذف تسجيل الشريحة"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {clips[activeIdx] && (
                <div className="flex items-center gap-2 bg-[#0b1120] border border-[#1e2d4a] rounded-xl p-2">
                  <Play className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <audio src={clips[activeIdx].url} controls className="w-full h-8" />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Assemble Full 3D Cinema Video Footer */}
        <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-[#1e2d4a]">
          <div className="text-xs text-slate-300 font-bold">
            الشرائح المسجّلة بالصوت: <span className="text-emerald-300 font-black">{recordedCount}</span> من{" "}
            <span className="text-amber-300 font-black">{slides.length}</span>
          </div>
          <button
            type="button"
            disabled={assembling}
            onClick={handleAssembleFullVideo}
            className="px-5 py-3 rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-500 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-2 shadow-xl disabled:opacity-50"
          >
            {assembling ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري المونتاج التلقائي ({assemblePct}%)...</span>
              </>
            ) : (
              <>
                <Film className="w-4 h-4" />
                <span>🎬 جمع وتصدير الفيديو الكامل 3D (HD)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
