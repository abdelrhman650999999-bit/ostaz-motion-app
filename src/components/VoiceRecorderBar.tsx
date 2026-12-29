"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, Play, Trash2, CheckCircle2 } from "lucide-react";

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
  const [elapsed, setElapsed] = useState(0);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
        mediaRecRef.current.stop();
      }
    };
  }, [slideId]);

  async function startRecording() {
    setErrMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferred = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/webm",
      ].find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m));

      const recorder = preferred
        ? new MediaRecorder(stream, { mimeType: preferred })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        const url = URL.createObjectURL(blob);
        const durSec = Math.max(3, Math.ceil((Date.now() - startTimeRef.current) / 1000));
        onRecorded(slideId, url, durSec);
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
      setErrMsg("اسمح للمتصفح بالوصول للميكروفون عشان تسجّل صوتك للشريحة.");
    }
  }

  function stopRecording() {
    if (timerRef.current) clearInterval(timerRef.current);
    setRecording(false);
    if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
      mediaRecRef.current.stop();
    }
  }

  function playPreview() {
    if (!audioUrl) return;
    const audio = new Audio(audioUrl);
    audio.play().catch(() => {});
  }

  return (
    <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black text-amber-300">
            🎙️ صوت المدرس والملقّن
          </span>
          {audioUrl && !recording && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> تم التسجيل والمزامنة
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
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

      {/* Teleprompter reading strip */}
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

      {errMsg && <div className="text-[11px] font-bold text-rose-300">{errMsg}</div>}
    </div>
  );
}
