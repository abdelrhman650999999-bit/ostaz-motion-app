import { CanvasSlide } from "@/components/WhiteboardCanvas";
import { formatScientificText } from "@/lib/formulaFormatter";
import { getFontOption, getPaletteOption } from "@/lib/studioThemes";

interface PptxPalette {
  bg: string;
  ink: string;
  sub: string;
  accent: string;
  accent2: string;
  cardBg: string;
  cardBorder: string;
}

function getPptxPalette(surface: string, paletteId?: string): PptxPalette {
  let base: PptxPalette;
  if (surface === "chalkboard") {
    base = {
      bg: "103322",
      ink: "FEF9E7",
      sub: "A7F3D0",
      accent: "FBBF24",
      accent2: "38BDF8",
      cardBg: "0A2417",
      cardBorder: "34D399",
    };
  } else if (surface === "cinema") {
    base = {
      bg: "0B1120",
      ink: "F8FAFC",
      sub: "FBBF24",
      accent: "F59E0B",
      accent2: "38BDF8",
      cardBg: "16233D",
      cardBorder: "F59E0B",
    };
  } else {
    base = {
      bg: "FFFFFF",
      ink: "0F172A",
      sub: "475569",
      accent: "EA580C",
      accent2: "0284C7",
      cardBg: "F1F5F9",
      cardBorder: "CBD5E1",
    };
  }

  if (paletteId && paletteId !== "auto") {
    const opt = getPaletteOption(paletteId);
    base.accent = opt.accentHex;
    base.accent2 = opt.accent2Hex;
  }
  return base;
}

