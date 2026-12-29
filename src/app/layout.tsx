import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";

const cairo = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "600", "700", "800", "900"] });

export const metadata: Metadata = {
  title: "أستاذ موشن PRO | منصة صناعة دروس السبورة والباوربوينت",
  description: "منصة سحابية ذكية للمدرسين والطلاب لصناعة فيديوهات شرح الدروس بالسبورة اليدوية والباوربوينت السينمائي",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className={cairo.className}>{children}</body>
    </html>
  );
}
