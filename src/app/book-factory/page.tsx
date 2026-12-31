"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  FileUp,
  Sparkles,
  Printer,
  Download,
  Loader2,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";

interface BookSection {
  sectionTitle: string;
  explanation: string[];
  keyTerms?: Array<{ term: string; definition: string }>;
  goldenRule?: string;
  compareTable?: { headers: string[]; rows: string[][] } | null;
  diagramType?: string;
  diagramCaption?: string;
  diagramNodes?: string[];
  partDrill?: Array<{
    type: string;
    q: string;
    options?: string[];
    answer: string;
  }>;
}

interface BookLesson {
  lessonNumber: string;
  lessonTitle: string;
  objectives?: string[];
  sections: BookSection[];
  lessonBank?: {
    mcq?: Array<{ q: string; options: string[]; answer: string }>;
    trueFalse?: Array<{ q: string; answer: string }>;
    essay?: Array<{ kind?: string; q: string; answer: string }>;
    compareQs?: Array<{ q: string; answer: string }>;
  };
}

interface MasterBook {
  bookTitle: string;
  unitTitle: string;
  introMessage?: string;
  lessons: BookLesson[];
  unitBank?: Array<{ kind?: string; q: string; answer: string }>;
  unitExam?: {
    title: string;
    duration: string;
    totalMarks: number;
    questions: Array<{
      header: string;
      marks: number;
      items: Array<{ q: string; answer: string }>;
    }>;
  };
}

const BOOK_THEMES = [
  {
    id: "royal_gold",
    label: "ملكي ذهبي فاخر",
    primary: "#1E293B",
    accent: "#B45309",
    softBg: "#FFFBEB",
    border: "#F59E0B",
  },
  {
    id: "modern_blue",
    label: "أكاديمي أزرق حديث",
    primary: "#1E3A8A",
    accent: "#0284C7",
    softBg: "#F0F9FF",
    border: "#38BDF8",
  },
  {
    id: "emerald_classic",
    label: "زمردي كلاسيكي",
    primary: "#064E3B",
    accent: "#059669",
    softBg: "#ECFDF5",
    border: "#10B981",
  },
];

const BOOK_FONTS = [
  { id: "Cairo", label: "Cairo (عصري فخم)" },
  { id: "Tajawal", label: "Tajawal (واضح للطباعة)" },
  { id: "Readex Pro", label: "Readex Pro (كتب حديثة)" },
  { id: "Almarai", label: "Almarai (كلاسيكي أنيق)" },
];

interface PdfJsLibLike {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (src: string) => {
    promise: Promise<{
      numPages: number;
      getPage: (n: number) => Promise<{
        getTextContent: () => Promise<{ items: Array<{ str?: string }> }>;
        getViewport: (opts: { scale: number }) => { width: number; height: number };
        render: (opts: {
          canvasContext: CanvasRenderingContext2D;
          viewport: { width: number; height: number };
        }) => { promise: Promise<void> };
      }>;
      destroy: () => Promise<void>;
    }>;
  };
}

