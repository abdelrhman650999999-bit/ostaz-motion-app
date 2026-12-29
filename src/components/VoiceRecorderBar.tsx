"use client";

import { useEffect, useRef, useState } from "react";
import {
  Mic,
  Square,
  Play,
  Trash2,
  CheckCircle2,
  Volume2,
  Upload,
  Download,
} from "lucide-react";

interface VoiceRecorderBarProps {
  slideId: string;
  speakerNotes: string;
  audioUrl?: string;
  onRecorded: (slideId: string, url: string, durationSec: number) => void;
  onDeleteAudio: (slideId: string) => void;
}

export default function VoiceRecorderBar({
  slideId,
  speakerNotes,
  audioUrl,
  onRecorded,
  onDeleteAudio,
}: VoiceRecorderBarProps) {
  const [recording, setRecording] = useState(false);
  const [speakingTTS, setSpeakingTTS] = useState(false);
  const [ttsRate, setTtsRate] = useState<number>(1.0);
  const [elapsed, setElapsed] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const meterTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function cleanupMeter() {
    if (meterTimerRef.current) {
      clearInterval(meterTimerRef.current);
      meterTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicLevel(0);
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      cleanupMeter();
      if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
        mediaRecRef.current.stop();
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setSpeakingTTS(false);
    };
  }, [slideId]);

  async function startRecording() {
    setErrMsg(null);
    stopTTS();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferred = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/webm",
      ].find(
        (m) =>
          typeof MediaRecorder !== "undefined" &&
          MediaRecorder.isTypeSupported(m)
      );

      const options: MediaRecorderOptions = preferred
        ? { mimeType: preferred, audioBitsPerSecond: 24000 }
        : { audioBitsPerSecond: 24000 };

      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, options);
      } catch {
        recorder = new MediaRecorder(stream);
      }

      // Lightweight live mic level meter (80ms interval for 60fps mobile smoothness)
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const srcNode = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          srcNode.connect(analyser);
          audioCtxRef.current = ctx;
          const dataArr = new Uint8Array(analyser.frequencyBinCount);
          meterTimerRef.current = setInterval(() => {
            analyser.getByteTimeDomainData(dataArr);
            let sum = 0;
            for (let i = 0; i < dataArr.length; i++) {
              const v = (dataArr[i] - 128) / 128;
              sum += v * v;
            }
            const rms = Math.sqrt(sum / dataArr.length);
            setMicLevel(Math.min(100, Math.round(rms * 320)));
          }, 80);
        }
      } catch {
        // Ignore meter failure if AudioContext is restricted
      }

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        cleanupMeter();
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        const durSec = Math.max(
          3,
          Math.ceil((Date.now() - startTimeRef.current) / 1000)
        );
        // Convert to persistent Data URL for cloud save & Student Mode playback
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl =
            typeof reader.result === "string"
              ? reader.result
              : URL.createObjectURL(blob);
          onRecorded(slideId, dataUrl, durSec);
        };
        reader.onerror = () => {
          onRecorded(slideId, URL.createObjectURL(blob), durSec);
        };
        reader.readAsDataURL(blob);
      };

      mediaRecRef.current = recorder;
      startTimeRef.current = Date.now();
      setElapsed(0);
      recorder.start();
      setRecording(true);
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 250);
    } catch {
      cleanupMeter();
      setErrMsg("اسمح للمتصفح بالوصول للميكروفون عشان تسجّل صوتك للشريحة.");
    }
  }

  function stopRecording() {
    if (timerRef.current) clearInterval(timerRef.current);
    cleanupMeter();
    setRecording(false);
    if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
      mediaRecRef.current.stop();
    }
  }

  function handleUploadAudio(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErrMsg(null);
    stopTTS();
    if (file.size > 3.5 * 1024 * 1024) {
      setErrMsg("حجم الملف الصوتي كبير (الحد الأقصى 3.5 ميجا للشريحة الواحدة).");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) {
        setErrMsg("تعذّر قراءة الملف الصوتي.");
        return;
      }
      const probe = new Audio(dataUrl);
      let settled = false;
      const finish = (sec: number) => {
        if (settled) return;
        settled = true;
        onRecorded(slideId, dataUrl, Math.max(3, Math.ceil(sec)));
      };
      probe.onloadedmetadata = () => {
        finish(
          Number.isFinite(probe.duration) && probe.duration > 0
            ? probe.duration
            : 6
        );
      };
      probe.onerror = () => finish(6);
      setTimeout(() => finish(6), 1500);
    };
    reader.onerror = () => setErrMsg("تعذّر قراءة الملف الصوتي.");
    reader.readAsDataURL(file);
  }

  function handleDownloadAudio() {
    if (!audioUrl) return;
    const ext = audioUrl.includes("audio/mp4")
      ? "m4a"
      : audioUrl.includes("audio/mpeg")
      ? "mp3"
      : audioUrl.includes("audio/wav")
      ? "wav"
      : "webm";
    const a = document.createElement("a");
    a.href = audioUrl;
    a.download = `slide_voice_${slideId.slice(0, 6)}.${ext}`;
    a.click();
  }

  function playPreview() {
    if (!audioUrl) return;
    stopTTS();
    const audio = new Audio(audioUrl);
    audio.play().catch(() => {});
  }

  function stopTTS() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingTTS(false);
  }

  function toggleTTS() {
    setErrMsg(null);
    if (speakingTTS) {
      stopTTS();
      return;
    }
    const text = speakerNotes?.trim();
    if (!text) {
      setErrMsg("اكتب سكريبت المدرس الأول عشان القراءة الآلية تشتغل.");
      return;
    }
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setErrMsg("المتصفح الحالي لا يدعم القراءة الصوتية الآلية.");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "ar-EG";
    utter.rate = ttsRate;
    const voices = window.speechSynthesis.getVoices();
    const arVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith("ar-eg")) ||
      voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
    if (arVoice) utter.voice = arVoice;

    utter.onend = () => setSpeakingTTS(false);
    utter.onerror = () => setSpeakingTTS(false);
    setSpeakingTTS(true);
    window.speechSynthesis.speak(utter);
  }

  return (
    <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3 flex flex-col gap-2.5">
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleUploadAudio}
        className="hidden"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black text-amber-300">
            🎙️ صوت المدرس والملقّن
          </span>
          {audioUrl && !recording && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> محفوظ مع الشريحة
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!recording ? (
            <button
              type="button"
              onClick={startRecording}
              className="px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-xs flex items-center gap-1.5 shadow"
            >
              <Mic className="w-3.5 h-3.5" />
              {audioUrl ? "إعادة التسجيل" : "سجّل صوتك"}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="px-3 py-1.5 rounded-xl bg-rose-600 animate-pulse text-white font-black text-xs flex items-center gap-1.5"
            >
              <Square className="w-3.5 h-3.5" />
              إيقاف ({String(Math.floor(elapsed / 60)).padStart(2, "0")}:
              {String(elapsed % 60).padStart(2, "0")})
            </button>
          )}

          {!recording && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 border bg-[#0b1120] text-emerald-300 border-[#2a3f66] hover:border-emerald-400/60"
              title="رفع ملف صوتي جاهز (MP3 / WAV / M4A)"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>رفع صوت</span>
            </button>
          )}

          {!recording && (
            <button
              type="button"
              onClick={toggleTTS}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 border ${
                speakingTTS
                  ? "bg-amber-500 text-slate-950 border-amber-400"
                  : "bg-[#0b1120] text-sky-300 border-[#2a3f66]"
              }`}
              title="قراءة آلية للسكريبت"
            >
              {speakingTTS ? (
                <Square className="w-3 h-3" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
              <span>{speakingTTS ? "إيقاف القراءة" : "قراءة آلية"}</span>
            </button>
          )}

          {audioUrl && !recording && (
            <>
              <button
                type="button"
                onClick={playPreview}
                className="p-1.5 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-300"
                title="سماع التسجيل"
              >
                <Play className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleDownloadAudio}
                className="p-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300"
                title="تنزيل ملف الصوت"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteAudio(slideId)}
                className="p-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300"
                title="حذف الصوت"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Live Mic Level Meter (only shown while actively recording) */}
      {recording && (
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-rose-300 shrink-0">
            مستوى المايك
          </span>
          <div className="flex-1 h-1.5 rounded-full bg-[#0b1120] overflow-hidden border border-[#2a3f66]">
            <div
              className={`h-full transition-all duration-75 ${
                micLevel > 75
                  ? "bg-rose-500"
                  : micLevel > 20
                  ? "bg-emerald-400"
                  : "bg-amber-400"
              }`}
              style={{ width: `${Math.max(4, micLevel)}%` }}
            />
          </div>
        </div>
      )}

      {/* Teleprompter reading strip + TTS speed pills */}
      <div
        className={`rounded-xl px-3 py-2 text-xs leading-relaxed border ${
          recording
            ? "bg-amber-500/15 border-amber-400 text-amber-100 font-bold"
            : "bg-[#0b1120] border-[#2a3f66] text-slate-300"
        }`}
      >
        {speakerNotes?.trim()
          ? speakerNotes
          : "اكتب سكريبت المدرس تحت عشان يظهرلك هنا كملقّن تقرأ منه وأنت بتسجل!"}
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>اضغط «حفظ» فوق عشان صوتك يشتغل تلقائياً للطلاب في بوابة الطالب.</span>
        <div className="flex items-center gap-1">
          {[0.9, 1.0, 1.15].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setTtsRate(r)}
              className={`px-1.5 py-0.5 rounded-md font-bold ${
                ttsRate === r
                  ? "bg-sky-500/25 text-sky-300 border border-sky-500/40"
                  : "bg-[#0b1120] text-slate-400"
              }`}
            >
              {r}x
            </button>
          ))}
        </div>
      </div>

      {errMsg && (
        <div className="text-[11px] font-bold text-rose-300">{errMsg}</div>
      )}
    </div>
  );
}
