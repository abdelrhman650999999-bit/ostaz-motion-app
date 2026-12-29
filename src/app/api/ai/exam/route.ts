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
      count = 5,
      imageBase64,
      imageMimeType = "image/jpeg",
    } = body;

    const safeCount = Math.max(3, Math.min(8, Number(count) || 5));

    const prompt = `أنت خبير وضع امتحانات للمناهج المصرية والعربية.
قم بإنشاء امتحان اختيار من متعدد مكوّن من ${safeCount} أسئلة قوية ومتدرجة الصعوبة (فهم وتطبيق وامتحانات محافظات) حول:
عنوان الدرس: "${title}"
المادة: "${subject}"
الصف: "${grade}"
${imageBase64 ? "اعتمد بشكل أساسي على المعلومات الموجودة في الصورة المرفقة من الكتاب." : ""}

أعد JSON نقي فقط بدون أي نص خارجي أو علامات markdown بهذا الشكل الدقيق:
{
  "questions": [
    {
      "title": "سؤال امتحان (1)",
      "subtitle": "اختبر فهمك — سؤال متوقع",
      "quizQ": "نص السؤال الواضح والمباشر؟",
      "quizOpts": ["الاختيار الأول", "الاختيار الثاني", "الاختيار الثالث"],
      "quizCorrect": 0,
      "speaker_notes": "تلميح سريع من المدرس وشرح سبب الإجابة الصحيحة."
    }
  ]
}
ملاحظة: quizCorrect هو رقم الفهرس الصحيح (0 أو 1 أو 2).`;

    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    if (imageBase64) {
      parts.push({
        inline_data: {
          mime_type: imageMimeType,
          data: imageBase64,
        },
      });
    }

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
            contents: [{ parts }],
            generationConfig: {
              temperature: 0.5,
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
    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      return NextResponse.json(
        { error: "لم يتم توليد أسئلة صالحة، حاول مرة أخرى." },
        { status: 500 }
      );
    }

    return NextResponse.json({ questions: parsed.questions });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "حدث خطأ غير متوقع أثناء توليد الامتحان.",
      },
      { status: 500 }
    );
  }
}
