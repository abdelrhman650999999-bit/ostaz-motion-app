"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#0b1120] text-slate-100 flex items-center justify-center p-4"
    >
      <div className="max-w-md w-full bg-[#111a2e] border border-rose-500/40 rounded-3xl p-6 text-center flex flex-col items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-400/40 flex items-center justify-center text-rose-300">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-black text-white">حصل خطأ بسيط أثناء التحميل</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          {error?.message || "تأكد من اتصالك بالإنترنت وجرب إعادة تحميل الصفحة."}
        </p>
        <div className="flex items-center gap-2 w-full">
          <button
            type="button"
            onClick={() => reset()}
            className="flex-1 py-2.5 rounded-2xl bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            إعادة المحاولة
          </button>
          <Link
            href="/dashboard"
            className="flex-1 py-2.5 rounded-2xl bg-[#16233d] border border-[#2a3f66] text-slate-200 font-black text-xs flex items-center justify-center gap-1.5"
          >
            <Home className="w-4 h-4" />
            لوحة التحكم
          </Link>
        </div>
      </div>
    </div>
  );
}
