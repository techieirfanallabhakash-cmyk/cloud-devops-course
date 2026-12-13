/* Cloud & DevOps + AI: 180-Day Course App (v3)
   Plain JavaScript, no libraries. Progress is saved in this browser (localStorage).
   Use More > Export backup to keep a copy of your progress. */
(function () {
  "use strict";
  var KEY = "cdc180-v1";              // same key as v2, so old progress still loads
  var TOTAL = 180;
  var LV = window.LV || {}; var L = window.L, PH = window.PHASES, AI = window.AI, AIL = window.AIL || [], EN = window.EN, QX = window.QX || {}, IV = window.IV || [], RICH = window.RICH || {}, TS = window.TS || [], HI = window.HI || {}, PROJ = window.PROJ || [];
  var CHECKS = [["learn", "Read the Learn points"], ["cmds", "Typed every command myself"], ["practice", "Finished the practice task"], ["quiz", "Answered all 3 quiz questions"], ["ai", "AI track (30 min)"], ["english", "English practice (15 min)"], ["cards", "Did today's flashcards"]];
  var BOX_DAYS = [0, 1, 3, 7, 16, 35];  // spaced repetition: days until next review for each box
  var NEW_PER_DAY = 15;

  /* ---------- storage ---------- */
  function blank() { return { done: {}, notes: {}, checks: {}, quiz: {}, lq: {}, cards: {}, cardLog: {}, drill: { ok: 0, total: 0 }, aiDone: {}, iv: {}, ts: {}, ev: [], hard: {}, hindi: true, proj: {}, name: "", theme: "dark", lv: {}, step: {}, exp: {}, rub: {}, su: {}, lastBak: "", timer: null }; }
  var S = blank();
  try { var raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
  if (!S.drill) S.drill = { ok: 0, total: 0 };
  if (S.hindi === undefined) S.hindi = true;
  ["ts", "hard", "proj", "lv", "step", "exp", "rub", "su"].forEach(function (k) { if (!S[k]) S[k] = {}; }); if (!S.ev) S.ev = [];
  function logEv(k, day, ok) { S.ev.push({ t: today(), k: k, d: day || 0, ok: !!ok }); if (S.ev.length > 4000) S.ev = S.ev.slice(-4000); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------- build the 180 days ---------- */
  var DAYS = [null], li = 0;
  for (var n = 1; n <= TOTAL; n++) {
    var type = n === TOTAL ? "final" : (n % 7 === 0 ? "rev" : "lesson");
    var d = { n: n, type: type, week: Math.ceil(n / 7), dow: (n - 1) % 7 };
    if (type === "lesson") { d.li = li; d.L = L[li]; li++; }
    d.ph = PH.filter(function (p) { return n >= p.from && n <= p.to; })[0];
    DAYS.push(d);
  }
  function lessonQs(d) { // the 3 questions of a lesson day: original + 2 harder
    var x = d.L, out = [[x.q[0], x.q[1], x.q[2], ""]];
    (QX[d.li] || []).forEach(function (q) { out.push(q); });
    return out;
  }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(sel) { return document.querySelector(sel); }
  function ymd(t) { return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0"); }
  function today() { return ymd(new Date()); }
  function addDays(n) { var t = new Date(); t.setDate(t.getDate() + n); return ymd(t); }
  function doneCount() { return Object.keys(S.done).length; }
  function currentDay() { for (var i = 1; i <= TOTAL; i++) if (!S.done[i]) return i; return TOTAL; }
  function weekDays(w) { var a = []; for (var i = (w - 1) * 7 + 1; i <= Math.min(w * 7, TOTAL); i++) a.push(DAYS[i]); return a; }
  function weekLessons(w) { return weekDays(w).filter(function (d) { return d.type === "lesson"; }); }
  function phasePill(p) { return '<span class="pill ph" style="background:' + p.color + '">Phase ' + p.n + ": " + esc(p.name) + "</span>"; }
  function toast(msg) { var t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }
  function list(a) { return '<ul class="learn">' + a.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>"; }
  function streak() {
    var dates = {};
    Object.keys(S.done).forEach(function (k) { dates[S.done[k]] = 1; });
    Object.keys(S.cardLog).forEach(function (k) { dates[k] = 1; });
    var c = 0, t = new Date();
    if (!dates[today()]) t.setDate(t.getDate() - 1);
    while (dates[ymd(t)]) { c++; t.setDate(t.getDate() - 1); }
    return c;
  }
  function quizAvg() {
    var k = Object.keys(S.quiz); if (!k.length) return "–";
    var s = 0; k.forEach(function (x) { s += S.quiz[x].score / S.quiz[x].total; });
    return Math.round(s / k.length * 100) + "%";
  }
  function reachedLessons() { var cd = currentDay(); return DAYS.filter(function (d) { return d && d.type === "lesson" && d.n <= cd; }); }
  function reachedWeeks() { return Math.min(26, DAYS[currentDay()].week); }

  /* ---------- flashcards (spaced repetition) ---------- */
  function cmdHint(meaning) { // describe a command without showing its words
    return String(meaning).split(" · ").map(function (p) { var i = p.indexOf(" = "); return i > 0 ? p.slice(i + 3) : p; }).join(" · ");
  }
  function maskCmd(cmd, meaning) { // show the command with its key words hidden as ____
    var keys = {};
    String(meaning).split(" · ").forEach(function (p) { var i = p.indexOf(" = "); if (i > 0) p.slice(0, i).split(/\s+/).forEach(function (t) { if (t) keys[t] = 1; }); });
    var toks = String(cmd).split(/(\s+)/), hit = false;
    var out = toks.map(function (t) { if (keys[t]) { hit = true; return "____"; } return t; });
    if (!hit) out = toks.map(function (t) { return /^[A-Za-z-][A-Za-z0-9_-]*$/.test(t) && !/^[A-Z][A-Z_-]+$/.test(t) ? "____" : t; }); // hide command words, keep paths, values and placeholders
    return out.join("");
  }
  var DECK = null;
  function buildDeck() {
    var cards = [];
    DAYS.forEach(function (d) {
      if (!d || d.type !== "lesson") return;
      var x = d.L;
      cards.push({ id: "g" + d.li, day: d.n, kind: "Concept", front: "Day " + d.n + ": " + x.t + "\nWhat is the key idea to remember?", back: x.g });
      (x.c || []).forEach(function (c, k) {
        cards.push({ id: "c" + d.li + "-" + k, day: d.n, kind: "Command", front: cmdHint(c[1]) + "\n(Where: " + x.sh + ")", tpl: c[0].indexOf("\n") < 0 ? maskCmd(c[0], c[1]) : "", back: c[0], code: true, ps: /PowerShell/.test(x.sh) });
      });
    });
    AIL.forEach(function (a, w) {
      (a.terms || []).forEach(function (t, k) {
        cards.push({ id: "t" + w + "-" + k, day: w * 7 + 1, kind: "AI word", front: "AI: what does '" + t[0] + "' mean?", back: t[1] });
      });
    });
    IV.forEach(function (q, i) {
      var day = q[0] === 0 ? 1 : PH[q[0] - 1].from;
      cards.push({ id: "i" + i, day: day, kind: "Interview", front: q[1], back: q[2] });
    });
    return cards;
  }
  function deck() { if (!DECK) DECK = buildDeck(); return DECK; }
  function unlockedCards() { var cd = currentDay(); return deck().filter(function (c) { return c.day <= cd; }); }
  function dueCards() {
    var t = today(), due = [], fresh = [];
    var newToday = S.cardLog[t] ? (S.cardLog[t].newSeen || 0) : 0;
    unlockedCards().forEach(function (c) {
      var st = S.cards[c.id];
      if (!st) fresh.push(c); else if (st.due <= t) due.push(c);
    });
    return due.concat(fresh.slice(0, Math.max(0, NEW_PER_DAY - newToday)));
  }
  function learnedCount(filter) { return unlockedCards().filter(function (c) { var s = S.cards[c.id]; return (!filter || filter(c)) && s && s.box >= 3; }).length; }
  function gradeCard(id, good) {
    var st = S.cards[id], t = today(), isNew = !st;
    st = st || { box: 0, due: t };
    st.box = good ? Math.min(5, st.box + 1) : 1;
    if (!good) st.lapses = (st.lapses || 0) + 1;
    var cd0 = deck().filter(function (c) { return c.id === id; })[0]; logEv("card", cd0 ? cd0.day : 0, good);
    st.due = addDays(BOX_DAYS[st.box]);
    S.cards[id] = st;
    var log = S.cardLog[t] || { n: 0, newSeen: 0 };
    log.n++; if (isNew) log.newSeen++;
    S.cardLog[t] = log; save();
  }

  /* ---------- XP, levels, badges, mastery ---------- */
  function xp() {
    var x = doneCount() * 50;
    Object.keys(S.quiz).forEach(function (k) { x += S.quiz[k].score * 5; });
    Object.keys(S.lq).forEach(function (k) { if (S.lq[k].ok) x += 5; });
    Object.keys(S.cardLog).forEach(function (k) { x += (S.cardLog[k].n || 0) * 2; });
    x += projDone() * 200;
    Object.keys(S.lv).forEach(function (k) { if (S.lv[k].ok) x += k.charAt(0) === "v" ? 10 : 5; });
    Object.keys(S.step).forEach(function (k) { var st = S.step[k]; if (st.tk) x += 40; if (st.su) x += 10; });
    x += S.drill.ok * 5 + Object.keys(S.aiDone).length * 40 + Object.keys(S.iv).filter(function (k) { return S.iv[k]; }).length * 10;
    return x;
  }
  var LEVELS = ["Beginner", "Explorer", "Terminal user", "Linux operator", "Scripter", "Git pro", "Pythonista", "Cloud builder", "Container captain", "Pipeline engineer", "Cluster pilot", "Job ready", "DevOps engineer"];
  function level(x) { var lv = Math.floor(Math.sqrt(x / 120)); return Math.min(lv, LEVELS.length - 1); }
  function levelRange(lv) { return [lv * lv * 120, (lv + 1) * (lv + 1) * 120]; }
  function phaseMastery(p) {
    var lessons = DAYS.filter(function (d) { return d && d.type === "lesson" && d.n >= p.from && d.n <= p.to; });
    var days = 0, qOk = 0, qTot = 0;
    for (var i = p.from; i <= p.to; i++) if (S.done[i] && assessed(i)) days++;
    lessons.forEach(function (d) { lessonQs(d).forEach(function (q, k) { qTot++; var a = S.lq["t" + d.n + "-" + k]; if (a && a.ok) qOk++; }); });
    var ids = {}; lessons.forEach(function (d) { ids[d.n] = 1; });
    var cs = deck().filter(function (c) { return ids[c.day] && (c.kind === "Command" || c.kind === "Concept"); });
    var learned = cs.filter(function (c) { var s = S.cards[c.id]; return s && s.box >= 3; }).length;
    var a = days / (p.to - p.from + 1), b = qTot ? qOk / qTot : 0, c2 = cs.length ? learned / cs.length : 0;
    return Math.round((a * 0.4 + b * 0.3 + c2 * 0.3) * 100);
  }
  function assessed(n) { // a day only counts for mastery if its quiz was really done
    var d = DAYS[n]; if (d.type !== "lesson") return !!S.quiz[n];
    return lessonQs(d).every(function (q, k) { return S.lq["t" + n + "-" + k]; });
  }
  function projDone() { return PROJ.filter(function (p) { return (S.proj[p.n] || {}).done; }).length; }
  function jobReady() { var s = 0; PH.forEach(function (p) { s += phaseMastery(p) * (p.to - p.from + 1); }); return Math.round((s / TOTAL) * 0.8 + (PROJ.length ? projDone() / PROJ.length * 100 : 0) * 0.2); }
  function badges() {
    var st = streak(), cardsDone = 0; Object.keys(S.cardLog).forEach(function (k) { cardsDone += S.cardLog[k].n || 0; });
    var perfect = Object.keys(S.quiz).some(function (k) { return S.quiz[k].score === S.quiz[k].total; });
    var ivN = Object.keys(S.iv).filter(function (k) { return S.iv[k]; }).length, aiN = Object.keys(S.aiDone).length;
    var b = [
      ["🚀", "First step", "Complete Day 1", !!S.done[1]],
      ["🔥", "Week warrior", "7-day streak", st >= 7],
      ["🌋", "Unstoppable", "30-day streak", st >= 30],
      ["💯", "Perfect quiz", "Full marks in a revision quiz", perfect],
      ["🧠", "Memory builder", "Review 100 flashcards", cardsDone >= 100],
      ["🏛️", "Memory palace", "Review 1000 flashcards", cardsDone >= 1000],
      ["⌨️", "Fast fingers", "50 correct commands in the drill", S.drill.ok >= 50],
      ["🤖", "AI apprentice", "Finish 13 AI lessons", aiN >= 13],
      ["🦾", "AI engineer", "Finish all 26 AI lessons", aiN >= 26],
      ["💼", "Interview ready", "Master 50 interview answers", ivN >= 50],
      ["🧱", "Builder", "Complete 4 projects", projDone() >= 4],
      ["🏗️", "Portfolio pro", "Complete all 8 projects", projDone() >= PROJ.length && PROJ.length > 0]
    ];
    PH.forEach(function (p) { var all = true; for (var i = p.from; i <= p.to; i++) if (!S.done[i]) all = false; b.push(["🏅", p.name, "Finish Phase " + p.n, all]); });
    b.push(["🎓", "Graduate", "Finish all 180 days", doneCount() >= TOTAL]);
    return b;
  }

  /* ---------- weak topics and weekly report ---------- */
  function weakTopics() {
    var cd = currentDay(), score = {}, why = {};
    function add(day, pts, reason) { if (!day || day > cd || DAYS[day].type !== "lesson") return; score[day] = (score[day] || 0) + pts; why[day] = why[day] || {}; why[day][reason] = (why[day][reason] || 0) + 1; }
    Object.keys(S.lq).forEach(function (id) { if (!S.lq[id].ok) add(parseInt(id.slice(1), 10), 2, "quiz"); });
    S.ev.forEach(function (e) { if (!e.ok && (e.k === "rev" || e.k === "review")) add(e.d, 1, "revision"); if (!e.ok && e.k === "drill") add(e.d, 1, "drill"); });
    deck().forEach(function (c) { var st = S.cards[c.id]; if (st && st.lapses && c.kind !== "AI word" && c.kind !== "Interview") add(c.day, Math.min(3, st.lapses), "flashcards"); });
    Object.keys(S.hard).forEach(function (d) { if (S.hard[d]) add(parseInt(d, 10), 2, "marked hard"); });
    return Object.keys(score).map(function (d) { return { day: +d, score: score[d], why: why[d] }; }).sort(function (a, b) { return b.score - a.score; });
  }
  function weekStats(offset) { // offset 0 = last 7 days, 1 = the 7 days before
    var to = addDays(-7 * offset), from = addDays(-7 * offset - 6), r = { q: 0, qok: 0, cards: 0, drill: 0, drillOk: 0, days: 0, ts: 0 };
    S.ev.forEach(function (e) {
      if (e.t < from || e.t > to) return;
      if (e.k === "card") r.cards++;
      else if (e.k === "drill") { r.drill++; if (e.ok) r.drillOk++; }
      else if (e.k === "ts") { if (e.ok) r.ts++; }
      else { r.q++; if (e.ok) r.qok++; }
    });
    Object.keys(S.done).forEach(function (k) { if (S.done[k] >= from && S.done[k] <= to) r.days++; });
    return r;
  }
  function pct(a, b) { return b ? Math.round(a / b * 100) + "%" : "–"; }

  /* ---------- small renderers ---------- */
  function cmdBlock(c) {
    var rows = String(c[1]).split(" · ").map(function (part) {
      var i = part.indexOf(" = ");
      if (i > 0) return "<tr><td><code>" + esc(part.slice(0, i)) + "</code></td><td>" + esc(part.slice(i + 3)) + "</td></tr>";
      return '<tr><td colspan="2">' + esc(part) + "</td></tr>";
    }).join("");
    return '<div class="cmd"><pre>' + esc(c[0]) + '<button class="copy" data-act="copy">Copy</button></pre><table class="words">' + rows + "</table></div>";
  }
  var ANS = {}, QBANK = {}, LABEL = {};
  function chosen(id) { if (ANS[id] !== undefined) return ANS[id]; if (id.charAt(0) === "t" && S.lq[id]) return S.lq[id].i; if ((id.charAt(0) === "v" || id.charAt(0) === "w") && S.lv[id]) return S.lv[id].i; return undefined; }
  function qBlock(id, q, label) {
    QBANK[id] = q; if (label) LABEL[id] = label;
    var a = chosen(id);
    var opts = q[1].map(function (o, i) {
      var cls = "";
      if (a !== undefined) { if (i === q[2]) cls = " right"; else if (i === a) cls = " wrong"; }
      return '<button class="opt' + cls + '" data-act="ans" data-q="' + esc(id) + '" data-i="' + i + '"' + (a !== undefined ? " disabled" : "") + ">" + esc(o) + "</button>";
    }).join("");
    var fb = "";
    if (a !== undefined) {
      fb = a === q[2] ? '<div class="fb ok">✓ Correct!</div>' : '<div class="fb no">✗ Not quite. Correct answer: ' + esc(q[1][q[2]]) + "</div>";
      if (q[3]) fb += '<div class="why">💡 ' + esc(q[3]) + "</div>";
    }
    return '<div class="q" id="q-' + esc(id) + '">' + (LABEL[id] ? '<div class="small muted">' + esc(LABEL[id]) + "</div>" : "") + "<p>" + esc(q[0]) + "</p>" + opts + fb + "</div>";
  }
  function ring(pct, label, color) {
    var r = 34, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
    return '<div class="ring"><svg viewBox="0 0 80 80" width="80" height="80"><circle cx="40" cy="40" r="' + r + '" fill="none" stroke="var(--bg3)" stroke-width="8"/><circle cx="40" cy="40" r="' + r + '" fill="none" stroke="' + (color || "var(--brand)") + '" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 40 40)"/></svg><b>' + pct + '%</b><span>' + esc(label) + "</span></div>";
  }

  /* ---------- views ---------- */
  function lastDone() { var m = 0; Object.keys(S.done).forEach(function (k) { if (+k > m) m = +k; }); return m; }
  function bakCard() {
    if (!doneCount()) return "";
    var days = S.lastBak ? Math.floor((new Date(today()) - new Date(S.lastBak)) / 86400000) : 999;
    if (days < 7) return "";
    return '<div class="card warn"><h2>💾 Time to back up your progress</h2><p class="small">Progress is saved only in this browser. The website, the offline file and your phone each keep their own progress. Download a backup now; to move progress, use Import on the other device.</p><button class="btn" data-act="export">⬇ Download backup</button></div>';
  }
  function viewHome() {
    var cd = currentDay(), d = DAYS[cd], x = xp(), lv = level(x), rg = levelRange(lv);
    var title = d.type === "lesson" ? d.L.t : (d.type === "final" ? "Final revision and exam" : "Weekly revision and quiz");
    var due = dueCards().length, jr = jobReady();
    var hello = S.name ? "Hi " + esc(S.name) + " 👋" : "Hi 👋";
    var phases = PH.map(function (p) {
      var m = phaseMastery(p);
      return '<div style="margin:10px 0"><div class="row small"><span class="grow">' + p.n + ". " + esc(p.name) + '</span><span class="muted">mastery ' + m + '%</span></div><div class="bar"><i style="width:' + m + "%;background:" + p.color + '"></i></div></div>';
    }).join("");
    var got = badges().filter(function (b) { return b[3]; });
    return '<h1>' + hello + '</h1>' +
      '<div class="hero"><div class="row"><div class="grow"><div class="small" style="opacity:.85">LEVEL ' + (lv + 1) + '</div><div class="lvname">' + esc(LEVELS[lv]) + '</div><div class="small" style="opacity:.85">' + x + " XP · next level at " + rg[1] + ' XP</div><div class="bar light"><i style="width:' + Math.round((x - rg[0]) / (rg[1] - rg[0]) * 100) + '%"></i></div></div>' + ring(jr, "job ready", "#fff") + "</div></div>" +
      '<div class="card"><div class="small muted">TODAY · DAY ' + cd + " OF " + TOTAL + '</div><h2 style="margin-top:4px">' + esc(title) + "</h2>" + phasePill(d.ph) +
      (d.type === "lesson" ? '<div class="remember"><small>Remember</small>' + esc(d.L.g) + "</div>" : "") +
      (function () { var sc = d.type === "lesson" ? stepCount(d) : null; return sc !== null ? '<div class="row small" style="margin-top:8px"><span class="grow">Today: ' + sc + '/7 steps</span></div><div class="bar"><i style="width:' + Math.round(sc / 7 * 100) + '%"></i></div>' : ""; })() +
      (lastDone() ? '<p class="small muted">Last completed: Day ' + lastDone() + " ✅</p>" : "") +
      '<a class="btn block" href="#/day/' + cd + '">' + (doneCount() ? "Continue: Day " : "Start Day ") + cd + " →</a></div>" + bakCard() +
      '<div class="card"><h2>🧠 Memory practice</h2><p>' + (due ? "<b>" + due + "</b> flashcard" + (due === 1 ? " is" : "s are") + " due today. 10 minutes a day makes them permanent." : "No flashcards due right now. Great job! 🎉") + '</p><div class="row"><a class="btn grow" href="#/review">🧠 Flashcards</a><a class="btn ghost grow" href="#/drill">⌨️ Drill</a></div></div>' +
      '<div class="stats"><div class="stat"><b>' + doneCount() + '</b><span>days done</span></div><div class="stat"><b>' + streak() + '🔥</b><span>day streak</span></div><div class="stat"><b>' + quizAvg() + '</b><span>quiz average</span></div><div class="stat"><b>' + learnedCount() + '</b><span>cards learned</span></div></div>' +
      '<a class="card link" href="#/projects"><h2>🏗️ Projects: ' + projDone() + "/" + PROJ.length + ' done</h2><p>Real projects with full code, for your GitHub portfolio. Next: ' + esc((PROJ.filter(function (p) { return !(S.proj[p.n] || {}).done; })[0] || { t: "all done! 🎉" }).t) + "</p></a>" +
      weakHome() +
      '<div class="card"><h2>⏰ Your daily plan (4 hours)</h2><div class="sched">' +
      PLAN.map(function (sess) { return sess[1].map(function (b) { return '<div class="slot"><b>' + sess[0] + " · " + b[1] + " min</b><span>" + esc(b[2]) + "</span></div>"; }).join(""); }).join("") +
      '</div><p class="small muted">Morning 6:30–8:30 AM, evening 7:30–9:30 PM. Every 7th day is revision + the weekly AI lesson. This course builds real skills; it can\'t guarantee a job, but it prepares you to show them.</p></div>' +
      '<div class="card"><h2>📊 Mastery by phase</h2><p class="small muted">Mastery = days done (40%) + quiz answers correct (30%) + flashcards learned (30%). Aim for 80%+ before interviews.</p>' + phases + "</div>" +
      '<div class="card"><h2>🏆 Badges (' + got.length + "/" + badges().length + ')</h2><div class="badges">' + badges().map(function (b) { return '<div class="badge' + (b[3] ? " on" : "") + '" title="' + esc(b[2]) + '"><span>' + b[0] + "</span><b>" + esc(b[1]) + "</b><small>" + esc(b[2]) + "</small></div>"; }).join("") + "</div></div>";
  }

  function weakHome() {
    var w = weakTopics().slice(0, 3);
    if (!w.length) return "";
    return '<div class="card warn"><h2>🧩 Revise these weak topics</h2>' + w.map(function (x) { return '<a class="res" href="#/day/' + x.day + '">Day ' + x.day + ": " + esc(DAYS[x.day].L.t) + "</a>"; }).join("") + '<a href="#/progress">See full report →</a></div>';
  }
  function viewCourse() {
    var cd = currentDay(), rw = reachedWeeks();
    var ai = '<div class="card"><h2><span class="num" style="background:#8b5cf6;color:#fff">AI</span>AI track: 26 lessons</h2><div class="small muted">One AI lesson per week, 30 minutes a day. Follows the AWS AI Practitioner topics.</div>' +
      AIL.map(function (a, i) { var w = i + 1; return '<a class="res" href="#/ai/' + w + '">' + (S.aiDone[w] ? "✅ " : w <= rw ? "▶️ " : "🔒 ") + "Week " + w + ": " + esc(a.t) + "<small>" + esc(a.why) + "</small></a>"; }).join("") + "</div>";
    return "<h1>Course map</h1><p class=\"muted\">Tap a day. ★ = revision day. Green = done.</p>" + '<a class="card link" href="#/projects"><h2>🏗️ 8 real projects</h2><p>' + projDone() + "/" + PROJ.length + " completed · open the project dashboard</p></a>" + PH.map(function (p) {
      var cells = "";
      for (var i = p.from; i <= p.to; i++) {
        var d = DAYS[i], cls = "day" + (S.done[i] ? " done" : "") + (i === cd ? " today" : "") + (d.type !== "lesson" ? " rev" : "");
        cells += '<a class="' + cls + '" href="#/day/' + i + '" title="' + esc(d.type === "lesson" ? d.L.t : "Revision") + '">' + (d.type !== "lesson" ? "★" : i) + "</a>";
      }
      return '<div class="card"><h2><span class="num" style="background:' + p.color + ';color:#fff">' + p.n + "</span>" + esc(p.name) + '</h2><div class="small muted">Days ' + p.from + "–" + p.to + " · " + esc(p.desc) + " · mastery " + phaseMastery(p) + '%</div><div class="grid">' + cells + "</div></div>";
    }).join("") + ai;
  }

  function aiCard(d) {
    var a = AI[d.week - 1], al = AIL[d.week - 1]; if (!a) return "";
    var task = d.type === "lesson" ? (d.dow === 0 ? "Read and do this week's AI lesson (explanation + lab + quiz)." : a.tasks[Math.min(d.dow, 5)]) : null;
    return '<div class="card ai"><h2>🤖 AI track · 30 min</h2><div class="small muted">Week ' + d.week + ": " + esc(al ? al.t : a.t) + (S.aiDone[d.week] ? " · ✅ lesson done" : "") + "</div>" +
      (task ? "<p><b>Today:</b> " + esc(task) + "</p>" : list(a.tasks) + '<p class="small muted">Review: which tasks did you finish? Do one you missed.</p>') +
      '<a class="btn ghost" href="#/ai/' + d.week + '">Open AI lesson: Week ' + d.week + " →</a></div>";
  }
  function enCard(d, full) {
    var e = EN[d.week - 1]; if (!e) return "";
    var body = "<p><b>Rule:</b> " + esc(e.rule) + "</p>" + list(e.ex);
    if (full) body += "<p><b>🎤 Speaking task (record on your phone):</b> " + esc(e.speak) + "</p><p><b>💼 Interview questions:</b></p><ol>" + e.iq.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ol><p class="small muted">Model answers are in the Interview tab.</p>';
    else body += '<p class="small"><b>Today:</b> write 3 sentences about today\'s topic using this rule, and say them out loud.</p>';
    return '<div class="card"><h2>🗣️ English' + (full ? " + interview" : "") + " · 15 min</h2>" + body + "</div>";
  }
  function notesCard(n) {
    return '<div class="card"><h2>📝 My notes</h2><p class="small muted">Write in your own words. It saves automatically.</p><textarea data-notes="' + n + '" placeholder="What did I learn today? Which command was hard? What error did I see?">' + esc(S.notes[n] || "") + "</textarea></div>";
  }
  function navBar(n) {
    return '<div class="nav">' + (n > 1 ? '<a class="btn ghost" href="#/day/' + (n - 1) + '">← Day ' + (n - 1) + "</a>" : '<span class="grow"></span>') +
      (n < TOTAL ? '<a class="btn ghost" href="#/day/' + (n + 1) + '">Day ' + (n + 1) + " →</a>" : "") + "</div>";
  }
  function completeCard(n) {
    if (S.done[n]) return '<div class="card"><p>✅ <b>Completed</b> on ' + esc(S.done[n]) + '.</p><button class="btn ghost" data-act="undone" data-n="' + n + '">Mark as not done</button></div>';
    return '<div class="card"><button class="btn block" data-act="done" data-n="' + n + '">✓ Mark Day ' + n + " complete (+50 XP)</button></div>";
  }
  function lastLessonOnOrBefore(x) { for (var i = x; i >= 1; i--) if (DAYS[i].type === "lesson") return DAYS[i]; return null; }

  function sec(num, title, body, cls) { return '<div class="card' + (cls ? " " + cls : "") + '"><h2><span class="num">' + num + "</span>" + title + "</h2>" + body + "</div>"; }
  function outBlock(o) { return '<div class="cmd"><pre>' + esc(o[0]) + '<button class="copy" data-act="copy">Copy</button></pre><div class="out-label">Expected output (example)</div><pre class="out">' + esc(o[1]) + "</pre></div>"; }
  function hindiCard(d) { return hindiBox(HI[d.li]); }
  function hindiBox(h) {
    if (!h || !S.hindi) return "";
    return '<div class="card hindi"><h2>🇮🇳 Hindi mein samjho 😄</h2>' +
      '<p class="story">' + esc(h.story) + "</p>" +
      "<h3>⚙️ Andar se kaise kaam karta hai</h3>" + list(h.deep) +
      "<h3>💼 Job mein kaise use hota hai</h3><p>" + esc(h.job) + "</p>" +
      "<h3>⚠️ Galti mat karna</h3>" + list(h.galti) +
      '<h3>🧠 Yaad rakhne ki trick</h3><p class="trick">' + esc(h.trick) + "</p>" +
      "<h3>🎯 Mastery check</h3><ol>" + h.master.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ol><p class="small muted">Jawab apni notes mein likho, phir bol ke practice karo. Settings mein yeh box on/off kar sakte ho.</p></div>';
  }
  function awsCard(d) {
    if (d.ph.n !== 5) return "";
    return '<div class="card warn"><h2>💰 Cost and cleanup reminder</h2>' + list(["New accounts (since July 2025) get Free Tier credits ($100 + up to $100 more) and a Free plan that lasts up to 6 months or until credits run out. Credits are not unlimited: check the price of every resource first.", "Keep your $1 budget alert on. Use the Mumbai region (ap-south-1) consistently so you can find everything.", "After practice: stop or terminate EC2, delete unused EBS volumes, snapshots, Elastic IPs, load balancers and NAT gateways.", "Never put access keys in code, screenshots or GitHub. Use IAM roles on AWS resources."]) + "</div>";
  }


  function deepBody(d, withQuiz) {
    var x = d.L, n = d.n, R = RICH[d.li], body;
    var quiz = lessonQs(d).map(function (q, k) { return qBlock("t" + n + "-" + k, q, k === 0 ? "Basic" : (k === 1 ? "Harder" : "Job scenario")); }).join("");
    var quizCard = '<div class="card"><h2>✅ Check yourself (3 questions)</h2><p class="small muted">Your first answer is saved and counts for mastery. Think before you tap.</p>' + quiz + "</div>";
    {
      var cmdsR = x.c && x.c.length ? '<p class="small muted">Type them yourself. Where: <b>' + esc(x.sh) + "</b></p>" + x.c.map(cmdBlock).join("") : '<p class="muted">No commands today.</p>';
      if (R.code) cmdsR += "<h3>📄 Full scripts for today</h3>" + R.code.map(function (f) { return '<div class="small muted">' + esc(f[0]) + ' · create it with nano ' + esc(f[0]) + (/\.sh$/.test(f[0]) ? ', then chmod +x ' + esc(f[0]) : ', run with python3 ' + esc(f[0])) + '</div><div class="cmd"><pre>' + esc(f[1]) + '<button class="copy" data-act="copy">Copy</button></pre></div>'; }).join("");
      body = '<div class="pill deep">📘 Deep lesson · 14 parts</div>' +
        sec(1, "What is it?", "<p>" + esc(R.what) + "</p>") +
        sec(2, "Why do we need it?", "<p>" + esc(R.why) + "</p>") +
        sec(3, "How does it work?", list(R.how)) +
        sec(4, "Real-world example", "<p>" + esc(R.example) + "</p>") +
        hindiCard(d) +
        sec(5, "Important words", '<table class="words">' + R.terms.map(function (t) { return "<tr><td><b>" + esc(t[0]) + "</b></td><td>" + esc(t[1]) + "</td></tr>"; }).join("") + "</table>") +
        sec(6, "Step by step", "<ol>" + R.steps.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol>") +
        sec(7, "Commands, word by word", cmdsR) +
        sec(8, "Expected output", R.out.map(outBlock).join("") + '<p class="small muted">Your numbers and names will be different. Compare the shape of the output.</p>') +
        sec(9, "Common mistakes", list(R.mistakes)) +
        sec(10, "Troubleshooting", R.trouble.map(function (t) { return '<div class="tr"><b>❗ ' + esc(t[0]) + "</b><p>" + esc(t[1]) + "</p></div>"; }).join("")) +
        (R.cost || R.clean ? '<div class="card warn"><h2>💰 Cost and cleanup</h2>' + (R.cost ? "<p>" + esc(R.cost) + "</p>" : "") + (R.clean ? "<p><b>Cleanup:</b></p>" + list(R.clean) : "") + "</div>" : "") +
        sec(11, "Hands-on exercise", "<p>" + esc(x.p) + "</p>") +
        (withQuiz ? quizCard.replace("✅ Check yourself", '<span class="num">12</span>Knowledge check') : "") +
        sec(13, "Revision questions", '<p class="small muted">Answer in your notes without looking. Then check the lesson.</p><ol>' + R.rq.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol>") +
        sec(14, "Interview questions", R.iq.map(function (q) { return "<details><summary>" + esc(q[0]) + "</summary><p>" + esc(q[1]) + "</p></details>"; }).join("") + '<p class="small muted">Say the answer out loud first, then open the model answer.</p>') +
        '<div class="card"><h2>📌 Summary</h2>' + list(x.l) + "</div>";
    }
    return body;
  }
  /* ---------- v8: 3-level day engine ---------- */
  var STEPS = [["warm", "🔁 Warm-up"], ["b", "🟢 Basic"], ["m", "🟡 Medium"], ["x", "🔴 Mastery"], ["tk", "🎫 Job ticket"], ["su", "🗣️ Stand-up"], ["fin", "✅ Final check"]];
  var PLAN = [["Morning", [["warm", 20, "Warm-up: recall 5 old questions + due flashcards"], ["b", 50, "🟢 Basic: learn from zero, guided demo, quiz, explain it back"], ["m", 50, "🟡 Medium: how it works inside + your own lab + quiz"]]],
              ["Evening", [["x", 50, "🔴 Mastery: deep details, break-and-fix, quiz"], ["tk", 50, "🎫 Job ticket lab: real work task with acceptance criteria"], ["su", 10, "🗣️ Stand-up + interview answer out loud (English)"], ["fin", 10, "✅ Final check quiz + notes"]]]];
  function warmQs(d) {
    var out = [], seen = {};
    [1, 3, 7, 14, 30].forEach(function (back) { var r = lastLessonOnOrBefore(d.n - back); if (r && !seen[r.n]) { seen[r.n] = 1; var qs = lessonQs(r); out.push({ d: r, q: qs[(d.n + r.n) % qs.length] }); } });
    var r2 = lastLessonOnOrBefore(d.n - 2); if (r2 && !seen[r2.n] && out.length < 5) { var q2 = lessonQs(r2); out.push({ d: r2, q: q2[(d.n * 3) % q2.length] }); }
    return out.slice(0, 5);
  }
  function lvlIds(n, k, qs) { return qs.map(function (_, i) { return "v" + n + "-" + k + "-" + i; }); }
  function lvlScore(n, k, qs) { var ids = lvlIds(n, k, qs), a = 0, r = 0; ids.forEach(function (id) { var s = S.lv[id]; if (s) { a++; if (s.ok) r++; } }); return { answered: a, right: r, total: ids.length }; }
  function stepState(d) {
    var n = d.n, V = LV[d.li], st = S.step[n] || {}, o = {};
    var wq = warmQs(d); o.warm = !!st.warm || (wq.length > 0 && wq.every(function (w, i) { return S.lv["w" + n + "-" + i]; }));
    ["b", "m", "x"].forEach(function (k) { var sc = lvlScore(n, k, V[k].q); o[k] = sc.right >= Math.ceil(sc.total * 2 / 3); });
    o.tk = !!st.tk; o.su = !!st.su;
    o.fin = lessonQs(d).every(function (q, k) { return chosen("t" + n + "-" + k) !== undefined; });
    return o;
  }
  function stepCount(d) { if (!LV[d.li]) return null; var o = stepState(d), c = 0; STEPS.forEach(function (s) { if (o[s[0]]) c++; }); return c; }
  function teach(arr) { return arr.map(function (t) { if (t.charAt(0) === "#") return "<h3>" + esc(t.slice(1).trim()) + "</h3>"; if (t.indexOf("```") === 0) return '<pre class="diagram">' + esc(t.replace(/^```\n?|```$/g, "")) + "</pre>"; if (t.charAt(0) === ">") return '<p class="trick">' + esc(t.slice(1).trim()) + "</p>"; return "<p>" + esc(t) + "</p>"; }).join(""); }
  function demoBlock(c) { return cmdBlock([c[0], c[1]]) + (c[2] ? '<div class="out-label">Expected output (example; your values will differ)</div><pre class="out">' + esc(c[2]) + "</pre>" : ""); }
  function explainBox(n, k, topic) {
    var id = n + "-" + k;
    return '<div class="explain"><b>🧠 Explain it back</b><p class="small muted">Close the lesson and write it in your own words (Hinglish or English). Then copy the prompt and paste it into any AI chat to check your understanding.</p><textarea data-exp="' + id + '" placeholder="Apne shabdon mein samjhao: ' + esc(topic) + ' kya hai, kaise kaam karta hai, kab use hota hai...">' + esc(S.exp[id] || "") + '</textarea><button class="btn ghost" data-act="exp-copy" data-id="' + id + '" data-topic="' + esc(topic) + '">📋 Copy check-my-understanding prompt</button></div>';
  }
  function levelCard(d, k, cls, label, unlocked) {
    var V = LV[d.li], Lk = V[k], n = d.n;
    if (!unlocked) return '<div class="card lvl ' + cls + ' locked" id="lv-' + k + '"><h2>' + label + ": " + esc(Lk.t) + '</h2><p class="muted">🔒 Pass the previous level quiz (2 of 3 correct) to unlock.</p></div>';
    var sc = lvlScore(n, k, Lk.q), passed = sc.right >= Math.ceil(sc.total * 2 / 3);
    var body = (Lk.en ? '<div class="en-box"><div class="lang-tag">📘 In simple English</div>' + teach(Lk.en) + "</div>" : "") +
      '<div class="hi-box"><div class="lang-tag">😄 Ab Hinglish mein (yaad rakhne ke liye)</div>' + teach(Lk.teach) + "</div>";
    if (Lk.demo) body += "<h3>⌨️ Guided demo: type these yourself</h3>" + Lk.demo.map(demoBlock).join("");
    if (Lk.lab) body += '<div class="labbox"><h3>🧪 Your lab: ' + esc(Lk.lab.goal) + "</h3><ol>" + Lk.lab.steps.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol>" + (Lk.lab.check ? "<p><b>✔ You are done when:</b></p>" + list(Lk.lab.check) : "") + "</div>";
    if (Lk.bf) body += '<div class="labbox bf"><h3>💥 Break and fix</h3><p>' + esc(Lk.bf.story) + "</p><ol>" + Lk.bf.steps.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol><details><summary>Show the fix (only after you try!)</summary><p>" + esc(Lk.bf.ans) + "</p></details></div>";
    body += "<h3>📝 Level quiz (pass = 2 of 3)</h3>" + Lk.q.map(function (q, i) { return qBlock("v" + n + "-" + k + "-" + i, q); }).join("");
    if (sc.answered === sc.total) body += passed ? '<div class="fb ok">🎉 Level passed: ' + sc.right + "/" + sc.total + ' (+30 XP). Next level unlocked.</div>' : '<div class="fb no">' + sc.right + "/" + sc.total + ': read the level again, run the demo again, then retry.</div><button class="btn ghost" data-act="lv-retry" data-n="' + n + '" data-k="' + k + '">↺ Retry this level quiz</button>';
    body += explainBox(n, k, Lk.t);
    return '<div class="card lvl ' + cls + '" id="lv-' + k + '"><h2>' + label + ": " + esc(Lk.t) + (passed ? " ✅" : "") + "</h2>" + body + "</div>";
  }
  function ticketCard(d, unlocked) {
    var T = LV[d.li].tk, n = d.n, r = S.rub[n] || {};
    if (!unlocked) return '<div class="card ticket locked" id="lv-tk"><h2>🎫 Job ticket ' + esc(T.id) + '</h2><p class="muted">🔒 Pass the Mastery level first.</p></div>';
    var done = (S.step[n] || {}).tk;
    return '<div class="card ticket" id="lv-tk"><div class="tk-head"><span class="pill">' + esc(T.id) + '</span><span class="pill pri">' + esc(T.pri) + '</span><span class="small muted">From: ' + esc(T.from) + "</span></div><h2>🎫 " + esc(T.title) + (done ? " ✅" : "") + "</h2><p>" + esc(T.story) + "</p>" +
      "<h3>✔ Acceptance criteria</h3>" + list(T.accept) +
      (T.warn ? '<div class="card warn"><b>⚠️ Safety rules</b>' + list(T.warn) + "</div>" : "") +
      "<details><summary>💡 Hints (try alone first)</summary>" + list(T.hints) + "</details>" +
      "<h3>📦 What to hand in</h3>" + list(T.deliver) + '<p class="small muted">Save your evidence in your notes below and in a GitHub repo folder like support-tickets/' + esc(T.id) + '.md: this becomes your portfolio.</p>' +
      "<h3>🧾 Self-check (be honest)</h3>" + T.rubric.map(function (x, i) { return '<label class="check"><input type="checkbox" data-rub="' + n + '" data-i="' + i + '"' + (r[i] ? " checked" : "") + "><span>" + esc(x) + "</span></label>"; }).join("") +
      (done ? '<p>✅ Ticket closed.</p>' : '<button class="btn block" data-act="tk-close" data-n="' + n + '">Close ticket (+40 XP)</button><p class="small muted">Tick every self-check box first.</p>') + "</div>";
  }
  function standupCard(d) {
    var n = d.n, V = LV[d.li], done = (S.step[n] || {}).su;
    return '<div class="card" id="lv-su"><h2>🗣️ Daily stand-up (English)' + (done ? " ✅" : "") + '</h2><p class="small muted">Real teams start the day with a 3-line update. Write yours about today, then say it out loud 3 times (record on your phone).</p><div class="remember"><small>Example</small>' + esc(V.su) + '</div><p class="small">Format: <b>Yesterday I…</b> · <b>Today I will…</b> · <b>Blockers:</b> …</p><textarea data-su="' + n + '" placeholder="Yesterday I... Today I will... Blockers: ...">' + esc(S.su[n] || "") + "</textarea>" +
      (done ? "" : '<button class="btn" data-act="su-done" data-n="' + n + '">I said it out loud 3 times ✓</button>') + "</div>";
  }
  function timetable(d, o) {
    return '<div class="card"><h2>⏰ Today\'s 4-hour plan</h2>' + PLAN.map(function (sess) {
      return '<div class="small muted" style="margin-top:8px">' + sess[0] + (sess[0] === "Morning" ? " · 6:30–8:30 AM" : " · 7:30–9:30 PM") + "</div>" + sess[1].map(function (b) {
        return '<div class="slot tt"><span class="grow"><b>' + (o[b[0]] ? "✅ " : "") + b[1] + " min</b> · " + esc(b[2]) + '</span><button class="btn ghost sm" data-act="timer" data-min="' + b[1] + '" data-label="' + esc(b[2].split(":")[0]) + '">▶ Timer</button> <a class="btn ghost sm" href="#/day/' + d.n + '" data-jump="lv-' + b[0] + '">Go</a></div>';
      }).join("");
    }).join("") + '<p class="small muted">AI track: do the weekly AI lesson on revision days (every 7th day). If a level takes longer, that\'s fine: understanding beats speed.</p></div>';
  }
  function viewLessonV8(d) {
    var x = d.L, n = d.n, V = LV[d.li], o = stepState(d), cnt = 0; STEPS.forEach(function (s) { if (o[s[0]]) cnt++; });
    var allDone = cnt === STEPS.length;
    var head = '<div class="small muted">DAY ' + n + " OF " + TOTAL + " · WEEK " + d.week + "</div><h1>" + esc(x.t) + "</h1>" + phasePill(d.ph) + '<span class="pill">💻 ' + esc(x.sh) + '</span><span class="pill deep">3 levels · 4 hours</span>';
    var prog = '<div class="card steps"><div class="row small"><b class="grow">Today\'s progress: ' + cnt + "/" + STEPS.length + " steps</b>" + (S.done[n] ? "<span>✅ Day complete</span>" : "") + '</div><div class="bar"><i style="width:' + Math.round(cnt / STEPS.length * 100) + '%"></i></div><div class="stepchips">' +
      STEPS.map(function (s) { return '<a class="chip' + (o[s[0]] ? " on" : "") + '" href="#/day/' + n + '" data-jump="lv-' + s[0] + '">' + (o[s[0]] ? "✓ " : "") + s[1] + "</a>"; }).join("") + "</div>" +
      (allDone && !S.done[n] ? '<button class="btn block" data-act="done-next" data-n="' + n + '">🎉 All steps done: complete Day ' + n + " and open Day " + Math.min(TOTAL, n + 1) + " →</button>" : "") +
      (!allDone && !S.done[n] ? '<p class="small muted">Finish all 7 steps and the "complete Day" button appears here. <a href="#/day/' + n + '" data-act="done" data-n="' + n + '">Mark complete anyway</a></p>' : "") + "</div>";
    var tg = V.tg, target = '<div class="card target"><h2>🎯 Learning target</h2><p><b>What you learn:</b> ' + esc(tg.learn) + "</p><p><b>Why it matters:</b> " + esc(tg.why) + "</p><p><b>💼 In the job:</b> " + esc(tg.job) + "</p><p><b>After today you can:</b></p>" + list(tg.after) + "</div>";
    var wq = warmQs(d), warm = '<div class="card" id="lv-warm"><h2>🔁 Warm-up: recall without looking' + (o.warm ? " ✅" : "") + "</h2>" +
      (wq.length ? '<p class="small muted">Answer from memory. Getting it wrong is fine: trying to remember is what makes memory strong.</p>' + wq.map(function (w, i) { return qBlock("w" + n + "-" + i, w.q, "From Day " + w.d.n + ": " + w.d.L.t); }).join("") : '<p>First day: nothing to recall yet. Set up your study corner: water, notebook, phone on silent, laptop charged.</p>' + (o.warm ? "" : '<button class="btn" data-act="warm-done" data-n="' + n + '">Ready ✓</button>')) +
      '<p class="small">Then do your due flashcards: <a href="#/review">🧠 open flashcards</a></p></div>';
    var fin = '<div class="card" id="lv-fin"><h2>✅ Final check (3 questions)' + (o.fin ? " ✅" : "") + "</h2>" + lessonQs(d).map(function (q, k) { return qBlock("t" + n + "-" + k, q, k === 0 ? "Basic" : (k === 1 ? "Harder" : "Job scenario")); }).join("") + "</div>";
    var hardBtn = '<div class="card"><p class="small">Difficult today? Mark it, and it goes to your weak topics for extra revision.</p><button class="btn ghost" data-act="hard" data-n="' + n + '">' + (S.hard[n] ? "★ Marked as difficult (tap to unmark)" : "☆ This topic was difficult for me") + "</button></div>";
    var ref = RICH[d.li] ? '<details class="card"><summary><b>📚 Reference notes</b> (14-part summary, commands, Hinglish box, interview answers)</summary>' + deepBody(d, false) + "</details>" : "";
    return head + prog + target + timetable(d, o) + warm +
      levelCard(d, "b", "lv-b", "🟢 Level 1 · Basic", true) +
      levelCard(d, "m", "lv-m", "🟡 Level 2 · Medium", o.b) +
      levelCard(d, "x", "lv-x", "🔴 Level 3 · Mastery", o.b && o.m) +
      ticketCard(d, o.x) + standupCard(d) + fin + ref + hardBtn + notesCard(n) + completeCard(n) + navBar(n);
  }
  function viewLesson(d) {
    if (LV[d.li]) return viewLessonV8(d);
    var x = d.L, n = d.n, ch = S.checks[n] || {};
    var cmds = x.c && x.c.length ? '<div class="card"><h2><span class="num">2</span>Commands, word by word</h2><p class="small muted">Type them yourself. Don\'t only copy. Where: <b>' + esc(x.sh) + "</b></p>" + x.c.map(cmdBlock).join("") + "</div>" : "";
    var rev = [];
    [3, 14, 45].forEach(function (back) { var r = lastLessonOnOrBefore(n - back); if (r && rev.every(function (y) { return y.n !== r.n; })) rev.push(r); });
    var revHtml = rev.length ? '<div class="card"><h2>🔁 Quick review</h2><p class="small muted">Old topics come back so your memory gets stronger.</p>' +
      rev.map(function (r) { var qs = lessonQs(r), q = qs[(n + r.n) % qs.length]; return qBlock("r" + n + "-" + r.n, q, "From Day " + r.n + ": " + r.L.t); }).join("") + "</div>" : "";
    var quiz = lessonQs(d).map(function (q, k) { return qBlock("t" + n + "-" + k, q, k === 0 ? "Basic" : (k === 1 ? "Harder" : "Job scenario")); }).join("");
    var checks = CHECKS.map(function (c) { return '<label class="check"><input type="checkbox" data-check="' + n + '" data-k="' + c[0] + '"' + (ch[c[0]] ? " checked" : "") + "><span>" + esc(c[1]) + "</span></label>"; }).join("");
    var head = '<div class="small muted">DAY ' + n + " OF " + TOTAL + " · WEEK " + d.week + "</div><h1>" + esc(x.t) + "</h1>" + phasePill(d.ph) + '<span class="pill">💻 ' + esc(x.sh) + "</span>" +
      '<div class="remember"><small>Remember this</small>' + esc(x.g) + "</div>";
    var quizCard = '<div class="card"><h2>✅ Check yourself (3 questions)</h2><p class="small muted">Your first answer is saved and counts for mastery. Think before you tap.</p>' + quiz + "</div>";
    var hardBtn = '<div class="card"><p class="small">Difficult today? It\'s okay. Mark it, and it goes to your weak topics for extra revision.</p><button class="btn ghost" data-act="hard" data-n="' + n + '">' + (S.hard[n] ? "★ Marked as difficult (tap to unmark)" : "☆ This topic was difficult for me") + "</button></div>";
    var body, R = RICH[d.li];
    if (R) {
      body = deepBody(d, true);
    } else {
      body = '<div class="card"><h2><span class="num">1</span>Learn</h2>' + list(x.l) + "</div>" + hindiCard(d) + cmds +
        '<div class="card"><h2><span class="num">' + (cmds ? 3 : 2) + "</span>Practice</h2><p>" + esc(x.p) + "</p></div>" + quizCard;
    }
    return head + awsCard(d) + body +
      aiCard(d) + enCard(d, false) + revHtml + hardBtn + notesCard(n) +
      '<div class="card"><h2>Today\'s checklist</h2>' + checks + "</div>" + completeCard(n) + navBar(n);
  }

  function viewRevision(d) {
    var n = d.n, isFinal = d.type === "final";
    var lessons = isFinal ? DAYS.filter(function (x) { return x && x.type === "lesson"; }) : weekLessons(d.week);
    var items = [];
    if (isFinal) { var step = lessons.length / 40; for (var i = 0; i < 40; i++) { var l = lessons[Math.floor(i * step)], qs = lessonQs(l); items.push([l, qs[i % qs.length], i % qs.length]); } }
    else lessons.forEach(function (l) { lessonQs(l).forEach(function (q, k) { items.push([l, q, k]); }); });
    var ids = items.map(function (it) { return "q" + n + "-" + it[0].n + "-" + it[2]; });
    var quiz = items.map(function (it, i) { return qBlock(ids[i], it[1], "Day " + it[0].n + ": " + it[0].L.t); }).join("");
    var answered = ids.filter(function (id) { return ANS[id] !== undefined; }).length;
    var right = ids.filter(function (id) { return ANS[id] === QBANK[id][2]; }).length;
    var result = S.quiz[n] ? "<p>Best saved score: <b>" + S.quiz[n].score + "/" + S.quiz[n].total + "</b></p>" : "";
    var scoreBox = answered === ids.length ? '<div class="card" id="score"><div class="score">' + right + " / " + ids.length + "</div><p>" + (right / ids.length >= 0.8 ? "Excellent! Your memory is getting stronger. 💪" : "Good try. Read the days you missed again, then retry.") + '</p><button class="btn ghost" data-act="retry" data-n="' + n + '">Try again</button></div>' : "";
    var topics = '<div class="card"><h2>📚 ' + (isFinal ? "Everything you learned" : "This week's topics") + "</h2>" +
      (isFinal ? PH.map(function (p) { return "<p><b>" + p.n + ". " + esc(p.name) + '</b> · mastery ' + phaseMastery(p) + '%<br><span class="small muted">' + esc(p.desc) + "</span></p>"; }).join("") :
        lessons.map(function (l) { return '<a class="res" href="#/day/' + l.n + '">Day ' + l.n + ": " + esc(l.L.t) + "<small>" + esc(l.L.g) + "</small></a>"; }).join("")) + "</div>";
    var cmdRecap = "";
    if (!isFinal) {
      var all = []; lessons.forEach(function (l) { (l.L.c || []).forEach(function (c) { all.push(c); }); });
      if (all.length) cmdRecap = '<div class="card"><h2>⌨️ Command recap</h2><p class="small muted">Say or type each command from memory first. Then open to check. Or use the <a href="#/drill">Command drill</a>.</p>' +
        all.map(function (c) { return "<details><summary>" + esc(cmdHint(c[1]).split(" · ")[0]) + "</summary>" + cmdBlock(c) + "</details>"; }).join("") + "</div>";
    }
    var steps = '<div class="card"><h2>How to do revision day</h2><ol><li>Do your due flashcards first.</li><li>Do the quiz without looking.</li><li>For every wrong answer, open that day again.</li><li>Do the command recap from memory.</li><li>Do the speaking task and record it.</li></ol></div>';
    var finalExtra = isFinal ? '<div class="card"><h2>🎓 Next steps after Day 180</h2>' + list(["Take AWS Certified Cloud Practitioner, then AI Practitioner.", "Apply for 5 jobs every week: Cloud Support Associate, Junior DevOps, Cloud Ops, Junior SRE.", "Keep flashcards going daily for 3 more months.", "Next learning: AWS Solutions Architect Associate, MLOps."]) + "</div>" : "";
    return '<div class="small muted">DAY ' + n + " OF " + TOTAL + " · WEEK " + d.week + "</div><h1>" + (isFinal ? "🎓 Final revision and exam" : "★ Revision day: Week " + d.week) + "</h1>" + phasePill(d.ph) +
      steps + topics + cmdRecap + '<div class="card"><h2>🧠 ' + (isFinal ? "Final exam: 40 questions" : "Weekly quiz: " + ids.length + " questions") + "</h2>" + result + quiz + "</div>" + scoreBox +
      enCard(d, true) + aiCard(d) + finalExtra + notesCard(n) + completeCard(n) + navBar(n);
  }

  function viewDay(n) { n = Math.max(1, Math.min(TOTAL, parseInt(n, 10) || 1)); var d = DAYS[n]; return d.type === "lesson" ? viewLesson(d) : viewRevision(d); }

  function viewAI(w) {
    w = Math.max(1, Math.min(26, parseInt(w, 10) || 1));
    var a = AIL[w - 1], t = AI[w - 1]; if (!a) return "<p>Not found.</p>";
    var terms = '<table class="words">' + a.terms.map(function (x) { return "<tr><td><b>" + esc(x[0]) + "</b></td><td>" + esc(x[1]) + "</td></tr>"; }).join("") + "</table>";
    var quiz = a.q.map(function (q, k) { return qBlock("a" + w + "-" + k, q); }).join("");
    return '<div class="small muted">AI TRACK · WEEK ' + w + " OF 26</div><h1>🤖 " + esc(a.t) + "</h1>" +
      '<div class="remember"><small>Why it matters</small>' + esc(a.why) + "</div>" +
      '<div class="card ai"><h2><span class="num">1</span>Learn</h2>' + list(a.learn) + "</div>" +
      hindiBox((window.AIHI || [])[w - 1]) +
      '<div class="card ai"><h2><span class="num">2</span>Key words</h2><p class="small muted">These are added to your flashcards.</p>' + terms + "</div>" +
      '<div class="card ai"><h2><span class="num">3</span>Hands-on lab</h2>' + a.lab.map(cmdBlock).join("") + "</div>" +
      '<div class="card ai"><h2><span class="num">4</span>Quiz</h2>' + quiz + "</div>" +
      '<div class="card ai"><h2>📅 Daily AI tasks this week</h2>' + list(t.tasks) + "</div>" +
      (S.aiDone[w] ? '<div class="card"><p>✅ AI lesson done.</p><button class="btn ghost" data-act="ai-undone" data-n="' + w + '">Mark as not done</button></div>' : '<div class="card"><button class="btn block" data-act="ai-done" data-n="' + w + '">✓ Mark AI lesson ' + w + " done (+40 XP)</button></div>") +
      '<div class="nav">' + (w > 1 ? '<a class="btn ghost" href="#/ai/' + (w - 1) + '">← Week ' + (w - 1) + "</a>" : '<span class="grow"></span>') + (w < 26 ? '<a class="btn ghost" href="#/ai/' + (w + 1) + '">Week ' + (w + 1) + " →</a>" : "") + "</div>";
  }

  /* --- flashcard review session --- */
  var SESSION = null;
  function viewReview() {
    if (!SESSION) { var dc = dueCards(); SESSION = { q: dc.slice(), shown: false, done: 0, again: 0, start: dc.length }; }
    var unl = unlockedCards().length, learned = learnedCount();
    var head = '<h1>🧠 Flashcards</h1><p class="muted">Spaced repetition: cards you know come back later, cards you miss come back soon. ' + learned + " of " + unl + " unlocked cards learned.</p>";
    if (!SESSION.q.length) {
      return head + '<div class="card" style="text-align:center"><div class="score">🎉</div><h2 style="justify-content:center">All done for now!</h2><p>' + (SESSION.done ? "You reviewed " + SESSION.done + " cards." : "No cards are due.") + ' New cards unlock as you move forward in the course.</p><div class="row"><a class="btn grow" href="#/drill">⌨️ Command drill</a><a class="btn ghost grow" href="#/">Home</a></div></div>' + boxStats();
    }
    var c = SESSION.q[0];
    var back = SESSION.shown ? '<div class="flip-back">' + (c.code ? "<pre class=\"cardcode\">" + esc(c.back) + "</pre>" : "<p>" + esc(c.back) + "</p>") + "</div>" +
      '<div class="row"><button class="btn bad grow" data-act="card-again">✗ Again</button><button class="btn grow" data-act="card-good">✓ I knew it</button></div><p class="small muted" style="text-align:center">Be honest. "Again" brings it back soon.</p>'
      : '<button class="btn block" data-act="card-show">Show answer</button><p class="small muted" style="text-align:center">First, say the answer out loud (or type it).</p>';
    return head + '<div class="row small muted"><span class="grow">' + SESSION.q.length + " left</span><span>" + SESSION.done + ' reviewed</span></div><div class="bar" style="margin:6px 0 14px"><i style="width:' + Math.round(SESSION.done / Math.max(1, SESSION.done + SESSION.q.length) * 100) + '%"></i></div>' +
      '<div class="card flash"><span class="pill">' + esc(c.kind) + "</span><span class=\"pill\">Day " + c.day + '</span><div class="flip-front">' + esc(c.front).replace(/\n/g, "<br>") + "</div>" + (c.tpl ? '<pre class="cardcode tpl">' + esc(c.tpl) + "</pre>" : "") + back + "</div>" + boxStats();
  }
  function boxStats() {
    var counts = [0, 0, 0, 0, 0, 0], fresh = 0;
    unlockedCards().forEach(function (c) { var s = S.cards[c.id]; if (s) counts[s.box]++; else fresh++; });
    return '<div class="card"><h2>📦 Memory boxes</h2><p class="small muted">Box 1 = review tomorrow … Box 5 = review in about a month. Cards in box 3+ count as learned.</p><div class="boxes"><div><b>' + fresh + "</b><span>new</span></div>" +
      counts.slice(1).map(function (v, i) { return "<div><b>" + v + "</b><span>box " + (i + 1) + "</span></div>"; }).join("") + "</div></div>";
  }

  /* --- command typing drill --- */
  var DRILL = null;
  function drillPool() {
    return unlockedCards().filter(function (c) { return c.kind === "Command" && c.back.indexOf("\n") < 0 && c.back.length <= 80 && !/[A-Z]{4,}|<|PUBLIC-IP|i-0123/.test(c.back.replace(/Get-CimInstance|Win32_\w+|TotalPhysicalMemory|Select-Object|Test-\w+|Resolve-DnsName|Set-\w+|Copy-Item|Move-Item|Remove-Item|New-Item|Stop-Process|Get-\w+|Sort-Object/g, "")); });
  }
  function norm(s, ps) { s = String(s).trim().replace(/\s+/g, " ").replace(/[“”]/g, '"').replace(/[‘’]/g, "'"); return ps ? s.toLowerCase() : s; }
  function viewDrill() {
    var pool = drillPool();
    if (!pool.length) return '<h1>⌨️ Command drill</h1><div class="card"><p>Commands unlock as you move through the course.</p></div>';
    if (!DRILL || DRILL.i >= DRILL.items.length && DRILL.reset) {
      var shuffled = pool.slice().sort(function () { return Math.random() - 0.5; });
      // prefer weak cards first
      shuffled.sort(function (a, b) { return ((S.cards[a.id] || {}).box || 0) - ((S.cards[b.id] || {}).box || 0); });
      DRILL = { items: shuffled.slice(0, 10), i: 0, ok: 0, res: null };
    }
    var head = '<h1>⌨️ Command drill</h1><p class="muted">Read what the command does, then type it exactly. Linux is case sensitive, so capital letters matter there. All-time score: ' + S.drill.ok + "/" + S.drill.total + "</p>";
    if (DRILL.i >= DRILL.items.length) {
      return head + '<div class="card" style="text-align:center"><div class="score">' + DRILL.ok + " / " + DRILL.items.length + '</div><p>' + (DRILL.ok >= 8 ? "Excellent typing memory! 💪" : "Practice makes perfect. Try again.") + '</p><button class="btn" data-act="drill-new">New round</button></div>';
    }
    var c = DRILL.items[DRILL.i], r = DRILL.res;
    var fb = "";
    if (r) fb = (r.ok ? '<div class="fb ok">✓ Correct!</div>' : '<div class="fb no">✗ Not exact. Correct command:</div>') + '<pre class="cardcode">' + esc(c.back) + "</pre>" + (r.ok ? "" : '<div class="small muted">You typed: <code>' + esc(r.typed) + "</code></div>") + '<button class="btn block" data-act="drill-next" style="margin-top:10px">Next →</button>';
    return head + '<div class="row small muted"><span class="grow">Question ' + (DRILL.i + 1) + " of " + DRILL.items.length + "</span><span>Day " + c.day + "</span></div>" +
      '<div class="card flash"><span class="pill">' + (c.ps ? "PowerShell" : "Linux / other") + '</span><div class="flip-front">' + esc(c.front).replace(/\n/g, "<br>") + '</div><div class="small muted">Fill in the blanks and type the full command:</div><pre class="cardcode tpl">' + esc(c.tpl) + "</pre>" +
      (r ? fb : '<input type="text" id="drillIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the command" style="font-family:var(--mono)"><div class="row" style="margin-top:10px"><button class="btn grow" data-act="drill-check">Check</button><button class="btn ghost" data-act="drill-skip">Show</button></div>') + "</div>";
  }

  function viewInterview() {
    var cd = currentDay(), mastered = Object.keys(S.iv).filter(function (k) { return S.iv[k]; }).length;
    var groups = [[0, "AI and MLOps"]].concat(PH.map(function (p) { return [p.n, p.name]; }));
    return '<h1>💼 Interview bank</h1><p class="muted">' + IV.length + " real interview questions with model answers. Read the answer, then close it and say it in your own words out loud. Tick when you can answer without looking. Mastered: " + mastered + "/" + IV.length + "</p>" +
      groups.map(function (g) {
        var qs = IV.map(function (q, i) { return [q, i]; }).filter(function (x) { return x[0][0] === g[0]; });
        var open = g[0] === 0 || PH[g[0] - 1].from <= cd;
        return '<div class="card"><h2>' + (open ? "" : "🔒 ") + esc(g[1]) + '</h2>' + (open ? "" : '<p class="small muted">Unlocks when you reach this phase, but you can read ahead.</p>') +
          qs.map(function (x) { var i = x[1]; return '<details><summary>' + (S.iv[i] ? "✅ " : "") + esc(x[0][1]) + '</summary><p>' + esc(x[0][2]) + '</p><label class="check"><input type="checkbox" data-iv="' + i + '"' + (S.iv[i] ? " checked" : "") + "><span>I can answer this without looking</span></label></details>"; }).join("") + "</div>";
      }).join("");
  }

  function viewProjects() {
    var cd = currentDay();
    return '<h1>🏗️ Projects</h1><p class="muted">8 real projects that build on each other: from Bash scripts to a full Kubernetes platform with monitoring. These are what you show in interviews. A project is complete only when every practical step is ticked AND its GitHub link is added.</p>' +
      '<div class="card"><div class="row"><div class="grow"><b>' + projDone() + " / " + PROJ.length + '</b> projects completed</div></div><div class="bar" style="margin-top:8px"><i style="width:' + Math.round(projDone() / Math.max(1, PROJ.length) * 100) + '%"></i></div></div>' +
      PROJ.map(function (p) {
        var st = S.proj[p.n] || {}, open = p.unlock <= cd, ticks = Object.keys(st.checks || {}).filter(function (k) { return st.checks[k]; }).length;
        return '<a class="card link" href="#/project/' + p.n + '"><h2><span class="num">' + p.n + "</span>" + esc(p.t) + "</h2><p>" + (st.done ? "✅ Completed " + esc(st.done) : (open ? "▶️ Ready to start" : "🔒 Recommended after Day " + p.unlock + " (you can read it now)")) + " · " + esc(p.level) + " · " + ticks + "/" + p.checklist.length + " steps</p></a>";
      }).join("");
  }
  function viewProject(n) {
    var p = PROJ.filter(function (x) { return x.n === parseInt(n, 10); })[0]; if (!p) return "<p>Not found.</p>";
    var st = S.proj[p.n] || { checks: {}, score: {} }; st.checks = st.checks || {}; st.score = st.score || {};
    var allTicked = p.checklist.every(function (c, i) { return st.checks[i]; }), urlOk = /^https:\/\/github\.com\/[^\s\/]+\/[^\s]+/.test(st.url || "");
    var total = p.rubric.reduce(function (a, r, i) { return a + (parseInt(st.score[i], 10) || 0); }, 0);
    var files = p.files.map(function (f) { return "<details><summary>📄 " + esc(f[0]) + '</summary><p class="small">' + esc(f[1]) + '</p><div class="cmd"><pre>' + esc(f[2]) + '<button class="copy" data-act="copy">Copy</button></pre></div></details>'; }).join("");
    var rubric = '<table class="words">' + p.rubric.map(function (r, i) { return "<tr><td><b>" + esc(r[0]) + '</b><br><span class="small muted">' + esc(r[2]) + '</span></td><td style="width:90px"><input type="number" min="0" max="' + r[1] + '" data-pscore="' + p.n + '" data-i="' + i + '" value="' + (st.score[i] !== undefined ? esc(st.score[i]) : "") + '" placeholder="0-' + r[1] + '"></td></tr>'; }).join("") + '</table><p><b>Self-score: <span id="ptotal">' + total + "</span>/100</b> · 80+ = portfolio ready</p>";
    var checks = p.checklist.map(function (c, i) { return '<label class="check"><input type="checkbox" data-pcheck="' + p.n + '" data-i="' + i + '"' + (st.checks[i] ? " checked" : "") + "><span>" + esc(c) + "</span></label>"; }).join("");
    return '<div class="small muted">PROJECT ' + p.n + " OF " + PROJ.length + " · " + esc(p.level) + " · recommended after Day " + p.unlock + "</div><h1>" + esc(p.t) + "</h1>" +
      '<div class="remember"><small>Objective</small>' + esc(p.objective) + "</div>" +
      sec(1, "Real-world problem", "<p>" + esc(p.problem) + "</p>") +
      sec(2, "Architecture", '<pre class="diagram">' + esc(p.diagram) + "</pre>") +
      sec(3, "Tools and prerequisites", "<p><b>Tools:</b> " + esc(p.tools.join(", ")) + "</p><p><b>Before you start:</b></p>" + list(p.prereq)) +
      sec(4, "Step-by-step implementation", "<ol>" + p.steps.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>") +
      sec(5, "Complete source code (every file explained)", files) +
      sec(6, "Expected output", '<pre class="out">' + esc(p.output) + '</pre><p class="small muted">Example output; your names, IPs and times will differ.</p>') +
      sec(7, "Testing", list(p.testing)) +
      sec(8, "Troubleshooting", p.trouble.map(function (t) { return '<div class="tr"><b>❗ ' + esc(t[0]) + "</b><p>" + esc(t[1]) + "</p></div>"; }).join("")) +
      sec(9, "Security checklist", list(p.security)) +
      '<div class="card warn"><h2><span class="num">10</span>Cost</h2><p>' + esc(p.cost) + "</p></div>" +
      sec(11, "Cleanup", list(p.cleanup)) +
      sec(12, "GitHub README template", '<div class="cmd"><pre>' + esc(p.readme) + '<button class="copy" data-act="copy">Copy</button></pre></div>') +
      sec(13, "How to explain it in an interview", '<p class="story">' + esc(p.interview) + '</p><p class="small muted">Practise saying this in 60–90 seconds, in your own words.</p>') +
      sec(14, "Evaluation rubric", rubric) +
      '<div class="card good"><h2>✅ Completion</h2><p class="small muted">Tick only what you really did. Then add the GitHub link of this project.</p>' + checks +
      '<p><b>GitHub repository link</b></p><input type="text" data-purl="' + p.n + '" value="' + esc(st.url || "") + '" placeholder="https://github.com/your-username/project-name">' +
      (st.done ? '<p>✅ Completed on ' + esc(st.done) + '</p><button class="btn ghost" data-act="proj-undone" data-n="' + p.n + '">Mark as not complete</button>'
        : '<p></p><button class="btn block" data-act="proj-done" data-n="' + p.n + '"' + (allTicked && urlOk ? "" : " disabled") + ">" + (allTicked && urlOk ? "🏁 Mark project complete (+200 XP)" : "Tick every step and add a valid GitHub link to complete") + "</button>") + "</div>" +
      '<div class="nav">' + (p.n > 1 ? '<a class="btn ghost" href="#/project/' + (p.n - 1) + '">← Project ' + (p.n - 1) + "</a>" : '<span class="grow"></span>') + (p.n < PROJ.length ? '<a class="btn ghost" href="#/project/' + (p.n + 1) + '">Project ' + (p.n + 1) + " →</a>" : "") + "</div>";
  }

  function viewPractice() {
    var due = dueCards().length, open = TS.filter(function (t) { return t.day <= currentDay(); }).length;
    var solved = Object.keys(S.ts).filter(function (k) { return S.ts[k].solved; }).length;
    return '<h1>🧠 Practice</h1><p class="muted">Practise every day. This is where skills become permanent.</p>' +
      '<a class="card link" href="#/review"><h2>🃏 Flashcards</h2><p>' + due + " due now · " + learnedCount() + " learned · spaced repetition</p></a>" +
      '<a class="card link" href="#/drill"><h2>⌨️ Command drill</h2><p>Type real commands from memory · all-time ' + pct(S.drill.ok, S.drill.total) + " correct</p></a>" +
      '<a class="card link" href="#/trouble"><h2>🛠️ Troubleshooting lab</h2><p>' + open + " of " + TS.length + " incidents unlocked · " + solved + " solved. Investigate like a real engineer.</p></a>" +
      '<a class="card link" href="#/progress"><h2>📈 Weak topics and weekly report</h2><p>See what to revise next.</p></a>';
  }

  function viewTroubleList() {
    var cd = currentDay();
    return '<h1>🛠️ Troubleshooting lab</h1><p class="muted">Real incidents. Read the problem, investigate with commands, decide the root cause, then see the fix. Try before you reveal!</p>' +
      TS.map(function (t, i) {
        var st = S.ts[i] || {}, open = t.day <= cd;
        return '<a class="res" href="#/trouble/' + i + '">' + (st.solved ? (st.ok ? "✅ " : "🟡 ") : open ? "🔎 " : "🔒 ") + esc(t.t) + "<small>" + esc(t.area) + " · " + (open ? "unlocked" : "unlocks on Day " + t.day + " (you can try it early)") + "</small></a>";
      }).join("");
  }
  function viewTrouble(i) {
    i = Math.max(0, Math.min(TS.length - 1, parseInt(i, 10) || 0));
    var t = TS[i], st = S.ts[i] || { step: 0 }, steps = "";
    for (var k = 0; k < Math.min(st.step, t.steps.length); k++) {
      var s1 = t.steps[k];
      steps += '<div class="cmd"><pre>$ ' + esc(s1[0]) + '</pre><pre class="out">' + esc(s1[1]) + '</pre><div class="why">👀 ' + esc(s1[2]) + "</div></div>";
    }
    var next = st.step < t.steps.length ? '<p class="small muted">Before you run the next check: what do you think is wrong? Say it out loud.</p><button class="btn block" data-act="ts-step" data-n="' + i + '">▶ Run check ' + (st.step + 1) + " of " + t.steps.length + "</button>" : "";
    var diag = "";
    if (st.step >= t.steps.length) {
      var q = t.q, a = st.ans;
      diag = '<div class="card"><h2>🧩 Your diagnosis</h2><p><b>' + esc(q[0]) + "</b></p>" + q[1].map(function (o, j) {
        var cls = a === undefined ? "" : (j === q[2] ? " right" : (j === a ? " wrong" : ""));
        return '<button class="opt' + cls + '" data-act="ts-ans" data-n="' + i + '" data-i="' + j + '"' + (a !== undefined ? " disabled" : "") + ">" + esc(o) + "</button>";
      }).join("") + (a !== undefined ? '<div class="why">💡 ' + esc(q[3]) + "</div>" : "") + "</div>";
    }
    var reveal = st.ans !== undefined ? '<div class="card good"><h2>✅ Root cause</h2><p>' + esc(t.cause) + "</p><h3>Fix</h3>" + t.fix.map(cmdBlock).join("") + "<h3>Prevent it next time</h3>" + list(t.prevent) + "</div>" : "";
    return '<div class="small muted">TROUBLESHOOTING · ' + esc(t.area) + "</div><h1>" + esc(t.t) + "</h1>" +
      '<div class="card"><h2>📟 The problem</h2><p>' + esc(t.story) + '</p><pre class="out err">' + esc(t.error) + "</pre></div>" +
      '<div class="card"><h2>🔎 Investigate</h2>' + (steps || '<p class="small muted">Engineers don\'t guess. They collect evidence first.</p>') + next + "</div>" + diag + reveal +
      '<div class="nav">' + (i > 0 ? '<a class="btn ghost" href="#/trouble/' + (i - 1) + '">← Previous</a>' : '<span class="grow"></span>') + (st.step ? '<button class="btn ghost" data-act="ts-reset" data-n="' + i + '">↺ Try again</button>' : "") + (i < TS.length - 1 ? '<a class="btn ghost" href="#/trouble/' + (i + 1) + '">Next →</a>' : "") + "</div>";
  }

  function viewProgress() {
    var w = weakTopics().slice(0, 10), a = weekStats(0), b = weekStats(1);
    function row(label, x, y) { return "<tr><td>" + label + "</td><td><b>" + x + "</b></td><td class=\"muted\">" + y + "</td></tr>"; }
    var weak = w.length ? w.map(function (x) {
      var d = DAYS[x.day], reasons = Object.keys(x.why).map(function (k) { return k + " ×" + x.why[k]; }).join(", ");
      return '<a class="res" href="#/day/' + x.day + '">Day ' + x.day + ": " + esc(d.L.t) + "<small>" + esc(reasons) + " · revise the lesson, then redo its flashcards</small></a>";
    }).join("") : '<p class="muted">No weak topics yet. They appear when you miss quiz questions, flashcards or drill commands, or mark a day as difficult.</p>';
    var tips = [];
    if (a.q && a.qok / a.q < 0.7) tips.push("Your quiz accuracy is below 70% this week. Slow down: read the lesson again before answering.");
    if (dueCards().length > 30) tips.push("You have many flashcards due. Do 15 minutes of flashcards before new lessons.");
    if (w.length) tips.push("Start your next session by re-reading Day " + w[0].day + " (" + DAYS[w[0].day].L.t + ").");
    if (!a.days) tips.push("No days completed this week. Even 1 small lesson keeps your streak alive.");
    if (!tips.length) tips.push("Great balance this week. Keep going and do one troubleshooting incident.");
    return '<h1>📈 Progress</h1>' +
      '<div class="card"><h2>🎯 Revise next</h2>' + list(tips) + "</div>" +
      '<div class="card"><h2>🧩 Weak topics</h2><p class="small muted">Ranked from your wrong answers, forgotten flashcards, drill mistakes and days you marked difficult.</p>' + weak + "</div>" +
      '<div class="card"><h2>🗓️ Weekly report</h2><table class="words"><tr><td></td><td><b>Last 7 days</b></td><td class="muted">Week before</td></tr>' +
      row("Days completed", a.days, b.days) + row("Questions answered", a.q, b.q) + row("Quiz accuracy", pct(a.qok, a.q), pct(b.qok, b.q)) +
      row("Flashcards reviewed", a.cards, b.cards) + row("Drill accuracy", pct(a.drillOk, a.drill), pct(b.drillOk, b.drill)) + row("Incidents solved correctly", a.ts, b.ts) + "</table></div>" +
      '<div class="card"><h2>📊 Mastery by phase</h2><p class="small muted">A day counts only after it is marked done AND its quiz is answered. Opening a lesson is not mastery.</p>' +
      PH.map(function (p) { var m = phaseMastery(p); return '<div style="margin:10px 0"><div class="row small"><span class="grow">' + p.n + ". " + esc(p.name) + '</span><span class="muted">' + m + '%</span></div><div class="bar"><i style="width:' + m + "%;background:" + p.color + '"></i></div></div>'; }).join("") + "</div>";
  }

  function viewSearch(q) {
    q = (q || "").trim().toLowerCase();
    var res = "";
    if (q.length >= 2) {
      var hits = DAYS.filter(function (d) {
        if (!d || d.type !== "lesson") return false;
        var x = d.L, txt = [x.t, x.g, x.p].concat(x.l).concat((x.c || []).map(function (c) { return c[0] + " " + c[1]; })).join(" ").toLowerCase();
        return txt.indexOf(q) >= 0;
      }).map(function (d) { return '<a class="res" href="#/day/' + d.n + '">Day ' + d.n + ": " + esc(d.L.t) + "<small>" + esc(d.ph.name) + " · " + esc(d.L.g) + "</small></a>"; });
      AIL.forEach(function (a, i) { var txt = [a.t, a.why].concat(a.learn).concat(a.terms.map(function (t) { return t.join(" "); })).join(" ").toLowerCase(); if (txt.indexOf(q) >= 0) hits.push('<a class="res" href="#/ai/' + (i + 1) + '">AI Week ' + (i + 1) + ": " + esc(a.t) + "<small>" + esc(a.why) + "</small></a>"); });
      IV.forEach(function (v, i) { if ((v[1] + " " + v[2]).toLowerCase().indexOf(q) >= 0) hits.push('<a class="res" href="#/interview">💼 ' + esc(v[1]) + "<small>Interview bank</small></a>"); });
      res = hits.length ? hits.join("") : '<p class="muted">No results. Try another word, like "chmod", "docker", "RAG" or "S3".</p>';
    }
    return '<h1>Search</h1><div class="card"><input type="search" id="sq" placeholder="Search a command or topic (e.g. grep, IAM, RAG)" value="' + esc(q) + '" autofocus><div id="sr">' + res + "</div></div>";
  }

  function viewNotes() {
    var keys = Object.keys(S.notes).filter(function (k) { return (S.notes[k] || "").trim(); }).sort(function (a, b) { return a - b; });
    var out = keys.length ? keys.map(function (k) { var d = DAYS[k]; var t = d.type === "lesson" ? d.L.t : "Revision"; return '<div class="card"><h2><span class="num">' + k + "</span>" + esc(t) + '</h2><p style="white-space:pre-wrap">' + esc(S.notes[k]) + '</p><a href="#/day/' + k + '">Open day →</a></div>'; }).join("") : '<div class="card"><p class="muted">No notes yet. Write notes at the bottom of each day.</p></div>';
    return '<h1>My notes</h1><div class="row" style="margin-bottom:14px"><button class="btn" data-act="notes-txt">⬇ Download all notes (.txt)</button></div>' + out;
  }

  function viewMore() {
    return '<h1>More</h1>' +
      '<div class="card"><a class="res" href="#/notes">📝 My notes<small>All your daily notes in one place</small></a><a class="res" href="#/search">🔍 Search<small>Commands, topics, AI and interview questions</small></a><a class="res" href="#/drill">⌨️ Command drill<small>Type commands from memory</small></a><a class="res" href="#/progress">📈 Progress<small>Weak topics and weekly report</small></a><a class="res" href="#/trouble">🛠️ Troubleshooting lab<small>Investigate real incidents</small></a></div>' +
      '<div class="card"><h2>👤 Your name</h2><input type="text" id="nm" value="' + esc(S.name) + '" placeholder="Your name"><p></p><button class="btn" data-act="save-name">Save</button></div>' +
      '<div class="card"><h2>📍 Already started?</h2><p class="small muted">Mark all days before your current day as done.</p><div class="row"><input type="number" id="cur" min="1" max="180" value="' + currentDay() + '" style="width:120px"><button class="btn" data-act="set-day">Set my current day</button></div></div>' +
      '<div class="card"><h2>📲 Install as an app</h2><p><b>Android (Chrome):</b> tap ⋮ (top right) → <b>Add to Home screen</b> or <b>Install app</b>.</p><p><b>Laptop (Chrome/Edge):</b> click the install icon in the address bar.</p><p class="small muted">After installing, the app works offline too.</p><button class="btn hidden" id="installBtn" data-act="install">Install now</button></div>' +
      '<div class="card"><h2>💾 Backup your progress</h2><p class="small muted">Progress is saved only in this browser. Export a backup every week, and import it on your other device.</p><div class="row"><button class="btn" data-act="export">⬇ Export backup</button><label class="btn ghost">⬆ Import backup<input type="file" id="imp" accept=".json,application/json" class="hidden"></label></div></div>' +
      '<div class="card"><h2>🇮🇳 Hindi mein samjho</h2><p class="small muted">Simple, funny, in-depth Hinglish explanations inside lessons (every lesson in all 9 phases and all 26 AI lessons).</p><button class="btn ghost" data-act="hindi">' + (S.hindi ? "ON: tap to turn off" : "OFF: tap to turn on") + "</button></div>" +
      '<div class="card"><h2>🎨 Theme</h2><button class="btn ghost" data-act="theme">Switch light / dark</button></div>' +
      '<div class="card"><h2>⚠️ Reset</h2><p class="small muted">Deletes all progress, flashcards and notes in this browser.</p><button class="btn ghost" data-act="reset" style="border-color:var(--bad);color:var(--bad)">Reset everything</button></div>' +
      '<p class="small muted" style="text-align:center">Cloud &amp; DevOps + AI · 180-Day Course · v8.14 (3-level days: all 154 lesson days)</p>';
  }

  /* ---------- router ---------- */
  function render() {
    var h = location.hash.replace(/^#\/?/, ""), parts = h.split("/"), tab = parts[0] || "home", html;
    if (tab !== "review") SESSION = null;
    if (tab === "day") html = viewDay(parts[1]);
    else if (tab === "ai") html = viewAI(parts[1]);
    else if (tab === "course") html = viewCourse();
    else if (tab === "review") html = viewReview();
    else if (tab === "practice") html = viewPractice();
    else if (tab === "trouble") html = parts[1] !== undefined && parts[1] !== "" ? viewTrouble(parts[1]) : viewTroubleList();
    else if (tab === "progress") html = viewProgress();
    else if (tab === "projects") html = viewProjects();
    else if (tab === "project") html = viewProject(parts[1]);
    else if (tab === "drill") html = viewDrill();
    else if (tab === "interview") html = viewInterview();
    else if (tab === "search") html = viewSearch(decodeURIComponent(parts[1] || ""));
    else if (tab === "notes") html = viewNotes();
    else if (tab === "settings" || tab === "more") html = viewMore();
    else { tab = "home"; html = viewHome(); }
    $("#app").innerHTML = html;
    var map = { day: "course", ai: "course", review: "practice", drill: "practice", trouble: "practice", progress: "practice", projects: "course", project: "course", notes: "more", search: "more", settings: "more" };
    var on = map[tab] || tab;
    document.querySelectorAll(".tabs a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-tab") === on); });
    if (tab !== "search") window.scrollTo(0, 0);
    if (deferredPrompt) { var b = $("#installBtn"); if (b) b.classList.remove("hidden"); }
    var di = $("#drillIn"); if (di) di.focus();
  }
  function rerender() { var y = window.scrollY; render(); window.scrollTo(0, y); }
  window.addEventListener("hashchange", render);

  /* ---------- events ---------- */
  function drillCheck(skip) {
    var c = DRILL.items[DRILL.i], typed = skip ? "" : ($("#drillIn") || {}).value || "";
    var ok = !skip && norm(typed, c.ps) === norm(c.back, c.ps);
    DRILL.res = { ok: ok, typed: skip ? "(skipped)" : typed };
    if (ok) DRILL.ok++;
    S.drill.total++; if (ok) S.drill.ok++; logEv("drill", c.day, ok); save(); render();
  }
  document.addEventListener("click", function (e) {
    var jl = e.target.closest("[data-jump]");
    if (jl && !e.target.closest("[data-act]")) { var tgt = document.getElementById(jl.getAttribute("data-jump")); if (tgt) { e.preventDefault(); tgt.scrollIntoView({ behavior: "smooth", block: "start" }); } return; }
    var el = e.target.closest("[data-act]"); if (!el) return;
    if (el.tagName === "A") e.preventDefault();
    var act = el.getAttribute("data-act"), n = parseInt(el.getAttribute("data-n"), 10);
    if (act === "copy") {
      var text = el.parentNode.firstChild.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { el.textContent = "Copied"; }, function () {
        var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); el.textContent = "Copied"; } catch (x) {} ta.remove();
      });
      setTimeout(function () { el.textContent = "Copy"; }, 1500);
    } else if (act === "ans") {
      var id = el.getAttribute("data-q"); if (chosen(id) !== undefined) return;
      var i = parseInt(el.getAttribute("data-i"), 10), q = QBANK[id];
      ANS[id] = i;
      var dayOf = parseInt((id.match(/^[tqvw](\d+)/) || [])[1] || (id.match(/^r\d+-(\d+)/) || [])[1] || 0, 10);
      if (id.charAt(0) === "q") dayOf = parseInt(id.split("-")[1], 10);
      logEv(id.charAt(0) === "t" ? "quiz" : id.charAt(0) === "q" ? "rev" : id.charAt(0) === "r" ? "review" : "ai", dayOf, i === q[2]);
      if (id.charAt(0) === "t") S.lq[id] = { i: i, ok: i === q[2] };
      if (id.charAt(0) === "v" || id.charAt(0) === "w") S.lv[id] = { i: i, ok: i === q[2] };
      if (/^[vwt]/.test(id) && location.hash.indexOf("#/day/") === 0) { var dd = DAYS[parseInt(location.hash.split("/")[2], 10)]; if (dd && dd.type === "lesson" && LV[dd.li]) { save(); rerender(); return; } }
      save();
      var box = document.getElementById("q-" + id), tmp = document.createElement("div");
      tmp.innerHTML = qBlock(id, q); box.replaceWith(tmp.firstChild);
      var cur = DAYS[parseInt((location.hash.split("/")[2]) || "0", 10)];
      if (location.hash.indexOf("#/day/") === 0 && cur && cur.type !== "lesson" && id.charAt(0) === "q") {
        var ids = Object.keys(QBANK).filter(function (k) { return k.indexOf("q" + cur.n + "-") === 0; });
        if (ids.every(function (k) { return ANS[k] !== undefined; })) {
          var right = ids.filter(function (k) { return ANS[k] === QBANK[k][2]; }).length, best = S.quiz[cur.n];
          if (!best || right > best.score) { S.quiz[cur.n] = { score: right, total: ids.length }; save(); }
          rerender(); var sc = $("#score"); if (sc) sc.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
    } else if (act === "retry") {
      Object.keys(ANS).forEach(function (k) { if (k.indexOf("q" + n + "-") === 0) delete ANS[k]; }); render();
    } else if (act === "done") {
      S.done[n] = today(); save(); toast(n === TOTAL ? "🎓 You finished the whole course! Amazing!" : "🎉 Day " + n + " complete! +50 XP"); rerender();
    } else if (act === "undone") { delete S.done[n]; save(); rerender(); }
    else if (act === "done-next") { S.done[n] = today(); save(); toast("🎉 Day " + n + " complete! +50 XP"); location.hash = "#/day/" + Math.min(TOTAL, n + 1); window.scrollTo(0, 0); }
    else if (act === "warm-done" || act === "tk-close" || act === "su-done") {
      var stk = act === "warm-done" ? "warm" : act === "tk-close" ? "tk" : "su";
      if (stk === "tk") { var T = LV[DAYS[n].li].tk, rb = S.rub[n] || {}; if (!T.rubric.every(function (_, i) { return rb[i]; })) { toast("Tick every self-check box first"); return; } }
      if (stk === "su" && !(S.su[n] || "").trim()) { toast("Write your stand-up first"); return; }
      S.step[n] = S.step[n] || {}; S.step[n][stk] = 1; save(); toast(stk === "tk" ? "🎫 Ticket closed! +40 XP" : "✓ Done"); rerender();
    }
    else if (act === "lv-retry") { var k2 = el.getAttribute("data-k"); Object.keys(S.lv).forEach(function (id) { if (id.indexOf("v" + n + "-" + k2 + "-") === 0) delete S.lv[id]; }); Object.keys(ANS).forEach(function (id) { if (id.indexOf("v" + n + "-" + k2 + "-") === 0) delete ANS[id]; }); save(); rerender(); }
    else if (act === "timer") { var mins = parseInt(el.getAttribute("data-min"), 10); S.timer = { label: el.getAttribute("data-label"), end: Date.now() + mins * 60000 }; save(); toast("⏱ Timer started: " + mins + " min"); tickTimer(); }
    else if (act === "timer-stop") { S.timer = null; save(); tickTimer(); }
    else if (act === "exp-copy") {
      var eid = el.getAttribute("data-id"), txt = (S.exp[eid] || "").trim();
      if (!txt) { toast("Write your explanation first"); return; }
      var prompt = "I am a beginner learning Cloud and DevOps. Topic: " + el.getAttribute("data-topic") + ". Here is my explanation in my own words:\n\n" + txt + "\n\nPlease check it like a kind teacher: 1) what is correct, 2) what is wrong or missing, 3) one simple example to fix my understanding, 4) one interview question on this topic. Use simple English (Hinglish is okay).";
      (navigator.clipboard ? navigator.clipboard.writeText(prompt) : Promise.reject()).then(function () { toast("📋 Prompt copied: paste it into an AI chat"); }, function () { toast("Copy failed: select the text and copy it"); });
    }
    else if (act === "ai-done") { S.aiDone[n] = today(); save(); toast("🤖 AI lesson " + n + " done! +40 XP"); rerender(); }
    else if (act === "ai-undone") { delete S.aiDone[n]; save(); rerender(); }
    else if (act === "card-show") { SESSION.shown = true; render(); }
    else if (act === "card-good" || act === "card-again") {
      var c = SESSION.q.shift(), good = act === "card-good";
      gradeCard(c.id, good); SESSION.done++; SESSION.shown = false;
      if (!good) { SESSION.again++; SESSION.q.splice(Math.min(3, SESSION.q.length), 0, c); } // see it again in a few cards
      if (!SESSION.q.length) toast("🧠 Flashcards done for today!");
      render();
    }
    else if (act === "hard") { S.hard[n] = !S.hard[n]; save(); toast(S.hard[n] ? "Added to weak topics. We'll revise it!" : "Removed from weak topics"); rerender(); }
    else if (act === "ts-step") { var st = S.ts[n] || { step: 0 }; st.step++; S.ts[n] = st; save(); rerender(); }
    else if (act === "ts-ans") { var st2 = S.ts[n]; st2.ans = parseInt(el.getAttribute("data-i"), 10); st2.ok = st2.ans === TS[n].q[2]; if (!st2.solved) logEv("ts", TS[n].day, st2.ok); st2.solved = true; save(); toast(st2.ok ? "🎯 Correct diagnosis!" : "Not quite. Read the root cause below."); rerender(); }
    else if (act === "ts-reset") { S.ts[n] = { step: 0, solved: (S.ts[n] || {}).solved, ok: (S.ts[n] || {}).ok }; save(); render(); }
    else if (act === "proj-done") { var ps = S.proj[n]; ps.done = today(); save(); toast("🏁 Project " + n + " complete! +200 XP"); rerender(); }
    else if (act === "proj-undone") { delete S.proj[n].done; save(); rerender(); }
    else if (act === "hindi") { S.hindi = !S.hindi; save(); toast(S.hindi ? "Hindi mein samjho: ON" : "Hindi mein samjho: OFF"); rerender(); }
    else if (act === "drill-check") drillCheck(false);
    else if (act === "drill-skip") drillCheck(true);
    else if (act === "drill-next") { DRILL.i++; DRILL.res = null; render(); }
    else if (act === "drill-new") { DRILL = null; render(); }
    else if (act === "theme") { S.theme = S.theme === "light" ? "dark" : "light"; save(); applyTheme(); }
    else if (act === "save-name") { S.name = $("#nm").value.trim().slice(0, 40); save(); toast("Saved"); }
    else if (act === "set-day") {
      var cday = Math.max(1, Math.min(TOTAL, parseInt($("#cur").value, 10) || 1));
      S.done = {}; for (var k = 1; k < cday; k++) S.done[k] = today(); save(); toast("Current day set to " + cday); location.hash = "#/";
    } else if (act === "export") { S.lastBak = today(); save(); } if (act === "export") download("devops-course-backup-" + today() + ".json", JSON.stringify(S, null, 2), "application/json");
    else if (act === "notes-txt") {
      var out = "My Cloud & DevOps notes\n\n";
      Object.keys(S.notes).sort(function (a, b) { return a - b; }).forEach(function (k) { if (!(S.notes[k] || "").trim()) return; var d = DAYS[k]; out += "Day " + k + " - " + (d.type === "lesson" ? d.L.t : "Revision") + "\n" + S.notes[k] + "\n\n"; });
      download("my-devops-notes.txt", out, "text/plain");
    } else if (act === "reset") {
      if (confirmReset()) { var nm = S.name, th = S.theme; S = blank(); S.name = nm; S.theme = th; save(); ANS = {}; toast("All progress deleted"); render(); }
    } else if (act === "install" && deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; el.classList.add("hidden"); }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.id === "drillIn") { e.preventDefault(); drillCheck(false); } });
  var resetArmed = 0;
  function confirmReset() { if (Date.now() - resetArmed < 4000) return true; resetArmed = Date.now(); toast("Tap Reset again to confirm"); return false; }
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.hasAttribute("data-rub")) { var rn = t.getAttribute("data-rub"); S.rub[rn] = S.rub[rn] || {}; S.rub[rn][t.getAttribute("data-i")] = t.checked; save(); return; }
    if (t.hasAttribute("data-check")) { var n = t.getAttribute("data-check"); S.checks[n] = S.checks[n] || {}; S.checks[n][t.getAttribute("data-k")] = t.checked; save(); }
    else if (t.hasAttribute("data-iv")) { S.iv[t.getAttribute("data-iv")] = t.checked; save(); }
    else if (t.hasAttribute("data-pcheck")) { var pn = t.getAttribute("data-pcheck"); S.proj[pn] = S.proj[pn] || {}; S.proj[pn].checks = S.proj[pn].checks || {}; S.proj[pn].checks[t.getAttribute("data-i")] = t.checked; if (!t.checked) delete S.proj[pn].done; save(); rerender(); }
    else if (t.hasAttribute("data-purl")) { var pu = t.getAttribute("data-purl"); S.proj[pu] = S.proj[pu] || {}; S.proj[pu].url = t.value.trim(); save(); rerender(); }
    else if (t.id === "imp" && t.files[0]) {
      var r = new FileReader();
      r.onload = function () {
        try { var data = JSON.parse(r.result); if (!data.done) throw 0; S = Object.assign(blank(), data); if (!S.drill) S.drill = { ok: 0, total: 0 }; save(); applyTheme(); toast("Backup imported"); location.hash = "#/"; render(); }
        catch (x) { toast("This file is not a valid backup"); }
      };
      r.readAsText(t.files[0]);
    }
  });
  var noteTimer;
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t.hasAttribute("data-pscore")) {
      var sn = t.getAttribute("data-pscore"), mx = parseInt(t.getAttribute("max"), 10), v = Math.max(0, Math.min(mx, parseInt(t.value, 10) || 0));
      S.proj[sn] = S.proj[sn] || {}; S.proj[sn].score = S.proj[sn].score || {}; S.proj[sn].score[t.getAttribute("data-i")] = t.value === "" ? undefined : v; save();
      var tot = 0; Object.keys(S.proj[sn].score).forEach(function (k) { tot += S.proj[sn].score[k] || 0; }); var el2 = $("#ptotal"); if (el2) el2.textContent = tot;
      return;
    }
    if (t.hasAttribute("data-exp")) { S.exp[t.getAttribute("data-exp")] = t.value; clearTimeout(noteTimer); noteTimer = setTimeout(save, 400); return; }
    if (t.hasAttribute("data-su")) { S.su[t.getAttribute("data-su")] = t.value; clearTimeout(noteTimer); noteTimer = setTimeout(save, 400); return; }
    if (t.hasAttribute("data-notes")) { clearTimeout(noteTimer); noteTimer = setTimeout(function () { S.notes[t.getAttribute("data-notes")] = t.value; save(); }, 400); }
    else if (t.id === "sq") {
      var tmp = document.createElement("div"); tmp.innerHTML = viewSearch(t.value);
      $("#sr").innerHTML = tmp.querySelector("#sr").innerHTML;
      try { history.replaceState(null, "", "#/search/" + encodeURIComponent(t.value)); } catch (x) {}
    }
  });
  function tickTimer() {
    var bar = document.getElementById("tmr");
    if (!S.timer) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement("div"); bar.id = "tmr"; document.body.appendChild(bar); }
    var left = Math.round((S.timer.end - Date.now()) / 1000);
    if (left <= 0) { var lb = S.timer.label; S.timer = null; save(); bar.remove(); toast("⏰ Time up: " + lb + ". Take a 2-minute stretch!"); try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (x) {} return; }
    bar.innerHTML = "⏱ " + esc(S.timer.label) + " · <b>" + Math.floor(left / 60) + ":" + ("0" + left % 60).slice(-2) + '</b> left <button class="btn ghost sm" data-act="timer-stop">Stop</button>';
  }
  setInterval(tickTimer, 1000);
  function download(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function applyTheme() { document.documentElement.classList.toggle("light", S.theme === "light"); var m = $("meta[name=theme-color]"); if (m) m.content = S.theme === "light" ? "#f6f8fa" : "#0d1117"; }

  /* ---------- install + offline ---------- */
  var deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferredPrompt = e; var b = $("#installBtn"); if (b) b.classList.remove("hidden"); });
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () { try { navigator.serviceWorker.register("sw.js").catch(function () {}); } catch (x) {} });
  }

  applyTheme();
  render();
})();