export async function exportLessonToPPTX(params: {
  lessonTitle: string;
  subject: string;
  grade: string;
  surface: string;
  brandName: string;
  slides: CanvasSlide[];
  fontId?: string;
  paletteId?: string;
}): Promise<void> {
  const {
    lessonTitle,
    subject,
    grade,
    surface,
    brandName,
    slides,
    fontId,
    paletteId,
  } = params;
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";
  pptx.rtlMode = true;
  pptx.author = brandName || "أستاذ موشن PRO";
  pptx.title = lessonTitle;

  const pal = getPptxPalette(surface, paletteId);
  const fontFace = getFontOption(fontId).pptxFont;

  slides.forEach((sl, idx) => {
    const slide = pptx.addSlide();
    slide.background = { color: pal.bg };

    // Pack AA (v94): Top broadcast progress track + proportional accent fill
    const progressW = Math.max(0.4, ((idx + 1) / Math.max(1, slides.length)) * 13.33);
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.33,
      h: 0.08,
      fill: { color: pal.cardBorder },
      line: { color: pal.cardBorder, width: 0 },
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: 13.33 - progressW,
      y: 0,
      w: progressW,
      h: 0.08,
      fill: { color: pal.accent },
      line: { color: pal.accent, width: 0 },
    });

    if (sl.speaker_notes?.trim()) {
      slide.addNotes(sl.speaker_notes.trim());
    }

    slide.addText(subject || brandName, {
      x: 8.5,
      y: 0.25,
      w: 4.3,
      h: 0.4,
      fontSize: 13,
      bold: true,
      color: pal.sub,
      fontFace,
      align: "right",
      rtlMode: true,
    });
    slide.addText(`شريحة ${idx + 1} / ${slides.length}`, {
      x: 0.5,
      y: 0.25,
      w: 2.5,
      h: 0.4,
      fontSize: 12,
      bold: true,
      color: pal.sub,
      fontFace,
      align: "left",
    });

    slide.addShape(pptx.ShapeType.rect, {
      x: 10.8,
      y: 0.68,
      w: 2.0,
      h: 0.06,
      fill: { color: pal.accent },
      line: { color: pal.accent },
    });

    const c = sl.content || {};
    const imgData =
      typeof c.imageDataUrl === "string" && c.imageDataUrl.startsWith("data:image")
        ? c.imageDataUrl
        : "";

    if (sl.layout === "cover") {
      const coverMeta = [subject, grade].filter(Boolean).join(" • ") || brandName || "أستاذ موشن PRO";
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 4.15,
        y: 1.35,
        w: 5.0,
        h: 0.55,
        fill: { color: pal.cardBg },
        line: { color: pal.accent, width: 1.5 },
      });
      slide.addText(coverMeta, {
        x: 4.25,
        y: 1.4,
        w: 4.8,
        h: 0.45,
        fontSize: 15,
        bold: true,
        color: pal.accent,
        fontFace,
        align: "center",
        rtlMode: true,
      });
      slide.addText(formatScientificText(sl.title || lessonTitle), {
        x: 0.8,
        y: 2.2,
        w: 11.7,
        h: 1.4,
        fontSize: 40,
        bold: true,
        color: pal.ink,
        fontFace,
        align: "center",
        rtlMode: true,
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: 4.9,
        y: 3.7,
        w: 3.5,
        h: 0.08,
        fill: { color: pal.accent },
        line: { color: pal.accent },
      });
      slide.addText(formatScientificText(sl.subtitle || `${subject} • ${grade}`), {
        x: 1.0,
        y: 4.0,
        w: 11.3,
        h: 0.8,
        fontSize: 22,
        bold: true,
        color: pal.sub,
        fontFace,
        align: "center",
        rtlMode: true,
      });
    } else {
      slide.addText(formatScientificText(sl.title || ""), {
        x: 0.8,
        y: 0.85,
        w: 12.0,
        h: 0.75,
        fontSize: 30,
        bold: true,
        color: pal.ink,
        fontFace,
        align: "right",
        rtlMode: true,
      });
      if (sl.subtitle) {
        slide.addText(formatScientificText(sl.subtitle), {
          x: 0.8,
          y: 1.55,
          w: 12.0,
          h: 0.45,
          fontSize: 16,
          bold: true,
          color: pal.sub,
          fontFace,
          align: "right",
          rtlMode: true,
        });
      }

      const bodyW = imgData ? 7.6 : 11.8;
      const bodyX = imgData ? 5.2 : 0.8;

      if (sl.layout === "bullets") {
        const bullets = Array.isArray(c.bullets) ? (c.bullets as string[]) : [];
        bullets.slice(0, 6).forEach((b, i) => {
          slide.addShape(pptx.ShapeType.roundRect, {
            x: bodyX,
            y: 2.2 + i * 0.78,
            w: bodyW,
            h: 0.65,
            fill: { color: pal.cardBg },
            line: { color: pal.cardBorder, width: 1 },
          });
          slide.addText(`•  ${formatScientificText(b)}`, {
            x: bodyX + 0.15,
            y: 2.25 + i * 0.78,
            w: bodyW - 0.3,
            h: 0.55,
            fontSize: 17,
            bold: true,
            color: pal.ink,
            fontFace,
            align: "right",
            rtlMode: true,
          });
        });
      } else if (sl.layout === "compare") {
        const rightTitle = formatScientificText(String(c.rightTitle || "أولاً"));
        const leftTitle = formatScientificText(String(c.leftTitle || "ثانياً"));
        const rightItems = Array.isArray(c.rightItems) ? (c.rightItems as string[]) : [];
        const leftItems = Array.isArray(c.leftItems) ? (c.leftItems as string[]) : [];

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 6.85,
          y: 2.2,
          w: 5.9,
          h: 4.5,
          fill: { color: pal.cardBg },
          line: { color: pal.accent, width: 1.5 },
        });
        slide.addText(rightTitle, {
          x: 7.0,
          y: 2.35,
          w: 5.6,
          h: 0.55,
          fontSize: 21,
          bold: true,
          color: pal.accent,
          fontFace,
          align: "center",
          rtlMode: true,
        });
        slide.addText(rightItems.map((it) => `• ${formatScientificText(it)}`).join("\n"), {
          x: 7.05,
          y: 3.05,
          w: 5.5,
          h: 3.4,
          fontSize: 16,
          color: pal.ink,
          fontFace,
          align: "right",
          valign: "top",
          rtlMode: true,
        });

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.6,
          y: 2.2,
          w: 5.9,
          h: 4.5,
          fill: { color: pal.cardBg },
          line: { color: pal.accent2, width: 1.5 },
        });
        slide.addText(leftTitle, {
          x: 0.75,
          y: 2.35,
          w: 5.6,
          h: 0.55,
          fontSize: 21,
          bold: true,
          color: pal.accent2,
          fontFace,
          align: "center",
          rtlMode: true,
        });
        slide.addText(leftItems.map((it) => `• ${formatScientificText(it)}`).join("\n"), {
          x: 0.8,
          y: 3.05,
          w: 5.5,
          h: 3.4,
          fontSize: 16,
          color: pal.ink,
          fontFace,
          align: "right",
          valign: "top",
          rtlMode: true,
        });
      } else if (sl.layout === "timeline") {
        const steps = Array.isArray(c.steps) ? (c.steps as string[]) : [];
        steps.slice(0, 5).forEach((st, i) => {
          slide.addShape(pptx.ShapeType.roundRect, {
            x: bodyX,
            y: 2.2 + i * 0.85,
            w: bodyW,
            h: 0.72,
            fill: { color: pal.cardBg },
            line: { color: pal.accent, width: 1 },
          });
          slide.addText(`${i + 1})  ${formatScientificText(st)}`, {
            x: bodyX + 0.2,
            y: 2.28 + i * 0.85,
            w: bodyW - 0.4,
            h: 0.56,
            fontSize: 17,
            bold: true,
            color: pal.ink,
            fontFace,
            align: "right",
            rtlMode: true,
          });
        });
      } else if (sl.layout === "rule") {
        slide.addShape(pptx.ShapeType.roundRect, {
          x: bodyX,
          y: 2.4,
          w: bodyW,
          h: 3.4,
          fill: { color: pal.cardBg },
          line: { color: pal.accent, width: 2.5 },
        });
        const formulaText = formatScientificText(
          String(c.formula || c.ruleMain || sl.title).replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1 ÷ $2)")
        );
        slide.addText(formulaText, {
          x: bodyX + 0.3,
          y: 2.8,
          w: bodyW - 0.6,
          h: 1.4,
          fontSize: 28,
          bold: true,
          color: pal.accent,
          fontFace,
          align: "center",
          rtlMode: true,
        });
        const exText = formatScientificText(String(c.example || c.ruleSub || ""));
        if (exText) {
          slide.addText(`مثال: ${exText}`, {
            x: bodyX + 0.3,
            y: 4.3,
            w: bodyW - 0.6,
            h: 1.1,
            fontSize: 18,
            color: pal.ink,
            fontFace,
            align: "center",
            rtlMode: true,
          });
        }
      } else if (sl.layout === "mindmap") {
        const centerTopic = formatScientificText(
          String(c.centerTopic || sl.title || "الفكرة الرئيسية")
        );
        const branches = Array.isArray(c.branches)
          ? (c.branches as string[]).filter((b) => b.trim()).slice(0, 6)
          : [];

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 4.9,
          y: 3.65,
          w: 3.5,
          h: 1.05,
          fill: { color: pal.accent },
          line: { color: "FFFFFF", width: 2 },
        });
        slide.addText(centerTopic, {
          x: 5.0,
          y: 3.75,
          w: 3.3,
          h: 0.85,
          fontSize: 20,
          bold: true,
          color: "FFFFFF",
          fontFace,
          align: "center",
          rtlMode: true,
        });

        branches.forEach((br, i) => {
          const isRight = i % 2 === 0;
          const row = Math.floor(i / 2);
          const bx = isRight ? 9.1 : 0.7;
          const by = 2.25 + row * 1.45;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: bx,
            y: by,
            w: 3.5,
            h: 0.95,
            fill: { color: pal.cardBg },
            line: { color: isRight ? pal.accent : pal.accent2, width: 1.8 },
          });
          slide.addText(formatScientificText(br), {
            x: bx + 0.15,
            y: by + 0.12,
            w: 3.2,
            h: 0.7,
            fontSize: 16,
            bold: true,
            color: pal.ink,
            fontFace,
            align: "center",
            rtlMode: true,
          });
        });
      } else if (sl.layout === "bilingual") {
        const arText = formatScientificText(String(c.arText || ""));
        const enText = String(c.enText || "");
        const arNote = formatScientificText(String(c.arNote || ""));
        const enNote = String(c.enNote || "");

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 6.85,
          y: 2.35,
          w: 5.9,
          h: 4.1,
          fill: { color: pal.cardBg },
          line: { color: pal.accent, width: 2 },
        });
        slide.addText("العربية", {
          x: 7.0,
          y: 2.55,
          w: 5.6,
          h: 0.45,
          fontSize: 18,
          bold: true,
          color: pal.accent,
          fontFace,
          align: "center",
          rtlMode: true,
        });
        slide.addText(`${arText}${arNote ? `\n\n${arNote}` : ""}`, {
          x: 7.05,
          y: 3.3,
          w: 5.5,
          h: 2.8,
          fontSize: 22,
          bold: true,
          color: pal.ink,
          fontFace,
          align: "center",
          valign: "middle",
          rtlMode: true,
        });

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.6,
          y: 2.35,
          w: 5.9,
          h: 4.1,
          fill: { color: pal.cardBg },
          line: { color: pal.accent2, width: 2 },
        });
        slide.addText("English", {
          x: 0.75,
          y: 2.55,
          w: 5.6,
          h: 0.45,
          fontSize: 18,
          bold: true,
          color: pal.accent2,
          fontFace: "Arial",
          align: "center",
        });
        slide.addText(`${enText}${enNote ? `\n\n${enNote}` : ""}`, {
          x: 0.8,
          y: 3.3,
          w: 5.5,
          h: 2.8,
          fontSize: 21,
          bold: true,
          color: pal.ink,
          fontFace: "Arial",
          align: "center",
          valign: "middle",
        });
      } else if (sl.layout === "chart") {
        const items = Array.isArray(c.chartData) && c.chartData.length > 0
          ? (c.chartData as Array<{ label: string; value: number }>)
          : [
              { label: "مصر", value: 85 },
              { label: "السعودية", value: 72 },
              { label: "المغرب", value: 64 },
              { label: "الإمارات", value: 91 },
            ];
        const maxVal = Math.max(1, ...items.map((it) => Number(it.value) || 0));
        const barColors = [pal.accent, pal.accent2, "10B981", "EC4899", "F59E0B", "38BDF8"];
        const count = Math.min(6, items.length);
        const gap = 0.25;
        const totalW = 11.6;
        const barW = Math.min(1.6, (totalW - gap * (count - 1)) / count);
        const startX = (13.33 - (barW * count + gap * (count - 1))) / 2;
        const baseY = 6.0;
        const maxH = 3.1;
        items.slice(0, count).forEach((it, idx) => {
          const val = Math.max(0, Number(it.value) || 0);
          const bh = Math.max(0.25, (val / maxVal) * maxH);
          const bx = startX + idx * (barW + gap);
          slide.addShape(pptx.ShapeType.roundRect, {
            x: bx,
            y: baseY - bh,
            w: barW,
            h: bh,
            fill: { color: barColors[idx % barColors.length] },
            line: { color: barColors[idx % barColors.length], width: 0 },
          });
          slide.addText(String(val), {
            x: bx,
            y: baseY - bh - 0.42,
            w: barW,
            h: 0.38,
            fontSize: 16,
            bold: true,
            color: pal.ink,
            fontFace,
            align: "center",
          });
          slide.addText(String(it.label || ""), {
            x: bx - 0.1,
            y: baseY + 0.08,
            w: barW + 0.2,
            h: 0.45,
            fontSize: 14,
            bold: true,
            color: pal.sub,
            fontFace,
            align: "center",
            rtlMode: true,
          });
        });
      } else if (sl.layout === "table") {
        const rows = Array.isArray(c.tableRows) && c.tableRows.length > 0
          ? (c.tableRows as string[][])
          : [
              ["وجه المقارنة", "أمريكا الشمالية", "أمريكا الجنوبية"],
              ["الجبال", "روكي والأبالاش", "الأنديز"],
              ["السهول", "المسيسيبي", "الأمازون ولابلاتا"],
            ];
        const tableRows = rows.slice(0, 6).map((row, rIdx) =>
          [...row].reverse().map((cell) => ({
            text: formatScientificText(String(cell || "")),
            options: {
              fill: { color: rIdx === 0 ? pal.accent : rIdx % 2 === 0 ? pal.cardBg : pal.bg },
              color: rIdx === 0 ? "0B1120" : pal.ink,
              bold: rIdx === 0,
              fontSize: rIdx === 0 ? 16 : 14,
              fontFace,
              align: "center" as const,
              valign: "middle" as const,
            },
          }))
        );
        slide.addTable(tableRows, {
          x: 0.7,
          y: 2.35,
          w: 11.9,
          h: 4.1,
          border: { pt: 1, color: pal.accent },
        });
      } else if (sl.layout === "endscreen") {
        const nextLbl = String(c.nextLabel || "الفيديو التالي الموصى به");
        const plLbl = String(c.playlistLabel || "قائمة تشغيل الوحدة الكاملة");
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 6.9,
          y: 2.4,
          w: 5.7,
          h: 2.6,
          fill: { color: pal.cardBg },
          line: { color: pal.accent, width: 3, dashType: "dash" },
        });
        slide.addText(nextLbl, {
          x: 7.1,
          y: 3.1,
          w: 5.3,
          h: 1.0,
          fontSize: 20,
          bold: true,
          color: pal.accent,
          fontFace,
          align: "center",
          rtlMode: true,
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.7,
          y: 2.4,
          w: 5.7,
          h: 2.6,
          fill: { color: pal.cardBg },
          line: { color: pal.accent2, width: 3, dashType: "dash" },
        });
        slide.addText(plLbl, {
          x: 0.9,
          y: 3.1,
          w: 5.3,
          h: 1.0,
          fontSize: 20,
          bold: true,
          color: pal.accent2,
          fontFace,
          align: "center",
          rtlMode: true,
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 3.1,
          y: 5.45,
          w: 7.1,
          h: 0.85,
          fill: { color: "EF4444" },
          line: { color: "EF4444", width: 0 },
        });
        slide.addText(`اشترك في قناة ${brandName || "أستاذ موشن PRO"}`, {
          x: 3.2,
          y: 5.55,
          w: 6.9,
          h: 0.65,
          fontSize: 20,
          bold: true,
          color: "FFFFFF",
          fontFace,
          align: "center",
          rtlMode: true,
        });
      } else if (sl.layout === "stats") {
        const stats = Array.isArray(c.stats)
          ? (c.stats as Array<{ value: string; label: string }>)
          : [];
        const cols = Math.max(1, Math.min(3, stats.length));
        const w = (11.8 - (cols - 1) * 0.35) / cols;
        stats.slice(0, 3).forEach((st, i) => {
          const x = 12.6 - (i + 1) * w - i * 0.35;
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 2.45,
            w,
            h: 3.3,
            fill: { color: pal.cardBg },
            line: { color: pal.accent, width: 1.8 },
          });
          slide.addText(formatScientificText(st.value), {
            x,
            y: 2.85,
            w,
            h: 1.2,
            fontSize: 34,
            bold: true,
            color: pal.accent,
            fontFace,
            align: "center",
          });
          slide.addText(formatScientificText(st.label), {
            x: x + 0.15,
            y: 4.2,
            w: w - 0.3,
            h: 1.1,
            fontSize: 17,
            bold: true,
            color: pal.ink,
            fontFace,
            align: "center",
            rtlMode: true,
          });
        });
      } else if (sl.layout === "quiz") {
        const qText = formatScientificText(String(c.quizQ || ""));
        const opts = Array.isArray(c.quizOpts) ? (c.quizOpts as string[]) : [];
        const correct = Number(c.quizCorrect ?? 0);

        slide.addText(qText, {
          x: bodyX,
          y: 2.15,
          w: bodyW,
          h: 0.8,
          fontSize: 22,
          bold: true,
          color: pal.ink,
          fontFace,
          align: "right",
          rtlMode: true,
        });

        const visibleOpts = opts.slice(0, 4);
        const optStep = visibleOpts.length > 3 ? 0.88 : 1.05;
        const optH = visibleOpts.length > 3 ? 0.74 : 0.85;
        const optLetters = ["أ", "ب", "ج", "د"];
        visibleOpts.forEach((opt, i) => {
          const isRight = i === correct;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: bodyX,
            y: 3.05 + i * optStep,
            w: bodyW,
            h: optH,
            fill: { color: isRight ? "065F46" : pal.cardBg },
            line: { color: isRight ? "10B981" : pal.cardBorder, width: isRight ? 2 : 1 },
          });
          slide.addText(`${isRight ? "✓ " : `${optLetters[i] || i + 1}) `}${formatScientificText(opt)}`, {
            x: bodyX + 0.2,
            y: 3.12 + i * optStep,
            w: bodyW - 0.4,
            h: optH - 0.14,
            fontSize: visibleOpts.length > 3 ? 16 : 18,
            bold: true,
            color: isRight ? "FFFFFF" : pal.ink,
            fontFace,
            align: "right",
            rtlMode: true,
          });
        });
      }

      if (imgData) {
        slide.addImage({
          data: imgData,
          x: 0.65,
          y: 2.25,
          w: 4.2,
          h: 4.1,
          sizing: { type: "contain", w: 4.2, h: 4.1 },
        });
      }
    }

    slide.addShape(pptx.ShapeType.rect, {
      x: 0.5,
      y: 6.86,
      w: 12.33,
      h: 0.02,
      fill: { color: pal.cardBorder },
      line: { color: pal.cardBorder, width: 0 },
    });
    slide.addText(brandName || "أستاذ موشن PRO", {
      x: 8.5,
      y: 6.95,
      w: 4.3,
      h: 0.35,
      fontSize: 11,
      bold: true,
      color: pal.sub,
      fontFace,
      align: "right",
      rtlMode: true,
    });
    const footerMeta = [lessonTitle, grade].filter(Boolean).join(" • ");
    if (footerMeta) {
      slide.addText(footerMeta, {
        x: 0.5,
        y: 6.95,
        w: 6.5,
        h: 0.35,
        fontSize: 10,
        color: pal.sub,
        fontFace,
        align: "left",
        rtlMode: true,
      });
    }
  });

  const safeName = (lessonTitle || "ostaz-lesson").replace(/[\\/:*?"<>|]/g, "").slice(0, 36);
  await pptx.writeFile({ fileName: `${safeName}.pptx` });
}
