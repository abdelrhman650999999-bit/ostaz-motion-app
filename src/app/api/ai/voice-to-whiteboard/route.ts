import { NextResponse } from "next/server";

export const maxDuration = 60;

const CANDIDATE_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
];

const VALID_SKETCHES = [
  "egypt_pyramids",
  "nile_river",
  "suez_canal",
  "world_globe",
  "population_chart",
  "factory_economy",
  "plant_cell",
  "atom_science",
  "lightbulb_idea",
  "scale_compare",
  "timeline_arrow",
  "trophy_exam",
  "brain_mindmap",
  "heart_biology",
  "mountain_climate",
  "compass_geo", "egypt_map", "ancient_temple", "solar_system", "dna_helix", "water_cycle", "wheat_agriculture", "democracy_flag", "book_knowledge",
];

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
    const audioBase64 = String(body?.audioBase64 || "").trim();
    const mimeType = String(body?.mimeType || "audio/webm").split(";")[0].trim();
    const durationSec = Math.max(4, Math.min(600, Number(body?.durationSec) || 30));
    const subject = String(body?.subject || "عام").trim();
    const lessonTitle = String(body?.lessonTitle || "").trim();

    if (!audioBase64 || audioBase64.length < 200) {
      return NextResponse.json(
        { error: "سجّل شرحك بالمايكروفون أو ارفع ملف صوتي أولاً." },
        { status: 400 }
      );
    }

    const cleanB64 = audioBase64.includes(",")
      ? audioBase64.split(",")[1]
      : audioBase64;

    const targetScenes = Math.max(3, Math.min(18, Math.round(durationSec / 6.5)));

    const prompt = `أنت مخرج أنيميشن سبورة بيضاء (Whiteboard Animation Director) محترف للغة العربية والمناهج المصرية.
استمع بدقة تامة للتسجيل الصوتي المرفق (مدته التقريبية ${durationSec.toFixed(1)} ثانية) للمدرس وهو يشرح${lessonTitle ? ` درس "${lessonTitle}"` : ""} في مادة (${subject}).

المطلوب:
1. استمع لكل كلمة يقولها المدرس وافهم تسلسل الشرح بدقة.
2. قسّم التسجيل بالكامل من الثانية 0 حتى الثانية ${durationSec.toFixed(1)} إلى حوالي ${targetScenes} مشاهد وايت بورد متتالية بدون فراغات زمنية (endSec للمشهد يساوي startSec للمشهد التالي).
3. لكل مشهد، صمّم ما سترسمه اليد بالقلم على السبورة البيضاء بالتزامن مع صوت المدرس في هذه الثواني بالضبط:
   - "startSec": رقم بداية المشهد بالثواني (يبدأ من 0).
   - "endSec": رقم نهاية المشهد بالثواني (آخر مشهد ينتهي عند ${durationSec.toFixed(1)}).
   - "headline": عنوان قصير جداً وجذاب (3-6 كلمات) يتكتب بخط عريض على السبورة.
   - "keywords": مصفوفة من 2 إلى 4 نقاط قصيرة ومباشرة (كل نقطة 3-8 كلمات) تترسم نقطة ورا نقطة أثناء كلام المدرس.
   - "highlightWord": أهم كلمة أو رقم أو سنة في المشهد (1-3 كلمات) عشان القلم يحط حواليها دايرة حمراء/ذهبية!
   - "arrowFlow": مصفوفة اختيارية من 2 إلى 3 خطوات قصيرة للربط بأسهم يدوية (مثال: ["الأسباب", "النتائج", "الحل"] أو [] لو مش مناسب).
   - "sketchType": اختر أدق رسمة يدوية تعبر عن الكلام من القائمة التالية حرفياً فقط:
     ${VALID_SKETCHES.join(", ")}
   - "subtitle": نص الكلام الحقيقي الذي يقوله المدرس في هذه الثواني بالضبط (كترجمة متزامنة أسفل السبورة).

أعد JSON فقط بهذا الشكل:
{
  "detectedTitle": "عنوان جذاب للدرس مستنتج من كلام المدرس",
  "transcript": "النص الكامل لشرح المدرس",
  "scenes": [
    {
      "startSec": 0,
      "endSec": 6.5,
      "headline": "...",
      "keywords": ["...", "..."],
      "highlightWord": "...",
      "arrowFlow": ["...", "..."],
      "sketchType": "lightbulb_idea",
      "subtitle": "..."
    }
  ]
}`;

    let lastErr = "تعذر تحليل الصوت وتحويله إلى وايت بورد.";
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
                    {
                      inline_data: {
                        mime_type: mimeType || "audio/webm",
                        data: cleanB64,
                      },
                    },
                    { text: prompt },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.35,
                responseMimeType: "application/json",
                maxOutputTokens: 16384,
              },
            }),
          }
        );

        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          lastErr = errJson?.error?.message || `HTTP ${res.status} (${model})`;
          continue;
        }

        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const cleaned = rawText
          .replace(/^```json\s*/i, "")
          .replace(/```\s*$/, "")
          .trim();
        const parsed = JSON.parse(cleaned);
        const rawScenes = Array.isArray(parsed?.scenes) ? parsed.scenes : [];
        if (rawScenes.length === 0) {
          lastErr = "لم يتم استخراج مشاهد من التسجيل الصوتي.";
          continue;
        }

        // Normalize timestamps so there are zero gaps and full audio coverage
        const scenes = rawScenes.map((sc: Record<string, unknown>, idx: number) => {
          const fallbackStart = (idx / rawScenes.length) * durationSec;
          const fallbackEnd = ((idx + 1) / rawScenes.length) * durationSec;
          const sSec = Number(sc.startSec);
          const eSec = Number(sc.endSec);
          const sk = String(sc.sketchType || "lightbulb_idea");
          return {
            startSec: Number.isFinite(sSec) && sSec >= 0 ? sSec : fallbackStart,
            endSec:
              Number.isFinite(eSec) && eSec > (Number.isFinite(sSec) ? sSec : fallbackStart)
                ? eSec
                : fallbackEnd,
            headline: String(sc.headline || `فكرة ${idx + 1}`).trim(),
            keywords: Array.isArray(sc.keywords)
              ? sc.keywords.map((k: unknown) => String(k || "").trim()).filter(Boolean).slice(0, 4)
              : [],
            highlightWord: String(sc.highlightWord || "").trim(),
            arrowFlow: Array.isArray(sc.arrowFlow)
              ? sc.arrowFlow.map((a: unknown) => String(a || "").trim()).filter(Boolean).slice(0, 3)
              : [],
            sketchType: VALID_SKETCHES.includes(sk) ? sk : "lightbulb_idea",
            subtitle: String(sc.subtitle || "").trim(),
          };
        });

        // Guarantee scene[0] starts at 0 and last scene covers durationSec
        if (scenes.length > 0) {
          scenes[0].startSec = 0;
          scenes[scenes.length - 1].endSec = Math.max(
            scenes[scenes.length - 1].endSec,
            durationSec
          );
        }

        return NextResponse.json({
          detectedTitle: String(parsed.detectedTitle || lessonTitle || "شرح وايت بورد").trim(),
          transcript: String(parsed.transcript || "").trim(),
          scenes,
          model,
        });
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
            : "حدث خطأ غير متوقع أثناء تحويل الصوت لوايت بورد.",
      },
      { status: 500 }
    );
  }
}
