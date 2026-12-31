import { NextResponse } from "next/server";

export const maxDuration = 60;

const CANDIDATE_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
];

async function callGeminiJSON(
  apiKey: string,
  parts: Array<Record<string, unknown>>,
  temperature = 0.4
): Promise<{ parsed: Record<string, unknown>; model: string }> {
  let lastErr = "تعذر الاتصال بمحرك تأليف الكتاب.";
  for (const model of CANDIDATE_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              temperature,
              responseMimeType: "application/json",
              maxOutputTokens: 32768,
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
      if (parsed && typeof parsed === "object") {
        return { parsed, model };
      }
    } catch (e: unknown) {
      lastErr = e instanceof Error ? e.message : lastErr;
      continue;
    }
  }
  throw new Error(lastErr);
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "مفتاح GEMINI_API_KEY غير مضاف في إعدادات Vercel." },
        { status: 400 }
      );
    }

    // Mode 0A: Binary Chunk Upload (2MB chunks -> Gemini Files API, supports up to 500MB textbooks)
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/octet-stream")) {
      const uploadUrl = req.headers.get("x-upload-url") || "";
      const offset = Number(req.headers.get("x-chunk-offset") || "0");
      const isFinal = req.headers.get("x-chunk-final") === "1";
      if (!uploadUrl || !uploadUrl.startsWith("https://generativelanguage.googleapis.com/")) {
        return NextResponse.json({ error: "رابط الرفع غير صالح." }, { status: 400 });
      }
      const buf = await req.arrayBuffer();
      const upRes = await fetch(uploadUrl, {
        method: "POST",
        headers: {
          "Content-Length": String(buf.byteLength),
          "X-Goog-Upload-Offset": String(offset),
          "X-Goog-Upload-Command": isFinal ? "upload, finalize" : "upload",
        },
        body: buf,
      });
      if (!upRes.ok) {
        const errTxt = await upRes.text().catch(() => "");
        return NextResponse.json(
          { error: `فشل رفع جزء من الكتاب (${upRes.status}): ${errTxt.slice(0, 140)}` },
          { status: 500 }
        );
      }
      if (isFinal) {
        const finJson = await upRes.json().catch(() => ({}));
        const fileObj = finJson?.file || finJson;
        if (!fileObj?.uri) {
          return NextResponse.json(
            { error: "لم يتم استلام رابط الكتاب من Gemini." },
            { status: 500 }
          );
        }
        return NextResponse.json({
          ok: true,
          fileUri: String(fileObj.uri),
          state: String(fileObj.state || "ACTIVE"),
        });
      }
      return NextResponse.json({ ok: true });
    }

    const body = await req.json();
    const action = String(body?.action || "generate");

    // Mode 0B: Start Resumable Upload Session
    if (action === "init_upload") {
      const fileName = String(body?.fileName || "textbook.pdf");
      const fileSize = Number(body?.fileSize || 0);
      if (!fileSize || fileSize > 500 * 1024 * 1024) {
        return NextResponse.json(
          { error: "حجم الكتاب غير صالح أو يتجاوز 500MB." },
          { status: 400 }
        );
      }
      const startRes = await fetch(
        "https://generativelanguage.googleapis.com/upload/v1beta/files",
        {
          method: "POST",
          headers: {
            "x-goog-api-key": apiKey,
            "X-Goog-Upload-Protocol": "resumable",
            "X-Goog-Upload-Command": "start",
            "X-Goog-Upload-Header-Content-Length": String(fileSize),
            "X-Goog-Upload-Header-Content-Type": "application/pdf",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ file: { display_name: fileName } }),
        }
      );
      if (!startRes.ok) {
        return NextResponse.json(
          { error: `فشل بدء رفع الكتاب (${startRes.status}).` },
          { status: 500 }
        );
      }
      const uploadUrl = startRes.headers.get("x-goog-upload-url") || "";
      if (!uploadUrl) {
        return NextResponse.json({ error: "تعذر الحصول على رابط الرفع." }, { status: 500 });
      }
      return NextResponse.json({ uploadUrl });
    }

    // Mode 1: Generate Full Commercial Teacher Masterbook JSON
    const {
      fileUri = "",
      sourceText = "",
      pageImages = [],
      bookTitle = "كتاب التفوق الشخصي",
      seriesName = "سلسلة الملك التعليمية",
      teacherName = "أ/ عبدالرحمن أحمد",
      subject = "دراسات اجتماعية",
      grade = "الثالث الإعدادي",
      pageRange = "",
      lessonCount = 2,
    } = body;

    const validPageImages: string[] = Array.isArray(pageImages)
      ? pageImages
          .filter((x): x is string => typeof x === "string" && x.length > 100)
          .slice(0, 12)
      : [];

    if (
      !fileUri &&
      validPageImages.length === 0 &&
      (!sourceText || String(sourceText).trim().length < 25)
    ) {
      return NextResponse.json(
        { error: "ارفع ملف كتاب المدرسة PDF أو الصق نص الدرس أولاً." },
        { status: 400 }
      );
    }

    const safeLessons = Math.max(1, Math.min(4, Number(lessonCount) || 2));
    const rangeNote = pageRange
      ? `ركّز بدقة تامة على الصفحات / الوحدة المحددة: (${pageRange}) من الكتاب المرفق.`
      : "استخرج أهم الدروس والأفكار من المحتوى المرفق وحوّلها لكتاب شرح خارجي شامل.";

    const masterPrompt = `أنت خبير تأليف الكتب التعليمية الخارجية الأشهر في مصر والوطن العربي (بمستوى جودة كتب الامتحان والأضواء وكتب أشهر المدرسين).
المطلوب: تحويل محتوى كتاب المدرسة المرفق إلى كتاب شخصي فاخر باسم (${seriesName} — ${teacherName}) لمادة (${subject} - ${grade}).
${rangeNote}

قواعد صارمة للجودة والتنظيم:
1. نظّم المحتوى في (${safeLessons}) دروس متكاملة، وقسّم كل درس إلى 3 أجزاء (sections) واضحة ومتدرجة.
2. في كل جزء (section) قدّم:
   - شرحاً منظماً جداً في نقاط قصيرة سهلة الحفظ (explanation: 3-5 نقاط).
   - أهم المصطلحات والتعريفات (keyTerms: مصطلح + تعريف).
   - قاعدة ذهبية / مفتاح امتحان (goldenRule).
   - جدول مقارنة منظم عند وجود مقارنة (compareTable: headers + rows، أو null لو غير مناسب).
   - رسمة توضيحية معبرة للفكرة (diagramType واحد فقط من: "geo_map", "history_timeline", "economy_cycle", "population_bars", "science_process", "concept_tree", "compare_scale") + diagramCaption + diagramNodes (3-4 عناصر قصيرة توضح الرسمة).
   - **تدريب فوري غني على هذا الجزء** (partDrill: 4 أسئلة متنوعة: اختر، صح أم خطأ، أكمل، بم تفسر/علل — مع الإجابة النموذجية).
3. في نهاية كل درس، قدّم **بنك أسئلة شامل وكثير على الدرس** (lessonBank):
   - 6 أسئلة اختيار من متعدد (mcq) بـ 4 اختيارات لكل سؤال + الإجابة.
   - 5 أسئلة صح أم خطأ مع التصويب (trueFalse).
   - 5 أسئلة مقالية (بم تفسر / ما النتائج المترتبة على / دلل تاريخياً أو جغرافياً / ماذا يحدث لو) مع الإجابة النموذجية (essay).
   - 2 سؤال مقارنة (compareQs).
4. في نهاية الكتاب/الوحدة، قدّم:
   - **بنك أسئلة شامل على الوحدة** (unitBank: 6 أسئلة مستويات عليا وتكات امتحانات مع الإجابات).
   - **نموذج امتحان كامل على الوحدة بالدرجات** (unitExam: 4 أسئلة رئيسية، الدرجة الكلية 20 درجة، الزمن 45 دقيقة، مع نموذج الإجابة النموذجية).

أعد JSON فقط بهذا الهيكل الدقيق (بالعربية الفصحى التعليمية السلسة):
{
  "bookTitle": "${bookTitle}",
  "unitTitle": "عنوان الوحدة المستخرج من الكتاب",
  "introMessage": "كلمة ترحيب وتحفيز قصيرة من المدرس للطلاب (سطرين)",
  "lessons": [
    {
      "lessonNumber": "الدرس الأول",
      "lessonTitle": "عنوان الدرس",
      "objectives": ["هدف 1", "هدف 2", "هدف 3"],
      "sections": [
        {
          "sectionTitle": "أولاً: عنوان الجزء",
          "explanation": ["نقطة شرح 1: تفصيل واضح", "نقطة شرح 2: تفصيل واضح"],
          "keyTerms": [{ "term": "المصطلح", "definition": "التعريف الدقيق" }],
          "goldenRule": "تذكر في الامتحان: قاعدة ذهبية مختصرة",
          "compareTable": { "headers": ["وجه المقارنة", "العنصر الأول", "العنصر الثاني"], "rows": [["الخصائص", "...", "..."]] },
          "diagramType": "concept_tree",
          "diagramCaption": "عنوان الرسمة التوضيحية",
          "diagramNodes": ["عنصر 1", "عنصر 2", "عنصر 3"],
          "partDrill": [
            { "type": "اختر", "q": "نص السؤال...", "options": ["أ", "ب", "ج", "د"], "answer": "الإجابة الصحيحة" },
            { "type": "صح أم خطأ", "q": "نص العبارة...", "answer": "صح / خطأ (مع التصويب)" },
            { "type": "أكمل", "q": "نص السؤال .........", "answer": "الكلمة الناقصة" },
            { "type": "بم تفسر", "q": "نص السؤال...", "answer": "الإجابة النموذجية المختصرة" }
          ]
        }
      ],
      "lessonBank": {
        "mcq": [{ "q": "...", "options": ["...", "...", "...", "..."], "answer": "..." }],
        "trueFalse": [{ "q": "...", "answer": "صح / خطأ: ..." }],
        "essay": [{ "kind": "بم تفسر", "q": "...", "answer": "..." }],
        "compareQs": [{ "q": "قارن بين ... و ...", "answer": "..." }]
      }
    }
  ],
  "unitBank": [
    { "kind": "تكة امتحان", "q": "...", "answer": "..." }
  ],
  "unitExam": {
    "title": "امتحان شامل على الوحدة",
    "duration": "45 دقيقة",
    "totalMarks": 20,
    "questions": [
      { "header": "السؤال الأول: اختر الإجابة الصحيحة", "marks": 5, "items": [{ "q": "...", "answer": "..." }] }
    ]
  }
}`;

    const parts: Array<Record<string, unknown>> = [];
    if (fileUri) {
      parts.push({
        file_data: {
          mime_type: "application/pdf",
          file_uri: fileUri,
        },
      });
      parts.push({ text: masterPrompt });
    } else {
      const textBlock =
        typeof sourceText === "string" && sourceText.trim().length > 0
          ? `\n\nالنص المستخرج من كتاب المدرسة:\n${sourceText.trim().slice(0, 55000)}`
          : "";
      parts.push({ text: `${masterPrompt}${textBlock}` });
      for (const img of validPageImages) {
        const cleanImg = img.includes(",") ? img.split(",")[1] : img;
        parts.push({
          inline_data: {
            mime_type: "image/jpeg",
            data: cleanImg,
          },
        });
      }
    }

    const { parsed, model } = await callGeminiJSON(apiKey, parts, 0.35);
    if (!Array.isArray(parsed.lessons) || parsed.lessons.length === 0) {
      return NextResponse.json(
        { error: "لم يتمكن الذكاء الاصطناعي من استخراج دروس كافية — جرّب تحديد صفحات واضحة أو لصق نص أطول." },
        { status: 500 }
      );
    }

    return NextResponse.json({ book: parsed, model });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "حدث خطأ غير متوقع أثناء بناء الكتاب الشخصي.",
      },
      { status: 500 }
    );
  }
}
