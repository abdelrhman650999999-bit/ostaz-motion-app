import { CanvasSlide } from "@/components/WhiteboardCanvas";

interface PptxPalette {
  bg: string;
  ink: string;
  sub: string;
  accent: string;
  cardBg: string;
  cardBorder: string;
}

function getPptxPalette(surface: string): PptxPalette {
  if (surface === "chalkboard") {
    return {
      bg: "103322",
      ink: "FEF9E7",
      sub: "A7F3D0",
      accent: "FBBF24",
      cardBg: "0A2417",
      cardBorder: "34D399",
    };
  }
  if (surface === "cinema") {
    return {
      bg: "0B1120",
      ink: "F8FAFC",
      sub: "FBBF24",
      accent: "F59E0B",
      cardBg: "16233D",
      cardBorder: "F59E0B",
    };
  }
  return {
    bg: "FFFFFF",
    ink: "0F172A",
    sub: "475569",
    accent: "EA580C",
    cardBg: "F1F5F9",
    cardBorder: "CBD5E1",
  };
}

export async function exportLessonToPPTX(params: {
  lessonTitle: string;
  subject: string;
  grade: string;
  surface: string;
  brandName: string;
  slides: CanvasSlide[];
}): Promise<void> {
  const { lessonTitle, subject, grade, surface, brandName, slides } = params;
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";
  pptx.rtlMode = true;
  pptx.author = brandName || "أستاذ موشن PRO";
  pptx.title = lessonTitle;

  const pal = getPptxPalette(surface);
  const fontFace = "Cairo";

  slides.forEach((sl, idx) => {
    const slide = pptx.addSlide();
    slide.background = { color: pal.bg };

    if (sl.speaker_notes?.trim()) {
      slide.addNotes(sl.speaker_notes.trim());
    }

    // Header strip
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

    // Accent bar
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
      slide.addText(sl.title || lessonTitle, {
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
      slide.addText(sl.subtitle || `${subject} • ${grade}`, {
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
      // Standard slide title + subtitle
      slide.addText(sl.title || "", {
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
        slide.addText(sl.subtitle, {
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
          slide.addText(`•  ${b}`, {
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
        const rightTitle = String(c.rightTitle || "أولاً");
        const leftTitle = String(c.leftTitle || "ثانياً");
        const rightItems = Array.isArray(c.rightItems) ? (c.rightItems as string[]) : [];
        const leftItems = Array.isArray(c.leftItems) ? (c.leftItems as string[]) : [];

        // Right column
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
        slide.addText(rightItems.map((it) => `• ${it}`).join("\n"), {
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

        // Left column
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.6,
          y: 2.2,
          w: 5.9,
          h: 4.5,
          fill: { color: pal.cardBg },
          line: { color: "38BDF8", width: 1.5 },
        });
        slide.addText(leftTitle, {
          x: 0.75,
          y: 2.35,
          w: 5.6,
          h: 0.55,
          fontSize: 21,
          bold: true,
          color: "38BDF8",
          fontFace,
          align: "center",
          rtlMode: true,
        });
        slide.addText(leftItems.map((it) => `• ${it}`).join("\n"), {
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
          slide.addText(`${i + 1})  ${st}`, {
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
        slide.addText(String(c.ruleMain || sl.title), {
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
        if (typeof c.ruleSub === "string" && c.ruleSub) {
          slide.addText(c.ruleSub, {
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
          slide.addText(st.value, {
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
          slide.addText(st.label, {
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
        const qText = String(c.quizQ || "");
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

        opts.slice(0, 3).forEach((opt, i) => {
          const isRight = i === correct;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: bodyX,
            y: 3.1 + i * 1.05,
            w: bodyW,
            h: 0.85,
            fill: { color: isRight ? "065F46" : pal.cardBg },
            line: { color: isRight ? "10B981" : pal.cardBorder, width: isRight ? 2 : 1 },
          });
          slide.addText(`${isRight ? "✓ " : `${i + 1}) `}${opt}`, {
            x: bodyX + 0.2,
            y: 3.22 + i * 1.05,
            w: bodyW - 0.4,
            h: 0.6,
            fontSize: 18,
            bold: true,
            color: isRight ? "FFFFFF" : pal.ink,
            fontFace,
            align: "right",
            rtlMode: true,
          });
        });
      }

      // Attach custom diagram/map image if present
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

    // Footer brand watermark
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
  });

  const safeName = (lessonTitle || "ostaz-lesson").replace(/[\\/:*?"<>|]/g, "").slice(0, 36);
  await pptx.writeFile({ fileName: `${safeName}.pptx` });
}
