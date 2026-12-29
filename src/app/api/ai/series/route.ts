import { NextResponse } from "next/server";

const CANDIDATE_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
];

interface SeriesPart {
  title: string;
  subtitle: string;
  hook: string;
  bullets: string[];
  quizQ: string;
  quizOpts: string[];
  quizCorrect: number;
}

function buildFallbackParts(
  sourceText: string,
  subject: string,
  grade: string,
  partsCount: number
): SeriesPart[] {
  const cleanLines = sourceText
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 3);

  const count = Math.min(5, Math.max(2, partsCount));
  const chunkSize = Math.max(1, Math.ceil(cleanLines.length / count));

  return Array.from({ length: count }).map((_, i) => {
    const slice = cleanLines.slice(i * chunkSize, (i + 1) * chunkSize);
    const heading =
      slice[0]?.slice(0, 55) || `${subject} — الجزء (${i + 1})`;
    const bullets =
      slice.slice(0, 3).map((s) => s.slice(0, 80)) ||
      [`النقطة الأساسية للجزء ${i + 1}`];
    if (bullets.length < 3) {
      while (bullets.length < 3) {
        bullets.push(`ملخص ومراجعة سريعة للجزء ${i + 1}`);
      }
    }
    return {
      title: `الجزء ${i + 1}: ${heading}`,
      subtitle: `${subject} • ${grade || "سلسلة تعليمية"}`,
      hook: `أهلاً بكم يا أبطال في الجزء ${i + 1} من سلسلتنا! النهاردة هنفهم مع بعض: ${heading}`,
      bullets,
      quizQ: `ما هي الفكرة الرئيسية التي تناولها الجزء ${i + 1}؟`,
      quizOpts: [
        heading.slice(0, 45),
        "مراجعة عامة غير مرتبطة بالدرس",
        "معلومة إضافية خارج المنهج",
      ],
      quizCorrect: 0,
    };
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      sourceText = "",
      subject = "دراسات اجتماعية",
      grade = "الثالث الإعدادي",
      partsCount = 3,
    } = body as {
      sourceText?: string;
      subject?: string;
      grade?: string;
      partsCount?: number;
    };

    const trimmed = String(sourceText || "").trim();
    if (trimmed.length < 15) {
      return NextResponse.json(
        { error: "اكتب أو الصق نص الوحدة أو الفصل (15 حرف على الأقل)." },
        { status: 400 }
      );
    }

    const clampedCount = Math.min(5, Math.max(2, Number(partsCount) || 3));
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        parts: buildFallbackParts(trimmed, subject, grade, clampedCount),
        usedFallback: true,
      });
    }

    const prompt = `أنت خبير مناهج عربية ومخطط سلاسل فيديو تعليمية للمدرسين.
قسّم المحتوى التالي إلى ${clampedCount} دروس مترابطة ومرتّبة منطقياً في مادة "${subject}" للصف "${grade}".

المحتوى المراد تقسيمه:
"""
${trimmed.slice(0, 8000)}
"""

أرجع JSON صالح فقط (بدون markdown أو نص إضافي) بهذا الشكل الدقيق:
{
  "parts": [
    {
      "title": "عنوان جذاب للجزء 1 (أقل من 55 حرفاً)",
      "subtitle": "${subject} • ${grade}",
      "hook": "مقدمة مصرية مشوّقة من جملتين لبداية الفيديو",
      "bullets": ["نقطة 1 مختصرة", "نقطة 2 مختصرة", "نقطة 3 مختصرة"],
      "quizQ": "سؤال فهم سريع لهذا الجزء؟",
      "quizOpts": ["اختيار 1", "اختيار 2", "اختيار 3"],
      "quizCorrect": 0
    }
  ]
}`;

    for (const model of CANDIDATE_MODELS) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.6,
                responseMimeType: "application/json",
              },
            }),
          }
        );

        if (!res.ok) continue;
        const data = await res.json();
        const rawText =
          data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const cleaned = rawText
          .replace(/^```json\s*/i, "")
          .replace(/```\s*$/, "")
          .trim();
        const parsed = JSON.parse(cleaned);
        if (Array.isArray(parsed?.parts) && parsed.parts.length > 0) {
          return NextResponse.json({
            parts: parsed.parts.slice(0, clampedCount),
            model,
          });
        }
      } catch {
        continue;
      }
    }

    return NextResponse.json({
      parts: buildFallbackParts(trimmed, subject, grade, clampedCount),
      usedFallback: true,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "حدث خطأ أثناء تقطيع الوحدة إلى سلسلة دروس.",
      },
      { status: 500 }
    );
  }
}
