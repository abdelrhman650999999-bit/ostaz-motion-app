"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { APP_VERSION } from "@/lib/appVersion";
import { LESSON_TEMPLATES, LessonTemplate } from "@/lib/lessonTemplates";
import {
  Plus,
  Trash2,
  LogOut,
  Sparkles,
  BookOpen,
  Crown,
  Loader2,
  AlertCircle,
  Trophy,
  FileText,
  Check,
  Copy,
  Search,
  Users,
  ShieldCheck,
  Layers,
  Presentation,
  Mic,
  Star,
  Pencil,
  Share2,
  X,
} from "lucide-react";

interface Profile {
  id: string;
  full_name: string;
  brand_name: string;
  plan: "free" | "pro";
  ai_credits: number;
}

interface Lesson {
  id: string;
  title: string;
  subject: string;
  grade: string;
  surface: string;
  share_code: string;
  created_at: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newSubject, setNewSubject] = useState("دراسات اجتماعية");
  const [newGrade, setNewGrade] = useState("الثالث الإعدادي");
  const [brandInput, setBrandInput] = useState("");
  const [savingBrand, setSavingBrand] = useState(false);
  const [brandSaved, setBrandSaved] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("الكل");
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [tplLoadingId, setTplLoadingId] = useState<string | null>(null);
  // Day 36: Long-Text-to-Series Splitter
  const [seriesOpen, setSeriesOpen] = useState(false);
  const [seriesText, setSeriesText] = useState("");
  const [seriesParts, setSeriesParts] = useState(3);
  const [seriesLoading, setSeriesLoading] = useState(false);
  const [seriesMsg, setSeriesMsg] = useState<string | null>(null);
  // Day 58: Group lessons by subject series toggle
  const [groupBySubject, setGroupBySubject] = useState(false);
  const [dashTab, setDashTab] = useState<"lessons" | "templates" | "brand">("lessons");
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");
  const [savingRename, setSavingRename] = useState(false);
  const [copiedLessonId, setCopiedLessonId] = useState<string | null>(null);

  async function loadData() {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      router.replace("/");
      return;
    }
    const uid = session.user.id;
    setUserId(uid);
    setUserEmail(session.user.email || "");

    let { data: prof } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", uid)
      .maybeSingle();

    if (!prof) {
      const metaName =
        (session.user.user_metadata?.full_name as string) ||
        session.user.email?.split("@")[0] ||
        "أستاذ";
      const { data: createdProf } = await supabase
        .from("profiles")
        .upsert({ id: uid, full_name: metaName }, { onConflict: "id" })
        .select()
        .maybeSingle();
      if (createdProf) prof = createdProf;
    }

    const { data: less } = await supabase
      .from("lessons")
      .select("*")
      .eq("user_id", uid)
      .order("created_at", { ascending: false });

    if (prof) {
      setProfile(prof as Profile);
      setBrandInput((prof.brand_name as string) || (prof.full_name as string) || "");
    }
    if (less) setLessons(less as Lesson[]);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
    try {
      const saved = JSON.parse(localStorage.getItem("om_pinned_lessons") || "[]");
      if (Array.isArray(saved)) setPinnedIds(saved);
    } catch {}
  }, []);

  async function handleCreateLesson(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setErrMsg("اكتب عنوان الدرس أولاً.");
      return;
    }
    const uid = profile?.id || userId;
    if (!uid) {
      setErrMsg("انتهت جلسة الدخول — سجّل دخولك مرة أخرى.");
      router.replace("/");
      return;
    }

    setCreating(true);
    try {
      if (!profile) {
        await supabase
          .from("profiles")
          .upsert(
            { id: uid, full_name: userEmail.split("@")[0] || "أستاذ" },
            { onConflict: "id" }
          );
      }

      const { data: created, error } = await supabase
        .from("lessons")
        .insert({
          user_id: uid,
          title: trimmed,
          subject: newSubject.trim() || "عام",
          grade: newGrade.trim() || "",
        })
        .select()
        .single();

      if (error || !created) {
        throw new Error(error?.message || "تعذر إنشاء الدرس في قاعدة البيانات.");
      }

      const { error: slidesErr } = await supabase.from("slides").insert([
        {
          lesson_id: created.id,
          order_index: 0,
          layout: "cover",
          duration: 5,
          title: trimmed,
          subtitle: `${newSubject} • ${newGrade}`,
          icon: "crown",
          speaker_notes: `أهلاً بكم يا أبطال! النهاردة هنشرح مع بعض درس ${trimmed} بطريقة سهلة وممتعة جداً.`,
          content: {},
        },
        {
          lesson_id: created.id,
          order_index: 1,
          layout: "bullets",
          duration: 6,
          title: "أهم أفكار الدرس",
          subtitle: "نقاط مركزة للامتحان",
          icon: "bulb",
          speaker_notes: "ركز معايا في النقاط الأساسية دي لأنها دايماً بتيجي في الامتحان.",
          content: {
            bullets: [
              "الفكرة الأولى الرئيسية في الدرس",
              "الفكرة الثانية المهمة مع مثال تطبيقي",
              "الخلاصة الذهبية للحفظ السريع",
            ],
          },
        },
        {
          lesson_id: created.id,
          order_index: 2,
          layout: "quiz",
          duration: 6,
          title: "اختبر فهمك",
          subtitle: "سؤال متوقع في الامتحان",
          icon: "target",
          speaker_notes: "وقف الفيديو ثانية وفكر في الإجابة الصحيحة قبل ما أقولها لك!",
          content: {
            quizQ: `سؤال سريع على درس: ${trimmed}`,
            quizOpts: [
              "الاختيار الأول",
              "الاختيار الثاني الصحيح",
              "الاختيار الثالث",
            ],
            quizCorrect: 1,
          },
        },
      ]);

      if (slidesErr) {
        throw new Error(slidesErr.message);
      }

      router.push(`/studio/${created.id}`);
    } catch (err: unknown) {
      setErrMsg(
        err instanceof Error
          ? err.message
          : "حدث خطأ غير متوقع أثناء إنشاء الدرس."
      );
    } finally {
      setCreating(false);
    }
  }

  // Day 36: Split long unit/chapter text into connected lessons
  async function handleSplitSeries() {
    const uid = profile?.id || userId;
    if (!uid) return;
    if (seriesText.trim().length < 15) {
      setSeriesMsg("الصق نص الوحدة أو الفصل (15 حرف على الأقل).");
      return;
    }
    setSeriesLoading(true);
    setSeriesMsg("جاري تقطيع الوحدة بالذكاء الاصطناعي...");
    try {
      const res = await fetch("/api/ai/series", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceText: seriesText,
          subject: newSubject,
          grade: newGrade,
          partsCount: seriesParts,
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.parts) || data.parts.length === 0) {
        throw new Error(data.error || "تعذر تقطيع الوحدة.");
      }

      for (const part of data.parts) {
        const shareCode = Math.random().toString(36).slice(2, 8).toUpperCase();
        const { data: created, error } = await supabase
          .from("lessons")
          .insert({
            user_id: uid,
            title: String(part.title || "درس جديد").slice(0, 120),
            subject: newSubject,
            grade: newGrade,
            surface: "whiteboard",
            share_code: shareCode,
          })
          .select()
          .single();
        if (error || !created) continue;

        const bullets = Array.isArray(part.bullets)
          ? part.bullets.map((b: unknown) => String(b)).slice(0, 4)
          : ["ملخص الدرس"];
        const quizOpts = Array.isArray(part.quizOpts)
          ? part.quizOpts.map((o: unknown) => String(o)).slice(0, 3)
          : ["اختيار 1", "اختيار 2", "اختيار 3"];

        await supabase.from("slides").insert([
          {
            lesson_id: created.id,
            order_index: 0,
            layout: "cover",
            duration: 5,
            title: String(part.title || "غلاف الدرس"),
            subtitle: String(part.subtitle || `${newSubject} • ${newGrade}`),
            icon: "crown",
            speaker_notes: String(part.hook || `أهلاً بكم في ${part.title}!`),
            content: {},
          },
          {
            lesson_id: created.id,
            order_index: 1,
            layout: "bullets",
            duration: 7,
            title: "أهم أفكار الجزء",
            subtitle: "نقاط مركزة للامتحان",
            icon: "bulb",
            speaker_notes: bullets.join("، "),
            content: { bullets },
          },
          {
            lesson_id: created.id,
            order_index: 2,
            layout: "quiz",
            duration: 6,
            title: "سؤال فهم سريع",
            subtitle: "اختبر نفسك",
            icon: "target",
            speaker_notes: String(part.quizQ || "فكر في الإجابة الصحيحة!"),
            content: {
              quizQ: String(part.quizQ || "ما الفكرة الأساسية للدرس؟"),
              quizOpts,
              quizCorrect: Number(part.quizCorrect) || 0,
            },
          },
        ]);
      }

      setSeriesMsg(`تم إنشاء سلسلة من ${data.parts.length} دروس مترابطة وحفظها في مكتبتك!`);
      setSeriesText("");
      await loadData();
    } catch (err: unknown) {
      setSeriesMsg(err instanceof Error ? err.message : "حدث خطأ أثناء إنشاء السلسلة.");
    } finally {
      setSeriesLoading(false);
    }
  }

  async function handleDelete(ls: Lesson) {
    if (typeof window !== "undefined" && !window.confirm(`حذف درس "${ls.title}" وكل شرائحه نهائياً؟`)) {
      return;
    }
    await supabase.from("lessons").delete().eq("id", ls.id);
    setLessons((prev) => prev.filter((l) => l.id !== ls.id));
    setPinnedIds((prev) => {
      const next = prev.filter((p) => p !== ls.id);
      try { localStorage.setItem("om_pinned_lessons", JSON.stringify(next)); } catch {}
      return next;
    });
  }

  function togglePinLesson(id: string) {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try { localStorage.setItem("om_pinned_lessons", JSON.stringify(next)); } catch {}
      return next;
    });
  }

  async function handleSaveRename(id: string) {
    const clean = renameVal.trim();
    if (!clean) return;
    setSavingRename(true);
    try {
      const { error } = await supabase
        .from("lessons")
        .update({ title: clean })
        .eq("id", id);
      if (!error) {
        setLessons((prev) => prev.map((l) => (l.id === id ? { ...l, title: clean } : l)));
        setRenamingId(null);
      }
    } finally {
      setSavingRename(false);
    }
  }

  function handleCopyStudentLink(ls: Lesson) {
    if (!ls.share_code || typeof window === "undefined") return;
    const url = `${window.location.origin}/s/${ls.share_code}`;
    navigator.clipboard?.writeText(url);
    setCopiedLessonId(ls.id);
    setTimeout(() => setCopiedLessonId((cur) => (cur === ls.id ? null : cur)), 2000);
  }

  // Day 11: Duplicate entire lesson + all slides in cloud
  async function handleDuplicateLesson(ls: Lesson) {
    const uid = profile?.id || userId;
    if (!uid) return;
    setDuplicatingId(ls.id);
    try {
      const { data: created, error } = await supabase
        .from("lessons")
        .insert({
          user_id: uid,
          title: `${ls.title} (نسخة)`,
          subject: ls.subject,
          grade: ls.grade,
          surface: ls.surface || "whiteboard",
        })
        .select()
        .single();
      if (error || !created) throw new Error(error?.message || "تعذر نسخ الدرس");

      const { data: oldSlides } = await supabase
        .from("slides")
        .select("*")
        .eq("lesson_id", ls.id)
        .order("order_index", { ascending: true });

      if (oldSlides && oldSlides.length > 0) {
        const clonedRows = oldSlides.map((s: Record<string, unknown>, idx: number) => ({
          lesson_id: created.id,
          order_index: idx,
          layout: s.layout,
          duration: s.duration,
          title: s.title,
          subtitle: s.subtitle,
          icon: s.icon,
          speaker_notes: s.speaker_notes,
          content: s.content || {},
        }));
        await supabase.from("slides").insert(clonedRows);
      }
      setLessons((prev) => [created as Lesson, ...prev]);
    } catch (e: unknown) {
      setErrMsg(e instanceof Error ? e.message : "تعذر نسخ الدرس");
    } finally {
      setDuplicatingId(null);
    }
  }

  // Day 15: Create complete lesson from Pro Subject Template in 1 tap
  async function handleCreateFromTemplate(tpl: LessonTemplate) {
    const uid = profile?.id || userId;
    if (!uid) return;
    setTplLoadingId(tpl.id);
    setErrMsg(null);
    try {
      const { data: created, error } = await supabase
        .from("lessons")
        .insert({
          user_id: uid,
          title: tpl.name,
          subject: tpl.subject,
          grade: tpl.grade,
          surface: tpl.surface,
        })
        .select()
        .single();
      if (error || !created) throw new Error(error?.message || "تعذر إنشاء القالب");

      const rows = tpl.slides.map((s, idx) => ({
        lesson_id: created.id,
        order_index: idx,
        layout: s.layout,
        duration: s.duration,
        title: s.title,
        subtitle: s.subtitle,
        icon: s.icon,
        speaker_notes: s.speaker_notes,
        content: s.content,
      }));
      await supabase.from("slides").insert(rows);
      router.push(`/studio/${created.id}`);
    } catch (err: unknown) {
      setErrMsg(err instanceof Error ? err.message : "تعذر إنشاء القالب");
      setTplLoadingId(null);
    }
  }

  async function handleSaveBrand(e: React.FormEvent) {
    e.preventDefault();
    const uid = profile?.id || userId;
    if (!uid) return;
    setSavingBrand(true);
    setBrandSaved(false);
    await supabase
      .from("profiles")
      .update({ brand_name: brandInput.trim() })
      .eq("id", uid);
    setProfile((prev) => (prev ? { ...prev, brand_name: brandInput.trim() } : prev));
    setSavingBrand(false);
    setBrandSaved(true);
    setTimeout(() => setBrandSaved(false), 2500);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1120]">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  const subjects = [
    "الكل",
    ...Array.from(new Set(lessons.map((l) => (l.subject || "عام").trim()))),
  ];
  const filteredLessons = lessons.filter((ls) => {
    const matchSub =
      subjectFilter === "الكل" || (ls.subject || "عام").trim() === subjectFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchQ =
      !q ||
      ls.title.toLowerCase().includes(q) ||
      (ls.subject || "").toLowerCase().includes(q) ||
      (ls.grade || "").toLowerCase().includes(q);
    return matchSub && matchQ;
  }).sort((a, b) => {
    const ap = pinnedIds.includes(a.id) ? 1 : 0;
    const bp = pinnedIds.includes(b.id) ? 1 : 0;
    return bp - ap;
  });

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 pb-14 overflow-x-hidden">
      <header className="sticky top-0 z-30 bg-[#0b1120] border-b border-[#1e2d4a] px-3 sm:px-4 py-2.5">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-slate-950 font-black text-lg shrink-0">
                أ
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-black text-white flex items-center gap-1.5 whitespace-nowrap">
                  <span>أستاذ موشن PRO</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-[10px] font-black text-amber-300 shrink-0">
                    {APP_VERSION}
                  </span>
                </h1>
                <p className="text-[11px] text-slate-400 truncate">
                  مرحباً، {profile?.full_name || userEmail.split("@")[0] || "أستاذ"}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="sm:hidden p-2 rounded-xl bg-[#16233d] hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-[#2a3f66] shrink-0"
              title="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            <Link
              href="/pdf-to-pptx"
              className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-black flex items-center gap-1 hover:bg-amber-500/30 transition shrink-0 whitespace-nowrap"
              title="تحويل PDF إلى بوربوينت احترافي"
            >
              <Presentation className="w-3.5 h-3.5 shrink-0" />
              <span>PDF → PPTX</span>
            </Link>
            <Link
              href="/voice-whiteboard"
              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-black flex items-center gap-1 hover:bg-emerald-500/30 transition shrink-0 whitespace-nowrap"
              title="تحويل صوتك إلى وايت بورد أنيميشن"
            >
              <Mic className="w-3.5 h-3.5 shrink-0" />
              <span>وايت بورد بصوتك</span>
            </Link>
            <Link
              href="/book-factory"
              className="px-2.5 py-1.5 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 text-xs font-black flex items-center gap-1 hover:bg-sky-500/30 transition shrink-0 whitespace-nowrap"
              title="تحويل كتاب المدرسة إلى كتابك الشخصي"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>مصنع الكتب</span>
            </Link>
            <Link
              href="/roster"
              className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-200 text-xs font-black flex items-center gap-1 shrink-0 whitespace-nowrap"
              title="كشف الفصل وتقارير أولياء الأمور"
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>كشف الفصل</span>
            </Link>
            <Link
              href="/factory"
              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-black flex items-center gap-1 shrink-0 whitespace-nowrap"
              title="مركز المصنع والنسخ الاحتياطي"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>المصنع</span>
            </Link>
            <span className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap">
              <Crown className="w-3.5 h-3.5 shrink-0" />
              {profile?.plan === "pro"
                ? "باقة PRO"
                : `مجاني • ${profile?.ai_credits ?? 5} AI`}
            </span>
            <button
              onClick={handleLogout}
              className="hidden sm:flex p-2 rounded-xl bg-[#16233d] hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-[#2a3f66] shrink-0"
              title="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-4 flex flex-col gap-4">
        {/* Clean 3-Tab Segmented Switcher (De-Clutter Pass) */}
        <div className="grid grid-cols-3 gap-1.5 bg-[#111a2e] border border-[#1e2d4a] p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setDashTab("lessons")}
            className={`py-2 px-2 rounded-xl text-xs font-black transition ${
              dashTab === "lessons"
                ? "bg-amber-400 text-slate-950 shadow"
                : "text-slate-300 hover:text-white"
            }`}
          >
            دروسي ({lessons.length})
          </button>
          <button
            type="button"
            onClick={() => setDashTab("templates")}
            className={`py-2 px-2 rounded-xl text-xs font-black transition ${
              dashTab === "templates"
                ? "bg-purple-500 text-white shadow"
                : "text-slate-300 hover:text-white"
            }`}
          >
            قوالب وسلسلة AI
          </button>
          <button
            type="button"
            onClick={() => setDashTab("brand")}
            className={`py-2 px-2 rounded-xl text-xs font-black transition ${
              dashTab === "brand"
                ? "bg-sky-500 text-slate-950 shadow"
                : "text-slate-300 hover:text-white"
            }`}
          >
            الهوية
          </button>
        </div>

        {dashTab === "lessons" && (
          <>
        <form
          onSubmit={handleCreateLesson}
          className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-4 sm:p-5 flex flex-col gap-3"
        >
          <h2 className="text-sm sm:text-base font-black text-amber-400 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> إنشاء درس شرح جديد (محفوظ على
            السحابة)
          </h2>

          {errMsg && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3.5 py-2.5 text-xs font-bold text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="عنوان الدرس (مثال: الحملة الفرنسية على مصر)"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
            />
            <input
              type="text"
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="المادة الدراسية"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400"
            />
            <input
              type="text"
              value={newGrade}
              onChange={(e) => setNewGrade(e.target.value)}
              placeholder="الصف الدراسي"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400"
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="sm:self-start px-5 py-2.5 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg disabled:opacity-60"
          >
            {creating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            إنشاء الدرس وفتح الاستوديو
          </button>
        </form>
        <Link
          href="/pdf-to-pptx"
          className="group relative overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-l from-amber-500/20 via-orange-500/10 to-[#111a2e] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-amber-300/70 transition shadow-lg"
        >
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-slate-950 shrink-0 shadow">
              <Presentation className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-black text-white">
                  استوديو تحويل PDF إلى بوربوينت احترافي
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-200 text-[10px] font-black">
                  جديد PRO
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                ارفع أي ملزمة أو كتاب PDF (عربي أو ممسوح ضوئياً) ليقرأه Gemini ويحوله لعرض PowerPoint فاخر بـ 12 قالب وتعديل فوري وفتحه كفيديو داخل الاستوديو.
              </p>
            </div>
          </div>
          <span className="self-start sm:self-center shrink-0 px-4 py-2 rounded-xl bg-amber-400 group-hover:bg-amber-300 text-slate-950 font-black text-xs transition">
            افتح الاستوديو الآن ←
          </span>
        </Link>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <Link
            href="/voice-whiteboard"
            className="group relative overflow-hidden rounded-3xl border border-emerald-400/45 bg-gradient-to-l from-emerald-500/20 via-teal-500/10 to-[#111a2e] p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-emerald-300/80 transition shadow-lg"
          >
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-slate-950 shrink-0 shadow">
                <Mic className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm sm:text-base font-black text-white">
                    وايت بورد أنيميشن بصوتك
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400/50 text-emerald-200 text-[10px] font-black">
                    v10.0 حصري
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  سجّل شرحك بصوتك أو ارفع تسجيل صوتي ليحوله الذكاء الاصطناعي فوراً لفيديو وايت بورد بيد ترسم 16 رسمة توضيحية متزامنة بالثانية مع صوتك (بدون موسيقى).
                </p>
              </div>
            </div>
            <span className="self-start px-4 py-2 rounded-xl bg-emerald-400 group-hover:bg-emerald-300 text-slate-950 font-black text-xs transition">
              ابدأ تسجيل شرحك الآن ←
            </span>
          </Link>

          <Link
            href="/book-factory"
            className="group relative overflow-hidden rounded-3xl border border-sky-400/45 bg-gradient-to-l from-sky-500/20 via-indigo-500/10 to-[#111a2e] p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-sky-300/80 transition shadow-lg"
          >
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 flex items-center justify-center text-slate-950 shrink-0 shadow">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm sm:text-base font-black text-white">
                    مصنع الكتب والملازم الشخصية
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-sky-400/20 border border-sky-400/50 text-sky-200 text-[10px] font-black">
                    v10.0 A4 PDF
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  ارفع كتاب المدرسة (حتى 500MB) ليحوله لكتابك الشخصي الفاخر بتنسيق كتب أشهر المدرسين: شرح منظم + رسومات توضيحية + تدريبات على كل جزء + بنك أسئلة للدرس والوحدة + امتحان كامل.
                </p>
              </div>
            </div>
            <span className="self-start px-4 py-2 rounded-xl bg-sky-400 group-hover:bg-sky-300 text-slate-950 font-black text-xs transition">
              اصنع كتابك الشخصي الآن ←
            </span>
          </Link>
        </div>


          </>
        )}

        {dashTab === "templates" && (
          <>
        {/* Day 36: Long-Text-to-Series Splitter */}
        <section className="bg-[#111a2e] border border-purple-500/35 rounded-3xl p-4 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setSeriesOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-right"
          >
            <span className="text-sm font-black text-purple-300 flex items-center gap-1.5">
              <Layers className="w-4 h-4" />
              تقطيع وحدة أو فصل طويل إلى سلسلة دروس (AI)
            </span>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-purple-500/15 text-purple-200 border border-purple-400/30">
              {seriesOpen ? "إخفاء" : "فتح"}
            </span>
          </button>
          {seriesOpen && (
            <div className="flex flex-col gap-2.5 pt-1">
              <textarea
                rows={4}
                value={seriesText}
                onChange={(e) => setSeriesText(e.target.value)}
                placeholder="الصق هنا نص الفصل أو الوحدة أو عناوين الدروس، وسيقسمه الذكاء الاصطناعي إلى سلسلة حلقات مترابطة في مكتبتك..."
                className="w-full rounded-2xl bg-[#0b1120] border border-[#2a3f66] p-3 text-xs text-white focus:outline-none focus:border-purple-400"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-400">عدد الأجزاء:</span>
                  {[3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSeriesParts(n)}
                      className={`px-3 py-1 rounded-xl text-xs font-black border ${
                        seriesParts === n
                          ? "bg-purple-500 text-white border-purple-400"
                          : "bg-[#0b1120] text-slate-300 border-[#2a3f66]"
                      }`}
                    >
                      {n} دروس
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleSplitSeries}
                  disabled={seriesLoading}
                  className="px-4 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-black text-xs flex items-center gap-1.5 disabled:opacity-50"
                >
                  {seriesLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  إنشاء السلسلة الآن
                </button>
              </div>
              {seriesMsg && (
                <div className="text-xs font-bold text-purple-200 bg-purple-500/10 border border-purple-400/30 rounded-xl px-3 py-2">
                  {seriesMsg}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Day 15: 6 Pro Subject Templates (1-Tap Instant Lesson) */}
        <section className="flex flex-col gap-2.5">
          <h3 className="text-sm font-extrabold text-amber-300 flex items-center gap-1.5">
            ⚡ قوالب مواد جاهزة بضغطة واحدة (ابدأ الإنتاج في ثانيتين)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {LESSON_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                disabled={tplLoadingId !== null}
                onClick={() => handleCreateFromTemplate(tpl)}
                className="text-right bg-[#111a2e] hover:bg-[#16233d] border border-[#2a3f66] hover:border-amber-400/60 rounded-2xl p-3 flex flex-col gap-1 transition disabled:opacity-50"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">{tpl.emoji}</span>
                  {tplLoadingId === tpl.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">
                      {tpl.subject}
                    </span>
                  )}
                </div>
                <div className="text-xs font-black text-white">{tpl.name}</div>
                <div className="text-[10px] text-slate-400 leading-snug">
                  {tpl.desc}
                </div>
              </button>
            ))}
          </div>
        </section>

          </>
        )}

        {dashTab === "brand" && (
        <form
          onSubmit={handleSaveBrand}
          className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-3.5 flex flex-wrap items-center gap-2"
        >
          <span className="text-xs font-black text-sky-300 shrink-0">
            🏷️ اسمك / علامتك المائية (على السبورة والملزمة):
          </span>
          <input
            type="text"
            value={brandInput}
            onChange={(e) => setBrandInput(e.target.value)}
            placeholder="مثال: مستر أحمد — سلسلة الأوائل • 010xxxxxxxx"
            className="flex-1 min-w-[200px] rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={savingBrand}
            className="px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs flex items-center gap-1 disabled:opacity-50"
          >
            {brandSaved ? <Check className="w-3.5 h-3.5" /> : null}
            {brandSaved ? "تم الحفظ!" : savingBrand ? "جاري الحفظ..." : "حفظ العلامة"}
          </button>
        </form>

        )}

        {dashTab === "lessons" && (
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-extrabold text-slate-300 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-sky-400" /> مكتبة دروسك (
              {filteredLessons.length} / {lessons.length})
            </h3>
            <button
              type="button"
              onClick={() => setGroupBySubject((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold border shrink-0 ${
                groupBySubject
                  ? "bg-amber-500 text-slate-950 border-amber-400"
                  : "bg-[#111a2e] text-slate-300 border-[#2a3f66]"
              }`}
            >
              {groupBySubject ? "📂 مجمّع بالمواد" : "🗂️ تجميع بالمواد"}
            </button>
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالعنوان أو الصف..."
                className="w-full rounded-xl bg-[#111a2e] border border-[#2a3f66] pr-8 pl-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {subjects.length > 2 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-2">
              {subjects.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubjectFilter(sub)}
                  className={`px-3 py-1 rounded-xl text-xs font-extrabold shrink-0 border ${
                    subjectFilter === sub
                      ? "bg-amber-500 text-slate-950 border-amber-400"
                      : "bg-[#111a2e] text-slate-300 border-[#2a3f66]"
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}
          {lessons.length === 0 ? (
            <div className="bg-[#111a2e] border border-dashed border-[#2a3f66] rounded-3xl p-8 text-center text-slate-400 text-sm">
              لا توجد دروس بعد—اكتب عنوان أول درس فوق واضغط «إنشاء الدرس» للبدء!
            </div>
          ) : groupBySubject ? (
            <div className="flex flex-col gap-4">
              {Array.from(
                new Set(filteredLessons.map((l) => (l.subject || "عام").trim()))
              ).map((subName) => {
                const subItems = filteredLessons.filter(
                  (l) => (l.subject || "عام").trim() === subName
                );
                return (
                  <div
                    key={subName}
                    className="bg-[#111a2e]/70 border border-[#1e2d4a] rounded-3xl p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black text-amber-400">
                        📚 {subName}
                      </span>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-200 border border-amber-400/30">
                        {subItems.length} درس
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {subItems.map((ls) => (
                        <Link
                          key={ls.id}
                          href={`/studio/${ls.id}`}
                          className="rounded-2xl bg-[#0b1120] border border-[#2a3f66] hover:border-amber-400 p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white truncate">
                              {ls.title}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {ls.grade}
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-xl bg-sky-500 text-slate-950 font-black text-[11px] shrink-0">
                            فتح
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredLessons.map((ls) => (
                <div
                  key={ls.id}
                  className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-amber-500/40 transition"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="text-xs font-bold text-amber-400 truncate">
                        {ls.subject} • {ls.grade}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {ls.share_code && (
                          <button
                            type="button"
                            onClick={() => handleCopyStudentLink(ls)}
                            className={`p-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition ${
                              copiedLessonId === ls.id
                                ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                                : "bg-[#0b1120] border-[#1e2d4a] text-slate-400 hover:text-sky-300"
                            }`}
                            title="نسخ رابط الطلاب"
                          >
                            {copiedLessonId === ls.id ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              <Share2 className="w-3 h-3" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(ls.id);
                            setRenameVal(ls.title);
                          }}
                          className="p-1 rounded-lg bg-[#0b1120] border border-[#1e2d4a] text-slate-400 hover:text-amber-300"
                          title="تعديل اسم الدرس"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePinLesson(ls.id)}
                          className={`p-1 rounded-lg border transition ${
                            pinnedIds.includes(ls.id)
                              ? "bg-amber-500/20 border-amber-400 text-amber-300"
                              : "bg-[#0b1120] border-[#1e2d4a] text-slate-400 hover:text-amber-300"
                          }`}
                          title={pinnedIds.includes(ls.id) ? "إلغاء التثبيت" : "تثبيت الدرس في الأعلى"}
                        >
                          <Star
                            className="w-3 h-3"
                            fill={pinnedIds.includes(ls.id) ? "currentColor" : "none"}
                          />
                        </button>
                      </div>
                    </div>
                    {renamingId === ls.id ? (
                      <div className="flex items-center gap-1.5 mt-1">
                        <input
                          type="text"
                          value={renameVal}
                          onChange={(e) => setRenameVal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSaveRename(ls.id);
                            if (e.key === "Escape") setRenamingId(null);
                          }}
                          autoFocus
                          className="flex-1 min-w-0 rounded-lg bg-[#0b1120] border border-amber-400 px-2 py-1 text-xs font-bold text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingRename}
                          onClick={() => handleSaveRename(ls.id)}
                          className="p-1.5 rounded-lg bg-emerald-500 text-slate-950 font-black"
                          title="حفظ الاسم"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="p-1.5 rounded-lg bg-[#0b1120] border border-[#2a3f66] text-slate-300"
                          title="إلغاء"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <h4 className="text-base font-black text-white">
                        {ls.title}
                      </h4>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1e2d4a]">
                    <Link
                      href={`/studio/${ls.id}`}
                      className="flex-1 text-center py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs"
                    >
                      فتح الاستوديو
                    </Link>
                    <Link
                      href={`/results/${ls.id}`}
                      className="px-2.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 font-extrabold text-xs flex items-center gap-1"
                      title="نتائج الطلاب ولوحة الشرف"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>الشرف</span>
                    </Link>
                    <Link
                      href={`/handout/${ls.id}`}
                      className="px-2.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 font-extrabold text-xs flex items-center gap-1"
                      title="ملزمة الطالب A4 PDF"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>ملزمة</span>
                    </Link>
                    <button
                      onClick={() => handleDuplicateLesson(ls)}
                      disabled={duplicatingId === ls.id}
                      className="p-2 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 disabled:opacity-50"
                      title="نسخ الدرس بالكامل"
                    >
                      {duplicatingId === ls.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => handleDelete(ls)}
                      className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30"
                      title="حذف الدرس"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        )}
      </main>
    </div>
  );
}
