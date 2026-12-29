"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { APP_VERSION } from "@/lib/appVersion";
import {
  ArrowRight,
  Download,
  Upload,
  Trash2,
  CheckCircle2,
  Database,
  Layers,
  Users,
  Smartphone,
  ShieldCheck,
  Loader2,
  HardDrive,
  Clock,
  BarChart3,
} from "lucide-react";

interface FactoryStats {
  lessons: number;
  slides: number;
  attempts: number;
  brands: number;
  mediaItems: number;
  totalMinutes: number;
  swActive: boolean;
  bySubject: Array<{ subject: string; count: number }>;
}

export default function FactoryPage() {
  const router = useRouter();
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [stats, setStats] = useState<FactoryStats>({
    lessons: 0,
    slides: 0,
    attempts: 0,
    brands: 0,
    mediaItems: 0,
    totalMinutes: 0,
    swActive: false,
    bySubject: [],
  });

  async function loadFactoryStats() {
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
      .select("id, subject")
      .eq("user_id", uid);
    const lessonRows = (ls || []) as Array<{ id: string; subject?: string }>;
    const lessonIds = lessonRows.map((l) => l.id);

    const subjectCounts = new Map<string, number>();
    lessonRows.forEach((l) => {
      const key = (l.subject || "عام").trim() || "عام";
      subjectCounts.set(key, (subjectCounts.get(key) || 0) + 1);
    });
    const bySubject = Array.from(subjectCounts.entries())
      .map(([subject, count]) => ({ subject, count }))
      .sort((a, b) => b.count - a.count);

    let slidesCount = 0;
    let totalSeconds = 0;
    let attemptsCount = 0;
    if (lessonIds.length > 0) {
      const [{ data: slData }, { count: ac }] = await Promise.all([
        supabase
          .from("slides")
          .select("duration")
          .in("lesson_id", lessonIds),
        supabase
          .from("quiz_attempts")
          .select("id", { count: "exact", head: true })
          .in("lesson_id", lessonIds),
      ]);
      const slArr = (slData || []) as Array<{ duration?: number }>;
      slidesCount = slArr.length;
      totalSeconds = slArr.reduce(
        (acc, s) => acc + (Number(s.duration) || 6),
        0
      );
      attemptsCount = ac || 0;
    }

    let brands = 0;
    let mediaItems = 0;
    try {
      const b = JSON.parse(
        localStorage.getItem("ostaz_brand_profiles_v1") || "[]"
      );
      if (Array.isArray(b)) brands = b.length;
    } catch {}
    try {
      const m = JSON.parse(
        localStorage.getItem("ostaz_media_library_v1") || "[]"
      );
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
      totalMinutes: Math.max(0, Math.round((totalSeconds / 60) * 10) / 10),
      swActive,
      bySubject,
    });
    try {
      const savedTs = localStorage.getItem("ostaz_last_backup_at");
      if (savedTs) setLastBackupAt(savedTs);
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    loadFactoryStats();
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
        milestone: "OstazMotion PRO v100",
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
      const nowStr = new Date().toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
      try {
        localStorage.setItem("ostaz_last_backup_at", nowStr);
      } catch {}
      setLastBackupAt(nowStr);
      setMsg("تم تنزيل النسخة الاحتياطية الكاملة (JSON) بنجاح!");
    } catch {
      setMsg("تعذر تصدير النسخة الاحتياطية، جرب مرة تانية.");
    } finally {
      setBackingUp(false);
    }
  }

  async function handleRestoreBackup(file: File | undefined | null) {
    if (!file) return;
    setRestoring(true);
    setMsg(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) throw new Error("يرجى تسجيل الدخول أولاً.");

      const text = await file.text();
      const parsed = JSON.parse(text) as {
        lessons?: Array<Record<string, unknown>>;
        slides?: Array<Record<string, unknown>>;
      };
      const oldLessons = Array.isArray(parsed?.lessons) ? parsed.lessons : [];
      const oldSlides = Array.isArray(parsed?.slides) ? parsed.slides : [];
      if (oldLessons.length === 0) {
        throw new Error("ملف النسخة الاحتياطية لا يحتوي على دروس صالحة.");
      }

      let restoredLessons = 0;
      let restoredSlides = 0;

      for (const ls of oldLessons) {
        const oldId = String(ls.id || "");
        const { data: created, error } = await supabase
          .from("lessons")
          .insert({
            user_id: session.user.id,
            title: `${String(ls.title || "درس مستعاد")} (مستعاد)`,
            subject: String(ls.subject || "عام"),
            grade: String(ls.grade || ""),
            surface: String(ls.surface || "whiteboard"),
          })
          .select("id")
          .single();

        if (error || !created) continue;
        restoredLessons += 1;

        const matchingSlides = oldSlides
          .filter((s) => String(s.lesson_id || "") === oldId)
          .sort(
            (a, b) =>
              (Number(a.order_index) || 0) - (Number(b.order_index) || 0)
          );

        if (matchingSlides.length > 0) {
          const rows = matchingSlides.map((s, idx) => ({
            lesson_id: created.id,
            order_index: idx,
            layout: String(s.layout || (idx === 0 ? "cover" : "bullets")),
            duration: Number(s.duration) || 6,
            title: String(s.title || `شريحة ${idx + 1}`),
            subtitle: String(s.subtitle || ""),
            icon: String(s.icon || "bulb"),
            speaker_notes: String(s.speaker_notes || ""),
            content:
              s.content && typeof s.content === "object" ? s.content : {},
          }));
          const { error: slErr } = await supabase.from("slides").insert(rows);
          if (!slErr) restoredSlides += rows.length;
        }
      }

      await loadFactoryStats();
      setMsg(
        `تم استيراد ${restoredLessons} درس و ${restoredSlides} شريحة من النسخة الاحتياطية بنجاح!`
      );
    } catch (err: unknown) {
      setMsg(
        err instanceof Error
          ? err.message
          : "تعذر استيراد ملف النسخة الاحتياطية."
      );
    } finally {
      setRestoring(false);
      if (restoreInputRef.current) restoreInputRef.current.value = "";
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
      <header className="sticky top-0 z-30 bg-[#0b1120] border-b border-[#1e2d4a] px-4 py-3">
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
                مركز المصنع والنسخ الاحتياطي PRO
              </h1>
              <p className="text-[11px] text-slate-400">
                أستاذ موشن PRO • مركز الإنتاج السحابي ({APP_VERSION})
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
                { label: "إجمالي مدة الإنتاج", val: `${stats.totalMinutes} د`, icon: Clock, color: "text-orange-300" },
                { label: "محاولات الطلاب", val: stats.attempts, icon: Users, color: "text-emerald-300" },
                { label: "بروفايلات الهوية", val: stats.brands, icon: ShieldCheck, color: "text-purple-300" },
                { label: "مكتبة الخرائط", val: stats.mediaItems, icon: HardDrive, color: "text-pink-300" },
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

            {stats.bySubject.length > 0 && (
              <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-5 flex flex-col gap-3">
                <h2 className="text-sm font-black text-sky-300 flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4" /> توزيع إنتاجك حسب المادة
                </h2>
                <div className="flex flex-col gap-2.5">
                  {stats.bySubject.map((row) => {
                    const pct = Math.max(
                      8,
                      Math.round((row.count / Math.max(1, stats.lessons)) * 100)
                    );
                    return (
                      <div key={row.subject} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-200">{row.subject}</span>
                          <span className="text-amber-300">{row.count} درس</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#0b1120] overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-l from-amber-400 to-orange-500 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {msg && (
              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-3 text-xs font-bold text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{msg}</span>
              </div>
            )}

            <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-black text-amber-400">
                  حماية بياناتك: نسخ احتياطي واستعادة كاملة
                </h2>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#0b1120] border border-[#2a3f66] text-slate-300">
                  {lastBackupAt
                    ? `آخر نسخة: ${lastBackupAt}`
                    : `متوسط الشرائح/درس: ${stats.lessons > 0 ? Math.round((stats.slides / stats.lessons) * 10) / 10 : 0}`}
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                صدّر كل دروسك وشرائحك ونتائج الطلاب كملف JSON، أو استعد أي نسخة احتياطية سابقة مباشرة لحسابك السحابي بضغطة واحدة.
              </p>
              <input
                ref={restoreInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => handleRestoreBackup(e.target.files?.[0])}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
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
                  تصدير نسخة JSON
                </button>
                <button
                  type="button"
                  onClick={() => restoreInputRef.current?.click()}
                  disabled={restoring}
                  className="py-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 hover:bg-emerald-500/30 text-emerald-200 font-black text-xs flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {restoring ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  استعادة نسخة JSON
                </button>
                <button
                  type="button"
                  onClick={handleClearLocalCache}
                  className="py-3 rounded-2xl bg-[#16233d] border border-[#2a3f66] hover:border-rose-400/50 text-slate-200 font-black text-xs flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  تنظيف الكاش
                </button>
              </div>
            </div>

            <div className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone
                  className={`w-5 h-5 ${
                    stats.swActive ? "text-emerald-400" : "text-slate-400"
                  }`}
                />
                <div>
                  <div className="text-xs font-black text-white">
                    حالة تطبيق الموبايل (PWA / Android TWA)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {stats.swActive
                      ? "الخدمة نشطة ومثبّتة للعمل السريع على الموبايل ✓"
                      : "جاهز للتثبيت من المتصفح أو التغليف كـ APK"}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
