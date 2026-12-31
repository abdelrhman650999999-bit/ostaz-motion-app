import { NextResponse } from "next/server";

export const maxDuration = 60;

// Official Gemini text models (Dec 2026) for Visual Director + Unlimited Custom SVG Explanatory Diagrams
const GEMINI_TEXT_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
];

// Official Gemini Nano Banana native image models (Dec 2026)
const GEMINI_IMAGE_MODELS = [
  "gemini-nano-banana-3",
  "gemini-3.1-flash-lite-image",
  "gemini-3.1-flash-image",
  "gemini-nano-banana-2.1",
  "gemini-2.5-flash-image",
];

interface SlideVisualInput {
  title: string;
  subtitle: string;
  subject: string;
  layout: string;
  bullets: string[];
  speakerNotes: string;
  imagePrompt: string;
}

/**
 * Step 0: Gemini Visual Director
 * Reads the exact Arabic/English lesson explanation (title + bullets + speaker notes)
 * and writes a laser-specific English visual prompt that ACTUALLY ILLUSTRATES
 * the concept being explained (NOT a generic background or random cartoon).
 */
async function directExplanatoryVisualPrompt(
  apiKey: string,
  input: SlideVisualInput
): Promise<string> {
  const bulletsText = input.bullets.slice(0, 4).join(" | ");
  const fallbackRaw =
    input.imagePrompt ||
    `${input.title} ${input.subtitle} ${input.subject}`.trim();

  if (!apiKey) {
    return buildExplanatoryFallbackPrompt(fallbackRaw, input.subject);
  }

  const directorInstruction = `You are an elite Educational Art Director (like Kurzgesagt, DK Eyewitness Visual Encyclopedias, and Apple Keynote 3D).
Your job: Read the Arabic/English lesson slide below and write ONE concrete, vivid English image generation prompt (45-65 words) for an EXPLANATORY ILLUSTRATION that visually teaches and explains THIS EXACT CONCEPT to students.

SLIDE DATA:
- Subject: ${input.subject || "General Education"}
- Title: ${input.title}
- Subtitle: ${input.subtitle}
- Key Explanation Points: ${bulletsText || "None"}
- Teacher Explanation: ${(input.speakerNotes || "").slice(0, 260)}

STRICT RULES:
1. Visually depict the SPECIFIC phenomenon, historical event, geographical region, scientific mechanism, economic process, or comparison explained in the slide (e.g., fertile river valley vs arid desert, Suez Canal ships & sovereignty, plant cell cutaway, water cycle arrows/clouds/rain/river, population density contrast, etc.).
2. NEVER draw generic open books, classrooms, chalkboards, or random clay dolls on empty grassy hills.
3. Style: Ultra-clean modern 3D isometric cutaway / editorial educational illustration, rich studio lighting, vivid visual clarity, deep slate-blue or warm clean studio backdrop, high visual storytelling.
4. End with: "strictly NO text, NO words, NO letters, NO numbers, NO labels, NO watermarks."
5. Output ONLY the English prompt sentence, nothing else.`;

  for (const model of GEMINI_TEXT_MODELS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: directorInstruction }] }],
            generationConfig: {
              temperature: 0.55,
              maxOutputTokens: 160,
            },
          }),
        }
      );
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || "")
          .join(" ")
          .replace(/[\r\n]+/g, " ")
          .replace(/^["']|["']$/g, "")
          .trim() || "";
      if (text.length >= 30) {
        return text.slice(0, 420);
      }
    } catch {
      continue;
    }
  }

  return buildExplanatoryFallbackPrompt(fallbackRaw, input.subject);
}

function buildExplanatoryFallbackPrompt(raw: string, subject: string): string {
  const cleaned = raw
    .replace(
      /\b(book|books|textbook|storybook|page|pages|library|bookshelf|paper|scroll|document|newspaper|words|letters|text)\b/gi,
      "visual diagram"
    )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
  return (
    `Ultra-clean modern 3D isometric educational cutaway illustration explaining: ${cleaned} (${subject || "education"}), ` +
    `clear visual storytelling of the exact concept, DK Eyewitness and Apple Keynote 3D editorial style, ` +
    `crisp volumetric studio lighting, rich vivid colors, strictly NO text, NO words, NO letters, NO numbers, NO watermarks`
  );
}

/**
 * Tier 1: Cloudflare Workers AI (@cf/black-forest-labs/flux-1-schnell)
 * 100% Free Tier: 10,000 neurons/day (~57-60 custom HD explanatory illustrations/day, zero watermark)
 */
