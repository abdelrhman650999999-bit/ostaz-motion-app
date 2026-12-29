import Link from "next/link";
import { Home, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#0b1120] text-slate-100 flex items-center justify-center p-4"
    >
      <div className="max-w-md w-full bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-6 text-center flex flex-col items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
          <Search className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-black text-white">الصفحة دي مش موجودة (404)</h2>
        <p className="text-xs text-slate-400">
          ممكن يكون الرابط اتغير أو الدرس اتحذف. ارجع للوحة التحكم وكمل شغلك.
        </p>
        <Link
          href="/dashboard"
          className="px-5 py-2.5 rounded-2xl bg-amber-500 text-slate-950 font-black text-xs flex items-center gap-1.5"
        >
          <Home className="w-4 h-4" />
          العودة للوحة التحكم
        </Link>
      </div>
    </div>
  );
}
