import { NextResponse } from "next/server";

const CANDIDATE_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
];

export const maxDuration = 60;

const VALID_LAYOUTS = new Set([
  "cover",
  "bullets",
  "compare",
  "timeline",
  "rule",
  "stats",
  "chart",
  "table",
  "mindmap",
  "bilingual",
  "quiz",
  "endscreen",
]);

function normalizeSlide(
  raw: Record<string, unknown>,
  idx: number,
  allowCover = true
) {
  const layoutStr = String(raw?.layout || (idx === 0 && allowCover ? "cover" : "bullets"));
  let layout = VALID_LAYOUTS.has(layoutStr)
    ? layoutStr
    : idx === 0 && allowCover
    ? "cover"
    : "bullets";
  if (!allowCover && layout === "cover") {
    layout = "bullets";
  }
  const content: Record<string, unknown> =
    raw?.content && typeof raw.content === "object"
      ? { ...(raw.content as Record<string, unknown>) }
      : {};
  const titleStr = String(raw?.title || (idx === 0 ? "غلاف العرض" : `شريحة ${idx + 1}`));
  const subtitleStr = String(raw?.subtitle || "");
  const notesStr = String(raw?.speaker_notes || "");

  // Prevent empty rule or compare boxes!
  if (layout === "rule") {
    const rText = String(content.rule || content.formula || content.ruleMain || subtitleStr || titleStr).trim();
    content.rule = rText;
    content.formula = rText;
    if (!content.example && content.ruleNote) {
      content.example = String(content.ruleNote);
    }
  } else if (layout === "compare") {
    const rItems = Array.isArray(content.rightItems)
      ? content.rightItems
      : Array.isArray(content.right)
      ? content.right
      : [];
    const lItems = Array.isArray(content.leftItems)
      ? content.leftItems
      : Array.isArray(content.left)
      ? content.left
      : [];
    if (rItems.length === 0 && lItems.length === 0) {
      layout = "bullets";
      const fallbackPts = notesStr
        .split(/[.،!\n]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 8)
        .slice(0, 4);
      content.bullets = fallbackPts.length > 0 ? fallbackPts : [subtitleStr || titleStr];
    } else {
      content.rightItems = rItems;
      content.leftItems = lItems;
    }
  } else if (layout === "bullets") {
    const bItems = Array.isArray(content.bullets)
      ? content.bullets
      : Array.isArray(content.items)
      ? content.items
      : Array.isArray(content.points)
      ? content.points
      : [];
    if (bItems.length === 0) {
      const fallbackPts = notesStr
        .split(/[.،!\n]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 8)
        .slice(0, 4);
      content.bullets = fallbackPts.length > 0 ? fallbackPts : [subtitleStr || titleStr];
    } else {
      content.bullets = bItems;
    }
  }

  return {
    layout,
    duration: Math.min(18, Math.max(4, Number(raw?.duration) || (idx === 0 ? 5 : 7))),
    title: titleStr,
    subtitle: subtitleStr,
    icon: String(raw?.icon || (idx === 0 ? "sparkles" : "bulb")),
    speaker_notes: notesStr,
    content,
  };
}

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
    // Fallback to outermost JSON object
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
  temperature = 0.4,
  maxOutputTokens = 14336
): Promise<{ parsed: Record<string, unknown>; model: string }> {
  const startTime = Date.now();
  let lastErr = "تعذر الاتصال بمحرك البوربوينت حالياً.";
  let sawHighDemand = false;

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
        lastErr = "استجابة غير مكتملة من المحرك — جاري المحاولة بمحرك آخر.";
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
      ? "محركات الذكاء الاصطناعي عليها ضغط لحظي الآن — جاري إعادة المحاولة تلقائياً."
      : lastErr
  ) as Error & { statusCode?: number; retryable?: boolean };
  err.statusCode = sawHighDemand ? 503 : 500;
  err.retryable = sawHighDemand;
  throw err;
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

    // ─── Mode 0A: Binary Chunk Upload (2MB chunks -> Gemini Files API, bypasses 4.5MB Vercel limit, supports up to 500MB) ───
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/octet-stream")) {
      const uploadUrl = req.headers.get("x-upload-url") || "";
      const offset = req.headers.get("x-upload-offset") || "0";
      const isFinal = req.headers.get("x-is-final") === "1";

      if (!uploadUrl.startsWith("https://generativelanguage.googleapis.com/")) {
        return NextResponse.json(
          { error: "رابط الرفع غير صالح." },
          { status: 400 }
        );
      }

      const buf = await req.arrayBuffer();
      const upRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Length": String(buf.byteLength),
          "X-Goog-Upload-Offset": offset,
          "X-Goog-Upload-Command": isFinal ? "upload, finalize" : "upload",
        },
        body: buf,
      });

      if (!upRes.ok) {
        const errTxt = await upRes.text().catch(() => "");
        return NextResponse.json(
          { error: `فشل رفع جزء من الملف (${upRes.status}): ${errTxt.slice(0, 180)}` },
          { status: 500 }
        );
      }

      if (isFinal) {
        const finJson = await upRes.json().catch(() => ({}));
        const fileObj = finJson?.file || finJson;
        if (!fileObj?.uri) {
          return NextResponse.json(
            { error: "اكتمل الرفع لكن لم يتم استلام رابط الملف من Gemini." },
            { status: 500 }
          );
        }
        return NextResponse.json({
          ok: true,
          fileUri: String(fileObj.uri),
          geminiFileName: String(fileObj.name || ""),
          state: String(fileObj.state || "ACTIVE"),
        });
      }

      return NextResponse.json({ ok: true });
    }

    const body = await req.json();
    const action = String(body?.action || "generate");

    // ─── Mode 0B: Start Resumable Upload Session on Gemini Files API (up to 500MB) ───
    if (action === "init_upload") {
      const fileName = String(body?.fileName || "document.pdf");
      const fileSize = Number(body?.fileSize || 0);
      if (!fileSize || fileSize > 500 * 1024 * 1024) {
        return NextResponse.json(
          { error: "حجم الملف غير صالح أو يتجاوز 500MB." },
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
        const errTxt = await startRes.text().catch(() => "");
        return NextResponse.json(
          { error: `تعذر بدء جلسة رفع الملف (${startRes.status}): ${errTxt.slice(0, 180)}` },
          { status: 500 }
        );
      }

      const uploadUrl = startRes.headers.get("x-goog-upload-url") || "";
      if (!uploadUrl) {
        return NextResponse.json(
          { error: "لم يُرجع خادم Gemini رابط رفع صالح." },
          { status: 500 }
        );
      }

      const chunkGranularity = Number(
        startRes.headers.get("x-goog-upload-chunk-granularity") || 8388608
      );
      return NextResponse.json({ uploadUrl, chunkGranularity });
    }

    // ─── Mode 2: Per-Slide AI Magic Rewrite / Transform ───
    if (action === "rewrite") {
      const {
        slide,
        instruction = "shorten",
        dialect = "msa",
        subject = "عام",
      } = body as {
        slide?: Record<string, unknown>;
        instruction?: "shorten" | "expand" | "compare" | "mindmap" | "table" | "quiz";
        dialect?: "egyptian" | "msa";
        subject?: string;
      };

      if (!slide) {
        return NextResponse.json(
          { error: "لم يتم إرسال بيانات الشريحة." },
          { status: 400 }
        );
      }

      const instructionMap: Record<string, string> = {
        shorten:
          "اختصر هذه الشريحة واجعل عنوانها ونقاطها مركزة جداً ومناسبة للعرض البصري السريع، مع الحفاظ على كل الحقائق الأساسية.",
        expand:
          "وسّع محتوى هذه الشريحة بأمثلة تطبيقية واضحة وملاحظات شرح غنية ومفيدة للمذاكرة.",
        compare:
          "حوّل محتوى هذه الشريحة إلى قالب \"compare\" (مقارنة عمودين واضحين: leftTitle/leftItems و rightTitle/rightItems).",
        mindmap:
          "حوّل محتوى هذه الشريحة إلى قالب \"mindmap\" (خريطة ذهنية: centerTopic و branches من 4 فروع قصيرة وواضحة).",
        table:
          "حوّل محتوى هذه الشريحة إلى قالب \"table\" (جدول مقارنات أنيق: tableRows حيث الصف الأول هو العناوين و3 صفوف بيانات على الأقل).",
        quiz:
          "حوّل محتوى هذه الشريحة إلى قالب \"quiz\" (سؤال اختيار من متعدد ذكي وواقعي: quizQ و quizOpts من 3 أو 4 خيارات و quizCorrect).",
      };

      const toneNote =
        dialect === "egyptian"
          ? "ملاحظات الشرح (speaker_notes) تكون باللهجة المصرية التعليمية المشوقة."
          : "جميع النصوص وملاحظات الشرح باللغة العربية الفصحى الأكاديمية الأنيقة.";

      const rewritePrompt = `أنت مصمم عروض باوربوينت عالمي.
المادة: "${subject}".
المهمة: ${instructionMap[instruction] || instructionMap.shorten}
${toneNote}

الشريحة الحالية (JSON):
${JSON.stringify(slide, null, 2)}

أرجع JSON صالح فقط لكائن الشريحة المحدّث بهذا الشكل (بدون markdown):
{
  "layout": "...",
  "duration": 7,
  "title": "...",
  "subtitle": "...",
  "icon": "bulb",
  "speaker_notes": "...",
  "content": {}
}`;

      const { parsed, model } = await callGeminiJSON(
        apiKey,
        [{ text: rewritePrompt }],
        0.4
      );
      return NextResponse.json({
        slide: normalizeSlide(parsed, 1),
        model,
      });
    }

    // ─── Mode 1: Full Multimodal PDF -> PowerPoint Generation ───
    const {
      pdfBase64 = "",
      extractedText = "",
      pageImages = [],
      fileName = "document.pdf",
      slideCount = 0,
      dialect = "msa",
      subject = "عام",
      grade = "",
      focusNotes = "",
      pageRange = "",
      deckMode = "lesson",
      density = "balanced",
      batchIndex = 0,
      totalBatches = 1,
      batchPageCount = 0,
    } = body as {
      pdfBase64?: string;
      extractedText?: string;
      pageImages?: string[];
      fileName?: string;
      slideCount?: number;
      dialect?: "egyptian" | "msa";
      subject?: string;
      grade?: string;
      focusNotes?: string;
      pageRange?: string;
      deckMode?: "lesson" | "revision" | "exec" | "quiz";
      density?: "visual" | "balanced" | "detailed";
      batchIndex?: number;
      totalBatches?: number;
      batchPageCount?: number;
    };

    const validPageImages = Array.isArray(pageImages)
      ? pageImages.filter((x) => typeof x === "string" && x.length > 50).slice(0, 30)
      : [];
    const hasExtractedContent =
      (typeof extractedText === "string" && extractedText.trim().length > 30) ||
      validPageImages.length > 0;

    if (!hasExtractedContent && (!pdfBase64 || pdfBase64.length < 100)) {
      return NextResponse.json(
        { error: "ارفع ملف PDF صالح أولاً." },
        { status: 400 }
      );
    }

    const rawCount = Number(slideCount);
    const isAutoCount = !rawCount || rawCount <= 0;
    const safeBatchIdx = Math.max(0, Number(batchIndex) || 0);
    const safeTotalBatches = Math.max(1, Number(totalBatches) || 1);
    const safeBatchPages = Math.max(0, Number(batchPageCount) || 0);
    const targetCount = isAutoCount ? 0 : Math.min(50, Math.max(4, rawCount));
    const minBatchSlides =
      safeBatchPages > 0
        ? Math.max(8, Math.min(14, Math.round(safeBatchPages * 1.35)))
        : 12;
    const maxBatchSlides =
      safeBatchPages > 0
        ? Math.max(12, Math.min(20, Math.round(safeBatchPages * 2.2)))
        : 28;
    const slideCountInstruction = isAutoCount
      ? `ممنوع تماماً الاختصار الكسول في 10 شرائح! أنتج ما بين ${minBatchSlides} إلى ${maxBatchSlides} شريحة غنية ومفصلة تغطي كل درس وعنوان فرعي وتعريف وتاريخ ومقارنة ومعلومة في هذه الصفحات بدون حذف أو دمج مخل`
      : `مكوّن من **${targetCount} شرائح بالضبط**`;

    let batchRule = `1. الشريحة الأولى دائماً "cover" واختم بـ "quiz" ثم "endscreen".`;
    if (safeTotalBatches > 1) {
      if (safeBatchIdx === 0) {
        batchRule = `1. هذه هي الدفعة 1 من ${safeTotalBatches} من الكتاب: اجعل الشريحة الأولى "cover"، ولا تضع "endscreen" في النهاية لأن هناك دفعات تالية.`;
      } else if (safeBatchIdx === safeTotalBatches - 1) {
        batchRule = `1. هذه هي الدفعة الأخيرة (${safeBatchIdx + 1} من ${safeTotalBatches}) من الكتاب: لا تضع "cover" في البداية وابدأ مباشرة بمحتوى الصفحات، واختم بـ "quiz" ثم "endscreen".`;
      } else {
        batchRule = `1. هذه الدفعة رقم ${safeBatchIdx + 1} من ${safeTotalBatches} من الكتاب: لا تضع "cover" في البداية ولا "endscreen" في النهاية؛ ابدأ مباشرة بشرح محتوى هذه الصفحات بتنوع في القوالب.`;
      }
    }

    const toneInstruction =
      dialect === "egyptian"
        ? "اكتب ملاحظات الشرح (speaker_notes) بلهجة مصرية تعليمية مشوّقة وبسيطة زي أشهر مدرسي اليوتيوب، بينما العناوين والنقاط تكون عربية واضحة ومختصرة."
        : "اكتب جميع الشرائح وملاحظات الشرح بلغة عربية فصحى أكاديمية أنيقة ومباشرة ومختصرة.";

    const modeMap: Record<string, string> = {
      lesson:
        "حصة شرح متكاملة: غلاف جذاب، ثم تمهيد ومفاهيم، ثم مقارنات/خرائط ذهنية/خط زمني، ثم قاعدة ذهبية أو إحصائيات، وتُختتم بسؤال تفاعلي ثم شريحة ختامية.",
      revision:
        "مراجعة ليلة الامتحان المركزة: ركّز على أهم النقاط الساخنة، المقارنات، الجداول، التواريخ/القوانين، وأكثر الأسئلة المتوقعة في الامتحان.",
      exec:
        "عرض تنفيذي احترافي: أسلوب مختصر حاسم بأرقام وإحصائيات بارزة ورسوم بيانية وجداول قرارات واضحة.",
      quiz:
        "عرض تدريبات وتقييم: بعد الغلاف وملخص سريع، اجعل معظم الشرائح أسئلة تفاعلية (quiz) متدرجة الصعوبة مع تفسير الإجابة في speaker_notes.",
    };

    const densityMap: Record<string, string> = {
      visual:
        "كثافة بصرية خفيفة جداً: عناوين قصيرة حاسمة ونقاط لا تتعدى 6-9 كلمات للنقطة الواحدة.",
      balanced:
        "كثافة متوازنة: عنوان واضح + 3 إلى 4 نقاط مركزة (10-14 كلمة للنقطة).",
      detailed:
        "كثافة تفصيلية للمذاكرة: احتفظ بالتعريفات والأمثلة والتواريخ الدقيقة داخل الشريحة مع تنظيمها بوضوح داخل القالب.",
    };

    const prompt = `أنت مصمم عروض باوربوينت عالمي وخبير مناهج عربية (بمستوى Gamma و Beautiful.ai).
اقرأ ملف الـ PDF المرفق ("${fileName}") وحوّله إلى عرض باوربوينت احترافي استثنائي ومبهر بصرياً (${slideCountInstruction}).
${pageRange?.trim() ? `**هام جداً — النطاق المطلوب فقط:** ركّز على الصفحات/القسم: "${pageRange.trim()}".` : ""}
${subject ? `المادة / المجال: "${subject}".` : ""}
${grade ? `المستوى / الصف: "${grade}".` : ""}
هدف العرض: ${modeMap[deckMode] || modeMap.lesson}
${densityMap[density] || densityMap.balanced}
${focusNotes?.trim() ? `تعليمات خاصة من المستخدم: "${focusNotes.trim()}".` : ""}
${toneInstruction}

قواعد المحتوى والتدريس الإلزامية (صفر حشو — شرح حقيقي للدرس/الوحدة):
${batchRule}
2. **ممنوع نهائياً** شرائح الحشو البيروقراطية مثل: "نواتج التعلم"، "الأهداف الأساسية للوحدة"، "خريطة محتوى الوحدة"، أو "مقدمة عامة". ابدأ مباشرة بعد الغلاف بشرح **المحتوى العلمي والمنهجي الحقيقي** داخل صفحات الـ PDF:
   - التعريفات والمفاهيم الأساسية كما وردت في الدرس.
   - أسئلة **"بم تفسر؟"** و**"ما النتائج المترتبة على؟"** مع إجاباتها الدقيقة من الكتاب.
   - المقارنات الحقيقية (مقارنة عمودين أو جدول) بين الأقاليم/الدول/المفاهيم/الأحداث الموجودة في الصفحات.
   - التواريخ والأحداث المتسلسلة، والقواعد/القوانين مع أمثلة تطبيقية حقيقية.
   - أسئلة امتحانات اختيار من متعدد (quiz) تقيس فهم الطالب الفعلي للدرس.
3. **ممنوع استخدام قالب "bilingual" أو إدخال أي كلمات إنجليزية** في المواد العربية (مثل الدراسات، العربي، التاريخ، الجغرافيا، العلوم بالعربي، الدين) — استخدم "bilingual" فقط إذا كانت المادة نفسها لغة أجنبية (إنجليزي / فرنسي / ألماني).
4. **قالب "stats" للأرقام الحقيقية فقط**: ممنوع وضع نطاق سنوات (مثل 1950-2025) أو عبارات وصفية (مثل "تزايد مستمر") داخل stats؛ استخدمه فقط إذا كان في الدرس أرقام/نسب حقيقية قابلة للمقارنة.
5. ممنوع وضع شريحتين متتاليتين من نفس القالب "bullets". نوّع بذكاء بين القوالب التالية حسب طبيعة المعلومة:
   - "cover": غلاف فخم بعنوان الدرس/الوحدة الحقيقي (content: {})
   - "bullets": نقاط شرح مركزة أو "بم تفسر / ما النتائج" (content: { "bullets": ["...", "..."] })
   - "compare": مقارنة عمودين حقيقية من الدرس (content: { "leftTitle": "...", "leftItems": ["..."], "rightTitle": "...", "rightItems": ["..."] })
   - "timeline": خط زمني أو خطوات/مراحل مرتبة (content: { "steps": [{ "year": "...", "text": "..." }] })
   - "rule": تعريف جوهري أو قاعدة ذهبية أو قانون علمي مع مثال (content: { "rule": "...", "example": "..." })
   - "stats": أرقام ونسب حقيقية من الدرس فقط (content: { "stats": [{ "value": "...", "label": "..." }] })
   - "chart": رسم بياني من الأرقام الموجودة بالملف (content: { "chartType": "bar", "chartData": [{ "label": "...", "value": 80 }] })
   - "table": جدول مقارنات شامل وأنيق (content: { "tableRows": [["وجه المقارنة","أ","ب"],["...","...","..."]] })
   - "mindmap": خريطة ذهنية لأقسام/أنواع/أسباب الدرس (content: { "centerTopic": "...", "branches": ["...","...","...","..."] })
   - "quiz": سؤال امتحان اختيار من متعدد من الدرس (content: { "quizQ": "...", "quizOpts": ["...","...","..."], "quizCorrect": 0 })
   - "endscreen": شريحة ختامية أنيقة (content: { "nextLabel": "...", "playlistLabel": "..." })
6. اختر أيقونة مناسبة لكل شريحة في حقل "icon" من القائمة: globe, compass, book, bulb, target, trophy, star, bolt, chart, map, scale, clock, flame, shield, sparkles.
7. أضف ملاحظات شرح (speaker_notes) قوية ومفيدة لكل شريحة لتظهر في وضع المذيع وتُستخدم كسكريبت صوتي.
8. استخرج فقط الحقائق والأرقام والمعلومات الموجودة فعلياً في ملف الـ PDF بدون تأليف.
6. **إلزامي لكل شريحة**: أضف داخل "content" حقل "imagePrompt" باللغة الإنجليزية (جملة قصيرة مركزة من 10 إلى 18 كلمة تصف **رسمة توضيحية علمية أو تعليمية تشرح فكرة الشريحة نفسها** — مثل خريطة جغرافية موضحة، قطاع عرضي علمي، مشهد تاريخي دقيق، أو مخطط بصري للفكرة — بأسلوب Editorial Infographic نظيف وواضح وبدون أي حروف أو نصوص مكتوبة داخل الصورة).

أرجع JSON صالح فقط (بدون أي markdown أو نص خارج الـ JSON) بهذا الشكل:
{
  "deckTitle": "عنوان احترافي للعرض مستخرج من الـ PDF",
  "summary": "ملخص ذكي من جملتين لمحتوى الملف",
  "slides": [
    {
      "layout": "cover",
      "duration": 5,
      "title": "...",
      "subtitle": "...",
      "icon": "sparkles",
      "speaker_notes": "...",
      "content": {}
    }
  ]
}`;

    const parts: Array<Record<string, unknown>> = [];
    if (hasExtractedContent) {
      const textBlock =
        typeof extractedText === "string" && extractedText.trim()
          ? `\n\nالنص المستخرج من صفحات الملف:\n${extractedText.trim().slice(0, 65000)}`
          : "";
      parts.push({ text: prompt + textBlock });
      for (const img of validPageImages) {
        const cleanImg = img.includes(",") ? img.split(",")[1] : img;
        parts.push({
          inline_data: {
            mime_type: "image/jpeg",
            data: cleanImg,
          },
        });
      }
    } else {
      const cleanBase64 = pdfBase64.includes(",")
        ? pdfBase64.split(",")[1]
        : pdfBase64;
      parts.push({ text: prompt });
      parts.push({
        inline_data: {
          mime_type: "application/pdf",
          data: cleanBase64,
        },
      });
    }

    const { parsed, model } = await callGeminiJSON(apiKey, parts, 0.45);

    const rawSlides = Array.isArray(parsed?.slides) ? parsed.slides : [];
    if (rawSlides.length === 0) {
      return NextResponse.json(
        { error: "لم يتم استخراج شرائح من ملف الـ PDF. جرّب تحديد عدد شرائح أقل." },
        { status: 500 }
      );
    }

    const isForeignLangSubject = /إنجليزي|انجليزي|english|فرنسي|french|ألماني|الماني|german/i.test(
      `${subject || ""} ${fileName || ""}`
    );
    const allowCover = safeBatchIdx === 0;
    const slides = rawSlides.map((s: unknown, idx: number) => {
      const norm = normalizeSlide((s || {}) as Record<string, unknown>, idx, allowCover);
      if (norm.layout === "bilingual" && !isForeignLangSubject) {
        const c = (norm.content || {}) as Record<string, unknown>;
        norm.layout = "bullets";
        norm.content = {
          ...c,
          bullets: [
            String(c.arText || norm.title),
            String(c.arNote || norm.subtitle || ""),
          ].filter(Boolean),
        };
      }
      return norm;
    });

    return NextResponse.json({
      deckTitle: String(parsed.deckTitle || fileName.replace(/\.pdf$/i, "")),
      summary: String(parsed.summary || ""),
      slides,
      model,
    });
  } catch (err: unknown) {
    const customErr = err as Error & { statusCode?: number; retryable?: boolean };
    return NextResponse.json(
      {
        error:
          customErr instanceof Error
            ? customErr.message
            : "حدث خطأ غير متوقع أثناء تحويل ملف PDF.",
        retryable: Boolean(customErr?.retryable),
      },
      { status: customErr?.statusCode || 500 }
    );
  }
}
