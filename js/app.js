/* CLOUD & DEVOPS ENGINEER — ZERO TO JOB READY
   Single-page app. No build step, no server, no external libraries.
   All progress is stored in this browser's LocalStorage. */
(function () {
  "use strict";
  const C = window.CDJ;
  const KEY = "cdj-progress-v1";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const md = s => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

  /* ---------------- Storage ---------------- */
  function defaults() {
    return { version: 1, created: new Date().toISOString(), theme: null, setupDone: false, days: {}, gates: {}, notes: [], flash: {},
      interview: {}, ts: {}, projects: {}, setup: {}, log: {}, weakCustom: [], revised: {}, mock: [],
      pace: "deep", srs: {}, eng: {}, reinf: {}, ttsRate: 0.9 };
  }
  let S = load();
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) return Object.assign(defaults(), JSON.parse(raw)); } catch (e) { /* storage blocked */ }
    return defaults();
  }
  let saveWarned = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { if (!saveWarned) { toast("Progress could not be saved in this browser. Use Export to keep a backup."); saveWarned = true; } }
  }
  function ds(n) {
    if (!S.days[n]) S.days[n] = { m: [0, 0, 0, 0, 0], e: [0, 0, 0, 0], quiz: null, lab: "", hard: false, explain: "", notes: "", done: false, doneAt: null };
    return S.days[n];
  }
  function logToday() { const d = istDate(); S.log[d] = (S.log[d] || 0) + 1; }

  /* ---------------- Time (IST) ---------------- */
  function istDate(dt) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(dt || new Date()); }
  function istHM() {
    const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    return p.find(x => x.type === "hour").value + ":" + p.find(x => x.type === "minute").value;
  }
  function daysAgo(iso) { if (!iso) return 999; return Math.floor((new Date(istDate()) - new Date(istDate(new Date(iso)))) / 86400000); }

  /* ---------------- Derived progress ---------------- */
  const TOTAL = 120;
  const day = n => C.days[n - 1];
  function currentDay() { for (let n = 1; n <= TOTAL; n++) if (!(S.days[n] && S.days[n].done)) return n; return TOTAL; }
  function doneCount() { let c = 0; for (let n = 1; n <= TOTAL; n++) if (S.days[n] && S.days[n].done) c++; return c; }
  function quizPct(n) { const q = S.days[n] && S.days[n].quiz; return q ? pct(q.best, q.total) : null; }
  function gateStatus(mid) { const g = S.gates[mid]; if (!g || !g.attempts.length) return "none"; return g.status; }
  function moduleDaysDone(m) { for (let n = m.days[0]; n <= m.days[1]; n++) if (!(S.days[n] && S.days[n].done)) return false; return true; }
  function masteredCount() { return C.modules.filter(m => gateStatus(m.id) === "mastered").length; }
  function avgQuiz() { const v = []; for (let n = 1; n <= TOTAL; n++) { const p = quizPct(n); if (p != null) v.push(p); } return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; }
  function streak() { let s = 0; const d = new Date(); for (let i = 0; i < 400; i++) { const k = istDate(new Date(d.getTime() - i * 86400000)); if (S.log[k]) s++; else if (i > 0) break; } return s; }
  function nextLesson() {
    for (const m of C.modules) { if (moduleDaysDone(m) && gateStatus(m.id) !== "mastered") return { text: `Mastery gate: ${m.title}`, href: `#/gate/${m.id}` }; }
    return todayTask();
  }
  function weakDays() {
    const out = [];
    for (let n = 1; n <= TOTAL; n++) {
      const s = S.days[n]; if (!s) continue; const p = quizPct(n); const why = [];
      if (p != null && p < 75) why.push(`quiz ${p}%`);
      if (s.hard) why.push("marked difficult");
      if (s.lab === "help") why.push("lab done with help");
      if (s.lab === "not") why.push("lab not completed");
      if (why.length) out.push({ n, why });
    }
    return out;
  }
  function revisionDue() {
    const out = [];
    for (let n = 1; n <= TOTAL; n++) {
      const s = S.days[n]; if (!s || !s.done) continue;
      const age = daysAgo(s.doneAt); const last = S.revised[n] || [];
      const steps = [1, 3, 7, 21, 60]; const due = steps.find(st => age >= st && !last.includes(st));
      if (due) out.push({ n, step: due, age });
    }
    return out;
  }

  /* ----- Pace, reinforcement, memory review, English schedule ----- */
  const deep = () => S.pace !== "standard";
  function reinfDone(n) { return !!(S.reinf[n] && S.reinf[n].done); }
  function learnReady(n) { const s = S.days[n]; const p = quizPct(n); return !!s && p != null && p >= 75 && (s.lab === "alone" || s.lab === "help") && (s.explain || "").trim().length >= 60; }
  function todayTask() {
    const n = currentDay();
    if (deep() && learnReady(n) && !reinfDone(n)) return { kind: "reinforce", n, text: `Reinforcement day for Day ${n}: ${day(n).t}`, href: `#/reinforce/${n}` };
    return { kind: "learn", n, text: `Day ${n}: ${day(n).t}`, href: `#/day/${n}` };
  }
  function addDays(dateStr, k) { const d = new Date(dateStr + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); }
  function finishEstimate() {
    const left = TOTAL - doneCount(); const gatesLeft = C.modules.filter(m => gateStatus(m.id) !== "mastered").length;
    const daysNeeded = left * (deep() ? 2 : 1) + gatesLeft + (deep() ? 5 * 3 : 0);
    return { daysNeeded, date: addDays(istDate(), daysNeeded) };
  }
  const SRS_GAPS = [1, 2, 4, 8, 16, 32, 64];
  function srsSeed(n) { day(n).quiz.forEach((_, i) => { const id = n + "-" + i; if (!S.srs[id]) S.srs[id] = { box: 0, due: addDays(istDate(), 1) }; }); }
  function srsDue() { const t = istDate(); return Object.keys(S.srs).filter(k => S.srs[k].due <= t); }
  function engIndex(n) { return Math.min(C.english.length - 1, Math.floor((n - 1) * C.english.length / TOTAL)); }
  function engForDay(n) { return C.english[engIndex(n)]; }
  function engStartDay(i) { for (let n = 1; n <= TOTAL; n++) if (engIndex(n) === i) return n; return TOTAL; }
  const PARTS = { 1: "Foundations of technical English", 2: "Workplace communication", 3: "Explaining and documenting", 4: "Interviews and career", 5: "Professional ethics", 6: "Fluency practice" };

  /* ----- Text-to-speech (Listen buttons) ----- */
  const canSpeak = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  function pickVoice() { const v = speechSynthesis.getVoices(); return v.find(x => /en[-_]IN/i.test(x.lang)) || v.find(x => /en[-_]GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; }
  function speak(text) {
    if (!canSpeak) { toast("Listening is not supported in this browser. Try Chrome."); return; }
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
    const clean = String(text).replace(/[`*]/g, "").replace(/🔊\s*Listen/g, "").replace(/\s+/g, " ").trim();
    const parts = clean.match(/[^.!?]+[.!?]*/g) || [clean];
    parts.forEach(t => { const u = new SpeechSynthesisUtterance(t); const v = pickVoice(); if (v) u.voice = v; u.lang = v ? v.lang : "en-IN"; u.rate = S.ttsRate || 0.9; speechSynthesis.speak(u); });
  }
  const listenBtn = (label) => canSpeak ? `<button type="button" class="btn tiny ghost listen" data-act="speak-sec" aria-label="Listen to ${esc(label || "this section")}">🔊 Listen</button>` : "";
  const sayBtn = (text) => canSpeak ? `<button type="button" class="btn tiny ghost" data-act="say" data-say="${esc(text)}" aria-label="Listen">🔊</button>` : "";

  /* ----- Memory card & speaking prompt generated from each lesson ----- */
  function firstSentence(t) { const m = String(t).match(/^.*?[.!?](\s|$)/); return (m ? m[0] : t).trim(); }
  function memCard(d) {
    const cmd = d.demo && d.demo.length ? d.demo[0][0] : "";
    return `<section class="memcard" id="memcard"><div class="memcard-h"><h2>🧠 Memory card</h2>${listenBtn("memory card")}</div>
      <p class="muted">Read this first, read it again at the end, and once more before sleep.</p>
      <p><b>Key idea:</b> ${md(firstSentence(d.what))}</p><p><b>Picture it:</b> ${md(firstSentence(d.analogy))}</p>
      <ul>${d.sum.map(x => `<li>${md(x)}</li>`).join("")}</ul>
      <p><b>Words:</b> ${d.g.map(g => esc(g.split("|")[0])).join(" · ")}${cmd ? `<br><b>Command to remember:</b> <code>${esc(cmd)}</code>` : ""}</p></section>`;
  }
  function speakPrompt(d) {
    const terms = d.g.map(g => g.split("|")[0]);
    return `<ol class="speak"><li>Say: “<b>${esc(d.t)}</b> is …” — finish it in one simple sentence.</li><li>Say: “We need it because …”</li><li>Say: “For example, in a company …”</li><li>Say: “A common mistake is …”</li>
      <li>Say each word aloud and use it in a sentence: ${terms.map(t => `<span class="word">${esc(t)} ${sayBtn(t)}</span>`).join(" ")}</li></ol>
      <p class="muted">Record yourself on your phone (about 60 seconds). Listen once, then say it again better. Speak slowly — clear is better than fast.</p>`;
  }
  function mentorText(kind, title, body) {
    const head = kind === "english" ? `Please correct my English in this practice. Explain each mistake simply and show the corrected version. Topic: ${title}` :
      kind === "gate" ? `Please grade my mastery-gate answers for "${title}" honestly (score each out of the points shown), point out technical mistakes, and gently correct my English.` :
      `Please check my explanation of "${title}" for technical accuracy and gently correct my English. Explain mistakes simply and give me a better version.`;
    return head + "\n\n" + body;
  }

  /* ---------------- UI helpers ---------------- */
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2600); }
  function bar(v, label) { return `<div class="bar" role="progressbar" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label || "progress")}"><span style="width:${v}%"></span></div>`; }
  function chip(text, kind) { return `<span class="chip ${kind || ""}">${esc(text)}</span>`; }
  function statusChip(n) {
    const s = S.days[n]; if (!s) return chip("Not started");
    if (s.done) { const p = quizPct(n); return p != null && p < 75 ? chip("Done · revise", "warn") : chip("Completed", "ok"); }
    if (s.m.some(Boolean) || s.e.some(Boolean) || s.quiz) return chip("In progress", "info");
    return chip("Not started");
  }
  function gateChip(mid) {
    const st = gateStatus(mid); const g = S.gates[mid];
    const map = { none: ["Gate not taken", ""], reteach: ["Re-teach needed", "bad"], practice: ["More practice", "warn"], challenge: ["One more challenge", "info"], mastered: ["Mastered", "ok"] };
    return chip(map[st][0] + (g && g.best != null ? ` · best ${g.best}%` : ""), map[st][1]);
  }
  function askConfirm(msg, okLabel) {
    return new Promise(res => {
      const d = document.createElement("div"); d.className = "modal"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true");
      d.innerHTML = `<div class="modal-box"><p>${esc(msg)}</p><div class="row"><button class="btn primary" data-m="ok">${esc(okLabel || "Yes")}</button><button class="btn ghost" data-m="no">Cancel</button></div></div>`;
      document.body.appendChild(d); d.querySelector('[data-m="no"]').focus();
      d.addEventListener("click", e => { const b = e.target.closest("[data-m]"); if (!b && e.target !== d) return; d.remove(); res(!!b && b.dataset.m === "ok"); });
      d.addEventListener("keydown", e => { if (e.key === "Escape") { d.remove(); res(false); } });
    });
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(() => toast("Copied"), () => fallbackCopy(text));
    fallbackCopy(text);
  }
  function fallbackCopy(text) { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); toast("Copied"); } catch (e) { toast("Select the text and copy it manually"); } ta.remove(); }
  function download(name, text, type) { const b = new Blob([text], { type: type || "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function cmdTable(demo) {
    return demo.map(c => {
      const parts = (c[1] || "").split(" | ").map(p => { const i = p.indexOf(" = "); return i > -1 ? [p.slice(0, i), p.slice(i + 3)] : ["", p]; });
      return `<div class="cmd"><div class="cmd-line"><pre><code>${esc(c[0])}</code></pre><button class="btn tiny ghost" data-act="copy" data-text="${esc(c[0])}" aria-label="Copy command">Copy</button></div>
      ${danger(c[0]) ? `<p class="danger">⚠ Careful: ${esc(danger(c[0]))}</p>` : ""}
      <table class="words"><thead><tr><th>Word</th><th>Meaning</th></tr></thead><tbody>${parts.map(p => `<tr><td><code>${esc(p[0])}</code></td><td>${md(p[1])}</td></tr>`).join("")}</tbody></table>
      ${c[2] ? `<div class="out-label">Expected output (example)</div><pre class="out">${esc(c[2])}</pre>` : ""}</div>`;
    }).join("");
  }
  const DANGER = [[/rm\s+-rf|rm\s+-r\b/, "deletes files and folders permanently — there is no recycle bin."], [/terraform destroy/, "deletes every resource in this Terraform state."], [/kubectl delete/, "removes Kubernetes objects."], [/docker system prune|docker rm|docker rmi/, "removes containers/images; data in unnamed volumes may be lost."], [/chmod\s+777/, "gives everyone full access — avoid on real servers."], [/aws .*(run-instances|create-nat-gateway|create-db-instance|create-load-balancer)/, "creates a real AWS resource that can cost money. Use only in a practice account and delete it afterwards."], [/aws s3 rb|aws s3 rm|delete-/, "deletes AWS resources or data."], [/git push --force|git reset --hard/, "can permanently lose commits or other people's work."], [/userdel|groupdel/, "removes users/groups."], [/mkfs|dd if=/, "can erase a disk."], [/shutdown|reboot/, "turns the machine off or restarts it."]];
  function danger(cmd) { const d = DANGER.find(x => x[0].test(cmd)); return d ? d[1] : ""; }

  /* ---------------- Quiz engine ---------------- */
  const QUIZ = {};
  function quizHTML(id, qs, opts) {
    QUIZ[id] = { qs, opts: opts || {} };
    return `<form class="quiz" id="quiz-${id}" onsubmit="return false">${qs.map((q, i) => `
      <fieldset class="q" data-i="${i}"><legend><span class="qn">Q${i + 1}.</span> ${md(q[0])}</legend>
      ${q[1].map((o, j) => `<label class="opt"><input type="radio" name="${id}-${i}" value="${j}"> <span>${md(o)}</span></label>`).join("")}
      <div class="q-tools"><button type="button" class="btn tiny ghost" data-act="quiz-hint" data-quiz="${id}" data-i="${i}">Hint</button></div>
      <div class="hint" hidden></div><div class="fb" hidden></div></fieldset>`).join("")}
      <div class="row"><button type="button" class="btn primary" data-act="quiz-check" data-quiz="${id}">Check my answers</button>
      <button type="button" class="btn ghost" data-act="quiz-reset" data-quiz="${id}">Try again</button></div>
      <div class="quiz-result" aria-live="polite"></div></form>`;
  }
  function quizHint(id, i) {
    const q = QUIZ[id].qs[i]; const box = $(`#quiz-${id} fieldset[data-i="${i}"] .hint`);
    if (q[4]) box.innerHTML = "💡 " + md(q[4]);
    else { const wrong = q[1].map((o, j) => j).filter(j => j !== q[2]); const k = wrong[Math.floor(Math.random() * wrong.length)]; box.innerHTML = `💡 You can rule out: “${md(q[1][k])}”. Think about why.`; }
    box.hidden = false;
  }
  function quizCheck(id) {
    const { qs, opts } = QUIZ[id]; const form = $(`#quiz-${id}`); let score = 0; let missing = 0;
    qs.forEach((q, i) => { if (!form.querySelector(`input[name="${id}-${i}"]:checked`)) missing++; });
    if (missing) { form.querySelector(".quiz-result").innerHTML = `<p class="warn-text">Please answer all questions first (${missing} left). Guessing is fine — mistakes help you learn.</p>`; return; }
    const results = [];
    qs.forEach((q, i) => {
      const sel = +form.querySelector(`input[name="${id}-${i}"]:checked`).value; const fs = form.querySelector(`fieldset[data-i="${i}"]`); const fb = fs.querySelector(".fb");
      fs.classList.remove("right", "wrong");
      results.push(sel === q[2]);
      if (sel === q[2]) { score++; fs.classList.add("right"); fb.innerHTML = `✅ <b>Correct.</b> ${md(q[3])}`; }
      else { fs.classList.add("wrong"); fb.innerHTML = `❌ <b>Not quite.</b> You chose “${md(q[1][sel])}”. The correct answer is “${md(q[1][q[2]])}”.<br>${md(q[3])}`; }
      fb.hidden = false;
    });
    const p = pct(score, qs.length);
    const msg = p >= 90 ? "Excellent! You understand this well." : p >= 75 ? "Good. Read the explanations for any mistakes." : p >= 60 ? "Getting there. Re-read the lesson sections for the questions you missed, then try again." : "This needs more time — that is completely normal. Go back to the explanation and the analogy, then try again.";
    form.querySelector(".quiz-result").innerHTML = `<div class="score ${p >= 75 ? "ok" : "warn"}"><b>${score}/${qs.length}</b> (${p}%) — ${msg}</div>`;
    if (opts.onScore) opts.onScore(score, qs.length, results);
  }
  function quizReset(id) { const form = $(`#quiz-${id}`); form.reset(); $$("fieldset", form).forEach(f => { f.classList.remove("right", "wrong"); $(".fb", f).hidden = true; $(".hint", f).hidden = true; }); $(".quiz-result", form).innerHTML = ""; }

  /* ---------------- Views ---------------- */
  const V = {};

  V.dashboard = function () {
    const n = currentDay(); const d = day(n); const done = doneCount(); const nl = nextLesson(); const aq = avgQuiz(); const hm = istHM();
    const sess = [...C.timetable.morning.map(x => ["Morning", ...x]), ...C.timetable.evening.map(x => ["Evening", ...x])];
    const now = sess.find(s => hm >= s[1] && hm < s[2]);
    return `
    ${!S.setupDone ? `<div class="banner"><b>Step 1: verify your laptop setup.</b> Day 1 starts after your tools are ready. <a class="btn small primary" href="#/setup">Open setup checklist</a></div>` : ""}
    <section class="hero"><p class="eyebrow">Self-study programme · 120 days · Slow and steady</p>
      <h1>Cloud &amp; DevOps Engineer — Zero to Job Ready</h1>
      <p class="lead">Teach → Show → Practise together → Practise alone → Test → Revise → Master. Take your time — understanding matters more than speed.</p>
      <div class="row"><a class="btn primary" href="${nl.href}">Continue: ${esc(nl.text)}</a><a class="btn ghost" href="#/today">Today's checklist</a></div>
      <p class="muted small">No course can guarantee a job. This one gives you the best chance: real skills, proof in projects, clear communication and steady revision.</p></section>
    <div class="grid stats">
      <div class="stat"><span class="k">Days completed</span><span class="v">${done}<small>/120</small></span>${bar(pct(done, 120), "days completed")}</div>
      <div class="stat"><span class="k">Topics mastered</span><span class="v">${masteredCount()}<small>/${C.modules.length}</small></span>${bar(pct(masteredCount(), C.modules.length), "topics mastered")}</div>
      <div class="stat"><span class="k">Average quiz</span><span class="v">${aq == null ? "—" : aq + "%"}</span><span class="muted">Target: 75% or more</span></div>
      <div class="stat"><span class="k">Study streak</span><span class="v">${streak()}<small> ${streak() === 1 ? "day" : "days"}</small></span><span class="muted">Any study activity counts</span></div>
    </div>
    <div class="grid two">
      <section class="card"><h2>Current lesson</h2><p class="muted">Day ${n} · ${esc(C.phaseOf(n).title)}</p><h3>${esc(d.t)}</h3><p>${md(d.what)}</p>${statusChip(n)}
        <div class="row"><a class="btn primary" href="#/day/${n}">Open Day ${n}</a></div></section>
      <section class="card"><h2>Right now (IST ${hm})</h2>${now ? `<p><b>${now[0]} · ${now[1]}–${now[2]}</b></p><p>${esc(now[3])}</p>` : `<p class="muted">No study session is scheduled right now. Next sessions: 6:30 AM and 7:30 PM.</p>`}
        <ul class="plain">${sess.map(s => `<li class="${now === s ? "now" : ""}"><span class="mono">${s[1]}</span> ${esc(s[3])}</li>`).join("")}</ul></section>
    </div>
    <div class="grid three">
      <section class="card"><h2>🧠 Memory review</h2>${(() => { const k = srsDue().length; return k ? `<p><b>${k}</b> question(s) are due today. 10 minutes keeps them in memory.</p><a class="btn small primary" href="#/memory">Start memory review</a>` : `<p class="muted">Nothing due. Questions from your lessons come back on days 1, 2, 4, 8, 16, 32…</p>`; })()}</section>
      <section class="card"><h2>🗣 English today</h2>${(() => { const e = engForDay(currentDay()); const st = S.eng[e.id] || {}; return `<p><b>${esc(e.t)}</b> ${st.done ? chip("Done", "ok") : ""}</p><a class="btn small" href="#/english/${e.id}">Open English lesson</a>`; })()}</section>
      <section class="card"><h2>Pace</h2>${(() => { const f = finishEstimate(); return `<p>${deep() ? "<b>Deep</b>: learn day + reinforcement day" : "<b>Standard</b>: one lesson per day"}.</p><p class="muted">Estimated finish: about ${f.daysNeeded} study days (around ${esc(f.date)}).</p><a class="btn small ghost" href="#/progress#pace">Change pace</a>`; })()}</section>
    </div>
    <div class="grid three">
      <section class="card"><h2>Revision due</h2>${(() => { const r = revisionDue(); return r.length ? `<p>${r.length} lesson(s) are ready for spaced revision.</p><a class="btn small" href="#/revision">Open revision centre</a>` : `<p class="muted">Nothing due. Revision appears 1, 3, 7, 21 and 60 days after you finish a lesson.</p>`; })()}</section>
      <section class="card"><h2>Weak topics</h2>${(() => { const w = weakDays(); return w.length ? `<p>${w.length} lesson(s) need more practice.</p><a class="btn small" href="#/weak">See weak topics</a>` : `<p class="muted">No weak topics recorded yet.</p>`; })()}</section>
      <section class="card"><h2>Backup</h2><p class="muted">Progress is saved in this browser only. Export a backup every week.</p><button class="btn small" data-act="export">Export progress (JSON)</button></section>
    </div>
    <section class="card"><h2>Phase progress</h2>${C.phases.map(p => { let c = 0; for (let i = p.days[0]; i <= p.days[1]; i++) if (S.days[i] && S.days[i].done) c++; const t = p.days[1] - p.days[0] + 1; return `<div class="phase-row"><div><b>Phase ${p.id}</b> · ${esc(p.title)} <span class="muted">(Days ${p.days[0]}–${p.days[1]})</span></div>${bar(pct(c, t), p.title)}<span class="muted">${c}/${t}</span></div>`; }).join("")}</section>`;
  };

  V.roadmap = function () {
    const cur = currentDay();
    return `<h1>120-day roadmap</h1><p class="lead">Five phases, eighteen topics. Each topic ends with a mastery gate. You may open any day, but move forward only when you pass the checks.</p>
    <div class="legend">${chip("Completed", "ok")} ${chip("Done · revise", "warn")} ${chip("In progress", "info")} ${chip("Not started")}</div>
    ${C.phases.map(p => `<section class="card"><h2>Phase ${p.id}: ${esc(p.title)}</h2><p class="muted">Days ${p.days[0]}–${p.days[1]}</p>
      ${C.modules.filter(m => m.phase === p.id).map(m => `<div class="module"><div class="module-h"><h3>${esc(m.title)} <span class="muted">· Days ${m.days[0]}–${m.days[1]}</span></h3><a href="#/gate/${m.id}" class="gate-link">${gateChip(m.id)}</a></div>
        <div class="days">${range(m.days[0], m.days[1]).map(n => { const s = S.days[n]; const p2 = quizPct(n); const cls = s && s.done ? (p2 != null && p2 < 75 ? "warn" : "ok") : s && (s.m.some(Boolean) || s.quiz) ? "info" : ""; return `<a class="day-tile ${cls} ${n === cur ? "cur" : ""}" href="#/day/${n}" title="${esc(day(n).t)}"><span>${n}</span><small>${esc(day(n).t)}</small></a>`; }).join("")}</div></div>`).join("")}
      ${p.project ? `<p>Phase project: <a href="#/projects/${p.project}">${esc((C.projects.find(x => x.id === p.project) || {}).title || "")}</a></p>` : ""}</section>`).join("")}`;
  };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

  V.day = function (arg) {
    let n = parseInt(arg, 10); if (!n || n < 1 || n > TOTAL) n = currentDay();
    const d = day(n); const s = ds(n); const m = C.moduleOf(n); const ph = C.phaseOf(n); const prev = n > 1 ? n - 1 : null; const next = n < TOTAL ? n + 1 : null;
    const qid = "day" + n;
    const qhtml = quizHTML(qid, d.quiz, { onScore: (sc, t) => { const q = s.quiz || { best: 0, total: t, attempts: 0 }; q.attempts++; q.last = sc; q.total = t; q.best = Math.max(q.best, sc); q.at = new Date().toISOString(); s.quiz = q; srsSeed(n); logToday(); save(); renderCompleteBox(n); } });
    const yesterday = n > 1 ? day(n - 1) : null;
    const step = (num, title, body) => `<section class="step" id="s${num}"><h2><span class="num">${num}</span>${title}${num <= 7 || num === 13 || num === 14 ? listenBtn(title) : ""}</h2>${body}</section>`;
    const eng = engForDay(n);
    return `${n === 1 && !S.setupDone ? `<div class="banner"><b>Before Day 1:</b> please verify your laptop setup so every lab works. <a class="btn small primary" href="#/setup">Open setup checklist</a></div>` : ""}<nav class="crumbs"><a href="#/roadmap">Roadmap</a> › Phase ${ph.id} › ${esc(m.title)}</nav>
    <header class="day-h"><div><p class="eyebrow">Day ${n} of 120</p><h1>${esc(d.t)}</h1>${statusChip(n)} ${s.hard ? chip("Marked difficult", "warn") : ""}</div>
      <div class="row">${prev ? `<a class="btn ghost small" href="#/day/${prev}">← Day ${prev}</a>` : ""}${next ? `<a class="btn ghost small" href="#/day/${next}">Day ${next} →</a>` : ""}</div></header>

    <details class="card sessions"><summary><b>Today's sessions</b> <span class="muted">(${s.m.filter(Boolean).length}/5 morning · ${s.e.filter(Boolean).length}/4 evening)</span></summary>
      <div class="grid two">${sessionList(n, "m", "Morning 6:30–8:30 AM", C.timetable.morning, [
        yesterday ? `Revise Day ${n - 1}: ${yesterday.t} — read its summary and flashcards` : "Read the welcome and the setup checklist",
        "Read sections 1–4 (what, why, where, analogy)", "Read sections 5–8 (how it works, diagram, demo, commands)", "Do section 9: practise together", "Take the quiz (section 11)"])}
      ${sessionList(n, "e", "Evening 7:30–9:30 PM", C.timetable.evening, [
        "Re-read the analogy and summary; explain it aloud", "Do section 10: practise alone (no copying)", "Solve the real-world scenario in section 13", "Answer the interview questions aloud, then check the model answers"])}</div></details>

    ${memCard(d)}
    ${step(1, "What is it? (simple English)", `<p>${md(d.what)}</p>`)}
    ${step(2, "Why does it exist?", `<p>${md(d.why)}</p>`)}
    ${step(3, "Where is it used in real companies?", `<p>${md(d.where)}</p>`)}
    ${step(4, "Everyday analogy", `<div class="analogy">${md(d.analogy)}</div>`)}
    ${step(5, "How it works inside", `<p>${md(d.how)}</p>`)}
    ${d.dia ? step(6, "Diagram", `<pre class="diagram">${esc(d.dia)}</pre>`) : step(6, "Diagram", `<p class="muted">No diagram needed today — try drawing your own on paper from section 5.</p>`)}
    ${step(7, "Demonstration", `<p>Watch how it works first. ${d.sim ? `<span class="chip warn">Simulation</span> ${md(d.sim)}` : "Run these in your Ubuntu (WSL2) terminal unless the lesson says otherwise."}</p>`)}
    ${step(8, "Every command, word by word", d.demo && d.demo.length ? cmdTable(d.demo) : `<p class="muted">Today is a concept day — no new commands.</p>`)}
    ${step(9, "Practise together", `<div class="task">${md(d.task)}</div>`)}
    ${step(10, "Practise alone", `<div class="task alone">${md(d.alone)}</div>
      <fieldset class="lab"><legend>How did your practical task go? (be honest)</legend>
      ${[["alone", "I did it independently"], ["help", "I did it with help / by looking"], ["not", "I could not finish it yet"]].map(o => `<label class="opt"><input type="radio" name="lab${n}" value="${o[0]}" data-act="lab" data-day="${n}" ${s.lab === o[0] ? "checked" : ""}> ${o[1]}</label>`).join("")}</fieldset>`)}
    ${step(11, "Short quiz", qhtml)}
    ${step(12, "Learning from mistakes", `<p>After checking your answers, read every explanation — even for the ones you got right. ${d.mc ? `<br><b>Common misunderstanding:</b> ${md(d.mc)}` : ""}</p>`)}
    ${step(13, "Another example: real-world scenario", `<div class="scenario"><p>${md(d.sc[0])}</p><details><summary>Think first, then show the answer</summary><p>${md(d.sc[1])}</p></details></div>`)}
    ${step(14, "Revision summary", `<ul>${d.sum.map(x => `<li>${md(x)}</li>`).join("")}</ul>`)}
    ${step(15, "Explain it in your own words", `<p>${md(d.x || `Explain “${d.t}” to a friend who has never studied IT. Use 3–5 simple sentences and your own example.`)}</p>
      <textarea class="input" rows="5" data-bind="explain" data-day="${n}" placeholder="Write your explanation here (at least 60 characters). Saved automatically.">${esc(s.explain)}</textarea>
      <div class="row"><button class="btn small" data-act="mentor-explain" data-day="${n}">Copy for mentor check</button><span class="muted">Paste into your chat with Claude for a technical check and English corrections.</span></div>`)}

    <section class="card"><h2>🗣 Speak it (English practice)</h2>${speakPrompt(d)}
      <p>Today's English lesson: <a href="#/english/${eng.id}">${esc(eng.t)}</a> ${(S.eng[eng.id] || {}).done ? chip("Done", "ok") : ""}</p></section>

    <section class="card"><h2>Glossary — new words today</h2><dl class="gloss">${d.g.map(g => { const [t, def] = g.split("|"); return `<dt>${esc(t)}</dt><dd>${md(def)}</dd>`; }).join("")}</dl></section>
    <section class="card"><h2>Interview questions</h2>${d.iv.map(q => `<details class="iv"><summary>${chip(levelName(q[0]))} ${md(q[1])}</summary><p>${md(q[2])}</p></details>`).join("")}</section>
    <section class="card"><h2>My notes for Day ${n}</h2><textarea class="input" rows="4" data-bind="notes" data-day="${n}" placeholder="Anything you want to remember…">${esc(s.notes)}</textarea>
      <label class="opt"><input type="checkbox" data-act="hard" data-day="${n}" ${s.hard ? "checked" : ""}> This topic felt difficult — add it to my weak topics</label></section>
    <section class="card"><h2>Learn more (free, official)</h2><ul>${m.res.map(r => `<li><a href="${C.res[r][1]}" target="_blank" rel="noopener">${esc(C.res[r][0])}</a></li>`).join("")}</ul></section>
    <section class="card complete" id="complete-box"></section>`;
  };
  function sessionList(n, key, title, slots, items) {
    const s = ds(n);
    return `<div><h3>${title}</h3><ul class="checks">${slots.map((sl, i) => `<li><label><input type="checkbox" data-act="session" data-day="${n}" data-k="${key}" data-i="${i}" ${s[key][i] ? "checked" : ""}>
      <span><span class="mono">${sl[0]}–${sl[1]}</span> <b>${esc(sl[2])}</b><br><span class="muted">${esc(items[i])}</span></span></label></li>`).join("")}</ul></div>`;
  }
  function requirements(n) {
    const s = ds(n); const p = quizPct(n); const req = [];
    req.push([p != null && p >= 75, `Quiz score 75% or more (best so far: ${p == null ? "not taken" : p + "%"})`]);
    req.push([s.lab === "alone" || s.lab === "help", "Practical task attempted (section 10)"]);
    req.push([(s.explain || "").trim().length >= 60, "Explanation in your own words written (section 15)"]);
    if (deep()) req.push([reinfDone(n), "Reinforcement session done (deep pace — usually the next day)"]);
    return req;
  }
  function renderCompleteBox(n) {
    const box = $("#complete-box"); if (!box) return; const s = ds(n); const req = requirements(n); const ok = req.every(r => r[0]);
    box.innerHTML = s.done
      ? `<h2>✅ Day ${n} completed</h2><p>Completed on ${esc(istDate(new Date(s.doneAt)))}. It will appear in the revision centre for spaced repetition.</p>
         ${n < TOTAL ? `<a class="btn primary" href="#/day/${n + 1}">Go to Day ${n + 1}</a>` : ""} <button class="btn ghost" data-act="undone" data-day="${n}">Mark as not completed</button>`
      : `<h2>Finish Day ${n}</h2><p>We move forward only after checking your understanding.</p><ul class="reqs">${req.map(r => `<li class="${r[0] ? "ok" : ""}">${r[0] ? "✅" : "⬜"} ${esc(r[1])}</li>`).join("")}</ul>
         ${deep() && !reinfDone(n) && learnReady(n) ? `<p>✅ Learning part done. Next: the <a class="btn small primary" href="#/reinforce/${n}">reinforcement session</a> — best done tomorrow, after a night's sleep.</p>` : ""}
         <button class="btn primary" data-act="complete" data-day="${n}" ${ok ? "" : "disabled"}>Mark Day ${n} as completed</button>
         ${!ok ? `<p class="muted">Not ready yet? That's fine. Use the evening session or tomorrow morning to reinforce this topic. The calendar can wait.</p>` : ""}`;
    if (C.moduleOf(n).days[1] === n && s.done) box.innerHTML += `<p><b>This was the last day of the topic.</b> Take the <a href="#/gate/${C.moduleOf(n).id}">mastery gate</a> before moving on.</p>`;
  }
  const levelName = l => ({ B: "Beginner", I: "Intermediate", P: "Practical", S: "Scenario" }[l] || l);

  V.today = function () {
    const n = currentDay(); const d = day(n); const s = ds(n); const date = istDate();
    S.daily = S.daily && S.daily.date === date ? S.daily : { date, items: {} };
    const extras = [["notes", "Write 3 key points in my notes"], ["flash", "Review 10 flashcards"], ["rev", "Do any revision that is due"], ["english", "Practise explaining one concept aloud in English"], ["backup", "Export a progress backup (weekly)"]];
    return `<h1>Daily study checklist</h1><p class="lead">${esc(date)} · Day ${n}: <a href="#/day/${n}">${esc(d.t)}</a></p>
    <div class="grid two">${sessionList(n, "m", "Morning 6:30–8:30 AM", C.timetable.morning, ["Revise yesterday", "New concept: sections 1–4", "Explanation: sections 5–8", "Lab: section 9", "Quiz: section 11"])}
    ${sessionList(n, "e", "Evening 7:30–9:30 PM", C.timetable.evening, ["Repeat concept", "Practise alone: section 10", "Scenario: section 13", "Interview questions"])}</div>
    <section class="card"><h2>Extra habits</h2><ul class="checks">${extras.map(x => `<li><label><input type="checkbox" data-act="daily" data-k="${x[0]}" ${S.daily.items[x[0]] ? "checked" : ""}> ${esc(x[1])}</label></li>`).join("")}</ul></section>
    <p class="muted">Struggling today? Use the whole evening to repeat the morning topic. Slow progress is still progress.</p>`;
  };

  V.timetable = function () {
    return `<h1>Morning &amp; evening timetable</h1><p class="lead">Indian Standard Time · 4 hours a day. Current IST time: <b>${istHM()}</b></p>
    <div class="grid two">${["morning", "evening"].map(k => `<section class="card"><h2>${k === "morning" ? "Morning · 6:30–8:30 AM" : "Evening · 7:30–9:30 PM"}</h2>
      <table class="tt"><thead><tr><th>Time</th><th>Activity</th></tr></thead><tbody>${C.timetable[k].map(r => `<tr class="${istHM() >= r[0] && istHM() < r[1] ? "now" : ""}"><td class="mono">${r[0]}–${r[1]}</td><td>${esc(r[2])}</td></tr>`).join("")}</tbody></table></section>`).join("")}</div>
    <section class="card"><h2>Rules for a slow learner</h2><ul><li>If you struggle, use another session to reinforce the topic. Do not move ahead because the calendar says so.</li><li>Every day must pass its quiz (75%+), practical task and explanation before it counts as completed.</li><li>Every topic must pass a mastery gate (90%+) before it counts as mastered.</li><li>Take a 5-minute break between blocks. Sleep matters for memory.</li></ul></section>`;
  };

  V.labs = function () {
    return `<h1>Practical lab instructions</h1><p class="lead">Every day's hands-on tasks in one place. Labs marked <span class="chip warn">Simulation</span> do not touch real cloud resources.</p>
    ${C.modules.map(m => `<section class="card"><h2>${esc(m.title)}</h2>${range(m.days[0], m.days[1]).map(n => { const d = day(n); const s = S.days[n] || {}; return `<details class="lab-item"><summary><b>Day ${n}</b> · ${esc(d.t)} ${d.sim ? chip("Simulation", "warn") : ""} ${s.lab === "alone" ? chip("Done alone", "ok") : s.lab === "help" ? chip("Done with help", "info") : s.lab === "not" ? chip("Not finished", "bad") : ""}</summary>
      <h4>Practise together</h4><p>${md(d.task)}</p><h4>Practise alone</h4><p>${md(d.alone)}</p><a href="#/day/${n}#s9">Open lesson</a></details>`; }).join("")}
      <details class="lab-item"><summary><b>Topic practical (mastery gate)</b></summary><p>${md(m.practical.task)}</p></details></section>`).join("")}`;
  };

  V.glossary = function (arg) {
    const all = [];
    C.days.forEach(d => d.g.forEach(g => { const [t, def] = g.split("|"); all.push({ t, def, n: d.d }); }));
    all.sort((a, b) => a.t.localeCompare(b.t));
    return `<h1>Concepts &amp; glossary</h1><p class="lead">${all.length} technical words, each explained simply and linked to its lesson.</p>
    <input class="input" type="search" placeholder="Filter words…" data-act="filter" data-target="#gloss-list" aria-label="Filter glossary">
    <dl class="gloss" id="gloss-list">${all.map(x => `<div class="fi"><dt>${esc(x.t)} <a class="muted" href="#/day/${x.n}">Day ${x.n}</a></dt><dd>${md(x.def)}</dd></div>`).join("")}</dl>`;
  };

  V.commands = function () {
    const groups = {};
    C.days.forEach(d => (d.demo || []).forEach(c => { const m = C.moduleOf(d.d).title; (groups[m] = groups[m] || []).push({ c, n: d.d }); }));
    return `<h1>Command reference</h1><p class="lead">Every command from the lessons, explained word by word. Commands with ⚠ can delete data or cost money.</p>
    <input class="input" type="search" placeholder="Filter commands (e.g. chmod, docker, kubectl)…" data-act="filter" data-target="#cmd-list" aria-label="Filter commands">
    <div id="cmd-list">${Object.keys(groups).map(g => `<section class="card"><h2>${esc(g)}</h2>${groups[g].map(x => `<details class="fi cmd-ref"><summary><code>${esc(x.c[0])}</code> ${danger(x.c[0]) ? "⚠" : ""} <span class="muted">Day ${x.n}</span></summary>${cmdTable([x.c])}<a href="#/day/${x.n}">Open Day ${x.n}</a></details>`).join("")}</section>`).join("")}</div>`;
  };

  V.quizzes = function (arg) {
    if (arg === "mixed") {
      const pool = []; for (let n = 1; n <= TOTAL; n++) if (S.days[n] && S.days[n].done) day(n).quiz.forEach(q => pool.push(q));
      if (pool.length < 5) return `<h1>Mixed practice</h1><p>Complete a few lessons first. Mixed practice uses questions from lessons you have completed.</p><a class="btn" href="#/quizzes">Back</a>`;
      return `<h1>Mixed practice quiz</h1><p class="lead">10 random questions from lessons you have completed. Not scored into your lessons — practice only.</p>${quizHTML("mixed", shuffle(pool).slice(0, 10))}<a class="btn ghost" href="#/quizzes/mixed">New set</a>`;
    }
    return `<h1>Interactive quizzes</h1><p class="lead">Every lesson has a quiz. Your best score is saved. Below 75% means: revise and try again.</p>
    <div class="row"><a class="btn primary" href="#/quizzes/mixed">Mixed practice (10 questions)</a></div>
    ${C.modules.map(m => `<section class="card"><h2>${esc(m.title)}</h2><table class="list"><thead><tr><th>Day</th><th>Lesson</th><th>Best</th><th>Attempts</th></tr></thead><tbody>
      ${range(m.days[0], m.days[1]).map(n => { const q = S.days[n] && S.days[n].quiz; const p = quizPct(n); return `<tr><td>${n}</td><td><a href="#/day/${n}#s11">${esc(day(n).t)}</a></td><td>${p == null ? "—" : `<span class="${p >= 75 ? "ok-text" : "warn-text"}">${p}%</span>`}</td><td>${q ? q.attempts : 0}</td></tr>`; }).join("")}</tbody></table>
      <a href="#/gate/${m.id}">Topic mastery gate</a> ${gateChip(m.id)}</section>`).join("")}`;
  };

  /* ----- Mastery gate ----- */
  let GATE = null;
  V.gate = function (mid) {
    const m = C.modules.find(x => x.id === mid); if (!m) return `<p>Unknown topic.</p>`;
    const pool = []; const ivPool = [];
    range(m.days[0], m.days[1]).forEach(n => { day(n).quiz.forEach(q => pool.push(q)); day(n).iv.forEach(q => ivPool.push(q)); });
    if (!GATE || GATE.mid !== mid) GATE = { mid, mcq: shuffle(pool).slice(0, 5), iv: shuffle(ivPool).slice(0, 3), mcqScore: null };
    const g = S.gates[mid]; const ready = moduleDaysDone(m);
    quizHTML("gate", GATE.mcq, { onScore: sc => { GATE.mcqScore = sc; updateGateTotal(); } });
    const sg = (name, opts) => `<div class="selfgrade" data-name="${name}">${opts.map(o => `<label class="opt"><input type="radio" name="sg-${name}" value="${o[0]}" data-act="gate-sg"> ${esc(o[1])} <span class="muted">(${o[0]} pts)</span></label>`).join("")}</div>`;
    return `<nav class="crumbs"><a href="#/roadmap">Roadmap</a> › Mastery gate</nav><h1>Mastery gate: ${esc(m.title)}</h1>
    <p class="lead">Days ${m.days[0]}–${m.days[1]}. Score 90% or more to master this topic. Saying “I understand” is not enough — show it.</p>
    ${!ready ? `<div class="banner warn">You have not completed every day of this topic yet. You can try the gate, but it is better to finish the lessons first.</div>` : ""}
    ${g && g.attempts.length ? `<p>Previous attempts: ${g.attempts.map(a => `${a.score}% (${esc(a.date)})`).join(", ")} · ${gateChip(mid)}</p>` : ""}
    <section class="card"><h2>Part A · Basic understanding <span class="muted">(5 questions · 40 pts)</span></h2>
      <p class="muted">You must get at least 4 of 5 correct to be eligible for “mastered”.</p>${quizHTMLCached("gate")}</section>
    <section class="card"><h2>Part B · Practical task <span class="muted">(20 pts)</span></h2><div class="task">${md(m.practical.task)}</div>
      <p>Checklist — tick only what you really did:</p><ul class="checks">${m.practical.checks.map((c, i) => `<li><label><input type="checkbox" class="gate-check" data-act="gate-check" data-i="${i}"> ${md(c)}</label></li>`).join("")}</ul>
      <p class="muted">Points: 4 per checklist item you completed independently.</p></section>
    <section class="card"><h2>Part C · Troubleshooting scenario <span class="muted">(15 pts)</span></h2><div class="scenario"><p>${md(m.scenario.q)}</p></div>
      <textarea class="input gate-text" rows="5" data-min="40" placeholder="Write how you would investigate: symptoms → causes → evidence → commands → root cause → fix → verify"></textarea>
      <button class="btn small" data-act="gate-reveal" data-t="c">Show model answer</button><div class="reveal" data-t="c" hidden><p><b>Model answer:</b> ${md(m.scenario.a)}</p><p><b>Key points:</b> ${m.scenario.keys.map(k => chip(k)).join(" ")}</p>
      <p>Grade yourself honestly:</p>${sg("c", [[0, "I missed most key points"], [7, "I found some key points"], [15, "I found the root cause, the fix and how to verify"]])}</div></section>
    <section class="card"><h2>Part D · Interview questions <span class="muted">(3 × 5 pts)</span></h2>
      ${GATE.iv.map((q, i) => `<div class="ivq"><p><b>${i + 1}.</b> ${md(q[1])}</p><textarea class="input gate-text" rows="3" data-min="30" placeholder="Answer as you would speak in an interview"></textarea>
      <button class="btn small" data-act="gate-reveal" data-t="d${i}">Show model answer</button><div class="reveal" data-t="d${i}" hidden><p>${md(q[2])}</p>${sg("d" + i, [[0, "Wrong or empty"], [2, "Partly right"], [5, "Clear and correct"]])}</div></div>`).join("")}</section>
    <section class="card"><h2>Part E · Explain it yourself <span class="muted">(10 pts)</span></h2><p>${md(m.explain)}</p>
      <textarea class="input gate-text" rows="5" data-min="80" placeholder="At least 80 characters, in your own words"></textarea>
      <button class="btn small" data-act="gate-reveal" data-t="e">Show key points</button><div class="reveal" data-t="e" hidden><p>${m.explainKeys.map(k => chip(k)).join(" ")}</p>${sg("e", [[0, "I covered almost none"], [5, "I covered about half"], [10, "I covered all key points clearly"]])}</div></section>
    <section class="card sticky-total"><div id="gate-total"></div><button class="btn primary" data-act="gate-submit">Submit gate</button><div id="gate-result" aria-live="polite"></div></section>`;
  };
  function quizHTMLCached(id) { const q = QUIZ[id]; return quizHTML(id, q.qs, q.opts); }
  function gateScores() {
    const mcq = GATE.mcqScore == null ? null : GATE.mcqScore * 8;
    const prac = $$(".gate-check:checked").length * 4;
    const val = n => { const el = $(`input[name="sg-${n}"]:checked`); return el ? +el.value : null; };
    const c = val("c"), e = val("e"), d = [0, 1, 2].map(i => val("d" + i));
    return { mcq, prac, c, d, e };
  }
  function updateGateTotal() {
    const s = gateScores(); const el = $("#gate-total"); if (!el) return;
    const sum = (s.mcq || 0) + s.prac + (s.c || 0) + s.d.reduce((a, b) => a + (b || 0), 0) + (s.e || 0);
    el.innerHTML = `<b>Running total: ${sum}/100</b> <span class="muted">A ${s.mcq == null ? "—" : s.mcq}/40 · B ${s.prac}/20 · C ${s.c == null ? "—" : s.c}/15 · D ${s.d.map(x => x == null ? "—" : x).join("+")}/15 · E ${s.e == null ? "—" : s.e}/10</span>`;
  }
  function gateSubmit() {
    const m = C.modules.find(x => x.id === GATE.mid); const s = gateScores(); const out = $("#gate-result"); const problems = [];
    if (s.mcq == null) problems.push("Check your answers in Part A.");
    $$(".gate-text").forEach((t, i) => { if (t.value.trim().length < +t.dataset.min) problems.push(`Write a fuller answer in text box ${i + 1} (at least ${t.dataset.min} characters).`); });
    if (s.c == null || s.e == null || s.d.some(x => x == null)) problems.push("Reveal each model answer and grade yourself (Parts C, D, E).");
    if (problems.length) { out.innerHTML = `<ul class="warn-text">${problems.map(p => `<li>${esc(p)}</li>`).join("")}</ul>`; return; }
    const total = s.mcq + s.prac + s.c + s.d.reduce((a, b) => a + b, 0) + s.e;
    let status = total >= 90 ? "mastered" : total >= 75 ? "challenge" : total >= 60 ? "practice" : "reteach";
    let note = "";
    if (status === "mastered" && GATE.mcqScore < 4) { status = "practice"; note = "Your total is high, but Part A needs at least 4/5 correct. "; }
    const g = S.gates[m.id] || { attempts: [], best: null, status: "none" };
    g.attempts.push({ date: istDate(), score: total, mcq: GATE.mcqScore, breakdown: s }); g.best = Math.max(g.best || 0, total);
    if (g.status !== "mastered") g.status = status;
    S.gates[m.id] = g; logToday(); save();
    const msg = {
      mastered: `🎉 <b>${total}% — Topic mastered.</b> Well done. Keep revising it in the revision centre.`,
      challenge: `<b>${total}% — Very close.</b> ${note}Complete this extra practical challenge, then retake the gate:<div class="task">${md(m.challenge)}</div>`,
      practice: `<b>${total}% — More practice needed.</b> ${note}Redo the quizzes for Days ${m.days[0]}–${m.days[1]}, repeat the practical task, then retake the gate. A new set of questions will be chosen.`,
      reteach: `<b>${total}% — Let's learn this again, more simply.</b> Go back to Days ${m.days[0]}–${m.days[1]}. Re-read the analogy and the “another example” sections, and ask your mentor (Claude) to re-teach this topic with a different example. This is normal and part of learning.`
    }[status];
    out.innerHTML = `<div class="score ${status === "mastered" ? "ok" : "warn"}">${msg}</div><div class="row"><button class="btn small" data-act="mentor-gate">Copy my answers for mentor grading</button><button class="btn ghost" data-act="gate-new">Start a new attempt</button></div><p class="muted">Self-grading can be too kind or too strict. Paste your answers to your mentor (Claude) for an honest second opinion.</p>`;
  }

  /* ----- Troubleshooting ----- */
  V.troubleshoot = function (id) {
    if (id) {
      const t = C.scenarios.find(x => x.id === id); if (!t) return "<p>Not found.</p>"; const st = S.ts[id] || {};
      const stage = (k, title, body) => `<section class="card stage"><h3>${title}</h3><button class="btn small" data-act="reveal-next" data-k="${k}">Reveal</button><div class="reveal" data-k="${k}" hidden>${body}</div></section>`;
      return `<nav class="crumbs"><a href="#/troubleshoot">Troubleshooting</a> › ${esc(t.title)}</nav><h1>${esc(t.title)}</h1>${chip(t.level)} ${st.solved ? chip("Solved", "ok") : ""}
      <section class="card"><h2>1 · Symptoms</h2><p>${md(t.symptoms)}</p><p class="muted">Investigate first. Write your thinking below before revealing each step.</p>
      <textarea class="input" rows="4" data-bind="ts" data-id="${id}" placeholder="My hypothesis and what I would check…">${esc(st.notes || "")}</textarea>
      <details><summary>Need a hint?</summary><ul>${t.hints.map(h => `<li>${md(h)}</li>`).join("")}</ul></details></section>
      ${stage("2", "2 · Possible causes", `<ul>${t.causes.map(c => `<li>${md(c)}</li>`).join("")}</ul>`)}
      ${stage("3", "3 · Evidence to check", `<ul>${t.evidence.map(c => `<li>${md(c)}</li>`).join("")}</ul>`)}
      ${stage("4", "4 · Diagnostic commands", cmdTable(t.commands))}
      ${stage("5", "5 · Root cause", `<p>${md(t.root)}</p>`)}
      ${stage("6", "6 · Fix", `<p>${md(t.fix)}</p>`)}
      ${stage("7", "7 · Verify recovery", `<p>${md(t.verify)}</p>`)}
      ${stage("8", "8 · Prevent it happening again", `<p>${md(t.prevent)}</p>`)}
      <label class="opt card"><input type="checkbox" data-act="ts-solved" data-id="${id}" ${st.solved ? "checked" : ""}> I understood and could solve this scenario</label>`;
    }
    return `<h1>Troubleshooting challenges</h1><p class="lead">Think like an engineer: symptoms → causes → evidence → commands → root cause → fix → verify → prevent. Answers are hidden until you investigate.</p>
    <div class="grid three">${C.scenarios.map(t => `<a class="card link" href="#/troubleshoot/${t.id}"><h3>${esc(t.title)}</h3><p class="muted">${md(t.symptoms.slice(0, 110))}…</p>${chip(t.level)} ${S.ts[t.id] && S.ts[t.id].solved ? chip("Solved", "ok") : ""}</a>`).join("")}</div>`;
  };

  /* ----- Interview ----- */
  V.interview = function (arg) {
    const all = []; C.days.forEach(d => d.iv.forEach((q, i) => all.push({ id: d.d + "-" + i, n: d.d, mod: C.moduleOf(d.d), l: q[0], q: q[1], a: q[2] })));
    if (arg === "mock") {
      if (!V._mock) V._mock = { qs: shuffle(all.filter(x => S.days[x.n] && S.days[x.n].done).length >= 10 ? all.filter(x => S.days[x.n] && S.days[x.n].done) : all).slice(0, 10), i: 0, scores: [] };
      const M = V._mock;
      if (M.i >= M.qs.length) { const tot = M.scores.reduce((a, b) => a + b, 0); const res = `<h1>Mock interview complete</h1><p class="lead">Score: ${tot}/${M.qs.length * 5} (${pct(tot, M.qs.length * 5)}%)</p><p>Review the questions where you scored 0 or 2, and practise saying the answers aloud.</p><button class="btn primary" data-act="mock-new">New mock interview</button>`; if (!M.saved) { S.mock.push({ date: istDate(), score: pct(tot, M.qs.length * 5) }); save(); M.saved = true; } return res; }
      const q = M.qs[M.i];
      return `<nav class="crumbs"><a href="#/interview">Interview bank</a> › Mock interview</nav><h1>Mock interview · Question ${M.i + 1}/${M.qs.length}</h1>
      <section class="card"><p>${chip(levelName(q.l))} ${chip(q.mod.title)}</p><h2>${md(q.q)}</h2><textarea class="input" rows="5" placeholder="Answer as if speaking to the interviewer. Then reveal the model answer."></textarea>
      <button class="btn" data-act="mock-reveal">Show model answer</button><div class="reveal" id="mock-ans" hidden><p>${md(q.a)}</p><p>How did you do?</p>
      <div class="row"><button class="btn ghost" data-act="mock-score" data-v="0">Missed it (0)</button><button class="btn ghost" data-act="mock-score" data-v="2">Partly (2)</button><button class="btn primary" data-act="mock-score" data-v="5">Good (5)</button></div></div></section>`;
    }
    const mcs = C.days.filter(d => d.mc);
    return `<h1>Interview question bank</h1><p class="lead">${all.length} questions with model answers in simple English. Understand the idea — don't memorise definitions.</p>
    <div class="row"><a class="btn primary" href="#/interview/mock" data-act="mock-new-link">Start a 10-question mock interview</a></div>
    <div class="row filters"><select class="input" data-act="iv-filter" id="iv-mod" aria-label="Filter by topic"><option value="">All topics</option>${C.modules.map(m => `<option value="${m.id}">${esc(m.title)}</option>`).join("")}</select>
    <select class="input" data-act="iv-filter" id="iv-lvl" aria-label="Filter by level"><option value="">All levels</option><option value="B">Beginner</option><option value="I">Intermediate</option><option value="P">Practical</option><option value="S">Scenario</option></select></div>
    <div id="iv-list">${all.map(x => `<details class="iv card" data-mod="${x.mod.id}" data-lvl="${x.l}"><summary>${chip(levelName(x.l))} ${md(x.q)} ${S.interview[x.id] ? chip("Practised", "ok") : ""}</summary><p>${md(x.a)}</p>
      <p class="muted">From <a href="#/day/${x.n}">Day ${x.n}</a> · ${esc(x.mod.title)}</p><label class="opt"><input type="checkbox" data-act="iv-done" data-id="${x.id}" ${S.interview[x.id] ? "checked" : ""}> I can answer this confidently</label></details>`).join("")}</div>
    <section class="card"><h2>Frequently misunderstood concepts</h2><ul>${mcs.map(d => `<li><a href="#/day/${d.d}">Day ${d.d}</a>: ${md(d.mc)}</li>`).join("")}</ul></section>`;
  };

  /* ----- Projects ----- */
  V.projects = function (id) {
    if (id) {
      const p = C.projects.find(x => x.id === id); if (!p) return "<p>Not found.</p>"; const st = S.projects[id] || { steps: {} };
      const done = Object.values(st.steps).filter(Boolean).length;
      return `<nav class="crumbs"><a href="#/projects">Projects</a> › ${esc(p.title)}</nav><h1>${esc(p.title)}</h1>
      <p>${chip("After Day " + p.after)} ${p.sim ? chip(p.sim, "warn") : ""} ${chip(`${done}/${p.steps.length} steps done`, done === p.steps.length ? "ok" : "info")}</p>
      <section class="card"><h2>Business problem</h2><p>${md(p.problem)}</p><h2>Project objective</h2><p>${md(p.objective)}</p></section>
      <section class="card"><h2>Architecture diagram</h2><pre class="diagram">${esc(p.diagram)}</pre></section>
      <section class="card"><h2>Tools required</h2><ul>${p.tools.map(t => `<li>${md(t)}</li>`).join("")}</ul><h2>Installation</h2><ol>${p.install.map(t => `<li>${md(t)}</li>`).join("")}</ol></section>
      <section class="card"><h2>Step-by-step implementation</h2>${p.steps.map((s, i) => `<div class="pstep"><label class="opt"><input type="checkbox" data-act="pstep" data-id="${id}" data-i="${i}" ${st.steps[i] ? "checked" : ""}> <b>Step ${i + 1}: ${esc(s.t)}</b></label><p>${md(s.d)}</p>${s.c ? cmdTable(s.c) : ""}</div>`).join("")}</section>
      <section class="card"><h2>Expected output</h2><p>${md(p.output)}</p></section>
      <section class="card"><h2>Troubleshooting guide</h2><table class="list"><thead><tr><th>Problem</th><th>Fix</th></tr></thead><tbody>${p.trouble.map(t => `<tr><td>${md(t[0])}</td><td>${md(t[1])}</td></tr>`).join("")}</tbody></table></section>
      <div class="grid two"><section class="card"><h2>Security considerations</h2><ul>${p.security.map(t => `<li>${md(t)}</li>`).join("")}</ul></section><section class="card"><h2>Cost considerations</h2><ul>${p.cost.map(t => `<li>${md(t)}</li>`).join("")}</ul></section></div>
      <section class="card"><h2>GitHub README (copy and edit)</h2><pre class="out readme">${esc(p.readme)}</pre><button class="btn small" data-act="copy" data-text="${esc(p.readme)}">Copy README</button></section>
      <section class="card"><h2>Resume description</h2><ul>${p.resume.map(t => `<li>${md(t)}</li>`).join("")}</ul><h2>How to explain it in an interview</h2><p>${md(p.interview)}</p></section>`;
    }
    return `<h1>Six portfolio projects</h1><p class="lead">Each project has a business problem, diagram, steps, troubleshooting, security, cost, README, resume lines and an interview explanation. Simulations are clearly labelled.</p>
    <div class="grid two">${C.projects.map(p => { const st = S.projects[p.id] || { steps: {} }; const d = Object.values(st.steps).filter(Boolean).length; return `<a class="card link" href="#/projects/${p.id}"><h3>${esc(p.title)}</h3><p>${md(p.objective)}</p>${chip("After Day " + p.after)} ${p.sim ? chip(p.sim, "warn") : ""}${bar(pct(d, p.steps.length), p.title)}</a>`; }).join("")}</div>`;
  };

  /* ----- Notes ----- */
  V.notes = function (id) {
    const dayNotes = Object.keys(S.days).filter(n => (S.days[n].notes || "").trim()).map(Number).sort((a, b) => a - b);
    const cur = id ? S.notes.find(x => x.id === id) : null;
    return `<h1>Notes</h1><p class="lead">Your own notes, saved in this browser. Lesson notes from each day appear below too.</p>
    <div class="grid notes-grid"><section class="card"><button class="btn primary small" data-act="note-new">+ New note</button>
      <input class="input" type="search" placeholder="Filter notes…" data-act="filter" data-target="#note-list" aria-label="Filter notes">
      <ul class="plain" id="note-list">${S.notes.slice().sort((a, b) => b.updated.localeCompare(a.updated)).map(x => `<li class="fi"><a href="#/notes/${x.id}" class="${cur && cur.id === x.id ? "active" : ""}">${esc(x.title || "Untitled")}</a> <span class="muted">${esc(x.updated.slice(0, 10))}</span></li>`).join("") || `<li class="muted">No notes yet.</li>`}</ul></section>
    <section class="card">${cur ? `<input class="input title" data-bind="note-title" data-id="${cur.id}" value="${esc(cur.title)}" placeholder="Title" aria-label="Note title">
      <textarea class="input" rows="14" data-bind="note-body" data-id="${cur.id}" placeholder="Write your note… (use \`code\` for commands)" aria-label="Note body">${esc(cur.body)}</textarea>
      <div class="row"><button class="btn ghost small" data-act="note-del" data-id="${cur.id}">Delete note</button><span class="muted">Saved automatically</span></div>`
      : `<p class="muted">Select a note or create a new one.</p>`}</section></div>
    <section class="card"><h2>Lesson notes</h2>${dayNotes.length ? dayNotes.map(n => `<div class="lesson-note"><h3><a href="#/day/${n}">Day ${n}: ${esc(day(n).t)}</a></h3><p>${md(S.days[n].notes)}</p></div>`).join("") : `<p class="muted">Notes you write inside lessons will appear here.</p>`}</section>`;
  };

  /* ----- Flashcards ----- */
  let FC = null;
  function allCards() { const c = []; C.days.forEach(d => d.g.forEach(g => { const [t, def] = g.split("|"); c.push({ t, def, n: d.d, mod: C.moduleOf(d.d).id }); })); return c; }
  V.flashcards = function (arg) {
    const cards = allCards(); const mods = C.modules;
    if (!FC || FC.filter !== (arg || "")) {
      let pool = cards;
      if (arg === "done") pool = cards.filter(c => S.days[c.n] && S.days[c.n].done);
      else if (arg && arg.startsWith("m")) pool = cards.filter(c => c.mod === arg);
      pool = shuffle(pool).sort((a, b) => (S.flash[a.t] || 0) - (S.flash[b.t] || 0)).slice(0, 20);
      FC = { filter: arg || "", pool, i: 0, flipped: false, right: 0 };
    }
    const known = Object.values(S.flash).filter(v => v >= 3).length;
    const head = `<h1>Flashcards</h1><p class="lead">${cards.length} cards · ${known} well known (box 3+). Cards you struggle with come back first.</p>
      <div class="row filters"><select class="input" data-act="fc-filter" aria-label="Choose card set"><option value="">All cards</option><option value="done" ${arg === "done" ? "selected" : ""}>Only completed lessons</option>${mods.map(m => `<option value="${m.id}" ${arg === m.id ? "selected" : ""}>${esc(m.title)}</option>`).join("")}</select></div>`;
    if (!FC.pool.length) return head + `<p>No cards in this set yet. Complete some lessons first.</p>`;
    if (FC.i >= FC.pool.length) return head + `<section class="card center"><h2>Session finished</h2><p>You knew ${FC.right} of ${FC.pool.length}.</p><button class="btn primary" data-act="fc-restart">Another 20 cards</button></section>`;
    const c = FC.pool[FC.i];
    return head + `<p class="muted center">Card ${FC.i + 1} of ${FC.pool.length} · box ${S.flash[c.t] || 0}</p>
      <button class="flashcard ${FC.flipped ? "flipped" : ""}" data-act="fc-flip" aria-label="Flip card"><div class="front"><span class="muted">Term</span><h2>${esc(c.t)}</h2><span class="muted">Tap to see the meaning</span></div>
      <div class="back"><span class="muted">Meaning</span><p>${md(c.def)}</p><span class="muted">Day ${c.n}</span></div></button>
      ${FC.flipped ? `<div class="row center"><button class="btn ghost" data-act="fc-ans" data-v="0">Not yet</button><button class="btn primary" data-act="fc-ans" data-v="1">I knew it</button></div>` : `<p class="center muted">Say the meaning aloud first, then flip.</p>`}`;
  };

  /* ----- Progress, revision, weak topics ----- */
  function summaryText() {
    const n = currentDay(); const d = day(n); const s = ds(n); const m = C.moduleOf(n); const nl = nextLesson();
    const lastQ = (() => { for (let i = TOTAL; i >= 1; i--) if (S.days[i] && S.days[i].quiz) return `Day ${i}: ${S.days[i].quiz.last}/${S.days[i].quiz.total} (best ${quizPct(i)}%)`; return "none yet"; })();
    const lastLab = (() => { for (let i = TOTAL; i >= 1; i--) if (S.days[i] && S.days[i].lab) return `Day ${i}: ${{ alone: "done independently", help: "done with help", not: "not finished" }[S.days[i].lab]}`; return "none yet"; })();
    const mastered = C.modules.filter(x => gateStatus(x.id) === "mastered").map(x => x.title);
    const revise = C.modules.filter(x => ["reteach", "practice", "challenge"].includes(gateStatus(x.id))).map(x => `${x.title} (${S.gates[x.id].best}%)`);
    const weak = weakDays().map(w => `Day ${w.n} ${day(w.n).t} — ${w.why.join(", ")}`).concat(S.weakCustom);
    return `CLOUD & DEVOPS — PROGRESS SUMMARY (self-study record)
Date (IST): ${istDate()}
Laptop setup verified: ${S.setupDone ? "yes" : "no"}
Current day: Day ${n} — ${d.t}
Current phase: Phase ${C.phaseOf(n).id} — ${C.phaseOf(n).title}
Current topic: ${m.title}
Morning session completed: ${s.m.every(Boolean) ? "yes" : "no"} (${s.m.filter(Boolean).length}/5)
Evening session completed: ${s.e.every(Boolean) ? "yes" : "no"} (${s.e.filter(Boolean).length}/4)
Latest quiz score: ${lastQ}
Latest practical task result: ${lastLab}
Days completed: ${doneCount()}/120
Average quiz score: ${avgQuiz() == null ? "—" : avgQuiz() + "%"}
Mastered topics: ${mastered.join("; ") || "none yet"}
Topics requiring revision: ${revise.join("; ") || "none"}
Weak areas: ${weak.join("; ") || "none recorded"}
Pace: ${deep() ? "Deep (learn day + reinforcement day)" : "Standard"}
English lessons practised: ${C.english.filter(e => (S.eng[e.id] || {}).done).length}/${C.english.length} (current: ${engForDay(n).t})
Memory review questions due: ${srsDue().length}
Next lesson: ${nl.text}

Please continue teaching me from the next lesson using the slow-learner method.`;
  }
  V.progress = function () {
    const f = finishEstimate();
    return `<h1>Progress tracking</h1><p class="lead">${doneCount()}/120 days completed · ${masteredCount()}/${C.modules.length} topics mastered</p>
    <section class="card" id="pace"><h2>Learning pace</h2>
      <label class="opt"><input type="radio" name="pace" value="deep" data-act="pace" ${deep() ? "checked" : ""}> <span><b>Deep (recommended for slow, lasting learning)</b> — each lesson gets a learn day and a reinforcement day after sleep. About 240+ study days.</span></label>
      <label class="opt"><input type="radio" name="pace" value="standard" data-act="pace" ${!deep() ? "checked" : ""}> <span><b>Standard</b> — one lesson per day, reinforcement optional. About 120+ study days.</span></label>
      <p class="muted">At this pace: about ${f.daysNeeded} more study days → around ${esc(f.date)}. Taking longer is fine — understanding is the goal.</p>
      <label>Listening speed <select class="input" data-act="tts-rate" aria-label="Listening speed">${[["0.75", "Slow"], ["0.9", "Normal-slow"], ["1", "Normal"]].map(o => `<option value="${o[0]}" ${String(S.ttsRate) === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}</select></label></section>
    <section class="card"><h2>Copyable progress summary</h2><p class="muted">Paste this into a new chat with your mentor to continue where you left off.</p><pre class="out" id="summary">${esc(summaryText())}</pre>
      <button class="btn primary small" data-act="copy-summary">Copy summary</button></section>
    <section class="card"><h2>Topics (mastery gates)</h2><table class="list"><thead><tr><th>Topic</th><th>Days</th><th>Lessons done</th><th>Gate</th></tr></thead><tbody>
      ${C.modules.map(m => { let c = 0; range(m.days[0], m.days[1]).forEach(n => { if (S.days[n] && S.days[n].done) c++; }); return `<tr><td>${esc(m.title)}</td><td>${m.days[0]}–${m.days[1]}</td><td>${c}/${m.days[1] - m.days[0] + 1}</td><td><a href="#/gate/${m.id}">${gateChip(m.id)}</a></td></tr>`; }).join("")}</tbody></table></section>
    <section class="card"><h2>Quiz scores and lab results</h2><table class="list"><thead><tr><th>Day</th><th>Lesson</th><th>Quiz best</th><th>Lab</th><th>Status</th></tr></thead><tbody>
      ${range(1, TOTAL).filter(n => S.days[n] && (S.days[n].quiz || S.days[n].lab || S.days[n].done)).map(n => `<tr><td>${n}</td><td><a href="#/day/${n}">${esc(day(n).t)}</a></td><td>${quizPct(n) == null ? "—" : quizPct(n) + "%"}</td><td>${{ alone: "Alone", help: "With help", not: "Not finished", "": "—" }[S.days[n].lab || ""]}</td><td>${statusChip(n)}</td></tr>`).join("") || `<tr><td colspan="5" class="muted">No results yet.</td></tr>`}</tbody></table></section>
    <section class="card"><h2>Backup, restore and reset</h2><p>Your progress lives only in this browser. Export a JSON backup regularly and keep it in Google Drive or email it to yourself.</p>
      <div class="row"><button class="btn primary small" data-act="export">Export progress (JSON)</button><label class="btn small">Import progress<input type="file" accept="application/json,.json" data-act="import" hidden></label>
      <a class="btn small ghost" href="#/report">Self-study completion report</a><button class="btn small ghost danger-btn" data-act="reset">Reset all progress</button></div>
      <details><summary>Download blocked or on a phone? Copy/paste your backup instead</summary><p class="muted">Copy the backup text and save it in a note or email to yourself. To restore, paste it below.</p>
      <div class="row"><button class="btn small" data-act="copy-backup">Copy backup text</button></div>
      <textarea class="input" id="paste-json" rows="3" placeholder="Paste backup text here to restore" aria-label="Paste backup text"></textarea><button class="btn small" data-act="paste-import">Restore from pasted text</button></details></section>
    ${S.mock.length ? `<section class="card"><h2>Mock interviews</h2><p>${S.mock.map(x => `${x.date}: ${x.score}%`).join(" · ")}</p></section>` : ""}`;
  };
  V.revision = function () {
    const due = revisionDue(); const done = range(1, TOTAL).filter(n => S.days[n] && S.days[n].done);
    return `<h1>Revision centre</h1><p class="lead">Spaced repetition: each completed lesson comes back after 1, 3, 7, 21 and 60 days. Short, regular revision beats long cramming.</p>
    <section class="card"><h2>Due now (${due.length})</h2>${due.length ? `<ul class="plain">${due.map(r => `<li class="rev"><div><b><a href="#/day/${r.n}#s14">Day ${r.n}: ${esc(day(r.n).t)}</a></b> <span class="muted">· ${r.step}-day review</span><ul>${day(r.n).sum.map(x => `<li>${md(x)}</li>`).join("")}</ul></div>
      <button class="btn small" data-act="revised" data-day="${r.n}" data-step="${r.step}">I revised this</button></li>`).join("")}</ul>` : `<p class="muted">Nothing due right now. Well done.</p>`}</section>
    <section class="card"><h2>Quick revision tools</h2><div class="row"><a class="btn" href="#/flashcards/done">Flashcards (completed lessons)</a><a class="btn" href="#/quizzes/mixed">Mixed quiz</a><a class="btn" href="#/weak">Weak topics</a></div></section>
    <section class="card"><h2>All completed lessons (${done.length})</h2>${done.length ? `<div class="days">${done.map(n => `<a class="day-tile ok" href="#/day/${n}#s14"><span>${n}</span><small>${esc(day(n).t)}</small></a>`).join("")}</div>` : `<p class="muted">Complete your first lesson to start revising.</p>`}</section>`;
  };
  V.weak = function () {
    const w = weakDays(); const g = C.modules.filter(m => ["reteach", "practice", "challenge"].includes(gateStatus(m.id)));
    return `<h1>Weak-topic tracker</h1><p class="lead">Weak topics are added automatically (quiz below 75%, lab done with help, or marked difficult). You can add your own too.</p>
    <section class="card"><h2>Lessons needing practice (${w.length})</h2>${w.length ? `<table class="list"><thead><tr><th>Day</th><th>Lesson</th><th>Why</th></tr></thead><tbody>${w.map(x => `<tr><td>${x.n}</td><td><a href="#/day/${x.n}">${esc(day(x.n).t)}</a></td><td>${x.why.map(y => chip(y, "warn")).join(" ")}</td></tr>`).join("")}</tbody></table>` : `<p class="muted">None. Keep going!</p>`}</section>
    <section class="card"><h2>Topics below mastery (${g.length})</h2>${g.length ? `<ul>${g.map(m => `<li><a href="#/gate/${m.id}">${esc(m.title)}</a> ${gateChip(m.id)}</li>`).join("")}</ul>` : `<p class="muted">None.</p>`}</section>
    <section class="card"><h2>My own weak areas</h2><form class="row" onsubmit="return false"><input class="input" id="weak-in" placeholder="e.g. subnetting /27 networks" aria-label="New weak area"><button class="btn small" data-act="weak-add">Add</button></form>
      <ul>${S.weakCustom.map((x, i) => `<li>${esc(x)} <button class="btn tiny ghost" data-act="weak-del" data-i="${i}">Remove</button></li>`).join("") || `<li class="muted">Nothing added.</li>`}</ul></section>`;
  };

  /* ----- Setup ----- */
  V.setup = function () {
    const items = C.setup.flatMap(g => g.items); const done = items.filter(i => S.setup[i.id]).length; const req = items.filter(i => i.required); const reqDone = req.every(i => S.setup[i.id]);
    return `<h1>Laptop setup checklist</h1><p class="lead">Windows 11 · i5 · 16 GB RAM · ₹0 budget. Everything here is free. Tick an item only after you have run its check command successfully.</p>
    ${bar(pct(done, items.length), "setup")}<p class="muted">${done}/${items.length} done · required items: ${req.filter(i => S.setup[i.id]).length}/${req.length}</p>
    ${C.setup.map(g => `<section class="card"><h2>${esc(g.title)}</h2><p class="muted">${md(g.note || "")}</p>${g.items.map(i => `<div class="setup-item"><label class="opt"><input type="checkbox" data-act="setup" data-id="${i.id}" ${S.setup[i.id] ? "checked" : ""}> <b>${esc(i.t)}</b> ${i.required ? chip("Required for Day 1", "info") : chip("Needed later", "")}</label>
      <p>${md(i.how)}</p>${i.cmd ? cmdTable([i.cmd]) : ""}</div>`).join("")}</section>`).join("")}
    <section class="card complete"><h2>Ready to begin?</h2>${S.setupDone ? `<p>✅ Setup verified on this browser. <a class="btn primary" href="#/day/1">Go to Day 1</a></p>` : reqDone ? `<p>All required items are ticked.</p><button class="btn primary" data-act="setup-done">I have verified my setup — start Day 1</button>` : `<p class="muted">Tick all items marked “Required for Day 1” first. Stuck on one? Write the exact error message in your chat with your mentor.</p>`}</section>`;
  };

  /* ----- Terminal (simulation) ----- */
  const FS0 = () => ({ "/": ["home", "etc", "var", "tmp"], "/home": ["student"], "/home/student": ["notes.txt", "projects"], "/home/student/projects": [], "/etc": ["hostname", "os-release"], "/var": ["log"], "/var/log": ["syslog"], "/tmp": [],
    files: { "/home/student/notes.txt": "Day 1: CPU, RAM, SSD, OS.\n", "/etc/hostname": "practice-vm\n", "/etc/os-release": 'NAME="Ubuntu"\nVERSION="24.04 LTS (simulated)"\n', "/var/log/syslog": "Dec 10 06:30:01 practice-vm systemd[1]: Started Daily apt activities (simulated).\n" } });
  let T = { fs: FS0(), cwd: "/home/student", hist: [] };
  V.terminal = function () {
    return `<h1>Practice terminal <span class="chip warn">SIMULATION</span></h1>
    <div class="banner warn"><b>This is a simulated terminal.</b> It runs in your browser with a small fake filesystem. It does NOT execute real operating-system commands and cannot affect your computer. Use it to practise typing basic commands, then do the real labs in Ubuntu (WSL2).</div>
    <div class="term" id="term"><div id="term-out" aria-live="polite">Simulated Ubuntu shell. Type <b>help</b> to see supported commands.\n</div>
    <form id="term-form" class="term-line" onsubmit="return false"><span class="prompt" id="term-prompt">${esc(prompt())}</span><input id="term-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Terminal input"></form></div>`;
  };
  function prompt() { return `student@practice-vm:${T.cwd.replace("/home/student", "~")}$`; }
  function resolve(p) { if (!p || p === "~") return "/home/student"; if (p.startsWith("~/")) p = "/home/student/" + p.slice(2); let parts = (p.startsWith("/") ? p : T.cwd + "/" + p).split("/"); const out = []; parts.forEach(x => { if (!x || x === ".") return; if (x === "..") out.pop(); else out.push(x); }); return "/" + out.join("/"); }
  const parent = p => p.slice(0, p.lastIndexOf("/")) || "/";
  const base = p => p.slice(p.lastIndexOf("/") + 1);
  function isDir(p) { return Array.isArray(T.fs[p]); }
  function exists(p) { return isDir(p) || p in T.fs.files; }
  function addEntry(p, dir) { const par = parent(p); if (!isDir(par)) return "No such directory: " + par; if (exists(p)) return dir ? `mkdir: cannot create directory '${base(p)}': File exists` : ""; T.fs[par].push(base(p)); if (dir) T.fs[p] = []; else T.fs.files[p] = ""; return ""; }
  function runCmd(line) {
    const redir = line.match(/^(.*?)\s*(>>?)\s*(\S+)$/); let outFile = null, append = false;
    if (redir && !line.startsWith("help")) { line = redir[1]; append = redir[2] === ">>"; outFile = resolve(redir[3]); }
    const a = line.trim().split(/\s+/); const c = a[0]; const args = a.slice(1);
    let out = "";
    const H = {
      help: () => "Supported (simulated): pwd ls [-l|-a] cd mkdir touch cat echo rm cp mv whoami hostname date uname [-a] uptime df -h free -h ps history clear ip a ping <host>\nUse > or >> to write echo output to a file. This is NOT a real shell.",
      pwd: () => T.cwd,
      ls: () => { const p = resolve(args.find(x => !x.startsWith("-")) || T.cwd); if (!isDir(p)) return exists(p) ? base(p) : `ls: cannot access '${args[0]}': No such file or directory`; let items = T.fs[p].slice().sort(); if (args.includes("-a") || args.includes("-la") || args.includes("-al")) items = [".", "..", ...items]; if (args.some(x => x.includes("l"))) return items.map(i => { const fp = p === "/" ? "/" + i : p + "/" + i; return (isDir(fp) || i === "." || i === ".." ? "drwxr-xr-x 2 student student 4096" : `-rw-r--r-- 1 student student ${String((T.fs.files[fp] || "").length).padStart(4)}`) + " Dec 10 06:30 " + i; }).join("\n"); return items.join("  "); },
      cd: () => { const p = resolve(args[0]); if (!isDir(p)) return `cd: ${args[0]}: No such file or directory`; T.cwd = p; return ""; },
      mkdir: () => args.filter(x => x !== "-p").map(x => addEntry(resolve(x), true)).filter(Boolean).join("\n") || (args.length ? "" : "mkdir: missing operand"),
      touch: () => args.map(x => { const p = resolve(x); return exists(p) ? "" : addEntry(p, false); }).filter(Boolean).join("\n") || (args.length ? "" : "touch: missing file operand"),
      cat: () => args.map(x => { const p = resolve(x); return isDir(p) ? `cat: ${x}: Is a directory` : p in T.fs.files ? T.fs.files[p].replace(/\n$/, "") : `cat: ${x}: No such file or directory`; }).join("\n"),
      echo: () => args.join(" ").replace(/^["']|["']$/g, ""),
      rm: () => args.filter(x => !x.startsWith("-")).map(x => { const p = resolve(x); if (isDir(p)) { if (!args.some(y => y.includes("r"))) return `rm: cannot remove '${x}': Is a directory`; if (T.fs[p].length) return `rm: refusing in simulation: '${x}' is not empty`; delete T.fs[p]; } else if (p in T.fs.files) delete T.fs.files[p]; else return `rm: cannot remove '${x}': No such file or directory`; T.fs[parent(p)] = T.fs[parent(p)].filter(i => i !== base(p)); return ""; }).filter(Boolean).join("\n"),
      cp: () => { const s = resolve(args[0]), d0 = resolve(args[1] || ""); if (!(s in T.fs.files)) return "cp: missing or invalid source (simulation copies files only)"; const d = isDir(d0) ? d0 + "/" + base(s) : d0; const e = exists(d) ? "" : addEntry(d, false); T.fs.files[d] = T.fs.files[s]; return e; },
      whoami: () => "student", hostname: () => "practice-vm", date: () => new Date().toString(),
      uname: () => args.includes("-a") ? "Linux practice-vm 6.8.0-simulated #1 SMP x86_64 GNU/Linux" : "Linux",
      uptime: () => " 06:31:00 up 1 day,  2:13,  1 user,  load average: 0.08, 0.05, 0.01",
      df: () => "Filesystem      Size  Used Avail Use% Mounted on\n/dev/sdb        251G   12G  227G   5% /",
      free: () => "               total        used        free      shared  buff/cache   available\nMem:           7.6Gi       1.1Gi       5.9Gi       3.0Mi       0.8Gi       6.3Gi\nSwap:          2.0Gi          0B       2.0Gi",
      ps: () => "    PID TTY          TIME CMD\n    412 pts/0    00:00:00 bash\n    530 pts/0    00:00:00 ps",
      history: () => T.hist.map((h, i) => `  ${i + 1}  ${h}`).join("\n"),
      ip: () => "1: lo: <LOOPBACK,UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP> mtu 1500\n    inet 172.24.80.15/20 brd 172.24.95.255 scope global eth0",
      ping: () => args[0] ? `PING ${args[0]} (simulated) 56 bytes of data.\n64 bytes from ${args[0]}: icmp_seq=1 ttl=57 time=21.4 ms\n64 bytes from ${args[0]}: icmp_seq=2 ttl=57 time=20.9 ms\n--- ${args[0]} ping statistics ---\n2 packets transmitted, 2 received, 0% packet loss` : "ping: usage error: Destination address required",
      clear: () => { $("#term-out").textContent = ""; return null; }
    };
    if (c === "mv") { const r = H.cp(); if (r) out = r; else { const s = resolve(args[0]); delete T.fs.files[s]; T.fs[parent(s)] = T.fs[parent(s)].filter(i => i !== base(s)); } }
    else if (!c) out = "";
    else if (H[c]) out = H[c]();
    else if (c === "sudo") out = "sudo: not available in the simulation. In real Ubuntu, sudo runs a command as administrator.";
    else out = `${c}: command not found in this simulation. Type 'help'. (A real Ubuntu terminal supports many more commands.)`;
    if (outFile && out != null) { if (!exists(outFile)) { const e = addEntry(outFile, false); if (e) return e; } T.fs.files[outFile] = (append ? T.fs.files[outFile] : "") + out + "\n"; out = ""; }
    return out;
  }
  function bindTerminal() {
    const f = $("#term-form"); if (!f) return; const inp = $("#term-in"); const out = $("#term-out"); let hi = -1;
    $("#term").addEventListener("click", () => inp.focus());
    f.addEventListener("submit", () => { const line = inp.value; inp.value = ""; if (line.trim()) T.hist.push(line); hi = T.hist.length;
      out.textContent += prompt() + " " + line + "\n"; const r = runCmd(line); if (r) out.textContent += r + "\n"; $("#term-prompt").textContent = prompt(); out.scrollTop = out.scrollHeight; $("#term").scrollTop = 1e9; });
    inp.addEventListener("keydown", e => { if (e.key === "ArrowUp") { hi = Math.max(0, hi - 1); inp.value = T.hist[hi] || ""; e.preventDefault(); } else if (e.key === "ArrowDown") { hi = Math.min(T.hist.length, hi + 1); inp.value = T.hist[hi] || ""; e.preventDefault(); } });
  }

  /* ----- Search ----- */
  V.search = function (q) {
    q = decodeURIComponent(q || "").trim();
    const box = `<h1>Search</h1><form class="row" id="search-form" onsubmit="return false"><input class="input" id="search-in" type="search" value="${esc(q)}" placeholder="Search lessons, commands, glossary, interview questions, projects…" aria-label="Search"><button class="btn primary" data-act="search-go">Search</button></form>`;
    if (q.length < 2) return box + `<p class="muted">Type at least 2 characters.</p>`;
    const ql = q.toLowerCase(); const hits = [];
    const add = (type, title, text, href) => { const i = text.toLowerCase().indexOf(ql); const ti = title.toLowerCase().indexOf(ql); if (i > -1 || ti > -1) hits.push({ type, title, href, snip: i > -1 ? text.slice(Math.max(0, i - 60), i + 100) : text.slice(0, 140), score: ti > -1 ? 0 : 1 }); };
    C.days.forEach(d => { add("Lesson", `Day ${d.d}: ${d.t}`, [d.what, d.why, d.where, d.analogy, d.how, d.task, d.alone, d.sum.join(" ")].join(" "), `#/day/${d.d}`);
      d.g.forEach(g => { const [t, def] = g.split("|"); add("Glossary", t, def, `#/day/${d.d}`); });
      (d.demo || []).forEach(c => add("Command", c[0], c[0] + " " + c[1], `#/day/${d.d}#s8`));
      d.iv.forEach(iv => add("Interview", iv[1], iv[2], `#/day/${d.d}`)); });
    C.projects.forEach(p => add("Project", p.title, p.problem + " " + p.objective + " " + p.steps.map(s => s.t + " " + s.d).join(" "), `#/projects/${p.id}`));
    C.scenarios.forEach(t => add("Troubleshooting", t.title, t.symptoms + " " + t.causes.join(" "), `#/troubleshoot/${t.id}`));
    C.english.forEach(e => add("English", e.t, e.learn + " " + e.phrases.map(p => p.join(" ")).join(" ") + " " + e.mistakes.map(m => m.join(" ")).join(" "), `#/english/${e.id}`));
    S.notes.forEach(n => add("Note", n.title || "Untitled", n.body, `#/notes/${n.id}`));
    hits.sort((a, b) => a.score - b.score);
    const hl = s => md(s).replace(new RegExp(ql.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), m => `<mark>${m}</mark>`);
    return box + `<p class="muted">${hits.length} result(s) for “${esc(q)}”</p><ul class="plain results">${hits.slice(0, 150).map(h => `<li><a href="${h.href}">${chip(h.type)} <b>${esc(h.title)}</b></a><p class="muted">${hl(h.snip)}…</p></li>`).join("")}</ul>`;
  };

  V.resources = function () {
    return `<h1>Free learning resources</h1><p class="lead">Official documentation and reputable free resources. Always check current docs when commands or services change.</p>
    <section class="card"><ul class="res">${Object.values(C.res).map(r => `<li><a href="${r[1]}" target="_blank" rel="noopener">${esc(r[0])}</a> <span class="muted">${esc(r[1])}</span></li>`).join("")}</ul></section>
    <section class="card"><h2>About AWS costs (read before any real AWS lab)</h2>${C.awsCostNote}</section>
    <section class="card"><h2>Free practice environments</h2><ul>${C.freeLabs.map(x => `<li>${md(x)}</li>`).join("")}</ul></section>`;
  };

  V.report = function () {
    const done = doneCount(); const mastered = C.modules.filter(m => gateStatus(m.id) === "mastered");
    return `<div class="report"><p class="eyebrow">Self-study completion report — not a certificate, not accredited</p><h1>Cloud &amp; DevOps Engineer — Zero to Job Ready</h1>
    <p>Generated on ${esc(istDate())} from progress saved in this browser. This record was self-assessed by the learner and has not been verified by any institution.</p>
    <table class="list"><tbody><tr><th>Lessons completed</th><td>${done}/120</td></tr><tr><th>Topics mastered (gate ≥ 90%)</th><td>${mastered.length}/${C.modules.length}</td></tr><tr><th>Average lesson quiz</th><td>${avgQuiz() == null ? "—" : avgQuiz() + "%"}</td></tr>
    <tr><th>Projects (all steps ticked)</th><td>${C.projects.filter(p => { const st = S.projects[p.id]; return st && p.steps.every((_, i) => st.steps[i]); }).map(p => esc(p.title)).join(", ") || "—"}</td></tr>
    <tr><th>Troubleshooting scenarios solved</th><td>${Object.values(S.ts).filter(x => x.solved).length}/${C.scenarios.length}</td></tr></tbody></table>
    <h2>Topics</h2><table class="list"><thead><tr><th>Topic</th><th>Best gate score</th><th>Status</th></tr></thead><tbody>${C.modules.map(m => `<tr><td>${esc(m.title)}</td><td>${S.gates[m.id] ? S.gates[m.id].best + "%" : "—"}</td><td>${gateStatus(m.id) === "mastered" ? "Mastered" : gateStatus(m.id) === "none" ? "Not assessed" : "In progress"}</td></tr>`).join("")}</tbody></table>
    <p class="muted">Completing this programme does not guarantee employment. Real skill is shown by your GitHub projects and how you explain them.</p>
    <button class="btn primary no-print" onclick="window.print()">Print / save as PDF</button></div>`;
  };

  V.reinforce = function (arg) {
    let n = parseInt(arg, 10); if (!n || n < 1 || n > TOTAL) n = todayTask().n;
    const d = day(n); const r = S.reinf[n] || (S.reinf[n] = { recall: "", done: false, quiz: null });
    const order = shuffle(d.quiz.map((_, i) => i));
    const qhtml = quizHTML("rf" + n, order.map(i => d.quiz[i]), { onScore: (sc, t) => { r.quiz = { score: sc, total: t }; logToday(); save(); renderReinfBox(n); } });
    return `<nav class="crumbs"><a href="#/day/${n}">Day ${n}</a> › Reinforcement</nav><p class="eyebrow">Reinforcement session · Day ${n}</p><h1>${esc(d.t)}: remember it for good</h1>
    <p class="lead">Same topic, a new day. Remembering after sleep is what makes knowledge stay. Don't open the lesson until step 2.</p>
    <section class="step"><h2><span class="num">1</span>Recall without looking</h2><p>Write everything you remember about <b>${esc(d.t)}</b>: what it is, why it exists, an example, any command. Short phrases are fine.</p>
      <textarea class="input" rows="6" data-bind="recall" data-day="${n}" placeholder="Write from memory (at least 40 characters)…">${esc(r.recall)}</textarea>
      <details><summary>Now check: open the memory card</summary>${memCard(d)}</details><p class="muted">Anything you forgot? Add it to your notes in one line.</p></section>
    <section class="step"><h2><span class="num">2</span>Word recall</h2><p>Say the meaning of each word aloud first, then tap to check.</p>
      ${d.g.map(g => { const [t, def] = g.split("|"); return `<details class="recall"><summary><b>${esc(t)}</b> ${sayBtn(t)}</summary><p>${md(def)}</p></details>`; }).join("")}</section>
    <section class="step"><h2><span class="num">3</span>Quiz again (new order)</h2>${qhtml}</section>
    <section class="step"><h2><span class="num">4</span>Teach it aloud</h2>${speakPrompt(d)}</section>
    <section class="step"><h2><span class="num">5</span>Do the practical again, faster</h2><div class="task alone">${md(d.alone)}</div><p class="muted">Try without looking at the lesson. Time yourself.</p></section>
    <section class="step"><h2><span class="num">6</span>English practice</h2><p>Continue today's English lesson: <a href="#/english/${engForDay(n).id}">${esc(engForDay(n).t)}</a></p></section>
    <section class="card complete" id="reinf-box"></section>`;
  };
  function renderReinfBox(n) {
    const box = $("#reinf-box"); if (!box) return; const r = S.reinf[n] || {};
    const req = [[(r.recall || "").trim().length >= 40, "Recall written from memory (step 1)"], [!!r.quiz && pct(r.quiz.score, r.quiz.total) >= 75, `Quiz 75% or more (step 3)${r.quiz ? ` — last: ${pct(r.quiz.score, r.quiz.total)}%` : ""}`]];
    const ok = req.every(x => x[0]);
    box.innerHTML = r.done ? `<h2>✅ Reinforcement done</h2><p><a class="btn primary" href="#/day/${n}">Back to Day ${n} to mark it complete</a></p>`
      : `<h2>Finish reinforcement</h2><ul class="reqs">${req.map(x => `<li>${x[0] ? "✅" : "⬜"} ${esc(x[1])}</li>`).join("")}</ul><button class="btn primary" data-act="reinf-done" data-day="${n}" ${ok ? "" : "disabled"}>Mark reinforcement done</button>`;
  }

  let MEM = null;
  V.memory = function () {
    const due = srsDue();
    if (!due.length) { const total = Object.keys(S.srs).length; return `<h1>🧠 Memory review</h1><p class="lead">Questions from your lessons come back just before you would forget them (after 1, 2, 4, 8, 16, 32 and 64 days).</p><section class="card"><p>${total ? `Nothing due today. ${total} question(s) are in your memory system.` : "Take your first lesson quiz — its questions will start appearing here from tomorrow."}</p><a class="btn" href="#/flashcards/done">Practise flashcards instead</a></section>`; }
    if (!MEM) MEM = shuffle(due).slice(0, 10);
    const qs = MEM.map(id => { const [n, i] = id.split("-").map(Number); return day(n).quiz[i]; });
    const html = quizHTML("mem", qs, { onScore: (sc, t, res) => { MEM.forEach((id, k) => { const it = S.srs[id]; if (res[k]) { it.box = Math.min(SRS_GAPS.length - 1, it.box + 1); it.due = addDays(istDate(), SRS_GAPS[it.box]); } else { it.box = 0; it.due = addDays(istDate(), 1); } }); logToday(); save(); MEM = null; const nx = $("#mem-next"); if (nx) nx.hidden = false; } });
    return `<h1>🧠 Memory review</h1><p class="lead">${due.length} question(s) due. Answer from memory — wrong answers come back tomorrow, right ones later. This is the best tool for a weak memory.</p>
      <p class="muted">From: ${[...new Set(MEM.map(id => +id.split("-")[0]))].map(n => `<a href="#/day/${n}">Day ${n}</a>`).join(", ")}</p>${html}
      <div id="mem-next" hidden><button class="btn primary" data-act="mem-next">Next set</button></div>`;
  };

  V.english = function (id) {
    if (id) {
      const i = C.english.findIndex(x => x.id === id); const e = C.english[i]; if (!e) return "<p>Not found.</p>"; const st = S.eng[id] || {};
      const qh = quizHTML("en" + id, e.quiz, { onScore: (sc, t) => { const x = S.eng[id] || (S.eng[id] = {}); x.quiz = Math.max(x.quiz || 0, pct(sc, t)); logToday(); save(); } });
      const prev = C.english[i - 1], next = C.english[i + 1];
      return `<nav class="crumbs"><a href="#/english">English &amp; communication</a> › Part ${e.part}: ${esc(PARTS[e.part])}</nav>
      <header class="day-h"><div><p class="eyebrow">English lesson ${i + 1} of ${C.english.length} · from Day ${engStartDay(i)}</p><h1>${esc(e.t)}</h1>${st.done ? chip("Done", "ok") : ""}</div>
      <div class="row">${prev ? `<a class="btn ghost small" href="#/english/${prev.id}">← Previous</a>` : ""}${next ? `<a class="btn ghost small" href="#/english/${next.id}">Next →</a>` : ""}</div></header>
      <section class="step"><h2><span class="num">1</span>Learn${listenBtn("lesson")}</h2><p>${md(e.learn)}</p></section>
      <section class="step"><h2><span class="num">2</span>Useful phrases</h2><p class="muted">Tap 🔊 to hear each example. Repeat it aloud 3 times.</p>
        <table class="list"><thead><tr><th>Pattern</th><th>Example</th></tr></thead><tbody>${e.phrases.map(p => `<tr><td>${md(p[0])}</td><td>${md(p[1])} ${sayBtn(p[1])}</td></tr>`).join("")}</tbody></table></section>
      <section class="step"><h2><span class="num">3</span>Common mistakes</h2><table class="list"><thead><tr><th>✗ Avoid</th><th>✓ Say</th><th>Why</th></tr></thead><tbody>${e.mistakes.map(m => `<tr><td class="bad-text">${md(m[0])}</td><td class="ok-text">${md(m[1])} ${sayBtn(m[1])}</td><td>${md(m[2])}</td></tr>`).join("")}</tbody></table></section>
      <section class="step"><h2><span class="num">4</span>Practice</h2><div class="task">${md(e.practice)}</div>
        <textarea class="input" rows="5" data-bind="eng-write" data-id="${id}" placeholder="Write your practice here. Saved automatically.">${esc(st.writing || "")}</textarea>
        <div class="row"><button class="btn small" data-act="mentor-eng" data-id="${id}">Copy for English correction</button><span class="muted">Paste into your chat with Claude.</span></div></section>
      <section class="step"><h2><span class="num">5</span>Check yourself</h2>${qh}</section>
      <section class="card complete"><label class="opt"><input type="checkbox" data-act="eng-done" data-id="${id}" ${st.done ? "checked" : ""}> I practised this lesson aloud and in writing</label>
        ${next ? `<a class="btn primary small" href="#/english/${next.id}">Next lesson: ${esc(next.t)}</a>` : ""}</section>`;
    }
    const done = C.english.filter(e => (S.eng[e.id] || {}).done).length; const today = engForDay(currentDay());
    return `<h1>English &amp; professional communication</h1><p class="lead">48 short lessons spread across the course: technical English, workplace communication, documentation, interviews and professional ethics. One lesson every 2–3 days, practised a little every day.</p>
    ${bar(pct(done, C.english.length), "English lessons")}<p class="muted">${done}/${C.english.length} lessons practised</p>
    <section class="card"><h2>Today</h2><p><a class="btn primary" href="#/english/${today.id}">${esc(today.t)}</a></p>
      <p><b>Daily speaking routine (10 minutes):</b> 1) listen to the memory card of your lesson, 2) do the “Speak it” task and record yourself, 3) read 5 phrases from today's English lesson aloud, 4) write 3 sentences and paste them to your mentor for correction.</p></section>
    ${[1, 2, 3, 4, 5, 6].map(pn => `<section class="card"><h2>Part ${pn}: ${esc(PARTS[pn])}</h2><ul class="plain">${C.english.map((e, i) => e.part === pn ? `<li><a href="#/english/${e.id}">${i + 1}. ${esc(e.t)}</a> <span class="muted">· Day ${engStartDay(i)}</span> ${(S.eng[e.id] || {}).done ? chip("Done", "ok") : ""}</li>` : "").join("")}</ul></section>`).join("")}
    <section class="card"><h2>Pronunciation guide</h2><p class="muted">Tap 🔊, listen, repeat 3 times. ${canSpeak ? "" : "(Listening needs a browser with speech support, such as Chrome.)"}</p>
      <table class="list"><thead><tr><th>Word</th><th>Say it like</th><th></th></tr></thead><tbody>${C.pronounce.map(p => `<tr><td><code>${esc(p[0])}</code></td><td>${esc(p[1])}</td><td>${sayBtn(/^[a-z]/i.test(p[0]) ? p[0] : p[1].split(" ")[0])}</td></tr>`).join("")}</tbody></table></section>`;
  };

  V.learn = function () {
    return `<h1>How to learn and remember</h1><p class="lead">A weak memory is not a weak brain — it needs the right method. These are the techniques this course is built on.</p>
    <section class="card"><h2>10 methods that work</h2>${C.learnTips.map((t, i) => `<div class="tip"><h3>${i + 1}. ${esc(t[0])}</h3><p>${md(t[1])}</p></div>`).join("")}</section>
    <section class="card"><h2>Memory tricks for this course</h2><table class="list"><thead><tr><th>Topic</th><th>Trick</th></tr></thead><tbody>${C.mnemonics.map(m => `<tr><td><b>${esc(m[0])}</b></td><td>${md(m[1])}</td></tr>`).join("")}</tbody></table></section>
    <section class="card"><h2>Your daily memory routine</h2><ol><li>Morning: recall yesterday from memory (2 min) → Memory review (10 min).</li><li>Learn the new lesson; read its memory card first and last.</li><li>Evening: teach it aloud, then flashcards (5 min).</li><li>Before sleep: read the memory card once more.</li><li>Deep pace: the next day is a reinforcement session for the same topic.</li></ol></section>`;
  };

  let installEvt = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; const b = $("#install-btn"); if (b) b.hidden = false; });
  V.app = function () {
    const standalone = window.matchMedia && matchMedia("(display-mode: standalone)").matches;
    return `<h1>Install as an app</h1><p class="lead">Use the course like a normal app on your phone or laptop: its own icon, full screen, works offline, progress saved on the device.</p>
    ${standalone ? `<div class="banner">✅ You are already using the installed app.</div>` : ""}
    <section class="card"><h2>Fastest: install from Chrome (Android, Windows)</h2><p><button class="btn primary" id="install-btn" data-act="install" ${installEvt ? "" : "hidden"}>Install now</button></p>
      <ol><li>Host the website free on Cloudflare Pages or GitHub Pages (see README) — installing needs an https address.</li><li>Open the address in <b>Chrome</b> on your Android phone.</li><li>Tap the <b>⋮</b> menu → <b>Install app</b> (or <b>Add to Home screen</b>).</li><li>Open it from your home screen. It works offline after the first visit.</li></ol></section>
    <section class="card"><h2>Want a real APK file? (free, about 10 minutes)</h2><ol><li>Host the site first (step 1 above) and copy its https address.</li><li>Open <a href="https://www.pwabuilder.com/" target="_blank" rel="noopener">pwabuilder.com</a> on your laptop and paste the address → <b>Start</b>.</li><li>Choose <b>Package for stores → Android → Generate package</b>. Keep the default options.</li><li>Download the zip. Inside are the APK/AAB files and a <b>signing key</b> — save the key safely; you need it for updates.</li><li>Copy the APK to your phone and open it (allow “install unknown apps” for your file manager when Android asks).</li></ol>
      <p class="muted">Publishing to the Google Play Store needs a one-time developer registration fee; installing your own APK on your own phone is free.</p></section>
    <section class="card"><h2>iPhone</h2><p>Open the address in Safari → Share → <b>Add to Home Screen</b>.</p></section>
    <section class="card"><h2>Important</h2><ul><li>Progress lives on each device separately. Use Progress &amp; backup → Export / Copy backup to move it.</li><li>When you update the website, the app updates itself the next time it's online.</li></ul></section>`;
  };

  V.notfound = () => `<h1>Page not found</h1><p><a href="#/">Go to dashboard</a></p>`;

  /* ---------------- Router ---------------- */
  const ROUTES = { "": "dashboard", roadmap: "roadmap", day: "day", today: "today", timetable: "timetable", labs: "labs", glossary: "glossary", commands: "commands", quizzes: "quizzes", gate: "gate",
    troubleshoot: "troubleshoot", interview: "interview", projects: "projects", notes: "notes", flashcards: "flashcards", progress: "progress", revision: "revision", weak: "weak", setup: "setup", terminal: "terminal", search: "search", resources: "resources", report: "report",
    reinforce: "reinforce", memory: "memory", english: "english", learn: "learn", app: "app" };
  function render() {
    const h = location.hash.replace(/^#\/?/, ""); const [pathPart, anchor] = h.split("#"); const parts = pathPart.split("/"); const r = ROUTES[parts[0]] || "notfound";
    if (!(r === "interview" && parts[1] === "mock")) V._mock = null;
    if (r !== "gate") GATE = null;
    if (r !== "memory") MEM = null;
    if (canSpeak) speechSynthesis.cancel();
    let html; try { html = V[r](parts[1]); } catch (e) { console.error(e); html = `<h1>Something went wrong</h1><p>${esc(e.message)}</p><p><a href="#/">Back to dashboard</a></p>`; }
    const main = $("#main"); main.innerHTML = html;
    $$(".nav a").forEach(a => { const ar = a.getAttribute("href").replace(/^#\/?/, "").split("/")[0]; a.classList.toggle("active", ar === parts[0]); });
    document.body.classList.remove("nav-open");
    if (r === "day") { renderCompleteBox(parseInt(parts[1], 10) || currentDay()); const sd = $(".sessions"); if (sd && window.innerWidth > 760) sd.open = true; }
    if (r === "terminal") { bindTerminal(); }
    if (r === "gate") updateGateTotal();
    if (r === "reinforce") renderReinfBox(parseInt(parts[1], 10) || todayTask().n);
    if (r === "search") { const i = $("#search-in"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    const t = anchor ? document.getElementById(anchor) : null; if (t) t.scrollIntoView(); else window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
    document.title = (($("#main h1") || {}).textContent || "Dashboard") + " · Cloud & DevOps — Zero to Job Ready";
  }

  /* ---------------- Events ---------------- */
  const ACT = {
    copy: el => copyText(el.dataset.text),
    "copy-summary": () => copyText(summaryText()),
    "quiz-hint": el => quizHint(el.dataset.quiz, +el.dataset.i),
    "quiz-check": el => quizCheck(el.dataset.quiz),
    "quiz-reset": el => quizReset(el.dataset.quiz),
    session: el => { const s = ds(el.dataset.day); s[el.dataset.k][+el.dataset.i] = el.checked ? 1 : 0; if (el.checked) logToday(); save(); },
    daily: el => { S.daily.items[el.dataset.k] = el.checked; if (el.checked) logToday(); save(); },
    lab: el => { ds(el.dataset.day).lab = el.value; logToday(); save(); renderCompleteBox(+el.dataset.day); },
    hard: el => { ds(el.dataset.day).hard = el.checked; save(); toast(el.checked ? "Added to weak topics" : "Removed from weak topics"); },
    complete: el => { const n = +el.dataset.day; if (!requirements(n).every(r => r[0])) return; const s = ds(n); s.done = true; s.doneAt = new Date().toISOString(); logToday(); save(); renderCompleteBox(n); toast(`Day ${n} completed. Well done!`); },
    undone: el => { const s = ds(el.dataset.day); s.done = false; s.doneAt = null; save(); renderCompleteBox(+el.dataset.day); },
    export: () => { download(`cloud-devops-progress-${istDate()}.json`, JSON.stringify(S, null, 2)); toast("Backup downloaded"); },
    reset: () => askConfirm("Delete ALL progress in this browser? Export a backup first. This cannot be undone.", "Delete all progress").then(ok => { if (ok) { S = defaults(); save(); render(); toast("Progress reset"); } }),
    "copy-backup": () => copyText(JSON.stringify(S)),
    "paste-import": () => { const t = $("#paste-json").value.trim(); if (t) importText(t); },
    "gate-check": () => updateGateTotal(),
    "gate-sg": () => updateGateTotal(),
    "gate-reveal": el => { const r = $(`.reveal[data-t="${el.dataset.t}"]`); r.hidden = false; el.remove(); },
    "gate-submit": () => gateSubmit(),
    "gate-new": () => { const mid = GATE.mid; GATE = null; location.hash = "#/gate/" + mid; render(); },
    "reveal-next": el => { $(`.reveal[data-k="${el.dataset.k}"]`).hidden = false; el.remove(); },
    "ts-solved": el => { S.ts[el.dataset.id] = Object.assign(S.ts[el.dataset.id] || {}, { solved: el.checked }); save(); },
    "iv-done": el => { S.interview[el.dataset.id] = el.checked; save(); },
    "iv-filter": () => { const m = $("#iv-mod").value, l = $("#iv-lvl").value; $$("#iv-list > details").forEach(d => { d.hidden = (m && d.dataset.mod !== m) || (l && d.dataset.lvl !== l); }); },
    "mock-new": () => { V._mock = null; location.hash = "#/interview/mock"; render(); },
    "mock-new-link": () => { V._mock = null; },
    "mock-reveal": el => { $("#mock-ans").hidden = false; el.remove(); },
    "mock-score": el => { V._mock.scores.push(+el.dataset.v); V._mock.i++; logToday(); render(); },
    pstep: el => { const st = S.projects[el.dataset.id] || { steps: {} }; st.steps[el.dataset.i] = el.checked; S.projects[el.dataset.id] = st; save(); },
    "note-new": () => { const id = "n" + Date.now().toString(36); S.notes.push({ id, title: "", body: "", updated: new Date().toISOString() }); save(); location.hash = "#/notes/" + id; },
    "note-del": el => askConfirm("Delete this note?", "Delete").then(ok => { if (!ok) return; S.notes = S.notes.filter(x => x.id !== el.dataset.id); save(); location.hash = "#/notes"; }),
    "fc-flip": () => { FC.flipped = !FC.flipped; render(); },
    "fc-ans": el => { const c = FC.pool[FC.i]; if (+el.dataset.v) { S.flash[c.t] = Math.min(5, (S.flash[c.t] || 0) + 1); FC.right++; } else S.flash[c.t] = 0; FC.i++; FC.flipped = false; logToday(); save(); render(); },
    "fc-restart": () => { FC = null; render(); },
    revised: el => { const n = el.dataset.day; S.revised[n] = (S.revised[n] || []).concat(+el.dataset.step); logToday(); save(); render(); toast("Revision recorded"); },
    "weak-add": () => { const v = $("#weak-in").value.trim(); if (v) { S.weakCustom.push(v); save(); render(); } },
    "weak-del": el => { S.weakCustom.splice(+el.dataset.i, 1); save(); render(); },
    setup: el => { S.setup[el.dataset.id] = el.checked; save(); render(); },
    "setup-done": () => { S.setupDone = true; logToday(); save(); location.hash = "#/day/1"; toast("Setup verified. Welcome to Day 1!"); },
    "search-go": () => { location.hash = "#/search/" + encodeURIComponent($("#search-in").value); },
    theme: () => { const cur = document.documentElement.dataset.theme; S.theme = cur === "dark" ? "light" : "dark"; applyTheme(); save(); },
    menu: () => document.body.classList.toggle("nav-open"),
    "speak-sec": el => { const sec = el.closest("section"); const clone = sec.cloneNode(true); clone.querySelectorAll("button, .num, textarea, .q-tools, .muted").forEach(x => x.remove()); speak(clone.innerText); },
    say: el => { if (canSpeak && speechSynthesis.speaking) speechSynthesis.cancel(); speak(el.dataset.say); },
    "reinf-done": el => { const n = +el.dataset.day; S.reinf[n].done = true; S.reinf[n].at = new Date().toISOString(); logToday(); save(); renderReinfBox(n); toast("Reinforcement done. Great work!"); },
    "mem-next": () => { MEM = null; render(); },
    pace: el => { S.pace = el.value; save(); render(); toast(el.value === "deep" ? "Deep pace on: each lesson gets a reinforcement day" : "Standard pace on"); },
    "tts-rate": el => { S.ttsRate = parseFloat(el.value); save(); },
    "eng-done": el => { const x = S.eng[el.dataset.id] || (S.eng[el.dataset.id] = {}); x.done = el.checked; if (el.checked) logToday(); save(); },
    "mentor-explain": el => { const n = +el.dataset.day; const t = (ds(n).explain || "").trim(); if (t.length < 20) { toast("Write your explanation first"); return; } copyText(mentorText("lesson", `Day ${n}: ${day(n).t}`, "My explanation:\n" + t)); },
    "mentor-eng": el => { const e = C.english.find(x => x.id === el.dataset.id); const t = ((S.eng[e.id] || {}).writing || "").trim(); if (t.length < 10) { toast("Write your practice first"); return; } copyText(mentorText("english", e.t + " — task: " + e.practice, "My writing:\n" + t)); },
    "mentor-gate": () => { const m = C.modules.find(x => x.id === GATE.mid); const texts = $$(".gate-text").map(t => t.value.trim()); const lines = [`PRACTICAL TASK (20 pts): ${m.practical.task}\nTicked: ${$$(".gate-check:checked").length}/${m.practical.checks.length}`, `TROUBLESHOOTING (15 pts): ${m.scenario.q}\nMy answer: ${texts[0]}`, ...GATE.iv.map((q, i) => `INTERVIEW Q${i + 1} (5 pts): ${q[1]}\nMy answer: ${texts[i + 1]}`), `EXPLAIN IT YOURSELF (10 pts): ${m.explain}\nMy answer: ${texts[4]}`]; copyText(mentorText("gate", m.title, lines.join("\n\n"))); },
    install: () => { if (!installEvt) { toast("Use the browser menu → Install app"); return; } installEvt.prompt(); installEvt.userChoice.finally(() => { installEvt = null; const b = $("#install-btn"); if (b) b.hidden = true; }); }
  };
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el) return; const a = el.dataset.act;
    if (["session", "daily", "lab", "hard", "gate-check", "gate-sg", "ts-solved", "iv-done", "pstep", "setup", "import", "filter", "iv-filter", "fc-filter", "pace", "tts-rate", "eng-done"].includes(a)) return; // handled on change/input
    if (ACT[a]) { ACT[a](el, e); }
  });
  document.addEventListener("change", e => {
    const el = e.target; const a = el.dataset.act;
    if (a === "import") return importFile(el);
    if (a === "fc-filter") { location.hash = "#/flashcards" + (el.value ? "/" + el.value : ""); return; }
    if (a && ACT[a]) ACT[a](el, e);
  });
  let bindTimer;
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.dataset.act === "filter") { const q = el.value.toLowerCase(); $$(".fi", $(el.dataset.target)).forEach(x => { x.hidden = q && !x.textContent.toLowerCase().includes(q); }); return; }
    const b = el.dataset.bind; if (!b) return;
    if (b === "explain" || b === "notes") { ds(el.dataset.day)[b] = el.value; if (b === "explain") { clearTimeout(bindTimer); bindTimer = setTimeout(() => renderCompleteBox(+el.dataset.day), 400); } }
    else if (b === "recall") { const r = S.reinf[el.dataset.day] || (S.reinf[el.dataset.day] = { recall: "", done: false, quiz: null }); r.recall = el.value; clearTimeout(bindTimer); bindTimer = setTimeout(() => renderReinfBox(+el.dataset.day), 400); }
    else if (b === "eng-write") { const x = S.eng[el.dataset.id] || (S.eng[el.dataset.id] = {}); x.writing = el.value; }
    else if (b === "ts") S.ts[el.dataset.id] = Object.assign(S.ts[el.dataset.id] || {}, { notes: el.value });
    else if (b === "note-title" || b === "note-body") { const n = S.notes.find(x => x.id === el.dataset.id); if (n) { n[b === "note-title" ? "title" : "body"] = el.value; n.updated = new Date().toISOString(); } }
    clearTimeout(save._t); save._t = setTimeout(save, 300);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.id === "search-in") { e.preventDefault(); ACT["search-go"](); }
    if (e.key === "Enter" && e.target.id === "weak-in") { e.preventDefault(); ACT["weak-add"](); }
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); location.hash = "#/search"; }
  });
  function importFile(el) {
    const f = el.files[0]; if (!f) return; const r = new FileReader();
    r.onload = () => importText(r.result);
    r.readAsText(f); el.value = "";
  }
  function importText(text) {
    let data; try { data = JSON.parse(text); if (!data || typeof data !== "object" || !data.days) throw new Error("This does not look like a progress backup."); }
    catch (err) { toast("Import failed: " + err.message); return; }
    askConfirm("Replace the progress in this browser with the imported backup?", "Replace").then(ok => { if (!ok) return; S = Object.assign(defaults(), data); save(); applyTheme(); render(); toast("Progress imported"); });
  }
  function applyTheme() { const t = S.theme || (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); document.documentElement.dataset.theme = t; const b = $("#theme-btn"); if (b) b.textContent = t === "dark" ? "☀ Light" : "☾ Dark"; }

  /* ---------------- Boot ---------------- */
  function check() {
    const missing = []; for (let n = 1; n <= TOTAL; n++) if (!C.days[n - 1]) missing.push(n);
    if (missing.length) console.warn("Missing day content:", missing.join(","));
    if (canSpeak) speechSynthesis.getVoices();
  }
  window.addEventListener("hashchange", render);
  applyTheme(); check(); render();
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
  window.CDJ_APP = { state: () => S, runCmd };
})();