async function tryCloudflareFlux(
  accountId: string,
  apiToken: string,
  prompt: string
): Promise<{ dataUrl: string; engine: string; lastErr?: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId.trim()}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${apiToken.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt,
          steps: 4,
        }),
      }
    );
    clearTimeout(timer);

    if (!res.ok) {
      const errTxt = await res.text().catch(() => "");
      return {
        dataUrl: "",
        engine: "",
        lastErr: `Cloudflare ${res.status}: ${errTxt.slice(0, 160)}`,
      };
    }

    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const json = await res.json();
      const b64 = json?.result?.image || json?.image || "";
      if (typeof b64 === "string" && b64.length > 500) {
        return {
          dataUrl: `data:image/jpeg;base64,${b64}`,
          engine: "cloudflare-flux-explanatory",
        };
      }
      return {
        dataUrl: "",
        engine: "",
        lastErr: "Cloudflare returned empty image payload.",
      };
    }

    if (ct.startsWith("image/")) {
      const arr = await res.arrayBuffer();
      if (arr.byteLength > 5000) {
        const b64 = Buffer.from(arr).toString("base64");
        return {
          dataUrl: `data:${ct.split(";")[0]};base64,${b64}`,
          engine: "cloudflare-flux-explanatory",
        };
      }
    }

    return {
      dataUrl: "",
      engine: "",
      lastErr: "Unexpected Cloudflare response.",
    };
  } catch (e: unknown) {
    return {
      dataUrl: "",
      engine: "",
      lastErr: e instanceof Error ? e.message : String(e),
    };
  }
}

/**
 * Tier 2: Gemini Nano Banana native 16:9 HD image generation
 */
async function tryGeminiImageGen(
  apiKey: string,
  prompt: string
): Promise<{ dataUrl: string; engine: string; lastErr?: string }> {
  let lastErr = "";
  for (const model of GEMINI_IMAGE_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseModalities: ["IMAGE", "TEXT"],
              imageConfig: {
                aspectRatio: "16:9",
              },
            },
          }),
        }
      );

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        lastErr = `${model}: ${errJson?.error?.message || res.status}`;
        continue;
      }
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      for (const p of parts) {
        const inline = p?.inlineData || p?.inline_data;
        if (
          inline?.data &&
          typeof inline.data === "string" &&
          inline.data.length > 200
        ) {
          const mime = inline.mimeType || inline.mime_type || "image/png";
          return {
            dataUrl: `data:${mime};base64,${inline.data}`,
            engine: model,
          };
        }
      }
    } catch (e: unknown) {
      lastErr = e instanceof Error ? e.message : String(e);
      continue;
    }
  }
  return { dataUrl: "", engine: "", lastErr };
}

/**
 * Tier 3: UNLIMITED Gemini Custom Explanatory Vector Illustration (SVG)
 * When Cloudflare's 60/day image quota is exhausted, Gemini draws a bespoke,
 * rich multi-layer SVG explanatory illustration tailored 100% to this slide's exact lesson concept!
 */
