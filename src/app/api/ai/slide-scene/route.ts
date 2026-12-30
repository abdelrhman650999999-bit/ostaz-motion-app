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

async function tryPollinationsFallback(
  prompt: string
): Promise<{ dataUrl: string; engine: string } | null> {
  const seed = Math.floor(Math.random() * 999999);
  const enc = encodeURIComponent(prompt);
  const candidates: Array<{ url: string; engine: string }> = [
    {
      url: `https://image.pollinations.ai/prompt/${enc}?width=1280&height=720&nologo=true&model=flux&enhance=true&seed=${seed}`,
      engine: "flux-3d",
    },
    {
      url: `https://image.pollinations.ai/prompt/${enc}?width=1280&height=720&nologo=true&model=flux&seed=${seed + 1}`,
      engine: "flux-3d-b",
    },
  ];

  for (const cand of candidates) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 22000);
      const res = await fetch(cand.url, {
        method: "GET",
        signal: controller.signal,
        headers: {
          Accept: "image/*",
          "User-Agent": "OstazMotionPRO/2.0",
        },
      });
      clearTimeout(timer);

      if (!res.ok) continue;
      const ct = res.headers.get("content-type") || "image/jpeg";
      if (!ct.startsWith("image/")) continue;

      const arr = await res.arrayBuffer();
      if (arr.byteLength < 10000) continue;
      const b64 = Buffer.from(arr).toString("base64");
      return {
        dataUrl: `data:${ct.split(";")[0]};base64,${b64}`,
        engine: cand.engine,
      };
    } catch {
      continue;
    }
  }
  return null;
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

    // Tier 1: Gemini Nano Banana native 16:9 HD image generation (all 5 models)
    let geminiError = "";
    if (apiKey) {
      const gem = await tryGeminiImageGen(apiKey, fullPrompt);
      if (gem.dataUrl) {
        return NextResponse.json({
          dataUrl: gem.dataUrl,
          engine: gem.engine,
          compactPrompt: fullPrompt,
        });
      }
      geminiError = gem.lastErr || "";
    }

    // Tier 2: High-res Flux 1280x720 fallback
    const poll = await tryPollinationsFallback(fullPrompt);
    if (poll) {
      return NextResponse.json({
        ...poll,
        compactPrompt: fullPrompt,
      });
    }

    // Return compactPrompt so the browser can fetch directly from user's residential IP!
    return NextResponse.json(
      {
        error: "خادم الصور مشغول لحظياً.",
        compactPrompt: fullPrompt,
        geminiError,
      },
      { status: 502 }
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
