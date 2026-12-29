import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "أضف مفتاح GEMINI_API_KEY في إعدادات Vercel أولاً لتفعيل التوليد الذكي." },
        { status: 400 }
      );
    }

    const { title, subject } = await req.json();
    const prompt = `أنت خبير مناهج عربية ومصمم دروس باوربوينت وسبورة بيضاء.
أنشئ درساً تعليمياً مشوقاً بعنوان "${title}" في مادة "${subject || "عام"}" مكوناً من 6 شرائح بالضبط بصيغة JSON فقط بدون أي نص إضافي:
{"slides":[{"layout":"cover|bullets|compare|timeline|quiz","duration":6,"title":"...","subtitle":"...","speaker_notes":"شرح جذاب باللهجة المصرية للمدرس","content":{"bullets":["..."]}}]}`;

    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      }
    );

    const data = await resp.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(text);
    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ error: "تعذر توليد الدرس بالذكاء الاصطناعي حالياً." }, { status: 500 });
  }
}
