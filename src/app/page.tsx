"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { APP_VERSION } from "@/lib/appVersion";
import {
  Sparkles,
  LogIn,
  UserPlus,
  Loader2,
  Eye,
  EyeOff,
  GraduationCap,
  ArrowLeft,
} from "lucide-react";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [studentCode, setStudentCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace("/dashboard");
    });
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName || "مدرس جديد" } },
        });
        if (error) throw error;
        setMsg("تم إنشاء حسابك بنجاح! سجّل دخولك الآن أو راجع بريدك لتأكيد الحساب.");
        setMode("login");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace("/dashboard");
      }
    } catch (err: unknown) {
      const m = err instanceof Error ? err.message : "حدث خطأ غير متوقع";
      setMsg(m);
    } finally {
      setLoading(false);
    }
  }

  function handleStudentEnter(e: React.FormEvent) {
    e.preventDefault();
    const clean = studentCode.trim().replace(/^.*\/s\//i, "");
    if (!clean) return;
    router.push(`/s/${encodeURIComponent(clean)}`);
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 gap-4 bg-gradient-to-b from-[#0f172a] to-[#070b14]">
      <div className="w-full max-w-md bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-slate-950 font-black text-2xl">
              أ
            </div>
            <div>
              <h1 className="text-xl font-black text-white">أستاذ موشن PRO</h1>
              <p className="text-xs text-amber-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> مصنع الشرح السحابي للمدرسين والطلاب
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] font-black">
            {APP_VERSION}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mb-5 text-[10px] font-bold text-slate-300">
          <span className="px-2 py-1 rounded-lg bg-[#0b1120] border border-[#1e2d4a]">✍️ سبورة يدوية</span>
          <span className="px-2 py-1 rounded-lg bg-[#0b1120] border border-[#1e2d4a]">📊 PDF → PPTX</span>
          <span className="px-2 py-1 rounded-lg bg-[#0b1120] border border-[#1e2d4a]">🎓 بوابة طلاب</span>
          <span className="px-2 py-1 rounded-lg bg-[#0b1120] border border-[#1e2d4a]">📄 ملزمة A4</span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-[#0b1120] p-1 rounded-2xl mb-5 border border-[#1e2d4a]">
          <button
            type="button"
            onClick={() => { setMode("login"); setMsg(null); }}
            className={`py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 ${mode === "login" ? "bg-amber-500 text-slate-950" : "text-slate-300"}`}
          >
            <LogIn className="w-4 h-4" /> تسجيل الدخول
          </button>
          <button
            type="button"
            onClick={() => { setMode("signup"); setMsg(null); }}
            className={`py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 ${mode === "signup" ? "bg-amber-500 text-slate-950" : "text-slate-300"}`}
          >
            <UserPlus className="w-4 h-4" /> حساب مدرس جديد
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {mode === "signup" && (
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">اسم المدرس</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: أ/ عبد الرحمن أحمد"
                className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">البريد الإلكتروني</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teacher@example.com"
              className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">كلمة المرور</label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 أحرف أو أكثر"
                className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 pl-10 text-sm text-white focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-300 p-1"
                title={showPass ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {msg && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-500/40 px-3 py-2 text-xs text-amber-200 font-bold">
              {msg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 w-full py-3 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === "login" ? "دخول إلى لوحة الدروس" : "إنشاء حساب مجاني"}
          </button>
        </form>
      </div>

      {/* Direct Student Lesson Code Portal Entry */}
      <form
        onSubmit={handleStudentEnter}
        className="w-full max-w-md bg-[#111a2e]/90 border border-emerald-500/30 rounded-3xl p-4 flex flex-col gap-2.5"
      >
        <div className="flex items-center gap-2 text-xs font-black text-emerald-300">
          <GraduationCap className="w-4 h-4" />
          <span>طالب وعندك كود درس من مدرسك؟</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={studentCode}
            onChange={(e) => setStudentCode(e.target.value)}
            placeholder="اكتب كود الدرس هنا..."
            className="flex-1 min-w-0 rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
          />
          <button
            type="submit"
            disabled={!studentCode.trim()}
            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1 disabled:opacity-50 shrink-0"
          >
            <span>دخول</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </main>
  );
}
