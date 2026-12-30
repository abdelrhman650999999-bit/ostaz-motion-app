import { NextResponse } from "next/server";

export const maxDuration = 60;

// All 5 official Gemini Nano Banana native image models (Dec 2026)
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
  const core = (imagePrompt || "").trim() || `${title} ${subject || "lesson"}`;
  const clipped = core.slice(0, 140);
  return (
    `Disney Pixar 3D animated movie still, sharp crisp focus, ${clipped}, ` +
    `expressive cute 3D characters and diorama in lower left foreground, ` +
    `bright sunny sky with clean open upper right space, vibrant saturated colors, ` +
    `4k octane render, zero text, no letters, no watermark`
  );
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

async function tryHuggingFaceFlux(
  hfToken: string,
  prompt: string
): Promise<{ dataUrl: string; engine: string } | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35000);
    const res = await fetch(
      "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${hfToken}`,
          "Content-Type": "application/json",
          Accept: "image/jpeg",
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: { width: 1024, height: 576 },
        }),
      }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") || "image/jpeg";
    if (!ct.startsWith("image/")) return null;
    const arr = await res.arrayBuffer();
    if (arr.byteLength < 8000) return null;
    const b64 = Buffer.from(arr).toString("base64");
    return {
      dataUrl: `data:${ct.split(";")[0]};base64,${b64}`,
      engine: "hf-flux-schnell",
    };
  } catch {
    return null;
  }
}

async function tryPollinationsWithKey(
  pollKey: string,
  prompt: string
): Promise<{ dataUrl: string; engine: string } | null> {
  try {
    const seed = Math.floor(Math.random() * 999999);
    const enc = encodeURIComponent(prompt);
    const url = `https://gen.pollinations.ai/image/${enc}?width=1280&height=720&model=flux&nologo=true&seed=${seed}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 28000);
    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${pollKey}`,
        Accept: "image/*",
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") || "image/jpeg";
    if (!ct.startsWith("image/")) return null;
    const arr = await res.arrayBuffer();
    if (arr.byteLength < 10000) return null;
    const b64 = Buffer.from(arr).toString("base64");
    return {
      dataUrl: `data:${ct.split(";")[0]};base64,${b64}`,
      engine: "pollinations-pro",
    };
  } catch {
    return null;
  }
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
    const apiKey = process.env.GEMINI_API_KEY || "";
    const hfToken = process.env.HF_TOKEN || "";
    const pollKey = process.env.POLLINATIONS_API_KEY || "";

    // Tier 1: Gemini Nano Banana native 16:9 HD image generation (all 5 models)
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

    // Tier 2: Hugging Face Free Inference API (FLUX.1-schnell) — ZERO watermarks, ZERO bee banner!
    if (hfToken) {
      const hf = await tryHuggingFaceFlux(hfToken, fullPrompt);
      if (hf) {
        return NextResponse.json(hf);
      }
    }

    // Tier 3: Authenticated Pollinations API key ONLY (NEVER anonymous bee-banner endpoint!)
    if (pollKey) {
      const poll = await tryPollinationsWithKey(pollKey, fullPrompt);
      if (poll) {
        return NextResponse.json(poll);
      }
    }

    return NextResponse.json(
      {
        code: "NO_IMAGE_QUOTA",
        error:
          "مفتاح Gemini الحالي مجاني للنصوص فقط ولا يشمل توليد صور 3D. أضف مفتاح HF_TOKEN المجاني (من Hugging Face) في إعدادات Vercel لتفعيل رسوم 3D Pixar لكل الشرائح بدون علامة مائية.",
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
