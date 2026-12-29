import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "مفتاح GEMINI_API_KEY غير مضاف على السيرفر." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const {
      title = "",
      subject = "عام",
      grade = "",
      brandName = "أستاذ موشن PRO",
      chapters = [],
    } = body as {
      title?: string;
      subject?: string;
      grade?: string;
      brandName?: string;
      chapters?: string[];
    };

    const prompt = `أنت خبير سيو (SEO) ونشر محتوى تعليمي على يوتيوب وتيك توك وريلز في مصر والعالم العربي.
أعد حزمة نشر احترافية وجذابة باللغة العربية (واضحة ومباشرة) لهذا الدرس:
عنوان الدرس: "${title}"
المادة: "${subject}"
الصف الدراسي: "${grade}"
اسم القناة / المدرس: "${brandName}"

أعد JSON نقي فقط بدون markdown بهذا الشكل الدقيق:
{
  "ytTitle": "عنوان يوتيوب جذاب وقوي للبحث (أقل من 85 حرفاً)",
  "description": "وصف يوتيوب احترافي من فقرتين يشرح ماذا سيتعلم الطالب + دعوة لحل الامتحان التفاعلي والاشتراك",
  "hashtags": ["#وسم1", "#وسم2", "#وسم3", "#وسم4", "#وسم5", "#وسم6"],
  "reelHook": "جملة خطّافة لأول 3 ثوانٍ في الريلز والشورتس"
}`;

    const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.5-flash"];
    let rawText = "";
    let lastErr = "تعذر الاتصال بمحرك الذكاء الاصطناعي.";

    for (const model of models) {
      const resp = await fetch(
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

      const data = await resp.json();
      if (resp.ok && data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        rawText = data.candidates[0].content.parts[0].text;
        break;
      }
      lastErr = data?.error?.message || lastErr;
    }

    if (!rawText) {
      return NextResponse.json({ error: lastErr }, { status: 500 });
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned);

    return NextResponse.json({
      ytTitle: String(parsed.ytTitle || title),
      description: String(parsed.description || ""),
      hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags : [],
      reelHook: String(parsed.reelHook || ""),
      chaptersText: Array.isArray(chapters) ? chapters.join("\n") : "",
    });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "حدث خطأ غير متوقع أثناء توليد باقة النشر.",
      },
      { status: 500 }
    );
  }
}