function loadPdfJsFromCdn(): Promise<PdfJsLibLike> {
  return new Promise((resolve, reject) => {
    const win = window as unknown as { pdfjsLib?: PdfJsLibLike };
    if (win.pdfjsLib) {
      resolve(win.pdfjsLib);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-pdfjs="1"]');
    if (existing) {
      existing.addEventListener("load", () => {
        if (win.pdfjsLib) resolve(win.pdfjsLib);
        else reject(new Error("تعذر تحميل قارئ الـ PDF."));
      });
      existing.addEventListener("error", () => reject(new Error("تعذر تحميل مكتبة قراءة الـ PDF.")));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    script.async = true;
    script.dataset.pdfjs = "1";
    script.onload = () => {
      if (win.pdfjsLib) {
        win.pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        resolve(win.pdfjsLib);
      } else {
        reject(new Error("تعذر تهيئة قارئ الـ PDF."));
      }
    };
    script.onerror = () => reject(new Error("تعذر تحميل مكتبة قراءة الـ PDF."));
    document.head.appendChild(script);
  });
}

function resolveBookPages(rangeStr: string, numPages: number, maxPages = 8): number[] {
  const clean = (rangeStr || "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const m = clean.match(/(\d+)\s*[-–—:إلى]+\s*(\d+)/);
  if (m) {
    const a = Math.max(1, Math.min(numPages, Number(m[1])));
    const b = Math.max(a, Math.min(numPages, Number(m[2])));
    const out: number[] = [];
    for (let p = a; p <= b && out.length < maxPages; p++) out.push(p);
    return out;
  }
  const single = clean.match(/(\d+)/);
  if (single) {
    const a = Math.max(1, Math.min(numPages, Number(single[1])));
    const out: number[] = [];
    for (let p = a; p <= numPages && out.length < maxPages; p++) out.push(p);
    return out;
  }
  // Skip typical Ministry cover/credits/TOC pages (1-3) on large textbooks when no page numbers are typed
  const startPage = numPages > 15 ? 4 : 1;
  const out: number[] = [];
  for (let p = startPage; p <= numPages && out.length < maxPages; p++) out.push(p);
  return out;
}

function buildSectionDiagramSVG(
  caption: string,
  nodes: string[],
  primary: string,
  accent: string
): string {
  const safeNodes = (nodes && nodes.length ? nodes : ["الفكرة الرئيسية", "التفاصيل", "النتائج"]).slice(0, 4);
  const esc = (s: string) =>
    String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const boxW = Math.floor(640 / safeNodes.length) - 18;
  const boxes = safeNodes
    .map((n, i) => {
      // RTL layout
      const x = 680 - (i + 1) * (boxW + 18) + 10;
      return `
        <line x1="360" y1="54" x2="${x + boxW / 2}" y2="96" stroke="${accent}" stroke-width="2.5" stroke-dasharray="5 4"/>
        <rect x="${x}" y="96" width="${boxW}" height="56" rx="12" fill="#FFFFFF" stroke="${primary}" stroke-width="2"/>
        <text x="${x + boxW / 2}" y="129" text-anchor="middle" font-size="13" font-weight="800" fill="${primary}">${esc(n.slice(0, 28))}</text>
      `;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 170" style="width:100%;max-height:165px;display:block;margin:8px auto;">
    <rect x="2" y="2" width="716" height="166" rx="16" fill="#F8FAFC" stroke="${accent}" stroke-width="1.5"/>
    <rect x="170" y="14" width="380" height="40" rx="20" fill="${primary}"/>
    <text x="360" y="39" text-anchor="middle" font-size="15" font-weight="900" fill="#FFFFFF">✦ ${esc(caption.slice(0, 42))}</text>
    ${boxes}
  </svg>`;
}

export default function BookFactoryPage() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [sourceText, setSourceText] = useState("");
  const [seriesName, setSeriesName] = useState("سلسلة الملك في الدراسات الاجتماعية");
  const [bookTitle, setBookTitle] = useState("الموسوعة الشاملة — الشرح والتدريبات والامتحانات");
  const [teacherName, setTeacherName] = useState("أ/ عبدالرحمن أحمد");
  const [subject, setSubject] = useState("دراسات اجتماعية");
  const [grade, setGrade] = useState("الصف الثالث الإعدادي");
  const [phoneNote, setPhoneNote] = useState("");
  const [pageRange, setPageRange] = useState("");
  const [lessonCount, setLessonCount] = useState(2);

  const [themeId, setThemeId] = useState("royal_gold");
  const [fontName, setFontName] = useState("Cairo");
  const [showAnswers, setShowAnswers] = useState(true);

  const [loading, setLoading] = useState(false);
  const [progressMsg, setProgressMsg] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [book, setBook] = useState<MasterBook | null>(null);

  const activeTheme = BOOK_THEMES.find((t) => t.id === themeId) || BOOK_THEMES[0];

  async function extractPdfLocally(
    file: File
  ): Promise<{ extractedText: string; pageImages: string[] }> {
    setProgressMsg("جاري فتح الكتاب محلياً على جهازك (سريع وبدون استهلاك باقة)...");
    const pdfjsLib = await loadPdfJsFromCdn();
    const blobUrl = URL.createObjectURL(file);
    try {
      const pdfDoc = await pdfjsLib.getDocument(blobUrl).promise;
      const targetPages = resolveBookPages(pageRange, pdfDoc.numPages, 8);
      const textChunks: string[] = [];
      const pageImages: string[] = [];
      let totalImgBytes = 0;
      const MAX_IMG_BYTES = 1_150_000;

      for (let i = 0; i < targetPages.length; i++) {
        const pNum = targetPages[i];
        setProgressMsg(
          `جاري قراءة صفحة ${pNum} (${i + 1} من ${targetPages.length} — إجمالي الكتاب ${pdfDoc.numPages} صفحة)...`
        );
        setProgressPct(Math.round(5 + ((i + 1) / targetPages.length) * 15));
        const page = await pdfDoc.getPage(pNum);
        const tc = await page.getTextContent().catch(() => ({ items: [] }));
        const pageStr = tc.items
          .map((it) => it.str || "")
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();

        if (pageStr.length >= 90) {
          textChunks.push(`[صفحة ${pNum}] ${pageStr}`);
        } else if (totalImgBytes < MAX_IMG_BYTES && pageImages.length < 6) {
          const vp0 = page.getViewport({ scale: 1 });
          const scale = Math.min(1.2, 840 / Math.max(1, vp0.width));
          const vp = page.getViewport({ scale });
          const c = document.createElement("canvas");
          c.width = Math.round(vp.width);
          c.height = Math.round(vp.height);
          const cx = c.getContext("2d");
          if (cx) {
            cx.fillStyle = "#FFFFFF";
            cx.fillRect(0, 0, c.width, c.height);
            await page.render({ canvasContext: cx, viewport: vp }).promise;
            const dataUrl = c.toDataURL("image/jpeg", 0.68);
            if (totalImgBytes + dataUrl.length <= MAX_IMG_BYTES) {
              pageImages.push(dataUrl);
              totalImgBytes += dataUrl.length;
            }
          }
        }
      }
      await pdfDoc.destroy().catch(() => {});
      return {
        extractedText: textChunks.join("\n\n"),
        pageImages,
      };
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  }

  async function fetchBookStage<T>(
    payload: Record<string, unknown>,
    stageLabel: string
  ): Promise<T> {
    const maxAttempts = 3;
    let lastError = "تعذر الاتصال بمحرك تأليف الكتاب.";

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await fetch("/api/ai/book-factory", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const rawText = await res.text();
        let data: Record<string, unknown> = {};
        try {
          data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
        } catch {
          // Non-JSON response (e.g. Vercel 504 timeout or 502 gateway HTML/text)
          lastError = "انتهى وقت استجابة السيرفر لحظياً — جاري إعادة المحاولة تلقائياً...";
          if (attempt < maxAttempts) {
            setProgressMsg(`${stageLabel} — ضغط لحظي على السيرفر، محاولة (${attempt + 1}/${maxAttempts})...`);
            await new Promise((r) => setTimeout(r, attempt * 2500));
            continue;
          }
          throw new Error("السيرفر استغرق وقتاً أطول من المعتاد — جرّب تحديد عدد صفحات أقل (مثلاً 5-12) وأعد المحاولة.");
        }

        if (!res.ok) {
          const msg = String(data?.error || `خطأ (${res.status})`);
          const isRetryable =
            res.status === 503 ||
            res.status === 504 ||
            res.status === 429 ||
            Boolean(data?.retryable) ||
            /high demand|overloaded|ضغط لحظي|timeout/i.test(msg);

          if (isRetryable && attempt < maxAttempts) {
            setProgressMsg(`${stageLabel} — ضغط لحظي على محرك AI، إعادة المحاولة (${attempt + 1}/${maxAttempts})...`);
            await new Promise((r) => setTimeout(r, attempt * 2500));
            continue;
          }
          throw new Error(msg);
        }

        return data as T;
      } catch (e: unknown) {
        lastError = e instanceof Error ? e.message : lastError;
        if (attempt < maxAttempts && /Failed to fetch|NetworkError|ضغط|انتهى وقت/i.test(lastError)) {
          setProgressMsg(`${stageLabel} — جاري إعادة المحاولة (${attempt + 1}/${maxAttempts})...`);
          await new Promise((r) => setTimeout(r, attempt * 2200));
          continue;
        }
        throw e instanceof Error ? e : new Error(lastError);
      }
    }
    throw new Error(lastError);
  }

  async function handleBuildBook() {
    if (!pdfFile && sourceText.trim().length < 25) {
      setErrMsg("ارفع كتاب المدرسة PDF أو الصق نص الدرس أولاً.");
      return;
    }
    setLoading(true);
    setErrMsg(null);
    setProgressPct(5);
    try {
      let finalSourceText = sourceText;
      let pageImages: string[] = [];
      if (pdfFile) {
        const extracted = await extractPdfLocally(pdfFile);
        if (extracted.extractedText) {
          finalSourceText = [extracted.extractedText, sourceText].filter(Boolean).join("\n\n");
        }
        pageImages = extracted.pageImages;
      }

      const commonMeta = {
        bookTitle,
        seriesName,
        teacherName,
        subject,
        grade,
        pageRange,
        lessonCount,
      };

      // STAGE 1: Fast Outline (~8-12s)
      setProgressPct(25);
      setProgressMsg("📋 المرحلة 1/3: تحليل الكتاب واستخراج هيكل الوحدة والدروس...");
      const outlineRes = await fetchBookStage<{
        outline: {
          bookTitle?: string;
          unitTitle?: string;
          introMessage?: string;
          lessons: Array<{
            lessonNumber: string;
            lessonTitle: string;
            objectives?: string[];
            focusTopics?: string[];
          }>;
        };
      }>(
        {
          action: "outline",
          sourceText: finalSourceText,
          pageImages,
          ...commonMeta,
        },
        "المرحلة 1/3 (استخراج الهيكل)"
      );

      const outline = outlineRes.outline;
      const plannedLessons = (outline.lessons || []).slice(0, lessonCount);
      const liveBook: MasterBook = {
        bookTitle: outline.bookTitle || bookTitle,
        unitTitle: outline.unitTitle || pageRange || "الوحدة التعليمية",
        introMessage: outline.introMessage || "",
        lessons: [],
      };
      setBook({ ...liveBook });

      // STAGE 2: Generate Each Lesson Individually (~12-18s per lesson, zero timeouts!)
      for (let i = 0; i < plannedLessons.length; i++) {
        const lp = plannedLessons[i];
        const stagePct = Math.round(35 + (i / Math.max(1, plannedLessons.length)) * 50);
        setProgressPct(stagePct);
        setProgressMsg(
          `✍️ المرحلة 2/3: تأليف ${lp.lessonNumber} (${i + 1} من ${plannedLessons.length}) — ${lp.lessonTitle}...`
        );

        const lessonRes = await fetchBookStage<{ lesson: BookLesson }>(
          {
            action: "lesson",
            sourceText: finalSourceText,
            pageImages,
            lessonPlan: lp,
            ...commonMeta,
          },
          `تأليف الدرس ${i + 1} من ${plannedLessons.length}`
        );

        liveBook.lessons = [...liveBook.lessons, lessonRes.lesson];
        setBook({ ...liveBook });
      }

      // STAGE 3: Unit Question Bank + 20-Mark Graded Exam (~10-14s, text-only!)
      setProgressPct(90);
      setProgressMsg("🏆 المرحلة 3/3: بناء بنك أسئلة الوحدة + امتحان الـ 20 درجة بنموذج الإجابة...");
      const lessonsDigest = liveBook.lessons
        .map(
          (l) =>
            `${l.lessonNumber}: ${l.lessonTitle}\n` +
            (l.sections || [])
              .map(
                (s) =>
                  `- ${s.sectionTitle}: ${(s.explanation || []).slice(0, 3).join(" | ")}`
              )
              .join("\n")
        )
        .join("\n\n");

      const examRes = await fetchBookStage<{
        unitBank?: MasterBook["unitBank"];
        unitExam?: MasterBook["unitExam"];
      }>(
        {
          action: "exam",
          unitTitle: liveBook.unitTitle,
          lessonsDigest,
          ...commonMeta,
        },
        "المرحلة 3/3 (بنك الوحدة والامتحان)"
      );

      liveBook.unitBank = examRes.unitBank || [];
      liveBook.unitExam = examRes.unitExam;
      setBook({ ...liveBook });
      setProgressPct(100);
    } catch (e: unknown) {
      setErrMsg(e instanceof Error ? e.message : "حدث خطأ غير متوقع.");
    } finally {
      setLoading(false);
      setProgressMsg("");
    }
  }

  function buildPrintableBookHTML(): string {
    if (!book) return "";
    const esc = (s: string) =>
      String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const lessonsHtml = book.lessons
      .map((ls) => {
        const sectionsHtml = (ls.sections || [])
          .map((sec) => {
            const diagHtml = buildSectionDiagramSVG(
              sec.diagramCaption || sec.sectionTitle,
              sec.diagramNodes || [],
              activeTheme.primary,
              activeTheme.accent
            );
            const termsHtml =
              sec.keyTerms && sec.keyTerms.length
                ? `<div class="box terms"><h4>📌 أهم المصطلحات والتعريفات</h4><ul>${sec.keyTerms
                    .map((t) => `<li><strong>${esc(t.term)}:</strong> ${esc(t.definition)}</li>`)
                    .join("")}</ul></div>`
                : "";
            const tableHtml =
              sec.compareTable && sec.compareTable.headers?.length
                ? `<table class="cmp-table"><thead><tr>${sec.compareTable.headers
                    .map((h) => `<th>${esc(h)}</th>`)
                    .join("")}</tr></thead><tbody>${(sec.compareTable.rows || [])
                    .map(
                      (r) =>
                        `<tr>${r.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`
                    )
                    .join("")}</tbody></table>`
                : "";
            const drillHtml =
              sec.partDrill && sec.partDrill.length
                ? `<div class="box drill"><h4>⚡ تدريب فوري على هذا الجزء</h4><ol>${sec.partDrill
                    .map(
                      (d) =>
                        `<li><span class="badge">${esc(d.type)}</span> ${esc(d.q)}${
                          d.options?.length
                            ? `<div class="opts">${d.options
                                .map((o, oi) => `<span>(${oi + 1}) ${esc(o)}</span>`)
                                .join("")}</div>`
                            : ""
                        }${showAnswers ? `<div class="ans">✓ الإجابة: ${esc(d.answer)}</div>` : ""}</li>`
                    )
                    .join("")}</ol></div>`
                : "";

            return `<div class="section">
              <h3>${esc(sec.sectionTitle)}</h3>
              <ul class="exp-list">${(sec.explanation || [])
                .map((p) => `<li>${esc(p)}</li>`)
                .join("")}</ul>
              ${diagHtml}
              ${termsHtml}
              ${
                sec.goldenRule
                  ? `<div class="box rule"><strong>★ القاعدة الذهبية للامتحان:</strong> ${esc(sec.goldenRule)}</div>`
                  : ""
              }
              ${tableHtml}
              ${drillHtml}
            </div>`;
          })
          .join("");

        const lb = ls.lessonBank;
        const bankHtml = lb
          ? `<div class="bank-block">
              <div class="bank-title">📝 بنك أسئلة شامل على ${esc(ls.lessonNumber)}: ${esc(ls.lessonTitle)}</div>
              ${
                lb.mcq?.length
                  ? `<h4>أولاً: اختر الإجابة الصحيحة مما بين القوسين</h4><ol>${lb.mcq
                      .map(
                        (q) =>
                          `<li>${esc(q.q)}<div class="opts">${(q.options || [])
                            .map((o, oi) => `<span>(${oi + 1}) ${esc(o)}</span>`)
                            .join("")}</div>${showAnswers ? `<div class="ans">✓ ${esc(q.answer)}</div>` : ""}</li>`
                      )
                      .join("")}</ol>`
                  : ""
              }
              ${
                lb.trueFalse?.length
                  ? `<h4>ثانياً: ضع علامة (✓) أو (✕) مع التصويب</h4><ol>${lb.trueFalse
                      .map(
                        (q) =>
                          `<li>${esc(q.q)}${showAnswers ? `<div class="ans">✓ ${esc(q.answer)}</div>` : ""}</li>`
                      )
                      .join("")}</ol>`
                  : ""
              }
              ${
                lb.essay?.length
                  ? `<h4>ثالثاً: أسئلة الفهم والتطبيق (بم تفسر / ما النتائج / دلل)</h4><ol>${lb.essay
                      .map(
                        (q) =>
                          `<li><span class="badge">${esc(q.kind || "مقالي")}</span> ${esc(q.q)}${showAnswers ? `<div class="ans">✓ ${esc(q.answer)}</div>` : ""}</li>`
                      )
                      .join("")}</ol>`
                  : ""
              }
              ${
                lb.compareQs?.length
                  ? `<h4>رابعاً: أسئلة المقارنة</h4><ol>${lb.compareQs
                      .map(
                        (q) =>
                          `<li>${esc(q.q)}${showAnswers ? `<div class="ans">✓ ${esc(q.answer)}</div>` : ""}</li>`
                      )
                      .join("")}</ol>`
                  : ""
              }
            </div>`
          : "";

        return `<article class="lesson">
          <div class="lesson-header">
            <span class="lesson-num">${esc(ls.lessonNumber)}</span>
            <h2>${esc(ls.lessonTitle)}</h2>
          </div>
          ${sectionsHtml}
          ${bankHtml}
        </article>`;
      })
      .join("");

    const unitBankHtml =
      book.unitBank && book.unitBank.length
        ? `<section class="bank-block page-break">
            <div class="bank-title">🔥 بنك أسئلة المستويات العليا وتكات الوحدة</div>
            <ol>${book.unitBank
              .map(
                (q) =>
                  `<li><span class="badge">${esc(q.kind || "سؤال متميز")}</span> ${esc(q.q)}${showAnswers ? `<div class="ans">✓ ${esc(q.answer)}</div>` : ""}</li>`
              )
              .join("")}</ol>
          </section>`
        : "";

    const examHtml = book.unitExam
      ? `<section class="exam-block page-break">
          <div class="exam-head">
            <h2>🏆 ${esc(book.unitExam.title)}</h2>
            <div>الزمن: ${esc(book.unitExam.duration)} &nbsp;|&nbsp; الدرجة الكلية: ${book.unitExam.totalMarks} درجة</div>
          </div>
          ${(book.unitExam.questions || [])
            .map(
              (q) => `<div class="exam-q">
                <h4>${esc(q.header)} <span class="marks">(${q.marks} درجات)</span></h4>
                <ol>${(q.items || [])
                  .map(
                    (it) =>
                      `<li>${esc(it.q)}${showAnswers ? `<div class="ans">✓ الإجابة النموذجية: ${esc(it.answer)}</div>` : ""}</li>`
                  )
                  .join("")}</ol>
              </div>`
            )
            .join("")}
        </section>`
      : "";

    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8"/>
<title>${esc(book.bookTitle)} - ${esc(seriesName)}</title>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@500;700;900&family=Tajawal:wght@500;700;800&family=Readex+Pro:wght@500;700&family=Almarai:wght@400;700;800&display=swap" rel="stylesheet"/>
<style>
@page { size: A4; margin: 13mm; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: '${fontName}', 'Cairo', sans-serif; color: #0F172A; margin: 0; background: #fff; line-height: 1.7; font-size: 13.5px; }
.cover { min-height: 255mm; border: 4px double ${activeTheme.accent}; border-radius: 20px; padding: 36px; display: flex; flex-direction: column; justify-content: space-between; text-align: center; background: linear-gradient(160deg, ${activeTheme.primary} 0%, #0F172A 100%); color: #fff; page-break-after: always; }
.cover .series { display: inline-block; padding: 8px 24px; border-radius: 99px; background: ${activeTheme.accent}; color: #fff; font-weight: 900; font-size: 18px; }
.cover h1 { font-size: 40px; margin: 22px 0 10px; line-height: 1.3; color: #FEF08A; }
.cover h2 { font-size: 24px; margin: 0; color: #E2E8F0; font-weight: 700; }
.cover .meta { margin-top: 24px; font-size: 18px; font-weight: 800; color: #FDE68A; }
.cover .intro { background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.25); border-radius: 14px; padding: 16px; font-size: 15px; color: #F8FAFC; }
.cover .footer { border-top: 1px solid rgba(255,255,255,0.25); padding-top: 16px; font-size: 16px; font-weight: 800; }
.lesson-header { background: ${activeTheme.primary}; color: #fff; padding: 14px 20px; border-radius: 14px; margin: 16px 0 12px; border-right: 8px solid ${activeTheme.accent}; }
.lesson-num { font-size: 12px; color: #FDE68A; font-weight: 800; display: block; }
.lesson-header h2 { margin: 2px 0 0; font-size: 21px; }
.section { margin-bottom: 18px; padding-bottom: 10px; border-bottom: 1px dashed #CBD5E1; }
.section h3 { color: ${activeTheme.primary}; font-size: 17px; margin: 10px 0 8px; border-right: 4px solid ${activeTheme.accent}; padding-right: 10px; }
.exp-list { margin: 0 0 10px; padding-right: 20px; }
.exp-list li { margin-bottom: 5px; }
.box { border-radius: 12px; padding: 12px 15px; margin: 10px 0; break-inside: avoid; }
.terms { background: #F8FAFC; border: 1.5px solid #CBD5E1; }
.rule { background: ${activeTheme.softBg}; border: 2px solid ${activeTheme.border}; color: #1E293B; }
.drill { background: #FEFCE8; border: 1.5px solid #EAB308; }
.box h4 { margin: 0 0 6px; color: ${activeTheme.primary}; font-size: 14.5px; }
.cmp-table { width: 100%; border-collapse: collapse; margin: 10px 0; break-inside: avoid; font-size: 12.5px; }
.cmp-table th { background: ${activeTheme.primary}; color: #fff; padding: 8px; border: 1px solid #94A3B8; }
.cmp-table td { padding: 7px 9px; border: 1px solid #CBD5E1; }
.bank-block, .exam-block { margin-top: 18px; border: 2px solid ${activeTheme.primary}; border-radius: 16px; padding: 16px; }
.bank-title { background: ${activeTheme.accent}; color: #fff; padding: 9px 16px; border-radius: 10px; font-weight: 900; font-size: 16px; margin-bottom: 12px; }
.exam-head { text-align: center; background: ${activeTheme.primary}; color: #fff; padding: 14px; border-radius: 12px; margin-bottom: 14px; }
.exam-head h2 { margin: 0 0 4px; color: #FEF08A; }
.badge { display: inline-block; background: ${activeTheme.primary}; color: #fff; font-size: 10.5px; padding: 1px 7px; border-radius: 6px; margin-left: 5px; font-weight: 800; }
.opts { display: flex; flex-wrap: wrap; gap: 14px; margin: 4px 0; font-weight: 700; color: #334155; }
.ans { color: #047857; font-weight: 800; font-size: 12px; margin-top: 3px; }
.marks { color: ${activeTheme.accent}; font-size: 13px; }
.page-break { page-break-before: always; }
</style>
</head>
<body>
  <div class="cover">
    <div><span class="series">${esc(seriesName)}</span></div>
    <div>
      <h1>${esc(book.bookTitle)}</h1>
      <h2>${esc(book.unitTitle)}</h2>
      <div class="meta">${esc(subject)} &nbsp;•&nbsp; ${esc(grade)}</div>
    </div>
    ${book.introMessage ? `<div class="intro">${esc(book.introMessage)}</div>` : ""}
    <div class="footer">إعداد وتقديم: ${esc(teacherName)}${phoneNote ? ` &nbsp;|&nbsp; ${esc(phoneNote)}` : ""}</div>
  </div>
  ${lessonsHtml}
  ${unitBankHtml}
  ${examHtml}
</body>
</html>`;
  }

  function handlePrintPDF() {
    const html = buildPrintableBookHTML();
    if (!html) return;
    const win = window.open("", "_blank");
    if (!win) {
      setErrMsg("اسمح للمتصفح بفتح نافذة الطباعة أو استخدم زر تنزيل HTML.");
      return;
    }
    win.document.write(html);
    win.document.close();
    setTimeout(() => win.print(), 650);
  }

  function handleDownloadHTML() {
    const html = buildPrintableBookHTML();
    if (!html) return;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(book?.bookTitle || "teacher-masterbook").replace(/[\\/:*?"<>|]/g, "").slice(0, 40)}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  }

  return (
    <main className="min-h-screen bg-[#070b14] text-white pb-16">
      <header className="sticky top-0 z-40 bg-[#0b1120]/95 backdrop-blur border-b border-[#1e2d4a] px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard"
            className="w-9 h-9 rounded-xl bg-[#111a2e] border border-[#2a3f66] flex items-center justify-center text-slate-300 hover:text-amber-300"
          >
            <ArrowRight className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-black text-white">
                مصنع الكتب والملازم PRO
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-black">
                v10.2
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              حوّل كتاب المدرسة إلى كتابك الشخصي الفاخر (شرح + رسومات + أسئلة + امتحانات)
            </p>
          </div>
        </div>
        {book && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrintPDF}
              className="px-3 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow"
            >
              <Printer className="w-4 h-4" />
              <span>حفظ PDF (A4)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadHTML}
              className="px-3 py-2 rounded-xl bg-[#111a2e] border border-[#2a3f66] text-slate-200 font-bold text-xs flex items-center gap-1"
            >
              <Download className="w-4 h-4" />
              <span>HTML</span>
            </button>
          </div>
        )}
      </header>

      <div className="max-w-4xl mx-auto px-3 sm:px-6 pt-4 flex flex-col gap-4">
        {errMsg && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-xs text-rose-200 font-bold">
            {errMsg}
          </div>
        )}

        {/* Setup Card */}
        <section className="bg-[#111a2e] border border-[#1e2d4a] rounded-3xl p-4 sm:p-5 flex flex-col gap-3.5">
          <div className="flex items-center gap-2 text-amber-300 font-black text-sm">
            <BookOpen className="w-4 h-4" />
            <span>1. ارفع كتاب المدرسة واضبط هوية كتابك الشخصي</span>
          </div>

          <label className="rounded-2xl border-2 border-dashed border-emerald-500/40 bg-[#0b1120] p-4 flex items-center justify-center gap-2.5 cursor-pointer hover:border-amber-400 transition">
            <FileUp className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="text-xs font-bold text-slate-200 truncate">
              {pdfFile
                ? `✅ ${pdfFile.name} (${(pdfFile.size / (1024 * 1024)).toFixed(1)} MB)`
                : "اضغط لاختيار كتاب المدرسة PDF (يدعم حتى 500MB)"}
            </span>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>

          <textarea
            rows={3}
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder="أو الصق هنا نص الدروس من الكتاب لو مش حابب ترفع PDF..."
            className="w-full rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={seriesName}
              onChange={(e) => setSeriesName(e.target.value)}
              placeholder="اسم السلسلة (مثال: سلسلة الملك)"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              placeholder="اسم المدرس"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              value={bookTitle}
              onChange={(e) => setBookTitle(e.target.value)}
              placeholder="عنوان الكتاب"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
              placeholder="أرقام صفحات الوحدة أو الدرس (مثال: 5-14 لأدق وأسرع نتيجة)"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="المادة"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder="الصف الدراسي"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              value={phoneNote}
              onChange={(e) => setPhoneNote(e.target.value)}
              placeholder="رقم التواصل على الغلاف (اختياري)"
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
            />
            <select
              value={lessonCount}
              onChange={(e) => setLessonCount(Number(e.target.value))}
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-3 py-2 text-xs text-white"
            >
              <option value={1}>درس واحد مفصّل جداً + أسئلة شاملة</option>
              <option value={2}>درسان متكاملان + تدريبات + امتحان وحدة</option>
              <option value={3}>3 دروس متكاملة + تدريبات + امتحان وحدة</option>
              <option value={4}>وحدة كاملة (4 دروس + بنك أسئلة + امتحان)</option>
            </select>
          </div>

          {/* Theme + Font Pickers */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {BOOK_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeId(t.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black border transition ${
                  themeId === t.id
                    ? "bg-amber-400/20 border-amber-400 text-amber-200"
                    : "bg-[#0b1120] border-[#1e2d4a] text-slate-400"
                }`}
              >
                {t.label}
              </button>
            ))}
            <select
              value={fontName}
              onChange={(e) => setFontName(e.target.value)}
              className="rounded-xl bg-[#0b1120] border border-[#2a3f66] px-2.5 py-1.5 text-[11px] text-white"
            >
              {BOOK_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  خط: {f.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowAnswers((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 ${
                showAnswers
                  ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                  : "bg-[#0b1120] border-[#1e2d4a] text-slate-400"
              }`}
            >
              {showAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>نموذج الإجابة</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleBuildBook}
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-l from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{progressMsg || "جاري تأليف كتابك الشخصي..."}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>📚 حوّل كتاب المدرسة إلى كتابي الشخصي الفاخر</span>
              </>
            )}
          </button>
          {loading && (
            <div className="flex flex-col gap-1.5">
              <div className="w-full h-2 rounded-full bg-[#0b1120] border border-[#1e2d4a] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-l from-amber-400 to-emerald-400 transition-all duration-500"
                  style={{ width: `${Math.max(8, progressPct)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-bold">
                <span>يظهر كل درس فور انتهائه بالأسفل (بدون انتظار أو Timeout)</span>
                <span className="text-amber-300">{progressPct}%</span>
              </div>
            </div>
          )}
        </section>

        {/* Live Book Preview */}
        {book && (
          <section className="bg-white text-slate-900 rounded-3xl p-5 sm:p-8 shadow-2xl border-4 border-amber-400/50 flex flex-col gap-6">
            {/* Cover Banner */}
            <div
              style={{
                background: `linear-gradient(135deg, ${activeTheme.primary}, #0F172A)`,
                borderColor: activeTheme.accent,
              }}
              className="rounded-2xl p-6 text-center text-white border-2 flex flex-col items-center gap-2"
            >
              <span
                style={{ backgroundColor: activeTheme.accent }}
                className="px-4 py-1 rounded-full text-xs font-black"
              >
                {seriesName}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-amber-200 mt-1">
                {book.bookTitle}
              </h2>
              <p className="text-sm font-bold text-slate-200">{book.unitTitle}</p>
              <p className="text-xs text-amber-300 font-bold">
                {subject} • {grade} • إعداد: {teacherName}
              </p>
            </div>

            {/* Lessons Summary + Preview */}
            {book.lessons.map((ls, li) => (
              <div key={li} className="flex flex-col gap-4 border-b border-slate-200 pb-6">
                <div
                  style={{
                    backgroundColor: activeTheme.primary,
                    borderRightColor: activeTheme.accent,
                  }}
                  className="rounded-xl px-4 py-3 text-white border-r-8"
                >
                  <div className="text-[11px] font-bold text-amber-300">
                    {ls.lessonNumber}
                  </div>
                  <h3 className="text-lg font-black">{ls.lessonTitle}</h3>
                </div>

                {(ls.sections || []).map((sec, si) => (
                  <div key={si} className="flex flex-col gap-2.5 bg-slate-50 rounded-2xl p-4 border border-slate-200">
                    <h4
                      style={{ color: activeTheme.primary }}
                      className="font-black text-base"
                    >
                      {sec.sectionTitle}
                    </h4>
                    <ul className="list-disc pr-5 text-sm space-y-1">
                      {(sec.explanation || []).map((pt, pi) => (
                        <li key={pi}>{pt}</li>
                      ))}
                    </ul>
                    <div
                      dangerouslySetInnerHTML={{
                        __html: buildSectionDiagramSVG(
                          sec.diagramCaption || sec.sectionTitle,
                          sec.diagramNodes || [],
                          activeTheme.primary,
                          activeTheme.accent
                        ),
                      }}
                    />
                    {sec.goldenRule && (
                      <div
                        style={{
                          backgroundColor: activeTheme.softBg,
                          borderColor: activeTheme.border,
                        }}
                        className="rounded-xl border-2 p-3 text-xs font-bold"
                      >
                        ★ القاعدة الذهبية: {sec.goldenRule}
                      </div>
                    )}
                    {sec.partDrill && sec.partDrill.length > 0 && (
                      <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs">
                        <div className="font-black text-amber-900 mb-1.5">
                          ⚡ تدريب فوري على هذا الجزء ({sec.partDrill.length} أسئلة):
                        </div>
                        <ol className="list-decimal pr-4 space-y-1.5">
                          {sec.partDrill.map((d, di) => (
                            <li key={di}>
                              <span className="font-bold">[{d.type}]</span> {d.q}
                              {showAnswers && (
                                <div className="text-emerald-700 font-bold">
                                  ✓ {d.answer}
                                </div>
                              )}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                ))}

                {ls.lessonBank && (
                  <div className="rounded-2xl border-2 border-slate-800 p-4 text-xs flex flex-col gap-2">
                    <div className="font-black text-sm flex items-center gap-1.5 text-slate-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>
                        بنك أسئلة الدرس جاهز للطباعة: (
                        {(ls.lessonBank.mcq?.length || 0) +
                          (ls.lessonBank.trueFalse?.length || 0) +
                          (ls.lessonBank.essay?.length || 0) +
                          (ls.lessonBank.compareQs?.length || 0)}{" "}
                        سؤال متنوع)
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {book.unitExam && (
              <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-500 p-4 text-xs font-bold text-emerald-950 flex items-center justify-between flex-wrap gap-2">
                <span>
                  🏆 {book.unitExam.title} — {book.unitExam.totalMarks} درجة ({book.unitExam.duration}) + بنك أسئلة الوحدة جاهز بالكامل!
                </span>
                <button
                  type="button"
                  onClick={handlePrintPDF}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة / حفظ الكتاب PDF (A4)</span>
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
