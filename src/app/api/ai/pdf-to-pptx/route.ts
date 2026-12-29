import { NextResponse } from "next/server";

const CANDIDATE_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
];

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "مفتاح GEMINI_API_KEY غير مضاف في إعدادات Vercel." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const {
      pdfBase64 = "",
      fileName = "document.pdf",
      slideCount = 8,
      dialect = "msa",
      subject = "عام",
      grade = "",
      focusNotes = "",
    } = body as {
      pdfBase64?: string;
      fileName?: string;
      slideCount?: number;
      dialect?: "egyptian" | "msa";
      subject?: string;
      grade?: string;
      focusNotes?: string;
    };

    if (!pdfBase64 || pdfBase64.length < 100) {
      return NextResponse.json(
        { error: "ارفع ملف PDF صالح أولاً." },
        { status: 400 }
      );
    }

    const targetCount = Math.min(12, Math.max(5, Number(slideCount) || 8));
    const toneInstruction =
      dialect === "egyptian"
        ? "اكتب ملاحظات الشرح (speaker_notes) بلهجة مصرية تعليمية مشوّقة وبسيطة زي أشهر مدرسي اليوتيوب، بينما العناوين والنقاط تكون عربية واضحة ومختصرة."
        : "اكتب جميع الشرائح وملاحظات الشرح بلغة عربية فصحى أكاديمية أنيقة ومباشرة ومختصرة.";

    const prompt = `أنت مصمم عروض باوربوينت عالمي وخبير مناهج عربية.
اقرأ ملف الـ PDF المرفق بالكامل ("${fileName}") وحوّله إلى عرض باوربوينت احترافي استثنائي ومبهر بصرياً مكوّن من **${targetCount} شرائح بالضبط**.
${subject ? `المادة / المجال: "${subject}".` : ""}
${grade ? `المستوى / الصف: "${grade}".` : ""}
${focusNotes ? `تعليمات خاصة من المستخدم: "${focusNotes}".` : ""}
${toneInstruction}

قواعد التصميم الإلزامية (ممنوع التكرار الممل):
1. الشريحة الأولى دائماً "cover".
2. نوّع بذكاء بين القوالب التالية حسب طبيعة المحتوى في الـ PDF:
   - "cover": غلاف فخم (content: {})
   - "bullets": نقاط مركزة (3 إلى 4 نقاط قصيرة فقط، content: { "bullets": ["...", "..."] })
   - "compare": مقارنة عمودين (content: { "leftTitle": "...", "leftItems": ["..."], "rightTitle": "...", "rightItems": ["..."] })
   - "timeline": خط زمني أو خطوات مرتبة (content: { "steps": [{ "year": "...", "text": "..." }] })
   - "rule": قاعدة ذهبية أو قانون علمي أو معادلة (content: { "rule": "...", "example": "..." })
   - "stats": أرقام وإحصائيات بارزة (content: { "stats": [{ "value": "...", "label": "..." }] })
   - "chart": رسم بياني من الأرقام الموجودة بالملف إن وجدت (content: { "chartType": "bar", "chartData": [{ "label": "...", "value": 80 }] })
   - "table": جدول مقارنات أنيق (content: { "tableRows": [["وجه المقارنة","أ","ب"],["...","...","..."]] })
   - "mindmap": خريطة ذهنية للأفكار الرئيسية (content: { "centerTopic": "...", "branches": ["...","...","...","..."] })
   - "bilingual": مصطلحات عربي + English لو المحتوى فيه مصطلحات إنجليزية (content: { "arText": "...", "arNote": "...", "enText": "...", "enNote": "..." })
   - "quiz": سؤال اختيار من متعدد للتفاعل في نهاية العرض (content: { "quizQ": "...", "quizOpts": ["...","...","..."], "quizCorrect": 0 })
   - "endscreen": شريحة ختامية أنيقة (content: { "nextLabel": "...", "playlistLabel": "..." })
3. اجعل كل شريحة خفيفة ومقروءة بصرياً (عنوان جذاب قصير + نقاط مركزة دون حشو نصوص طويلة).
4. استخرج فقط الحقائق والأرقام والمعلومات الموجودة فعلياً في ملف الـ PDF.

أرجع JSON صالح فقط (بدون أي markdown أو نص خارج الـ JSON) بهذا الشكل:
{
  "deckTitle": "عنوان احترافي للعرض مستخرج من الـ PDF",
  "slides": [
    {
      "layout": "cover",
      "duration": 5,
      "title": "...",
      "subtitle": "...",
      "speaker_notes": "...",
      "content": {}
    }
  ]
}`;

    const cleanBase64 = pdfBase64.includes(",")
      ? pdfBase64.split(",")[1]
      : pdfBase64;

    let lastErr = "تعذر تحليل ملف الـ PDF.";
    for (const model of CANDIDATE_MODELS) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: prompt },
                    {
                      inline_data: {
                        mime_type: "application/pdf",
                        data: cleanBase64,
                      },
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.45,
                responseMimeType: "application/json",
              },
            }),
          }
        );

        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          lastErr =
            errJson?.error?.message || `HTTP ${res.status} from ${model}`;
          continue;
        }

        const data = await res.json();
        const rawText =
          data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const cleaned = rawText
          .replace(/^```json\s*/i, "")
          .replace(/```\s*$/, "")
          .trim();
        const parsed = JSON.parse(cleaned);
        if (Array.isArray(parsed?.slides) && parsed.slides.length > 0) {
          return NextResponse.json({
            deckTitle: String(parsed.deckTitle || fileName.replace(/\.pdf$/i, "")),
            slides: parsed.slides,
            model,
          });
        }
      } catch (e: unknown) {
        lastErr = e instanceof Error ? e.message : lastErr;
        continue;
      }
    }

    return NextResponse.json({ error: lastErr }, { status: 500 });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "حدث خطأ غير متوقع أثناء تحويل ملف PDF.",
      },
      { status: 500 }
    );
  }
}
