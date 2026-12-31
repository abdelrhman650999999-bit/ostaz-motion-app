import { NextResponse } from "next/server";

export const maxDuration = 60;

const CANDIDATE_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractBalancedJson(raw: string): Record<string, unknown> | null {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();
  try {
    const direct = JSON.parse(cleaned);
    if (direct && typeof direct === "object") return direct;
  } catch {
    // Fallback: slice outermost { ... }
  }
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first >= 0 && last > first) {
    try {
      const sliced = JSON.parse(cleaned.slice(first, last + 1));
      if (sliced && typeof sliced === "object") return sliced;
    } catch {
      return null;
    }
  }
  return null;
}

async function callGeminiJSON(
  apiKey: string,
  parts: Array<Record<string, unknown>>,
  opts: { temperature?: number; maxOutputTokens?: number } = {}
): Promise<{ parsed: Record<string, unknown>; model: string }> {
  const temperature = opts.temperature ?? 0.35;
  const maxOutputTokens = opts.maxOutputTokens ?? 10240;
  const startTime = Date.now();
  let lastErr = "تعذر الاتصال بمحرك تأليف الكتاب حالياً.";
  let sawHighDemand = false;

  // Up to 2 passes across models within a 48s safety budget (prevents Vercel 60s 504 timeout)
  for (let pass = 0; pass < 2; pass++) {
    for (const model of CANDIDATE_MODELS) {
      const elapsed = Date.now() - startTime;
      if (elapsed > 46000) break;
      const perAttemptMs = Math.min(22000, Math.max(9000, 48000 - elapsed));

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), perAttemptMs);

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: {
                temperature,
                responseMimeType: "application/json",
                maxOutputTokens,
              },
            }),
          }
        );

        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          const msg = String(errJson?.error?.message || `HTTP ${res.status}`);
          if (
            res.status === 503 ||
            res.status === 429 ||
            /high demand|overloaded|quota|rate|unavailable/i.test(msg)
          ) {
            sawHighDemand = true;
          }
          lastErr = msg;
          await sleep(650);
          continue;
        }

        const data = await res.json();
        const rawText = String(data?.candidates?.[0]?.content?.parts?.[0]?.text || "");
        const parsed = extractBalancedJson(rawText);
        if (parsed) {
          return { parsed, model };
        }
        lastErr = "استجابة غير مكتملة من الذكاء الاصطناعي — جاري المحاولة بمحرك آخر.";
      } catch (e: unknown) {
        if (e instanceof Error && e.name === "AbortError") {
          lastErr = "استغرق النموذج وقتاً أطول من المتوقع — جاري التبديل لمحرك أسرع.";
          sawHighDemand = true;
        } else {
          lastErr = e instanceof Error ? e.message : lastErr;
        }
      } finally {
        clearTimeout(timer);
      }
    }

    if (Date.now() - startTime < 35000 && sawHighDemand) {
      await sleep(1400);
    } else {
      break;
    }
  }

  const err = new Error(
    sawHighDemand
      ? "محركات الذكاء الاصطناعي عليها ضغط لحظي الآن — اضغط إعادة المحاولة أو انتظر ثوانٍ قليلة."
      : lastErr
  ) as Error & { statusCode?: number; retryable?: boolean };
  err.statusCode = sawHighDemand ? 503 : 500;
  err.retryable = sawHighDemand;
  throw err;
}

