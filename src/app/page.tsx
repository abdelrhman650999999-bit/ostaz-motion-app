"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Sparkles, LogIn, UserPlus, Loader2 } from "lucide-react";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-[#0f172a] to-[#070b14]">
      <div className="w-full max-w-md bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-slate-950 font-black text-2xl">
            أ
          </div>
          <div>
            <h1 className="text-xl font-black text-white">أستاذ موشن PRO</h1>
            <p className="text-xs text-amber-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> استوديو الشرح السحابي للمدرسين والطلاب
            </p>
          </div>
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
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="6 أحرف أو أكثر"
              className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
            />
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
    </main>
  );
}
