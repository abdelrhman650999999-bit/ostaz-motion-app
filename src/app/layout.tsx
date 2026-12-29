import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "أستاذ موشن PRO | منصة صناعة دروس السبورة والباوربوينت",
  description:
    "منصة سحابية ذكية للمدرسين والطلاب لصناعة فيديوهات شرح الدروس بالسبورة اليدوية والباوربوينت السينمائي",
};

const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Almarai:wght@400;700;800&family=Amiri:wght@400;700&family=Cairo:wght@400;600;700;800;900&family=Changa:wght@400;700;800&family=Tajawal:wght@400;700;800;900&display=swap";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href={GOOGLE_FONTS_URL} />
      </head>
      <body className="font-cairo antialiased">{children}</body>
    </html>
  );
}
