import type { Metadata } from "next";
import { Cairo, Tajawal, Amiri, Almarai, Changa } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700", "800", "900"],
  variable: "--font-cairo",
});
const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["400", "700", "800", "900"],
  variable: "--font-tajawal",
});
const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
});
const almarai = Almarai({
  subsets: ["arabic"],
  weight: ["400", "700", "800"],
  variable: "--font-almarai",
});
const changa = Changa({
  subsets: ["arabic", "latin"],
  weight: ["400", "700", "800"],
  variable: "--font-changa",
});

export const metadata: Metadata = {
  title: "أستاذ موشن PRO | منصة صناعة دروس السبورة والباوربوينت",
  description:
    "منصة سحابية ذكية للمدرسين والطلاب لصناعة فيديوهات شرح الدروس بالسبورة اليدوية والباوربوينت السينمائي",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${tajawal.variable} ${amiri.variable} ${almarai.variable} ${changa.variable}`}
    >
      <body className={cairo.className}>{children}</body>
    </html>
  );
}