function buildInputParts(
  prompt: string,
  sourceText: string,
  pageImages: string[],
  maxImages = 6
): Array<Record<string, unknown>> {
  const parts: Array<Record<string, unknown>> = [];
  const textBlock =
    typeof sourceText === "string" && sourceText.trim().length > 0
      ? `\n\nالنص المستخرج من كتاب المدرسة:\n${sourceText.trim().slice(0, 38000)}`
      : "";
  parts.push({ text: `${prompt}${textBlock}` });

  const validImages = Array.isArray(pageImages)
    ? pageImages
        .filter((x): x is string => typeof x === "string" && x.length > 100)
        .slice(0, maxImages)
    : [];

  for (const img of validImages) {
    const cleanImg = img.includes(",") ? img.split(",")[1] : img;
    parts.push({
      inline_data: {
        mime_type: "image/jpeg",
        data: cleanImg,
      },
    });
  }
  return parts;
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

    const body = await req.json();
    const action = String(body?.action || "outline");

    const {
      sourceText = "",
      pageImages = [],
      bookTitle = "الموسوعة الشاملة — الشرح والتدريبات والامتحانات",
      seriesName = "سلسلة الملك في الدراسات الاجتماعية",
      teacherName = "أ/ عبدالرحمن أحمد",
      subject = "دراسات اجتماعية",
      grade = "الصف الثالث الإعدادي",
      pageRange = "",
      lessonCount = 2,
    } = body;

    const safeLessons = Math.max(1, Math.min(4, Number(lessonCount) || 2));
    const rangeNote = pageRange
      ? `النطاق المطلوب من المدرس: (${pageRange}).`
      : "استخرج أهم الدروس والأفكار التعليمية من الصفحات المرفقة.";

    // =========================================================================
    // STAGE 1: FAST OUTLINE (~8-12s) — Extracts Unit Title + Lesson Plan
    // =========================================================================
    if (action === "outline") {
      if (
        (!Array.isArray(pageImages) || pageImages.length === 0) &&
        (!sourceText || String(sourceText).trim().length < 25)
      ) {
        return NextResponse.json(
          { error: "ارفع ملف كتاب المدرسة PDF أو الصق نص الدرس أولاً." },
          { status: 400 }
        );
      }

      const outlinePrompt = `أنت خبير تأليف الكتب التعليمية الخارجية الأشهر في مصر (${seriesName} — ${teacherName}) لمادة (${subject} - ${grade}).
${rangeNote}
المطلوب في هذه المرحلة السريعة فقط: قراءة المحتوى المرفق واستخراج هيكل الكتاب بدقة في (${safeLessons}) دروس متكاملة.

أعد JSON فقط بهذا الهيكل:
{
  "bookTitle": "${bookTitle}",
  "unitTitle": "عنوان الوحدة المستخرج بدقة من الكتاب",
  "introMessage": "كلمة تحفيزية أنيقة من ${teacherName} للطلاب في سطرين",
  "lessons": [
    {
      "lessonNumber": "الدرس الأول",
      "lessonTitle": "عنوان الدرس بدقة من الكتاب",
      "objectives": ["هدف تعليمي 1", "هدف تعليمي 2", "هدف تعليمي 3"],
      "focusTopics": ["العنصر الأول في الدرس", "العنصر الثاني", "العنصر الثالث"]
    }
  ]
}`;

      const parts = buildInputParts(outlinePrompt, sourceText, pageImages, 6);
      const { parsed, model } = await callGeminiJSON(apiKey, parts, {
        temperature: 0.3,
        maxOutputTokens: 3072,
      });

      if (!Array.isArray(parsed.lessons) || parsed.lessons.length === 0) {
        return NextResponse.json(
          {
            error:
              "لم تظهر دروس واضحة في الصفحات المختارة — اكتب أرقام صفحات الدرس بدقة (مثلاً: 5-14).",
          },
          { status: 422 }
        );
      }

      return NextResponse.json({ outline: parsed, model });
    }

    // =========================================================================
    // STAGE 2: SINGLE DEEP LESSON (~12-18s) — Never times out, 2x richer!
    // =========================================================================
    if (action === "lesson") {
      const lessonPlan = body?.lessonPlan || {};
      const lessonNumber = String(lessonPlan.lessonNumber || "الدرس الأول");
      const lessonTitle = String(lessonPlan.lessonTitle || "درس تعليمي");
      const objectives: string[] = Array.isArray(lessonPlan.objectives)
        ? lessonPlan.objectives
        : [];
      const focusTopics: string[] = Array.isArray(lessonPlan.focusTopics)
        ? lessonPlan.focusTopics
        : [];

      const lessonPrompt = `أنت خبير تأليف الكتب الخارجية الفاخرة في مصر (بمستوى كتب الامتحان والأضواء وكتب أشهر المدرسين).
السلسلة: (${seriesName}) — المدرس: (${teacherName}) — المادة: (${subject} - ${grade}).
المطلوب الآن: تأليف **${lessonNumber}: ${lessonTitle}** بالكامل وبأعلى مستوى من التنظيم والأسئلة الكثيرة، اعتماداً على صفحات كتاب المدرسة المرفقة.
العناصر المطلوب تغطيتها: ${focusTopics.join(" | ") || lessonTitle}.

قواعد صارمة للجودة:
1. قسّم الدرس إلى **3 أجزاء (sections)** منظمة ومرتبة بوضوح.
2. في كل جزء (section):
   - شرح منظم وسهل الحفظ في 3-5 نقاط مركزة (explanation).
   - أهم المصطلحات والتعريفات (keyTerms: 2-3 مصطلحات).
   - قاعدة ذهبية / مفتاح امتحان (goldenRule).
   - جدول مقارنة منظم عند وجود مقارنة (compareTable: headers + rows، أو null لو غير مناسب).
   - رسمة توضيحية معبرة للفكرة (diagramType من: "geo_map", "history_timeline", "economy_cycle", "population_bars", "science_process", "concept_tree", "compare_scale") + diagramCaption + diagramNodes (3-4 عناصر قصيرة).
   - **تدريب فوري على الجزء** (partDrill: 4 أسئلة متنوعة: اختر، صح أم خطأ، أكمل، بم تفسر/علل — مع الإجابة النموذجية).
3. في نهاية الدرس، أضف **بنك أسئلة شامل وكثير على الدرس** (lessonBank):
   - 6 أسئلة اختيار من متعدد (mcq) بـ 4 اختيارات + الإجابة.
   - 5 أسئلة صح أم خطأ مع التصويب (trueFalse).
   - 5 أسئلة مقالية (بم تفسر / ما النتائج المترتبة على / دلل / ماذا يحدث لو) مع الإجابة النموذجية (essay).
   - 2 سؤال مقارنة (compareQs).

أعد JSON فقط بهذا الهيكل الدقيق:
{
  "lessonNumber": "${lessonNumber}",
  "lessonTitle": "${lessonTitle}",
  "objectives": ${JSON.stringify(objectives.length ? objectives : ["فهم عناصر الدرس الأساسية"])},
  "sections": [
    {
      "sectionTitle": "أولاً: عنوان الجزء",
      "explanation": ["نقطة 1: تفصيل واضح", "نقطة 2: تفصيل واضح", "نقطة 3: تفصيل واضح"],
      "keyTerms": [{ "term": "المصطلح", "definition": "التعريف الدقيق" }],
      "goldenRule": "تذكر في الامتحان: قاعدة ذهبية مختصرة",
      "compareTable": { "headers": ["وجه المقارنة", "الأول", "الثاني"], "rows": [["الخصائص", "...", "..."]] },
      "diagramType": "concept_tree",
      "diagramCaption": "عنوان الرسمة التوضيحية",
      "diagramNodes": ["عنصر 1", "عنصر 2", "عنصر 3"],
      "partDrill": [
        { "type": "اختر", "q": "...", "options": ["أ", "ب", "ج", "د"], "answer": "..." },
        { "type": "صح أم خطأ", "q": "...", "answer": "صح / خطأ (مع التصويب)" },
        { "type": "أكمل", "q": "... .........", "answer": "..." },
        { "type": "بم تفسر", "q": "...", "answer": "..." }
      ]
    }
  ],
  "lessonBank": {
    "mcq": [{ "q": "...", "options": ["...", "...", "...", "..."], "answer": "..." }],
    "trueFalse": [{ "q": "...", "answer": "صح / خطأ: ..." }],
    "essay": [{ "kind": "بم تفسر", "q": "...", "answer": "..." }],
    "compareQs": [{ "q": "قارن بين ... و ...", "answer": "..." }]
  }
}`;

      const parts = buildInputParts(lessonPrompt, sourceText, pageImages, 6);
      const { parsed, model } = await callGeminiJSON(apiKey, parts, {
        temperature: 0.35,
        maxOutputTokens: 12288,
      });

      if (!Array.isArray(parsed.sections) || parsed.sections.length === 0) {
        return NextResponse.json(
          { error: `لم تكتمل أقسام (${lessonTitle}) — جاري إعادة المحاولة.` },
          { status: 500 }
        );
      }

      return NextResponse.json({ lesson: parsed, model });
    }

    // =========================================================================
    // STAGE 3: UNIT QUESTION BANK + 20-MARK GRADED EXAM (~10-14s, text-only!)
    // =========================================================================
    if (action === "exam") {
      const unitTitle = String(body?.unitTitle || "الوحدة التعليمية");
      const lessonsDigest = String(body?.lessonsDigest || "").slice(0, 22000);

      const examPrompt = `أنت واضع امتحانات محترف لمادة (${subject} - ${grade}) في (${seriesName} — ${teacherName}).
المطلوب بناء القسم الختامي لوحدة (${unitTitle}) اعتماداً على ملخص الدروس المؤلفة التالية:
${lessonsDigest}

المطلوب بدقة:
1. **بنك أسئلة شامل ومستويات عليا على الوحدة** (unitBank: 8 أسئلة قوية وتكات امتحانات متنوعة مع الإجابة النموذجية).
2. **نموذج امتحان كامل على الوحدة بالدرجات** (unitExam: 4 أسئلة رئيسية، كل سؤال 5 درجات، الإجمالي 20 درجة، الزمن 45 دقيقة، مع نموذج الإجابة لكل نقطة).

أعد JSON فقط بهذا الهيكل:
{
  "unitBank": [
    { "kind": "تكة امتحان", "q": "...", "answer": "..." }
  ],
  "unitExam": {
    "title": "امتحان شامل على ${unitTitle}",
    "duration": "45 دقيقة",
    "totalMarks": 20,
    "questions": [
      {
        "header": "السؤال الأول: اختر الإجابة الصحيحة مما بين القوسين",
        "marks": 5,
        "items": [{ "q": "...", "answer": "..." }]
      }
    ]
  }
}`;

      const { parsed, model } = await callGeminiJSON(
        apiKey,
        [{ text: examPrompt }],
        { temperature: 0.35, maxOutputTokens: 8192 }
      );

      return NextResponse.json({
        unitBank: Array.isArray(parsed.unitBank) ? parsed.unitBank : [],
        unitExam: parsed.unitExam || null,
        model,
      });
    }

    return NextResponse.json({ error: "نوع طلب غير مدعوم." }, { status: 400 });
  } catch (err: unknown) {
    const customErr = err as Error & { statusCode?: number; retryable?: boolean };
    return NextResponse.json(
      {
        error:
          customErr instanceof Error
            ? customErr.message
            : "حدث خطأ غير متوقع أثناء بناء الكتاب الشخصي.",
        retryable: Boolean(customErr?.retryable),
      },
      { status: customErr?.statusCode || 500 }
    );
  }
}
