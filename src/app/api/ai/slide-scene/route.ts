import { NextResponse } from "next/server";

export const maxDuration = 60;

// Official Gemini text models (Dec 2026) — verified active on user's Vercel
const GEMINI_TEXT_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
];

interface SlideVisualInput {
  title: string;
  subtitle: string;
  subject: string;
  layout: string;
  bullets: string[];
  speakerNotes: string;
  imagePrompt: string;
  isLight?: boolean;
}

/**
 * Step 0: Gemini Visual Director
 * Translates the exact Arabic/English slide explanation into a concise, vivid English
 * explanatory scene prompt (35-55 words) for FLUX & SVG generation.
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

  const directorInstruction = `You are an Educational Art Director (DK Eyewitness / Kurzgesagt / Apple Keynote 3D).
Write ONE concise English image prompt (35-50 words) for an EXPLANATORY ILLUSTRATION that visually explains THIS EXACT slide concept to students:
Subject: ${input.subject || "Education"}
Title: ${input.title}
Subtitle: ${input.subtitle}
Points: ${bulletsText || "None"}
Notes: ${(input.speakerNotes || "").slice(0, 220)}

Rules:
- Visually depict the exact phenomenon, place, historical event, scientific process, or comparison from the slide.
- NO books, NO classrooms, NO random cartoons.
- Style: ${
    input.isLight
      ? "Bright, sunlit editorial infographic 3D illustration (DK Eyewitness / National Geographic style), crisp warm ivory white studio background (#FFFBF5), vibrant teal, amber, coral and royal blue accents, soft clean shadows."
      : "Clean 3D isometric cutaway educational illustration (Apple Keynote / Kurzgesagt style), cinematic midnight studio lighting, deep navy backdrop, glowing gold and cyan highlights."
  }
- STRICTLY AVOID generic abstract neon tech cubes or glowing sci-fi grids; depict REAL concrete educational visuals matching the topic (maps, landscapes, historical monuments, population charts, ecosystems, lab diagrams).
- End with: "strictly NO text, NO letters, NO numbers, NO watermark."
- Output ONLY the English prompt sentence.`;

  for (const model of GEMINI_TEXT_MODELS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: directorInstruction }] }],
            generationConfig: {
              temperature: 0.5,
              maxOutputTokens: 120,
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
      if (text.length >= 25) {
        return text.slice(0, 320);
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
    .slice(0, 150);
  return (
    `Clean 3D isometric cutaway educational illustration explaining ${cleaned} (${subject || "education"}), ` +
    `clear visual storytelling, Apple Keynote 3D studio lighting, vivid colors, strictly NO text, NO letters, NO watermark`
  );
}

/**
 * Tier 1: Cloudflare Workers AI (@cf/black-forest-labs/flux-1-schnell)
 */
async function tryCloudflareFlux(
  accountId: string,
  apiToken: string,
  prompt: string
): Promise<{ dataUrl: string; engine: string; lastErr?: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 24000);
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
          prompt: prompt.slice(0, 320),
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
        lastErr: `CF ${res.status}: ${errTxt.slice(0, 140)}`,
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
      return { dataUrl: "", engine: "", lastErr: "CF empty payload" };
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

    return { dataUrl: "", engine: "", lastErr: "CF unexpected response" };
  } catch (e: unknown) {
    return {
      dataUrl: "",
      engine: "",
      lastErr: e instanceof Error ? e.message : String(e),
    };
  }
}

/**
 * Tier 2: UNLIMITED Gemini Custom Explanatory Vector Illustration (SVG)
 * Runs IMMEDIATELY if Cloudflare is unavailable/rate-limited (without wasting 5 RPM calls on paid image models).
 */
