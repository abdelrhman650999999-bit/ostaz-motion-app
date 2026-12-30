import { NextResponse } from "next/server";

export const maxDuration = 60;

// Official Gemini Nano Banana native image models (Dec 2026)
const GEMINI_IMAGE_MODELS = [
  "gemini-nano-banana-3",
  "gemini-3.1-flash-lite-image",
  "gemini-3.1-flash-image",
  "gemini-nano-banana-2.1",
  "gemini-2.5-flash-image",
];

function buildCompactPixarPrompt(
  imagePrompt: string,
  title: string,
  subject: string
): string {
  const raw = (imagePrompt || "").trim() || `${title} ${subject || "outdoor landscape"}`;
  // Strip words that trick FLUX into drawing open books or gibberish pages
  const cleaned = raw
    .replace(/\b(book|books|textbook|storybook|page|pages|library|bookshelf|paper|scroll|document|newspaper|words|letters|text)\b/gi, "scene")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 145);
  return (
    `Disney Pixar 3D animated film outdoor landscape, ${cleaned}, ` +
    `cute expressive 3D clay characters in action on lower left grassy foreground, ` +
    `bright sunny blue sky with soft white clouds in upper half, ` +
    `vibrant cheerful daylight colors, ultra sharp 3D render, ` +
    `strictly NO books, NO pages, NO paper, NO text, NO letters, NO watermark`
  );
}

/**
 * Tier 1: Cloudflare Workers AI (@cf/black-forest-labs/flux-1-schnell)
 * 100% Free Tier: 10,000 neurons/day (~55-58 HD 3D Pixar images/day, no credit card, zero watermark!)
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
          engine: "cloudflare-flux-1-schnell",
        };
      }
      return {
        dataUrl: "",
        engine: "",
        lastErr: "Cloudflare returned empty image payload.",
      };
    }

    // Binary JPEG/PNG fallback if Cloudflare returns raw image bytes
    if (ct.startsWith("image/")) {
      const arr = await res.arrayBuffer();
      if (arr.byteLength > 5000) {
        const b64 = Buffer.from(arr).toString("base64");
        return {
          dataUrl: `data:${ct.split(";")[0]};base64,${b64}`,
          engine: "cloudflare-flux-1-schnell",
        };
      }
    }

    return { dataUrl: "", engine: "", lastErr: "Unexpected Cloudflare response." };
  } catch (e: unknown) {
    return {
      dataUrl: "",
      engine: "",
      lastErr: e instanceof Error ? e.message : String(e),
    };
  }
}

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

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const imagePrompt = String(body?.imagePrompt || "").trim();
    const title = String(body?.title || "").trim();
    const subject = String(body?.subject || "").trim();

    if (!imagePrompt && !title) {
      return NextResponse.json(
        { error: "يرجى إرسال وصف أو عنوان الشريحة لتوليد المشهد." },
        { status: 400 }
      );
    }

    const fullPrompt = buildCompactPixarPrompt(imagePrompt, title, subject);
    const cfAccountId = process.env.CLOUDFLARE_ACCOUNT_ID || "";
    const cfApiToken = process.env.CLOUDFLARE_API_TOKEN || "";
    const apiKey = process.env.GEMINI_API_KEY || "";

    // Tier 1: Cloudflare Workers AI FLUX.1-schnell (Free 10,000 neurons/day = ~55 HD 3D scenes/day!)
    let cfError = "";
    if (cfAccountId && cfApiToken) {
      const cf = await tryCloudflareFlux(cfAccountId, cfApiToken, fullPrompt);
      if (cf.dataUrl) {
        return NextResponse.json({
          dataUrl: cf.dataUrl,
          engine: cf.engine,
        });
      }
      cfError = cf.lastErr || "";
    }

    // Tier 2: Gemini Nano Banana native 16:9 HD image generation (when billing enabled)
    let geminiError = "";
    if (apiKey) {
      const gem = await tryGeminiImageGen(apiKey, fullPrompt);
      if (gem.dataUrl) {
        return NextResponse.json({
          dataUrl: gem.dataUrl,
          engine: gem.engine,
        });
      }
      geminiError = gem.lastErr || "";
    }

    const hasCfKeys = Boolean(cfAccountId && cfApiToken);
    return NextResponse.json(
      {
        code: "NO_IMAGE_QUOTA",
        error: hasCfKeys
          ? "انتهت حصة Cloudflare المجانية اليومية (حوالي 55-60 صورة 3D) — تتجدد تلقائياً الساعة 2:00 صباحاً بتوقيت مصر. عرضك جاهز الآن بتصاميم الإنفوجرافيك الفاخرة!"
          : "لتفعيل رسوم 3D Pixar مجاناً (60 صورة يومياً بدون فيزا)، أضف CLOUDFLARE_ACCOUNT_ID و CLOUDFLARE_API_TOKEN في إعدادات Vercel مرة واحدة فقط.",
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
            : "حدث خطأ أثناء توليد المشهد ثلاثي الأبعاد.",
      },
      { status: 500 }
    );
  }
}
