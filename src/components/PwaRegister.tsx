"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function PwaRegister() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Silent fail if blocked in dev or private browsing
      });
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const hideInEditor = pathname?.startsWith("/studio/") || pathname?.startsWith("/pdf-to-pptx");
  if (!deferredPrompt || dismissed || hideInEditor) return null;

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    try {
      await deferredPrompt.userChoice;
    } finally {
      setDeferredPrompt(null);
    }
  }

  return (
    <div
      dir="rtl"
      className="fixed bottom-3 left-3 right-3 max-w-[calc(100vw-24px)] sm:left-auto sm:right-4 sm:w-80 z-50 bg-[#111a2e] border border-amber-400/50 rounded-2xl p-2.5 shadow-2xl flex items-center gap-2"
    >
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-slate-950 font-black text-lg flex items-center justify-center shrink-0">
        أ
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-black text-white truncate">
          ثبّت أستاذ موشن PRO
        </div>
        <div className="text-[10px] text-slate-400">
          يفتح كتطبيق مستقل على موبايلك
        </div>
      </div>
      <button
        type="button"
        onClick={handleInstall}
        className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black text-[11px] flex items-center gap-1 shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        تثبيت
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="p-1 text-slate-400 hover:text-white shrink-0"
        aria-label="إغلاق"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