async function tryGeminiExplanatorySVG(
  apiKey: string,
  input: SlideVisualInput,
  directedPrompt: string
): Promise<{ dataUrl: string; engine: string; lastErr?: string }> {
  if (!apiKey) return { dataUrl: "", engine: "", lastErr: "No GEMINI_API_KEY" };

  const svgPrompt = `Create a clean, vivid, self-contained SVG educational illustration (viewBox="0 0 800 600") that VISUALLY EXPLAINS this exact lesson slide:
Title: ${input.title}
Subject: ${input.subject || "Education"}
Points: ${input.bullets.slice(0, 3).join(" | ")}
Visual Concept: ${directedPrompt}

STRICT RULES:
1. Return ONLY raw <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">...</svg> — NO markdown fences, NO explanation.
2. Use <defs> gradients: ${
    input.isLight
      ? "warm editorial ivory background (#FFFDF8 to #FEF3C7), deep navy ink (#1E293B), warm amber (#EA580C), teal (#0D9488), royal blue (#2563EB), soft gold (#F59E0B)"
      : "deep navy background (#0B1226 to #172554), gold (#FBBF24), sky cyan (#38BDF8), emerald (#34D399), coral (#FB7185)"
  }.
3. Draw 12 to 18 crisp, meaningful vector shapes/paths illustrating the EXACT topic (e.g., fertile river valley + houses vs arid mountains for population, canal + ships + pyramids for Egypt history, solar/factories/wheat for economy, DNA/atoms/planets for science, geometric shapes/arrows for concepts).
4. ZERO <text> elements, NO external links, NO <script>. Keep SVG compact and well-formed.`;

  let lastErr = "";
  for (const model of GEMINI_TEXT_MODELS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 16000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: svgPrompt }] }],
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 4096,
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

      // Extract complete or near-complete SVG
      let svg = "";
      const fullMatch = rawText.match(/<svg[\s\S]*?<\/svg>/i);
      if (fullMatch) {
        svg = fullMatch[0];
      } else {
        const startIdx = rawText.search(/<svg/i);
        if (startIdx !== -1) {
          const partial = rawText.slice(startIdx).replace(/<[^>]*$/, "");
          if (partial.length > 180) {
            svg = `${partial}</svg>`;
          }
        }
      }

      if (!svg) {
        lastErr = `${model}: no SVG in response`;
        continue;
      }

      svg = svg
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

/**
 * Tier 3 (Guaranteed Zero-Failure Backup):
 * On-server semantic explanatory SVG synthesizer when both Cloudflare & Gemini API hit simultaneous rate limits.
 * Tailors the visual diagram directly to the slide's topic & layout so no slide EVER fails!
 */
