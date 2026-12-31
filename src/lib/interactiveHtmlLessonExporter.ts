/**
 * Interactive Standalone HTML Lesson Exporter (v15.0 / v135)
 * Turns any OstazMotion PRO PowerPoint deck into a 100% offline-ready, mobile-first
 * interactive Arabic RTL web course (.html) with clickable quizzes, live scoring,
 * and "Test Yourself" blur-to-reveal study mode — ready to share on WhatsApp & Telegram.
 */

export interface ExportableDeckSlide {
  layout: string;
  title: string;
  subtitle?: string;
  speaker_notes?: string;
  content?: Record<string, unknown>;
}

export interface ExportableThemeSpec {
  id?: string;
  bgHex: string;
  cardHex: string;
  accentHex: string;
  inkHex: string;
  subHex: string;
  isLight?: boolean;
}

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildInteractiveHtmlLesson(params: {
  deckTitle: string;
  subject: string;
  grade: string;
  brandName: string;
  slides: ExportableDeckSlide[];
  theme: ExportableThemeSpec;
}): string {
  const safeTitle = escapeHtml(params.deckTitle || params.slides[0]?.title || "درس تفاعلي");
  const safeSubject = escapeHtml(params.subject || "مادة دراسية");
  const safeGrade = escapeHtml(params.grade || "");
  const safeBrand = escapeHtml(params.brandName || "أستاذ موشن PRO");

  const payload = JSON.stringify({
    deckTitle: params.deckTitle || params.slides[0]?.title || "درس تفاعلي",
    subject: params.subject || "",
    grade: params.grade || "",
    brandName: params.brandName || "أستاذ موشن PRO",
    theme: {
      bg: params.theme.bgHex || "#0B1120",
      card: params.theme.cardHex || "#111A2E",
      accent: params.theme.accentHex || "#F59E0B",
      ink: params.theme.inkHex || "#F8FAFC",
      sub: params.theme.subHex || "#94A3B8",
      isLight: Boolean(params.theme.isLight),
    },
    slides: params.slides.map((s) => ({
      layout: s.layout || "bullets",
      title: s.title || "",
      subtitle: s.subtitle || "",
      notes: s.speaker_notes || "",
      content: s.content || {},
    })),
  }).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<title>${safeTitle} — ${safeBrand}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800;900&display=swap" rel="stylesheet" />
<style>
  :root {
    --bg: ${escapeHtml(params.theme.bgHex || "#0B1120")};
    --card: ${escapeHtml(params.theme.cardHex || "#111A2E")};
    --accent: ${escapeHtml(params.theme.accentHex || "#F59E0B")};
    --ink: ${escapeHtml(params.theme.inkHex || "#F8FAFC")};
    --sub: ${escapeHtml(params.theme.subHex || "#94A3B8")};
    --border: ${params.theme.isLight ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.12)"};
  }
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
  body {
    font-family: 'Cairo', system-ui, -apple-system, sans-serif;
    background: var(--bg);
    color: var(--ink);
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    overflow-x: hidden;
  }
  header {
    position: sticky; top: 0; z-index: 30;
    background: ${params.theme.isLight ? "rgba(255,255,255,0.92)" : "rgba(11,17,32,0.92)"};
    backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--border);
    padding: 10px 14px;
    display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  }
  .brand-pill { display: flex; align-items: center; gap: 8px; font-weight: 900; font-size: 13px; }
  .badge { background: color-mix(in srgb, var(--accent) 20%, transparent); color: var(--accent); border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent); padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; }
  .controls { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .btn {
    border: 1px solid var(--border); background: var(--card); color: var(--ink);
    padding: 6px 12px; border-radius: 12px; font-family: inherit; font-size: 12px; font-weight: 800; cursor: pointer; transition: .18s;
  }
  .btn:hover { transform: translateY(-1px); border-color: var(--accent); }
  .btn.active { background: var(--accent); color: #0b1120; border-color: var(--accent); }
  .progress-wrap { height: 4px; width: 100%; background: var(--border); }
  .progress-bar { height: 100%; background: var(--accent); width: 0%; transition: width .25s ease; }
  main { flex: 1; width: 100%; max-width: 960px; margin: 0 auto; padding: 16px 14px 96px; display: flex; flex-direction: column; gap: 14px; }
  .slide-card {
    background: var(--card); border: 1px solid var(--border); border-radius: 26px;
    padding: 22px 20px; box-shadow: 0 18px 45px rgba(0,0,0,0.22);
    animation: fadeIn .28s ease;
  }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  .slide-meta { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--sub); margin-bottom: 12px; }
  .slide-title { font-size: clamp(22px, 4.5vw, 34px); font-weight: 900; line-height: 1.3; margin-bottom: 8px; }
  .slide-sub { font-size: 15px; color: var(--sub); font-weight: 700; margin-bottom: 16px; }
  .scene-img { width: 100%; max-height: 280px; object-fit: cover; border-radius: 18px; border: 1px solid var(--border); margin-bottom: 16px; }
  .bullets { display: flex; flex-direction: column; gap: 10px; }
  .bullet-item {
    background: ${params.theme.isLight ? "rgba(15,23,42,0.04)" : "rgba(255,255,255,0.05)"};
    border: 1px solid var(--border); border-right: 4px solid var(--accent);
    border-radius: 16px; padding: 12px 14px; font-size: 16px; font-weight: 700; line-height: 1.65;
    display: flex; align-items: flex-start; gap: 10px; transition: .2s;
  }
  .bullet-num { min-width: 28px; height: 28px; border-radius: 50%; background: var(--accent); color: #0b1120; display: grid; place-items: center; font-size: 13px; font-weight: 900; margin-top: 2px; }
  .study-blur .revealable { filter: blur(7px); user-select: none; cursor: pointer; transition: filter .2s; }
  .study-blur .revealable.revealed { filter: none; }
  .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
  .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
  .stat-box { background: ${params.theme.isLight ? "rgba(15,23,42,0.04)" : "rgba(255,255,255,0.05)"}; border: 1px solid var(--border); border-top: 4px solid var(--accent); border-radius: 18px; padding: 18px 14px; text-align: center; }
  .stat-val { font-size: 32px; font-weight: 900; color: var(--accent); }
  .stat-lbl { font-size: 14px; font-weight: 700; margin-top: 6px; color: var(--ink); }
  .rule-box { background: color-mix(in srgb, var(--accent) 12%, transparent); border: 2px solid var(--accent); border-radius: 20px; padding: 20px; font-size: 19px; font-weight: 900; line-height: 1.7; text-align: center; }
  .quiz-opt {
    width: 100%; text-align: right; padding: 14px 16px; border-radius: 16px;
    border: 2px solid var(--border); background: ${params.theme.isLight ? "#fff" : "rgba(255,255,255,0.04)"};
    color: var(--ink); font-family: inherit; font-size: 16px; font-weight: 800; cursor: pointer; transition: .18s;
  }
  .quiz-opt:hover { border-color: var(--accent); }
  .quiz-opt.correct { background: rgba(16,185,129,0.18); border-color: #10B981; color: #10B981; }
  .quiz-opt.wrong { background: rgba(244,63,94,0.18); border-color: #F43F5E; color: #F43F5E; }
  .notes-box { background: ${params.theme.isLight ? "rgba(15,23,42,0.04)" : "rgba(255,255,255,0.04)"}; border: 1px dashed var(--border); border-radius: 16px; padding: 12px 14px; font-size: 13px; color: var(--sub); line-height: 1.7; }
  table { width: 100%; border-collapse: collapse; overflow: hidden; border-radius: 14px; }
  th, td { border: 1px solid var(--border); padding: 10px 12px; text-align: right; font-size: 14px; }
  th { background: color-mix(in srgb, var(--accent) 22%, transparent); font-weight: 900; }
  footer {
    position: fixed; bottom: 0; left: 0; right: 0; z-index: 30;
    background: ${params.theme.isLight ? "rgba(255,255,255,0.95)" : "rgba(11,17,32,0.95)"};
    backdrop-filter: blur(12px); border-top: 1px solid var(--border);
    padding: 10px 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px;
  }
  .nav-btn { padding: 10px 18px; border-radius: 14px; font-family: inherit; font-weight: 900; font-size: 13px; cursor: pointer; border: 1px solid var(--border); background: var(--card); color: var(--ink); }
  .nav-btn.primary { background: var(--accent); color: #0b1120; border-color: var(--accent); }
  .nav-btn:disabled { opacity: .4; cursor: not-allowed; }
  .score-pill { font-size: 12px; font-weight: 900; color: #10B981; }
</style>
</head>
<body>
<header>
  <div class="brand-pill">
    <span>🎓 ${safeBrand}</span>
    <span class="badge">${safeSubject}${safeGrade ? " • " + safeGrade : ""}</span>
  </div>
  <div class="controls">
    <span id="scorePill" class="score-pill"></span>
    <button id="studyBtn" class="btn" type="button">🧠 وضع اختبر نفسك</button>
    <button id="notesBtn" class="btn" type="button">📝 شرح المدرس</button>
  </div>
</header>
<div class="progress-wrap"><div id="progressBar" class="progress-bar"></div></div>
<main id="stage"></main>
<footer>
  <button id="prevBtn" class="nav-btn" type="button">→ السابقة</button>
  <div id="counter" style="font-weight:900;font-size:13px;color:var(--sub);">1 / 1</div>
  <button id="nextBtn" class="nav-btn primary" type="button">التالية ←</button>
</footer>
<script>
const DATA = ${payload};
let idx = 0;
let studyMode = false;
let showNotes = true;
const answeredQuiz = {};
let score = 0;
let totalQuiz = DATA.slides.filter(s => s.layout === "quiz").length;

function esc(t){ return String(t||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

function render(){
  const s = DATA.slides[idx];
  const c = s.content || {};
  document.getElementById("progressBar").style.width = Math.round(((idx+1)/DATA.slides.length)*100) + "%";
  document.getElementById("counter").textContent = (idx+1) + " / " + DATA.slides.length;
  document.getElementById("prevBtn").disabled = idx === 0;
  document.getElementById("nextBtn").disabled = idx === DATA.slides.length - 1;
  document.getElementById("scorePill").textContent = totalQuiz > 0 ? ("🏆 نتيجتك: " + score + " / " + totalQuiz) : "";

  let body = "";
  if (c.sceneBgUrl) {
    body += '<img class="scene-img" src="' + esc(c.sceneBgUrl) + '" alt="رسم توضيحي" />';
  }

  if (s.layout === "quiz") {
    const opts = Array.isArray(c.quizOpts) ? c.quizOpts : [];
    const correctIdx = Number(c.quizCorrect || 0);
    const picked = answeredQuiz[idx];
    body += '<div style="font-size:19px;font-weight:900;margin-bottom:12px;">❓ ' + esc(c.quizQ || s.title) + '</div>';
    body += '<div class="bullets">';
    opts.forEach((o, oi) => {
      let cls = "quiz-opt";
      if (picked !== undefined) {
        if (oi === correctIdx) cls += " correct";
        else if (oi === picked) cls += " wrong";
      }
      body += '<button type="button" class="' + cls + '" onclick="pickQuiz(' + oi + ',' + correctIdx + ')">' + (oi+1) + '. ' + esc(o) + '</button>';
    });
    body += '</div>';
    if (picked !== undefined) {
      body += '<div style="margin-top:12px;font-weight:900;font-size:15px;color:' + (picked === correctIdx ? '#10B981' : '#F43F5E') + ';">' +
        (picked === correctIdx ? '🎉 إجابة صحيحة ممتازة!' : '💡 الإجابة الصحيحة هي: ' + esc(opts[correctIdx] || "")) + '</div>';
    }
  } else if (s.layout === "stats" && Array.isArray(c.stats)) {
    body += '<div class="grid-3">';
    c.stats.forEach(st => {
      body += '<div class="stat-box"><div class="stat-val revealable" onclick="this.classList.toggle(\\'revealed\\')">' + esc(st.value) + '</div><div class="stat-lbl">' + esc(st.label) + '</div></div>';
    });
    body += '</div>';
  } else if (s.layout === "compare") {
    const lPts = Array.isArray(c.leftPoints) ? c.leftPoints : [];
    const rPts = Array.isArray(c.rightPoints) ? c.rightPoints : [];
    body += '<div class="grid-2">';
    body += '<div class="slide-card" style="padding:14px;"><h3 style="color:var(--accent);margin-bottom:10px;">' + esc(c.rightTitle || "المقارنة الأولى") + '</h3><div class="bullets">' + rPts.map((p,i)=>'<div class="bullet-item"><span class="bullet-num">'+(i+1)+'</span><span class="revealable" onclick="this.classList.toggle(\\'revealed\\')">'+esc(p)+'</span></div>').join("") + '</div></div>';
    body += '<div class="slide-card" style="padding:14px;"><h3 style="color:#38BDF8;margin-bottom:10px;">' + esc(c.leftTitle || "المقارنة الثانية") + '</h3><div class="bullets">' + lPts.map((p,i)=>'<div class="bullet-item"><span class="bullet-num">'+(i+1)+'</span><span class="revealable" onclick="this.classList.toggle(\\'revealed\\')">'+esc(p)+'</span></div>').join("") + '</div></div>';
    body += '</div>';
  } else if (s.layout === "table" && Array.isArray(c.headers)) {
    body += '<div style="overflow-x:auto;"><table><thead><tr>' + c.headers.map(h=>'<th>'+esc(h)+'</th>').join("") + '</tr></thead><tbody>';
    (Array.isArray(c.rows) ? c.rows : []).forEach(r => {
      body += '<tr>' + (Array.isArray(r) ? r : []).map(cell=>'<td class="revealable" onclick="this.classList.toggle(\\'revealed\\')">'+esc(cell)+'</td>').join("") + '</tr>';
    });
    body += '</tbody></table></div>';
  } else if (s.layout === "rule") {
    body += '<div class="rule-box revealable" onclick="this.classList.toggle(\\'revealed\\')">⭐ ' + esc(c.rule || s.subtitle || s.title) + '</div>';
    if (c.example) body += '<div class="notes-box" style="margin-top:12px;">💡 مثال تطبيقي: ' + esc(c.example) + '</div>';
  } else {
    const arr = c.bullets || c.steps || c.branches || c.takeaways || [];
    if (Array.isArray(arr) && arr.length) {
      body += '<div class="bullets">' + arr.map((b, i) => '<div class="bullet-item"><span class="bullet-num">'+(i+1)+'</span><span class="revealable" onclick="this.classList.toggle(\\'revealed\\')">'+esc(typeof b === "string" ? b : (b.text || b.title || JSON.stringify(b)))+'</span></div>').join("") + '</div>';
    }
  }

  let notesHtml = "";
  if (showNotes && s.notes) {
    notesHtml = '<div class="notes-box">🎙️ <strong>شرح المدرس:</strong> ' + esc(s.notes) + '</div>';
  }

  document.getElementById("stage").innerHTML =
    '<div class="slide-card ' + (studyMode ? 'study-blur' : '') + '">' +
      '<div class="slide-meta"><span>شريحة ' + (idx+1) + ' من ' + DATA.slides.length + '</span><span>' + esc(DATA.brandName) + '</span></div>' +
      '<h1 class="slide-title">' + esc(s.title) + '</h1>' +
      (s.subtitle ? '<p class="slide-sub">' + esc(s.subtitle) + '</p>' : '') +
      body +
    '</div>' + notesHtml;
}

window.pickQuiz = function(oi, correctIdx){
  if (answeredQuiz[idx] !== undefined) return;
  answeredQuiz[idx] = oi;
  if (oi === correctIdx) score++;
  render();
};

document.getElementById("prevBtn").onclick = () => { if (idx > 0) { idx--; render(); window.scrollTo(0,0); } };
document.getElementById("nextBtn").onclick = () => { if (idx < DATA.slides.length - 1) { idx++; render(); window.scrollTo(0,0); } };
document.getElementById("studyBtn").onclick = (e) => { studyMode = !studyMode; e.target.classList.toggle("active", studyMode); render(); };
document.getElementById("notesBtn").onclick = (e) => { showNotes = !showNotes; e.target.classList.toggle("active", showNotes); render(); };
document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") document.getElementById("nextBtn").click();
  if (e.key === "ArrowRight") document.getElementById("prevBtn").click();
});
let touchX = null;
document.addEventListener("touchstart", e => { touchX = e.touches[0].clientX; });
document.addEventListener("touchend", e => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  touchX = null;
  if (Math.abs(dx) < 55) return;
  if (dx > 0) document.getElementById("nextBtn").click();
  else document.getElementById("prevBtn").click();
});
render();
</script>
</body>
</html>`;
}