async function tryGeminiExplanatorySVG(
  apiKey: string,
  input: SlideVisualInput,
  directedPrompt: string
): Promise<{ dataUrl: string; engine: string; lastErr?: string }> {
  if (!apiKey) return { dataUrl: "", engine: "", lastErr: "No GEMINI_API_KEY" };

  const svgPrompt = `You are a master vector illustrator (Kurzgesagt / Apple Keynote style).
Create a rich, clean, self-contained SVG educational illustration (viewBox="0 0 800 600") that VISUALLY EXPLAINS this exact slide concept:
- Title: ${input.title}
- Subject: ${input.subject || "Education"}
- Points: ${input.bullets.slice(0, 4).join(" | ")}
- Visual Direction: ${directedPrompt}

STRICT SVG RULES:
1. Output ONLY valid raw <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">...</svg> with NO markdown fences and NO extra commentary.
2. Use rich <defs> with linearGradient and radialGradient, deep midnight navy/indigo background (#0B1226 to #172554), glowing gold (#FBBF24), cyan (#38BDF8), emerald (#34D399), coral (#FB7185) vector shapes.
3. Draw a genuine explanatory visual diagram/scene of the specific topic (e.g., layered terrain/river/mountains/cities for geography, historical landmarks/canal/ships for history, cycles/arrows/cells/molecules for science, geometric diagrams for math, visual comparison icons/scales for comparisons).
4. Use ZERO <text> elements (pure visual storytelling so there is never broken Arabic font shaping inside SVG) and NO external images, NO <script>, NO foreignObject.
5. Include at least 20 well-crafted geometric/path layers so the illustration looks like a polished studio infographic artwork.`;

  let lastErr = "";
  for (const model of GEMINI_TEXT_MODELS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 18000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: svgPrompt }] }],
            generationConfig: {
              temperature: 0.45,
              maxOutputTokens: 3200,
            },
          }),
        }
      );
      clearTimeout(timer);
      if (!res.ok) {
        lastErr = `${model}: HTTP ${res.status}`;
        continue;
      }
      const data = await res.json();
      const rawText =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || "")
          .join("\n") || "";

      const match = rawText.match(/<svg[\s\S]*?<\/svg>/i);
      if (!match) {
        lastErr = `${model}: no SVG found`;
        continue;
      }
      // Sanitize: strip any script tags or event handlers
      let svg = match[0]
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/\son[a-z]+\s*=\s*["'][^"']*["']/gi, "");
      if (!svg.includes('xmlns="http://www.w3.org/2000/svg"')) {
        svg = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      const b64 = Buffer.from(svg, "utf-8").toString("base64");
      return {
        dataUrl: `data:image/svg+xml;base64,${b64}`,
        engine: `gemini-svg-explanatory (${model})`,
      };
    } catch (e: unknown) {
      lastErr = e instanceof Error ? e.message : String(e);
      continue;
    }
  }
  return { dataUrl: "", engine: "", lastErr };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const input: SlideVisualInput = {
      imagePrompt: String(body?.imagePrompt || "").trim(),
      title: String(body?.title || "").trim(),
      subtitle: String(body?.subtitle || "").trim(),
      subject: String(body?.subject || "").trim(),
      layout: String(body?.layout || "bullets").trim(),
      bullets: Array.isArray(body?.bullets)
        ? body.bullets.map((b: unknown) => String(b || "").trim()).filter(Boolean)
        : [],
      speakerNotes: String(body?.speakerNotes || "").trim(),
    };

    if (!input.imagePrompt && !input.title) {
      return NextResponse.json(
        { error: "يرجى إرسال عنوان أو شرح الشريحة لتوليد الرسمة التوضيحية." },
        { status: 400 }
      );
    }

    const cfAccountId = process.env.CLOUDFLARE_ACCOUNT_ID || "";
    const cfApiToken = process.env.CLOUDFLARE_API_TOKEN || "";
    const apiKey = process.env.GEMINI_API_KEY || "";

    // Step 0: Gemini Visual Director translates the exact Arabic explanation into a vivid explanatory scene prompt
    const directedPrompt = await directExplanatoryVisualPrompt(apiKey, input);

    // Tier 1: Cloudflare Workers AI FLUX.1-schnell (Free ~60 custom HD explanatory illustrations/day)
    let cfError = "";
    if (cfAccountId && cfApiToken) {
      const cf = await tryCloudflareFlux(cfAccountId, cfApiToken, directedPrompt);
      if (cf.dataUrl) {
        return NextResponse.json({
          dataUrl: cf.dataUrl,
          engine: cf.engine,
          directedPrompt,
        });
      }
      cfError = cf.lastErr || "";
    }

    // Tier 2: Gemini Nano Banana native 16:9 HD image generation (when image billing active)
    let geminiError = "";
    if (apiKey) {
      const gem = await tryGeminiImageGen(apiKey, directedPrompt);
      if (gem.dataUrl) {
        return NextResponse.json({
          dataUrl: gem.dataUrl,
          engine: gem.engine,
          directedPrompt,
        });
      }
      geminiError = gem.lastErr || "";
    }

    // Tier 3: UNLIMITED Gemini Custom Explanatory Vector Illustration (SVG) — never hits daily image quota!
    if (apiKey) {
      const svgRes = await tryGeminiExplanatorySVG(apiKey, input, directedPrompt);
      if (svgRes.dataUrl) {
        return NextResponse.json({
          dataUrl: svgRes.dataUrl,
          engine: svgRes.engine,
          directedPrompt,
        });
      }
    }

    const hasCfKeys = Boolean(cfAccountId && cfApiToken);
    return NextResponse.json(
      {
        code: "NO_IMAGE_QUOTA",
        error: hasCfKeys
          ? "تعذر توليد الرسمة التوضيحية حالياً — حاول مرة أخرى بعد لحظات."
          : "أضف CLOUDFLARE_ACCOUNT_ID و CLOUDFLARE_API_TOKEN في إعدادات Vercel لتفعيل رسومات الشرح عالية الدقة.",
        cfError,
        geminiError,
      },
      { status: 402 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "حدث خطأ أثناء توليد الرسمة التوضيحية للشريحة.",
      },
      { status: 500 }
    );
  }
}
