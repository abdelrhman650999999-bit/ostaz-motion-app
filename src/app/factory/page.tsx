"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  ArrowRight,
  Download,
  Trash2,
  CheckCircle2,
  Database,
  Layers,
  Users,
  Smartphone,
  ShieldCheck,
  Loader2,
  HardDrive,
} from "lucide-react";

interface FactoryStats {
  lessons: number;
  slides: number;
  attempts: number;
  brands: number;
  mediaItems: number;
  swActive: boolean;
}

export default function FactoryPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [backingUp, setBackingUp] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [stats, setStats] = useState<FactoryStats>({
    lessons: 0,
    slides: 0,
    attempts: 0,
    brands: 0,
    mediaItems: 0,
    swActive: false,
  });

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/");
        return;
      }

      const uid = session.user.id;
      const { data: ls } = await supabase
        .from("lessons")
        .select("id")
        .eq("user_id", uid);
      const lessonIds = (ls || []).map((l) => l.id);

      let slidesCount = 0;
      let attemptsCount = 0;
      if (lessonIds.length > 0) {
        const [{ count: sc }, { count: ac }] = await Promise.all([
          supabase
            .from("slides")
            .select("id", { count: "exact", head: true })
            .in("lesson_id", lessonIds),
          supabase
            .from("quiz_attempts")
            .select("id", { count: "exact", head: true })
            .in("lesson_id", lessonIds),
        ]);
        slidesCount = sc || 0;
        attemptsCount = ac || 0;
      }

      let brands = 0;
      let mediaItems = 0;
      try {
        const b = JSON.parse(localStorage.getItem("ostaz_brand_profiles_v1") || "[]");
        if (Array.isArray(b)) brands = b.length;
      } catch {}
      try {
        const m = JSON.parse(localStorage.getItem("ostaz_media_library_v1") || "[]");
        if (Array.isArray(m)) mediaItems = m.length;
      } catch {}

      const swActive =
        typeof navigator !== "undefined" &&
        "serviceWorker" in navigator &&
        !!navigator.serviceWorker.controller;

      setStats({
        lessons: lessonIds.length,
        slides: slidesCount,
        attempts: attemptsCount,
        brands,
        mediaItems,
        swActive,
      });
      setLoading(false);
    }
    load();
  }, [router]);

  async function handleExportBackup() {
    setBackingUp(true);
    setMsg(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      const { data: lessons } = await supabase
        .from("lessons")
        .select("*")
        .eq("user_id", session.user.id);
      const lessonIds = (lessons || []).map((l) => l.id);

      const [slidesRes, attemptsRes] =
        lessonIds.length > 0
          ? await Promise.all([
              supabase.from("slides").select("*").in("lesson_id", lessonIds),
              supabase
                .from("quiz_attempts")
                .select("*")
                .in("lesson_id", lessonIds),
            ])
          : [{ data: [] }, { data: [] }];

      const backupPayload = {
        app: "OstazMotion PRO",
        exportedAt: new Date().toISOString(),
        milestone: "Day 60 — Golden WOW Core v2.0",
        lessons: lessons || [],
        slides: slidesRes.data || [],
        quiz_attempts: attemptsRes.data || [],
      };

      const blob = new Blob([JSON.stringify(backupPayload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ostaz-motion-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setMsg("تم تنزيل النسخة الاحتياطية الكاملة (JSON) بنجاح!");
    } catch {
      setMsg("تعذر تصدير النسخة الاحتياطية، جرب مرة تانية.");
    } finally {
      setBackingUp(false);
    }
  }

  async function handleClearLocalCache() {
    try {
      if (typeof caches !== "undefined") {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      setMsg("تم تنظيف الكاش المؤقت بنجاح (بياناتك على السحابة محفوظة 100%).");
    } catch {
      setMsg("تعذر تنظيف الكاش في هذا المتصفح.");
    }
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 pb-12" dir="rtl">
      <header className="sticky top-0 z-30 bg-[#0b1120]/95 backdrop-blur border-b border-[#1e2d4a] px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="p-2 rounded-xl bg-[#16233d] border border-[#2a3f66] text-slate-200 hover:text-amber-300"
            >
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-sm sm:text-base font-black text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                مركز المصنع والنسخ الاحتياطي
              </h1>
              <p className="text-[11px] text-slate-400">
                أستاذ موشن PRO v2.0 • النسخة الذهبية (يوم 60)
              </p>
            </div>
          </div>
          <Link
            href="/roster"
            className="px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-200 text-xs font-black"
          >
            كشف الفصل
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-6 flex flex-col gap-5">
        {loading ? (
          <div className="py-20 flex items-center justify-center gap-2 text-amber-300 font-bold text-sm">
            <Loader2 className="w-5 h-5 animate-spin" />
            جاري فحص حالة المصنع...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: "إجمالي الدروس", val: stats.lessons, icon: Database, color: "text-amber-300" },
                { label: "إجمالي الشرائح", val: stats.slides, icon: Layers, color: "text-sky-300" },
                { label: "محاولات الطلاب", val: stats.attempts, icon: Users, color: "text-emerald-300" },
                { label: "بروفايلات الهوية", val: stats.brands, icon: ShieldCheck, color: "text-purple-300" },
                { label: "مكتبة الخرائط", val: stats.mediaItems, icon: HardDrive, color: "text-pink-300" },
                {
                  label: "تطبيق الموبايل (PWA)",
                  val: stats.swActive ? "نشط ✓" : "جاهز",
                  icon: Smartphone,
                  color: stats.swActive ? "text-emerald-300" : "text-slate-300",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-4 flex flex-col gap-1.5"
                  >
                    <Icon className={`w-4 h-4 ${item.color}`} />
                    <div className="text-xl font-black text-white">{item.val}</div>
                    <div className="text-[11px] text-slate-400 font-bold">
                      {item.label}
                    </div>
                  </div>
                );
              })}
            </div>

            {msg && (
              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-3 text-xs font-bold text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{msg}</span>
              </div>
            )}

            <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-5 flex flex-col gap-3">
              <h2 className="text-sm font-black text-amber-400">
                حماية بياناتك وأدوات الصيانة
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                احتفظ بنسخة احتياطية كاملة (JSON) من كل دروسك وشرائحك ونتائج الطلاب على جهازك بضغطة واحدة.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  disabled={backingUp}
                  className="py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {backingUp ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  تنزيل نسخة احتياطية كاملة (JSON)
                </button>
                <button
                  type="button"
                  onClick={handleClearLocalCache}
                  className="py-3 rounded-2xl bg-[#16233d] border border-[#2a3f66] hover:border-rose-400/50 text-slate-200 font-black text-xs flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  تنظيف الكاش المؤقت
                </button>
              </div>
            </div>

            <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-5 flex flex-col gap-2">
              <h2 className="text-sm font-black text-sky-300">
                حالة جاهزية تطبيق الأندرويد (TWA)
              </h2>
              <ul className="text-xs text-slate-300 space-y-1.5 list-disc pr-5">
                <li>ملف <code>/manifest.json</code> جاهز باللغة العربية واتجاه RTL.</li>
                <li>أيقونات التطبيق (192×192 و 512×512) متوفرة ومحمّلة.</li>
                <li>ملف <code>/.well-known/assetlinks.json</code> جاهز لإضافة بصمة SHA-256.</li>
                <li>راجع ملف <code>ANDROID_TWA_GUIDE.md</code> في الريبو لتوليد ملف الـ APK.</li>
              </ul>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