function buildGuaranteedSemanticSVG(input: SlideVisualInput): string {
  const txt = `${input.title} ${input.subtitle} ${input.subject} ${input.bullets.join(" ")}`.toLowerCase();
  let sceneMarkup = "";

  if (/(سكان|تركز|ندرة|مدن|ديموغراف|مواليد|وفيات|هجرة|نمو|population|city)/.test(txt)) {
    // Population & Urban Density Diagram (Lush River Valley City vs Arid Peaks)
    sceneMarkup = `
      <path d="M0 440 Q200 390 420 430 T800 410 L800 600 L0 600 Z" fill="url(#land)"/>
      <path d="M260 600 Q340 480 410 420 T470 320 L515 320 Q470 430 420 490 T355 600 Z" fill="url(#water)"/>
      <rect x="115" y="250" width="54" height="190" rx="8" fill="#1E3A8A" stroke="#38BDF8" stroke-width="2"/>
      <rect x="180" y="200" width="64" height="240" rx="8" fill="#0F172A" stroke="#FBBF24" stroke-width="2.5"/>
      <rect x="255" y="280" width="48" height="160" rx="8" fill="#1E293B" stroke="#34D399" stroke-width="2"/>
      <circle cx="195" cy="235" r="5" fill="#FBBF24"/><circle cx="220" cy="235" r="5" fill="#FBBF24"/>
      <circle cx="195" cy="270" r="5" fill="#FBBF24"/><circle cx="220" cy="270" r="5" fill="#FBBF24"/>
      <circle cx="195" cy="305" r="5" fill="#FBBF24"/><circle cx="220" cy="305" r="5" fill="#FBBF24"/>
      <polygon points="540,420 635,230 730,420" fill="#334155" opacity="0.85"/>
      <polygon points="620,420 710,270 800,420" fill="#1E293B"/>
      <circle cx="660" cy="130" r="46" fill="url(#sun)"/>
    `;
  } else if (/(تاريخ|مصر|أهرام|سويس|قناة|ثورة|معاهدة|حملة|وطني|1919|1952|1956|history|egypt)/.test(txt)) {
    // Egyptian History & Suez Waterway Diagram
    sceneMarkup = `
      <circle cx="620" cy="150" r="56" fill="url(#sun)"/>
      <path d="M0 430 L800 430 L800 600 L0 600 Z" fill="#1E293B"/>
      <path d="M0 470 Q400 445 800 475 L800 600 L0 600 Z" fill="url(#water)"/>
      <polygon points="100,430 260,180 420,430" fill="url(#goldGrad)"/>
      <polygon points="260,180 420,430 330,430" fill="#B45309" opacity="0.55"/>
      <polygon points="350,430 475,245 600,430" fill="url(#goldGrad)" opacity="0.9"/>
      <path d="M460 510 L680 510 L655 545 L485 545 Z" fill="#0F172A" stroke="#FBBF24" stroke-width="2.5"/>
      <rect x="520" y="482" width="52" height="28" rx="4" fill="#38BDF8"/>
      <rect x="580" y="488" width="44" height="22" rx="4" fill="#34D399"/>
    `;
  } else if (/(زراع|صناع|اقتصاد|طاقة|محاصيل|تعدين|بترول|تجارة|economy|industry)/.test(txt)) {
    // Economy: Solar + Wind + Terraced Agriculture + Industry
    sceneMarkup = `
      <path d="M0 410 Q250 360 500 415 T800 390 L800 600 L0 600 Z" fill="url(#land)"/>
      <path d="M40 480 Q210 430 390 485" stroke="#34D399" stroke-width="10" fill="none" opacity="0.65"/>
      <path d="M20 530 Q210 480 410 535" stroke="#FBBF24" stroke-width="10" fill="none" opacity="0.55"/>
      <line x1="210" y1="395" x2="210" y2="210" stroke="#E2E8F0" stroke-width="6"/>
      <path d="M210 210 L270 175 M210 210 L155 180 M210 210 L210 278" stroke="#38BDF8" stroke-width="6" stroke-linecap="round"/>
      <circle cx="210" cy="210" r="10" fill="#FBBF24"/>
      <rect x="460" y="300" width="210" height="125" rx="14" fill="#1E293B" stroke="#38BDF8" stroke-width="2.5"/>
      <rect x="490" y="245" width="28" height="55" rx="5" fill="#475569"/>
      <rect x="540" y="260" width="28" height="40" rx="5" fill="#475569"/>
      <rect x="490" y="335" width="42" height="32" rx="5" fill="#FBBF24" opacity="0.85"/>
      <rect x="550" y="335" width="42" height="32" rx="5" fill="#38BDF8" opacity="0.85"/>
      <rect x="610" y="335" width="38" height="32" rx="5" fill="#34D399" opacity="0.85"/>
    `;
  } else if (/(علوم|خلية|ذرة|فضاء|كوكب|فيزياء|كيمياء|أحياء|ضوء|كهرباء|science|dna|atom)/.test(txt)) {
    // Science Atom + Orbit + Energy Diagram
    sceneMarkup = `
      <ellipse cx="400" cy="300" rx="230" ry="84" fill="none" stroke="#38BDF8" stroke-width="3.5" transform="rotate(-24 400 300)"/>
      <ellipse cx="400" cy="300" rx="230" ry="84" fill="none" stroke="#34D399" stroke-width="3.5" transform="rotate(24 400 300)"/>
      <ellipse cx="400" cy="300" rx="230" ry="84" fill="none" stroke="#FBBF24" stroke-width="3.5" transform="rotate(90 400 300)"/>
      <circle cx="400" cy="300" r="52" fill="url(#sun)"/>
      <circle cx="595" cy="215" r="14" fill="#38BDF8"/>
      <circle cx="205" cy="385" r="14" fill="#34D399"/>
      <circle cx="400" cy="70" r="14" fill="#FBBF24"/>
    `;
  } else {
    // Geography / Concept Flow & Visual Layers Diagram
    sceneMarkup = `
      <circle cx="400" cy="290" r="165" fill="url(#water)" opacity="0.22" stroke="#38BDF8" stroke-width="2.5"/>
      <circle cx="400" cy="290" r="120" fill="#0F172A" stroke="#FBBF24" stroke-width="3"/>
      <path d="M315 260 Q365 215 435 245 T485 285 Q450 355 375 350 T315 260 Z" fill="#34D399" opacity="0.82"/>
      <path d="M340 315 Q395 285 455 320" stroke="#FBBF24" stroke-width="4" fill="none" stroke-dasharray="8 8"/>
      <circle cx="180" cy="180" r="38" fill="#1E293B" stroke="#FBBF24" stroke-width="2.5"/>
      <circle cx="620" cy="180" r="38" fill="#1E293B" stroke="#38BDF8" stroke-width="2.5"/>
      <circle cx="620" cy="430" r="38" fill="#1E293B" stroke="#34D399" stroke-width="2.5"/>
      <circle cx="180" cy="430" r="38" fill="#1E293B" stroke="#FB7185" stroke-width="2.5"/>
      <line x1="216" y1="198" x2="296" y2="242" stroke="#FBBF24" stroke-width="2.5" stroke-dasharray="6 6"/>
      <line x1="584" y1="198" x2="504" y2="242" stroke="#38BDF8" stroke-width="2.5" stroke-dasharray="6 6"/>
      <line x1="584" y1="412" x2="504" y2="355" stroke="#34D399" stroke-width="2.5" stroke-dasharray="6 6"/>
      <line x1="216" y1="412" x2="296" y2="355" stroke="#FB7185" stroke-width="2.5" stroke-dasharray="6 6"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#091024"/>
        <stop offset="100%" stop-color="#172554"/>
      </linearGradient>
      <radialGradient id="sun" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FEF08A"/>
        <stop offset="65%" stop-color="#F59E0B"/>
        <stop offset="100%" stop-color="#B45309"/>
      </radialGradient>
      <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#38BDF8"/>
        <stop offset="100%" stop-color="#1D4ED8"/>
      </linearGradient>
      <linearGradient id="land" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#065F46"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="100%" stop-color="#D97706"/>
      </linearGradient>
    </defs>
    <rect width="800" height="600" fill="url(#bg)"/>
    <circle cx="120" cy="95" r="2.5" fill="#FFFFFF" opacity="0.65"/>
    <circle cx="710" cy="85" r="3" fill="#FEF08A" opacity="0.7"/>
    <circle cx="520" cy="65" r="2" fill="#38BDF8" opacity="0.65"/>
    <circle cx="290" cy="70" r="2" fill="#FFFFFF" opacity="0.5"/>
    ${sceneMarkup}
  </svg>`;

  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf-8").toString("base64")}`;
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

    // Step 0: Gemini Visual Director writes a concept-specific explanatory prompt
    const directedPrompt = await directExplanatoryVisualPrompt(apiKey, input);

    // Tier 1: Cloudflare Workers AI FLUX.1-schnell (HD 3D Explanatory Illustration)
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

    // Tier 2: UNLIMITED Gemini Custom Explanatory Vector Illustration (SVG)
    let svgError = "";
    if (apiKey) {
      const svgRes = await tryGeminiExplanatorySVG(apiKey, input, directedPrompt);
      if (svgRes.dataUrl) {
        return NextResponse.json({
          dataUrl: svgRes.dataUrl,
          engine: svgRes.engine,
          directedPrompt,
          cfError,
        });
      }
      svgError = svgRes.lastErr || "";
    }

    // Tier 3: Guaranteed Zero-Failure Semantic Explanatory SVG Backup (never stops the user's deck!)
    const backupSvgUrl = buildGuaranteedSemanticSVG(input);
    return NextResponse.json({
      dataUrl: backupSvgUrl,
      engine: "semantic-svg-backup",
      directedPrompt,
      cfError,
      svgError,
    });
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
