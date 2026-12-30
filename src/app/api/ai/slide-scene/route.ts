import { NextResponse } from "next/server";

export const maxDuration = 60;

const GEMINI_IMAGE_MODELS = [
  "gemini-3.1-flash-lite-image",
  "gemini-3.1-flash-image",
  "gemini-nano-banana-2.1",
];

function buildPixarPrompt(
  imagePrompt: string,
  title: string,
  subject: string
): string {
  const core = (imagePrompt || "").trim() || `${title} (${subject || "educational lesson"})`;
  return (
    `3D Pixar Disney clay storybook diorama educational illustration. ` +
    `Scene: ${core}. ` +
    `Rich vibrant saturated colors, cute expressive 3D stylized characters and detailed miniature props in a lush scenic environment, ` +
    `warm golden cinematic lighting, soft studio depth of field, ` +
    `keep the upper 35% of the frame cleaner and brighter sky or soft backdrop for placing Arabic presentation text cards, ` +
    `characters and main action positioned in the lower and side foreground, ` +
    `ultra sharp 16:9 widescreen composition, strictly NO text, NO letters, NO Arabic words, NO numbers, NO watermarks.`
  );
}

async function tryGeminiImageGen(
  apiKey: string,
  prompt: string
): Promise<{ dataUrl: string; engine: string } | null> {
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

      if (!res.ok) continue;
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      for (const p of parts) {
        const inline = p?.inlineData || p?.inline_data;
        if (inline?.data && typeof inline.data === "string" && inline.data.length > 200) {
          const mime = inline.mimeType || inline.mime_type || "image/png";
          return {
            dataUrl: `data:${mime};base64,${inline.data}`,
            engine: model,
          };
        }
      }
    } catch {
      continue;
    }
  }
  return null;
}

async function tryPollinationsFallback(
  prompt: string
): Promise<{ dataUrl: string; engine: string } | null> {
  const seed = Math.floor(Math.random() * 999999);
  const urls = [
    `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1280&height=720&nologo=true&enhance=true&model=flux&seed=${seed}`,
    `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=576&nologo=true&seed=${seed}`,
  ];

  for (const url of urls) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 28000);
      const res = await fetch(url, {
        method: "GET",
        signal: controller.signal,
        headers: { Accept: "image/*" },
      });
      clearTimeout(timer);

      if (!res.ok) continue;
      const ct = res.headers.get("content-type") || "image/jpeg";
      if (!ct.startsWith("image/")) continue;

      const arr = await res.arrayBuffer();
      if (arr.byteLength < 5000) continue;
      const b64 = Buffer.from(arr).toString("base64");
      return {
        dataUrl: `data:${ct.split(";")[0]};base64,${b64}`,
        engine: "flux-3d",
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

    const fullPrompt = buildPixarPrompt(imagePrompt, title, subject);
    const apiKey = process.env.GEMINI_API_KEY || "";

    // Tier 1: Gemini Nano Banana native 16:9 image generation
    if (apiKey) {
      const gem = await tryGeminiImageGen(apiKey, fullPrompt);
      if (gem) {
        return NextResponse.json(gem);
      }
    }

    // Tier 2: Free automatic Flux 3D fallback (zero API key needed, zero CORS)
    const poll = await tryPollinationsFallback(fullPrompt);
    if (poll) {
      return NextResponse.json(poll);
    }

    return NextResponse.json(
      { error: "تعذر توليد مشهد 3D حالياً، جرب مرة أخرى بعد ثوانٍ." },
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
