"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Plus, Trash2, LogOut, Sparkles, BookOpen, Crown, Loader2 } from "lucide-react";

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
  const [profile, setProfile] = useState<Profile | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSubject, setNewSubject] = useState("دراسات اجتماعية");
  const [newGrade, setNewGrade] = useState("الثالث الإعدادي");

  async function loadData() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.replace("/");
      return;
    }
    const uid = session.user.id;
    const [{ data: prof }, { data: less }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", uid).single(),
      supabase.from("lessons").select("*").eq("user_id", uid).order("created_at", { ascending: false }),
    ]);
    if (prof) setProfile(prof as Profile);
    if (less) setLessons(less as Lesson[]);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleCreateLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !newTitle.trim()) return;
    setCreating(true);
    try {
      const { data: created, error } = await supabase
        .from("lessons")
        .insert({
          user_id: profile.id,
          title: newTitle.trim(),
          subject: newSubject,
          grade: newGrade,
        })
        .select()
        .single();
      if (error || !created) throw error;

      // Seed 3 starter slides in cloud DB
      await supabase.from("slides").insert([
        {
          lesson_id: created.id,
          order_index: 0,
          layout: "cover",
          duration: 5,
          title: newTitle.trim(),
          subtitle: `${newSubject} • ${newGrade}`,
          icon: "crown",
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
          content: { bullets: ["الفكرة الأولى الرئيسية", "الفكرة الثانية المهمة", "خلاصة للحفظ السريع"] },
        },
        {
          lesson_id: created.id,
          order_index: 2,
          layout: "quiz",
          duration: 6,
          title: "اختبر فهمك",
          subtitle: "سؤال متوقع في الامتحان",
          icon: "target",
          content: {
            quizQ: `سؤال سريع على درس: ${newTitle.trim()}`,
            quizOpts: ["الاختيار الأول", "الاختيار الثاني الصحيح", "الاختيار الثالث"],
            quizCorrect: 1,
          },
        },
      ]);

      router.push(`/studio/${created.id}`);
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string) {
    await supabase.from("lessons").delete().eq("id", id);
    setLessons((prev) => prev.filter((l) => l.id !== id));
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 pb-12">
      <header className="sticky top-0 z-30 bg-[#0b1120]/95 backdrop-blur border-b border-[#1e2d4a] px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-slate-950 font-black text-xl">
              أ
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-black text-white">أستاذ موشن PRO</h1>
              <p className="text-[11px] text-slate-400">مرحباً، {profile?.full_name || "أستاذ"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-extrabold flex items-center gap-1">
              <Crown className="w-3.5 h-3.5" />
              {profile?.plan === "pro" ? "باقة PRO" : `مجاني • ${profile?.ai_credits ?? 5} رصيد AI`}
            </span>
            <button
              onClick={handleLogout}
              className="p-2 rounded-xl bg-[#16233d] hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-[#2a3f66]"
              title="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-6 flex flex-col gap-6">
        {/* Create New Lesson Card */}
        <form onSubmit={handleCreateLesson} className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-4 sm:p-5 flex flex-col gap-3">
          <h2 className="text-sm sm:text-base font-black text-amber-400 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> إنشاء درس شرح جديد (محفوظ على السحابة)
          </h2>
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
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            إنشاء الدرس وفتح الاستوديو
          </button>
        </form>

        {/* Lessons List */}
        <section>
          <h3 className="text-sm font-extrabold text-slate-300 mb-3 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-sky-400" /> دروسك المحفوظة ({lessons.length})
          </h3>
          {lessons.length === 0 ? (
            <div className="bg-[#111a2e] border border-dashed border-[#2a3f66] rounded-3xl p-8 text-center text-slate-400 text-sm">
              لا توجد دروس بعد—اكتب عنوان أول درس فوق واضغط «إنشاء الدرس» للبدء!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {lessons.map((ls) => (
                <div key={ls.id} className="bg-[#111a2e] border border-[#1e2d4a] rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-amber-500/40 transition">
                  <div>
                    <div className="text-xs font-bold text-amber-400 mb-1">{ls.subject} • {ls.grade}</div>
                    <h4 className="text-base font-black text-white">{ls.title}</h4>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1e2d4a]">
                    <Link
                      href={`/studio/${ls.id}`}
                      className="flex-1 text-center py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs"
                    >
                      فتح الاستوديو
                    </Link>
                    <button
                      onClick={() => handleDelete(ls.id)}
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
      </main>
    </div>
  );
}
