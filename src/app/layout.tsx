import type { Metadata, Viewport } from "next";
import "./globals.css";
import PwaRegister from "@/components/PwaRegister";

export const viewport: Viewport = {
  themeColor: "#f59e0b",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://ostaz-motion-app.vercel.app"),
  title: "أستاذ موشن PRO | مصنع دروس السبورة والباوربوينت",
  description:
    "منصة سحابية ذكية للمدرسين والطلاب لصناعة فيديوهات شرح الدروس بالسبورة اليدوية والباوربوينت السينمائي وملازم PDF واختبارات تفاعلية.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon-192.png",
    apple: "/icon-192.png",
  },
  openGraph: {
    title: "أستاذ موشن PRO | استوديو السبورة والباوربوينت",
    description:
      "اصنع فيديوهات شرح احترافية بالسبورة اليدوية، باوربوينت PPTX، كاروسيل، ملازم PDF، وامتحانات تفاعلية بالذكاء الاصطناعي.",
    url: "https://ostaz-motion-app.vercel.app",
    siteName: "أستاذ موشن PRO",
    locale: "ar_EG",
    type: "website",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "أستاذ موشن PRO" }],
  },
  twitter: {
    card: "summary",
    title: "أستاذ موشن PRO",
    description:
      "مصنع إنتاج دروس السبورة اليدوية والباوربوينت السينمائي للمدرسين والطلاب.",
    images: ["/icon-512.png"],
  },
};

const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Alexandria:wght@400;700;800&family=Almarai:wght@400;700;800&family=Amiri:wght@400;700&family=Cairo:wght@400;600;700;800;900&family=Changa:wght@400;700;800&family=El+Messiri:wght@600;700&family=Marhey:wght@600;700&family=Readex+Pro:wght@500;700&family=Rubik:wght@600;700;800&family=Tajawal:wght@400;700;800;900&display=swap";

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
      <body className="font-cairo antialiased">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
