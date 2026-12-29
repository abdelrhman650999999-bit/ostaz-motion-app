import { NextResponse } from "next/server";

const CANDIDATE_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.5-flash"];

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "أضف مفتاح GEMINI_API_KEY في إعدادات Vercel أولاً لتفعيل التوليد الذكي." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const {
      title = "",
      subject = "عام",
      grade = "",
      dialect = "egyptian",
      imageBase64,
      imageMimeType = "image/jpeg",
    } = body as {
      title?: string;
      subject?: string;
      grade?: string;
      dialect?: "egyptian" | "msa";
      imageBase64?: string;
      imageMimeType?: string;
    };

    const toneInstruction =
      dialect === "msa"
        ? "استخدم لغة عربية فصحى مبسطة وجذابة في speaker_notes."
        : "استخدم لهجة مصرية تعليمية مشوّقة وواضحة ومناسبة للطلاب في speaker_notes (مثل أشهر مدرسي اليوتيوب).";

    const sourceInstruction = imageBase64
      ? `اقرأ النص والمعلومات الموجودة في صورة صفحة الكتاب المرفقة بدقة، وحوّل محتواها بالكامل إلى درس شرح احترافي${title ? ` بعنوان "${title}"` : ""}.`
      : `أنشئ درس شرح تعليمي متكامل ومشوق بعنوان "${title}" في مادة "${subject}"${grade ? ` للصف "${grade}"` : ""}.`;

    const prompt = `أنت خبير مناهج عربية ومصمم دروس باوربوينت وسبورة بيضاء احترافية.
${sourceInstruction}
${toneInstruction}

أرجع JSON صالح فقط (بدون أي نص أو markdown خارج الـ JSON) يحتوي على 8 شرائح متنوعة ومنظمة بهذا الشكل الدقيق:
{
  "slides": [
    {
      "layout": "cover",
      "duration": 5,
      "title": "عنوان جذاب للدرس",
      "subtitle": "المادة • الصف • فكرة سريعة",
      "speaker_notes": "مقدمة قصيرة مشوقة تشد انتباه الطالب",
      "content": {}
    },
    {
      "layout": "bullets",
      "duration": 7,
      "title": "عنوان الفكرة الأولى",
      "subtitle": "شرح مبسط",
      "speaker_notes": "شرح النقاط للمدرس",
      "content": { "bullets": ["نقطة 1 مختصرة", "نقطة 2 مختصرة", "نقطة 3 مختصرة"] }
    },
    {
      "layout": "compare",
      "duration": 8,
      "title": "مقارنة مهمة للامتحان",
      "subtitle": "الفرق ببساطة",
      "speaker_notes": "شرح المقارنة",
      "content": {
        "leftTitle": "الطرف الأول",
        "leftItems": ["ميزة أو خاصية 1", "ميزة أو خاصية 2"],
        "rightTitle": "الطرف الثاني",
        "rightItems": ["ميزة أو خاصية 1", "ميزة أو خاصية 2"]
      }
    },
    {
      "layout": "timeline",
      "duration": 7,
      "title": "التسلسل أو الخطوات",
      "subtitle": "خطوة بخطوة",
      "speaker_notes": "شرح المراحل",
      "content": { "steps": ["الخطوة الأولى", "الخطوة الثانية", "الخطوة الثالثة"] }
    },
    {
      "layout": "rule",
      "duration": 6,
      "title": "القاعدة الذهبية",
      "subtitle": "احفظها في ثانية",
      "speaker_notes": "شرح القاعدة أو القانون",
      "content": { "formula": "النص أو القانون أو الخلاصة المركزة", "example": "مثال تطبيقي مباشر" }
    },
    {
      "layout": "stats",
      "duration": 6,
      "title": "أرقام وحقائق سريعة",
      "subtitle": "معلومات لا تُنسى",
      "speaker_notes": "شرح الحقائق",
      "content": { "stats": [{"value": "رقم/حقيقة", "label": "الوصف"}, {"value": "رقم/حقيقة", "label": "الوصف"}, {"value": "رقم/حقيقة", "label": "الوصف"}] }
    },
    {
      "layout": "bullets",
      "duration": 6,
      "title": "تريكات الامتحان",
      "subtitle": "انتبه لهذه النقاط",
      "speaker_notes": "تحذير من الأخطاء الشائعة",
      "content": { "bullets": ["تركة 1", "تركة 2", "تركة 3"] }
    },
    {
      "layout": "quiz",
      "duration": 7,
      "title": "اختبر فهمك الآن",
      "subtitle": "سؤال امتحانات متكرر",
      "speaker_notes": "اطلب من الطالب يوقف الفيديو ويجاوب",
      "content": {
        "quizQ": "نص السؤال الواضح؟",
        "quizOpts": ["الاختيار الأول", "الاختيار الثاني", "الاختيار الثالث"],
        "quizCorrect": 1
      }
    }
  ]
}`;

    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: imageMimeType,
          data: imageBase64,
        },
      });
    }

    let lastError = "فشل الاتصال بـ Gemini API";
    for (const model of CANDIDATE_MODELS) {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.5,
            },
          }),
        }
      );

      const data = await resp.json();
      if (!resp.ok) {
        lastError = data?.error?.message || lastError;
        continue;
      }

      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();
      const parsed = JSON.parse(cleaned);
      return NextResponse.json({ ...parsed, model });
    }

    return NextResponse.json({ error: lastError }, { status: 502 });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `تعذر التوليد: ${err.message}`
            : "تعذر توليد الدرس بالذكاء الاصطناعي حالياً.",
      },
      { status: 500 }
    );
  }
}
