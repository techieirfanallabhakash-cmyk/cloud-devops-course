/* Cloud & DevOps + AI: 180-Day Course App
   Plain JavaScript, no libraries. Progress is saved in this browser (localStorage).
   Use Settings > Export to back up your progress. */
(function () {
  "use strict";
  var KEY = "cdc180-v1";
  var TOTAL = 180;
  var L = window.L, PH = window.PHASES, AI = window.AI, EN = window.EN;
  var CHECKS = [["learn", "Read the Learn points"], ["cmds", "Typed every command myself"], ["practice", "Finished the practice task"], ["ai", "AI track (30 min)"], ["english", "English practice (15 min)"]];

  /* ---------- storage ---------- */
  var S = { done: {}, notes: {}, checks: {}, quiz: {}, name: "", theme: "dark" };
  try { var raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------- build the 180 days ---------- */
  var DAYS = [null];
  var li = 0;
  for (var n = 1; n <= TOTAL; n++) {
    var type = n === TOTAL ? "final" : (n % 7 === 0 ? "rev" : "lesson");
    var d = { n: n, type: type, week: Math.ceil(n / 7), dow: (n - 1) % 7 };
    if (type === "lesson") { d.li = li; d.L = L[li]; li++; }
    d.ph = PH.filter(function (p) { return n >= p.from && n <= p.to; })[0];
    DAYS.push(d);
  }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(sel) { return document.querySelector(sel); }
  function today() { var t = new Date(); return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0"); }
  function doneCount() { return Object.keys(S.done).length; }
  function currentDay() { for (var i = 1; i <= TOTAL; i++) if (!S.done[i]) return i; return TOTAL; }
  function weekDays(w) { var a = []; for (var i = (w - 1) * 7 + 1; i <= Math.min(w * 7, TOTAL); i++) a.push(DAYS[i]); return a; }
  function weekLessons(w) { return weekDays(w).filter(function (d) { return d.type === "lesson"; }); }
  function phasePill(p) { return '<span class="pill ph" style="background:' + p.color + '">Phase ' + p.n + ": " + esc(p.name) + "</span>"; }
  function toast(msg) { var t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }
  function streak() {
    var dates = {}; Object.keys(S.done).forEach(function (k) { dates[S.done[k]] = 1; });
    var c = 0, t = new Date();
    if (!dates[today()]) t.setDate(t.getDate() - 1); // streak still alive if yesterday was done
    for (;;) {
      var s = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
      if (dates[s]) { c++; t.setDate(t.getDate() - 1); } else break;
    }
    return c;
  }
  function quizAvg() {
    var k = Object.keys(S.quiz); if (!k.length) return "–";
    var s = 0; k.forEach(function (x) { s += S.quiz[x].score / S.quiz[x].total; });
    return Math.round(s / k.length * 100) + "%";
  }

  /* ---------- small renderers ---------- */
  function cmdBlock(c) {
    var rows = String(c[1]).split(" · ").map(function (part) {
      var i = part.indexOf(" = ");
      if (i > 0) return "<tr><td><code>" + esc(part.slice(0, i)) + "</code></td><td>" + esc(part.slice(i + 3)) + "</td></tr>";
      return '<tr><td colspan="2">' + esc(part) + "</td></tr>";
    }).join("");
    return '<div class="cmd"><pre>' + esc(c[0]) + '<button class="copy" data-act="copy">Copy</button></pre><table class="words">' + rows + "</table></div>";
  }
  var ANS = {}; // answers in this session
  function qBlock(id, q, label) {
    var a = ANS[id];
    var opts = q[1].map(function (o, i) {
      var cls = "";
      if (a !== undefined) { if (i === q[2]) cls = " right"; else if (i === a) cls = " wrong"; }
      return '<button class="opt' + cls + '" data-act="ans" data-q="' + esc(id) + '" data-i="' + i + '"' + (a !== undefined ? " disabled" : "") + ">" + esc(o) + "</button>";
    }).join("");
    var fb = "";
    if (a !== undefined) fb = a === q[2] ? '<div class="fb ok">✓ Correct!</div>' : '<div class="fb no">✗ Not quite. Correct answer: ' + esc(q[1][q[2]]) + "</div>";
    return '<div class="q" id="q-' + esc(id) + '">' + (label ? '<div class="small muted">' + esc(label) + "</div>" : "") + "<p>" + esc(q[0]) + "</p>" + opts + fb + "</div>";
  }
  var QBANK = {}; // id -> question, so the click handler can find it

  /* ---------- views ---------- */
  function viewHome() {
    var cd = currentDay(), d = DAYS[cd], pct = Math.round(doneCount() / TOTAL * 100);
    var title = d.type === "lesson" ? d.L.t : (d.type === "final" ? "Final revision and exam" : "Weekly revision and quiz");
    var hello = S.name ? "Hi " + esc(S.name) + " 👋" : "Hi 👋";
    var phases = PH.map(function (p) {
      var tot = p.to - p.from + 1, dn = 0;
      for (var i = p.from; i <= p.to; i++) if (S.done[i]) dn++;
      return '<div style="margin:10px 0"><div class="row small"><span class="grow">' + p.n + ". " + esc(p.name) + '</span><span class="muted">' + dn + "/" + tot + '</span></div><div class="bar"><i style="width:' + Math.round(dn / tot * 100) + "%;background:" + p.color + '"></i></div></div>';
    }).join("");
    return '<h1>' + hello + '</h1><p class="muted">Cloud &amp; DevOps + AI · 180 days · from zero to job ready</p>' +
      '<div class="card"><div class="small muted">TODAY · DAY ' + cd + " OF " + TOTAL + "</div><h2 style=\"margin-top:4px\">" + esc(title) + "</h2>" + phasePill(d.ph) +
      (d.type === "lesson" ? '<div class="remember"><small>Remember</small>' + esc(d.L.g) + "</div>" : "") +
      '<a class="btn block" href="#/day/' + cd + '">Start Day ' + cd + " →</a></div>" +
      '<div class="stats"><div class="stat"><b>' + doneCount() + '</b><span>days done</span></div><div class="stat"><b>' + pct + '%</b><span>complete</span></div><div class="stat"><b>' + streak() + '🔥</b><span>day streak</span></div><div class="stat"><b>' + quizAvg() + '</b><span>quiz average</span></div></div>' +
      '<div class="card"><h2>⏰ Your daily plan (4 hours)</h2><div class="sched">' +
      '<div class="slot"><b>6:30–8:30 AM</b><span>Learn + type every command yourself</span></div>' +
      '<div class="slot"><b>7:30–8:30 PM</b><span>Practice task</span></div>' +
      '<div class="slot"><b>8:30–9:00 PM</b><span>AI track</span></div>' +
      '<div class="slot"><b>9:00–9:15 PM</b><span>English practice</span></div>' +
      '<div class="slot"><b>9:15–9:30 PM</b><span>Quick review + write notes</span></div></div>' +
      '<p class="small muted">Every 7th day is a revision day with a quiz. Slow is fine. Missing a day is fine. Just continue.</p></div>' +
      '<div class="card"><h2>📊 Progress by phase</h2>' + phases + "</div>";
  }

  function viewCourse() {
    var cd = currentDay();
    return "<h1>Course map</h1><p class=\"muted\">Tap a day. ★ = revision day. Green = done.</p>" + PH.map(function (p) {
      var cells = "";
      for (var i = p.from; i <= p.to; i++) {
        var d = DAYS[i], cls = "day" + (S.done[i] ? " done" : "") + (i === cd ? " today" : "") + (d.type !== "lesson" ? " rev" : "");
        cells += '<a class="' + cls + '" href="#/day/' + i + '" title="' + esc(d.type === "lesson" ? d.L.t : "Revision") + '">' + (d.type !== "lesson" ? "★" : i) + "</a>";
      }
      return '<div class="card"><h2><span class="num" style="background:' + p.color + ';color:#fff">' + p.n + "</span>" + esc(p.name) + '</h2><div class="small muted">Days ' + p.from + "–" + p.to + " · " + esc(p.desc) + '</div><div class="grid">' + cells + "</div></div>";
    }).join("");
  }

  function aiCard(d) {
    var a = AI[d.week - 1]; if (!a) return "";
    var task = d.type === "lesson" ? a.tasks[Math.min(d.dow, 5)] : null;
    return '<div class="card"><h2>🤖 AI track · 30 min</h2><div class="small muted">Week ' + d.week + ": " + esc(a.t) + "</div>" +
      (task ? "<p>" + esc(task) + "</p>" : '<ul class="learn">' + a.tasks.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul><p class=\"small muted\">Review: which of these did you finish? Do one you missed.</p>") + "</div>";
  }
  function enCard(d, full) {
    var e = EN[d.week - 1]; if (!e) return "";
    var body = "<p><b>Rule:</b> " + esc(e.rule) + '</p><ul class="learn">' + e.ex.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    if (full) body += "<p><b>🎤 Speaking task (record on your phone):</b> " + esc(e.speak) + "</p><p><b>💼 Interview questions:</b></p><ol>" + e.iq.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol><p class=\"small muted\">Answer out loud in 3 parts: what it is, how it works, an example.</p>";
    else body += '<p class="small"><b>Today:</b> write 3 sentences about today\'s topic using this rule, and say them out loud.</p>';
    return '<div class="card"><h2>🗣️ English' + (full ? " + interview" : "") + " · 15 min</h2>" + body + "</div>";
  }
  function notesCard(n) {
    return '<div class="card"><h2>📝 My notes</h2><p class="small muted">Write in your own words. It saves automatically.</p><textarea data-notes="' + n + '" placeholder="What did I learn today? Which command was hard? What error did I see?">' + esc(S.notes[n] || "") + "</textarea></div>";
  }
  function navBar(n) {
    return '<div class="nav">' + (n > 1 ? '<a class="btn ghost" href="#/day/' + (n - 1) + '">← Day ' + (n - 1) + "</a>" : "<span class=\"grow\"></span>") +
      (n < TOTAL ? '<a class="btn ghost" href="#/day/' + (n + 1) + '">Day ' + (n + 1) + " →</a>" : "") + "</div>";
  }
  function completeCard(n) {
    if (S.done[n]) return '<div class="card"><p>✅ <b>Completed</b> on ' + esc(S.done[n]) + '.</p><button class="btn ghost" data-act="undone" data-n="' + n + '">Mark as not done</button></div>';
    return '<div class="card"><button class="btn block" data-act="done" data-n="' + n + '">✓ Mark Day ' + n + " complete</button></div>";
  }
  function lastLessonOnOrBefore(x) { for (var i = x; i >= 1; i--) if (DAYS[i].type === "lesson") return DAYS[i]; return null; }

  function viewLesson(d) {
    var x = d.L, n = d.n, ch = S.checks[n] || {};
    var cmds = x.c && x.c.length ? '<div class="card"><h2><span class="num">2</span>Commands, word by word</h2><p class="small muted">Type them yourself. Don\'t only copy. Where: <b>' + esc(x.sh) + "</b></p>" + x.c.map(cmdBlock).join("") + "</div>" : "";
    // spaced review: a lesson from about 3 days ago and about 14 days ago
    var rev = [];
    [3, 14, 45].forEach(function (back) {
      var r = lastLessonOnOrBefore(n - back);
      if (r && rev.every(function (y) { return y.n !== r.n; })) rev.push(r);
    });
    var revHtml = rev.length ? '<div class="card"><h2>🔁 Quick review</h2><p class="small muted">Old topics come back so your memory gets stronger.</p>' +
      rev.map(function (r) { var id = "r" + n + "-" + r.n; QBANK[id] = r.L.q; return qBlock(id, r.L.q, "From Day " + r.n + ": " + r.L.t); }).join("") + "</div>" : "";
    var qid = "t" + n; QBANK[qid] = x.q;
    var checks = CHECKS.map(function (c) {
      return '<label class="check"><input type="checkbox" data-check="' + n + '" data-k="' + c[0] + '"' + (ch[c[0]] ? " checked" : "") + "><span>" + esc(c[1]) + "</span></label>";
    }).join("");
    return '<div class="small muted">DAY ' + n + " OF " + TOTAL + " · WEEK " + d.week + "</div><h1>" + esc(x.t) + "</h1>" + phasePill(d.ph) + '<span class="pill">💻 ' + esc(x.sh) + "</span>" +
      '<div class="remember"><small>Remember this</small>' + esc(x.g) + "</div>" +
      '<div class="card"><h2><span class="num">1</span>Learn</h2><ul class="learn">' + x.l.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></div>" +
      cmds +
      '<div class="card"><h2><span class="num">' + (cmds ? 3 : 2) + '</span>Practice</h2><p>' + esc(x.p) + "</p></div>" +
      '<div class="card"><h2>✅ Check yourself</h2>' + qBlock(qid, x.q) + "</div>" +
      aiCard(d) + enCard(d, false) + revHtml + notesCard(n) +
      '<div class="card"><h2>Today\'s checklist</h2>' + checks + "</div>" +
      completeCard(n) + navBar(n);
  }

  function viewRevision(d) {
    var n = d.n, isFinal = d.type === "final";
    var lessons = isFinal ? DAYS.filter(function (x) { return x && x.type === "lesson"; }) : weekLessons(d.week);
    var qs;
    if (isFinal) { // 30 questions spread over the whole course
      qs = []; var step = lessons.length / 30;
      for (var i = 0; i < 30; i++) qs.push(lessons[Math.floor(i * step)]);
    } else qs = lessons;
    var ids = qs.map(function (l) { var id = "q" + n + "-" + l.n; QBANK[id] = l.L.q; return id; });
    var quiz = qs.map(function (l, i) { return qBlock(ids[i], l.L.q, "Day " + l.n + ": " + l.L.t); }).join("");
    var answered = ids.filter(function (id) { return ANS[id] !== undefined; }).length;
    var right = ids.filter(function (id) { return ANS[id] === QBANK[id][2]; }).length;
    var result = S.quiz[n] ? '<p>Best saved score: <b>' + S.quiz[n].score + "/" + S.quiz[n].total + "</b></p>" : "";
    var scoreBox = answered === ids.length ? '<div class="card" id="score"><div class="score">' + right + " / " + ids.length + "</div><p>" + (right / ids.length >= 0.8 ? "Excellent! Your memory is getting stronger. 💪" : "Good try. Read the days you missed again, then retry.") + '</p><button class="btn ghost" data-act="retry" data-n="' + n + '">Try again</button></div>' : "";
    var topics = '<div class="card"><h2>📚 ' + (isFinal ? "Everything you learned" : "This week's topics") + "</h2>" +
      (isFinal ? PH.map(function (p) { return '<p><b>' + p.n + ". " + esc(p.name) + "</b><br><span class=\"small muted\">" + esc(p.desc) + "</span></p>"; }).join("") :
        lessons.map(function (l) { return '<a class="res" href="#/day/' + l.n + '">Day ' + l.n + ": " + esc(l.L.t) + "<small>" + esc(l.L.g) + "</small></a>"; }).join("")) + "</div>";
    var cmdRecap = "";
    if (!isFinal) {
      var all = []; lessons.forEach(function (l) { (l.L.c || []).forEach(function (c) { all.push(c); }); });
      if (all.length) cmdRecap = '<div class="card"><h2>⌨️ Command recap</h2><p class="small muted">Type each one again from memory first. Then open to check.</p>' +
        all.map(function (c) { return "<details><summary>" + esc(c[1].split(" · ")[0]) + "</summary>" + cmdBlock(c) + "</details>"; }).join("") + "</div>";
    }
    var steps = '<div class="card"><h2>How to do revision day</h2><ol><li>Read your notes from this week.</li><li>Do the quiz without looking.</li><li>For every wrong answer, open that day again.</li><li>Type the commands again from memory.</li><li>Do the speaking task and record it.</li></ol></div>';
    var finalExtra = isFinal ? '<div class="card"><h2>🎓 Next steps after Day 180</h2><ul class="learn"><li>Take AWS Certified Cloud Practitioner, then AI Practitioner.</li><li>Apply for 5 jobs every week: Cloud Support Associate, Junior DevOps, Cloud Ops, Junior SRE.</li><li>Keep pushing to GitHub every week.</li><li>Next learning: AWS Solutions Architect Associate, MLOps.</li></ul></div>' : "";
    return '<div class="small muted">DAY ' + n + " OF " + TOTAL + " · WEEK " + d.week + "</div><h1>" + (isFinal ? "🎓 Final revision and exam" : "★ Revision day: Week " + d.week) + "</h1>" + phasePill(d.ph) +
      steps + topics + cmdRecap +
      '<div class="card"><h2>🧠 ' + (isFinal ? "Final exam: 30 questions" : "Weekly quiz") + "</h2>" + result + quiz + "</div>" + scoreBox +
      enCard(d, true) + aiCard(d) + finalExtra + notesCard(n) + completeCard(n) + navBar(n);
  }

  function viewDay(n) {
    n = Math.max(1, Math.min(TOTAL, parseInt(n, 10) || 1));
    var d = DAYS[n];
    return d.type === "lesson" ? viewLesson(d) : viewRevision(d);
  }

  function viewSearch(q) {
    q = (q || "").trim().toLowerCase();
    var res = "";
    if (q.length >= 2) {
      var hits = DAYS.filter(function (d) {
        if (!d || d.type !== "lesson") return false;
        var x = d.L, txt = [x.t, x.g, x.p].concat(x.l).concat((x.c || []).map(function (c) { return c[0] + " " + c[1]; })).join(" ").toLowerCase();
        return txt.indexOf(q) >= 0;
      });
      res = hits.length ? hits.map(function (d) { return '<a class="res" href="#/day/' + d.n + '">Day ' + d.n + ": " + esc(d.L.t) + "<small>" + esc(d.ph.name) + " · " + esc(d.L.g) + "</small></a>"; }).join("") : '<p class="muted">No results. Try another word, like "chmod", "docker" or "S3".</p>';
    }
    return '<h1>Search</h1><div class="card"><input type="search" id="sq" placeholder="Search a command or topic (e.g. grep, IAM, Dockerfile)" value="' + esc(q) + '" autofocus><div id="sr">' + res + "</div></div>";
  }

  function viewNotes() {
    var keys = Object.keys(S.notes).filter(function (k) { return (S.notes[k] || "").trim(); }).sort(function (a, b) { return a - b; });
    var list = keys.length ? keys.map(function (k) {
      var d = DAYS[k]; var t = d.type === "lesson" ? d.L.t : "Revision";
      return '<div class="card"><h2><span class="num">' + k + "</span>" + esc(t) + '</h2><p style="white-space:pre-wrap">' + esc(S.notes[k]) + '</p><a href="#/day/' + k + '">Open day →</a></div>';
    }).join("") : '<div class="card"><p class="muted">No notes yet. Write notes at the bottom of each day.</p></div>';
    return '<h1>My notes</h1><div class="row" style="margin-bottom:14px"><button class="btn" data-act="notes-txt">⬇ Download all notes (.txt)</button></div>' + list;
  }

  function viewSettings() {
    return '<h1>Settings</h1>' +
      '<div class="card"><h2>👤 Your name</h2><input type="text" id="nm" value="' + esc(S.name) + '" placeholder="Your name"><p></p><button class="btn" data-act="save-name">Save</button></div>' +
      '<div class="card"><h2>📍 Already started?</h2><p class="small muted">Mark all days before your current day as done.</p><div class="row"><input type="number" id="cur" min="1" max="180" value="' + currentDay() + '" style="width:120px"><button class="btn" data-act="set-day">Set my current day</button></div></div>' +
      '<div class="card"><h2>📲 Install as an app</h2><p><b>Android (Chrome):</b> tap ⋮ (top right) → <b>Add to Home screen</b> or <b>Install app</b>.</p><p><b>Laptop (Chrome/Edge):</b> click the install icon in the address bar.</p><p class="small muted">After installing, the app works offline too.</p><button class="btn hidden" id="installBtn" data-act="install">Install now</button></div>' +
      '<div class="card"><h2>💾 Backup your progress</h2><p class="small muted">Progress is saved only in this browser. Export a backup every week, and import it on your other device.</p><div class="row"><button class="btn" data-act="export">⬇ Export backup</button><label class="btn ghost">⬆ Import backup<input type="file" id="imp" accept=".json,application/json" class="hidden"></label></div></div>' +
      '<div class="card"><h2>🎨 Theme</h2><button class="btn ghost" data-act="theme">Switch light / dark</button></div>' +
      '<div class="card"><h2>⚠️ Reset</h2><p class="small muted">Deletes all progress and notes in this browser.</p><button class="btn ghost" data-act="reset" style="border-color:var(--bad);color:var(--bad)">Reset everything</button></div>' +
      '<p class="small muted" style="text-align:center">Cloud &amp; DevOps + AI · 180-Day Course · v2.0</p>';
  }

  /* ---------- router ---------- */
  function render() {
    var h = location.hash.replace(/^#\/?/, "");
    var parts = h.split("/"), tab = parts[0] || "home", html;
    if (tab === "day") html = viewDay(parts[1]);
    else if (tab === "course") html = viewCourse();
    else if (tab === "search") html = viewSearch(decodeURIComponent(parts[1] || ""));
    else if (tab === "notes") html = viewNotes();
    else if (tab === "settings") html = viewSettings();
    else { tab = "home"; html = viewHome(); }
    $("#app").innerHTML = html;
    document.querySelectorAll(".tabs a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-tab") === (tab === "day" ? "course" : tab)); });
    if (tab !== "search") window.scrollTo(0, 0);
    if (deferredPrompt) { var b = $("#installBtn"); if (b) b.classList.remove("hidden"); }
  }
  window.addEventListener("hashchange", render);

  /* ---------- events ---------- */
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]"); if (!el) return;
    var act = el.getAttribute("data-act"), n = parseInt(el.getAttribute("data-n"), 10);
    if (act === "copy") {
      var pre = el.parentNode, text = pre.firstChild.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { el.textContent = "Copied"; }, function () {
        var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); el.textContent = "Copied"; } catch (x) {} ta.remove();
      });
      setTimeout(function () { el.textContent = "Copy"; }, 1500);
    } else if (act === "ans") {
      var id = el.getAttribute("data-q"); if (ANS[id] !== undefined) return;
      ANS[id] = parseInt(el.getAttribute("data-i"), 10);
      var q = QBANK[id], box = document.getElementById("q-" + id);
      var tmp = document.createElement("div"); tmp.innerHTML = qBlock(id, q, (box.querySelector(".small") || {}).textContent);
      box.replaceWith(tmp.firstChild);
      var cur = DAYS[parseInt((location.hash.split("/")[2]) || "0", 10)];
      if (cur && cur.type !== "lesson" && id.charAt(0) === "q") {
        var ids = Object.keys(QBANK).filter(function (k) { return k.indexOf("q" + cur.n + "-") === 0; });
        if (ids.every(function (k) { return ANS[k] !== undefined; })) {
          var right = ids.filter(function (k) { return ANS[k] === QBANK[k][2]; }).length;
          var best = S.quiz[cur.n]; if (!best || right > best.score) { S.quiz[cur.n] = { score: right, total: ids.length }; save(); }
          var y = window.scrollY; render(); window.scrollTo(0, y);
          var sc = $("#score"); if (sc) sc.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
    } else if (act === "retry") {
      Object.keys(ANS).forEach(function (k) { if (k.indexOf("q" + n + "-") === 0) delete ANS[k]; }); render();
    } else if (act === "done") {
      S.done[n] = today(); save();
      toast(n === TOTAL ? "🎓 You finished the whole course! Amazing!" : "🎉 Day " + n + " complete! Great work.");
      var y2 = window.scrollY; render(); window.scrollTo(0, y2);
    } else if (act === "undone") {
      delete S.done[n]; save(); var y3 = window.scrollY; render(); window.scrollTo(0, y3);
    } else if (act === "theme") {
      S.theme = S.theme === "light" ? "dark" : "light"; save(); applyTheme();
    } else if (act === "save-name") {
      S.name = $("#nm").value.trim().slice(0, 40); save(); toast("Saved");
    } else if (act === "set-day") {
      var c = Math.max(1, Math.min(TOTAL, parseInt($("#cur").value, 10) || 1));
      S.done = {}; for (var i = 1; i < c; i++) S.done[i] = today(); save(); toast("Current day set to " + c); location.hash = "#/";
    } else if (act === "export") {
      download("devops-course-backup-" + today() + ".json", JSON.stringify(S, null, 2), "application/json");
    } else if (act === "notes-txt") {
      var out = "My Cloud & DevOps notes\n\n";
      Object.keys(S.notes).sort(function (a, b) { return a - b; }).forEach(function (k) {
        if (!(S.notes[k] || "").trim()) return;
        var d = DAYS[k]; out += "Day " + k + " - " + (d.type === "lesson" ? d.L.t : "Revision") + "\n" + S.notes[k] + "\n\n";
      });
      download("my-devops-notes.txt", out, "text/plain");
    } else if (act === "reset") {
      if (confirmReset()) { S = { done: {}, notes: {}, checks: {}, quiz: {}, name: S.name, theme: S.theme }; save(); toast("All progress deleted"); render(); }
    } else if (act === "install" && deferredPrompt) {
      deferredPrompt.prompt(); deferredPrompt = null; el.classList.add("hidden");
    }
  });
  var resetArmed = 0;
  function confirmReset() { // two taps instead of a blocking dialog
    if (Date.now() - resetArmed < 4000) return true;
    resetArmed = Date.now(); toast("Tap Reset again to confirm"); return false;
  }
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.hasAttribute("data-check")) {
      var n = t.getAttribute("data-check"); S.checks[n] = S.checks[n] || {}; S.checks[n][t.getAttribute("data-k")] = t.checked; save();
    } else if (t.id === "imp" && t.files[0]) {
      var r = new FileReader();
      r.onload = function () {
        try { var data = JSON.parse(r.result); if (!data.done) throw 0; S = Object.assign({ done: {}, notes: {}, checks: {}, quiz: {} }, data); save(); applyTheme(); toast("Backup imported"); location.hash = "#/"; render(); }
        catch (x) { toast("This file is not a valid backup"); }
      };
      r.readAsText(t.files[0]);
    }
  });
  var noteTimer;
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t.hasAttribute("data-notes")) { clearTimeout(noteTimer); noteTimer = setTimeout(function () { S.notes[t.getAttribute("data-notes")] = t.value; save(); }, 400); }
    else if (t.id === "sq") {
      var tmp = document.createElement("div"); tmp.innerHTML = viewSearch(t.value);
      $("#sr").innerHTML = tmp.querySelector("#sr").innerHTML;
      history.replaceState(null, "", "#/search/" + encodeURIComponent(t.value));
    }
  });
  function download(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function applyTheme() { document.documentElement.classList.toggle("light", S.theme === "light"); var m = $("meta[name=theme-color]"); if (m) m.content = S.theme === "light" ? "#f6f8fa" : "#0d1117"; }

  /* ---------- install + offline ---------- */
  var deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferredPrompt = e; var b = $("#installBtn"); if (b) b.classList.remove("hidden"); });
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }

  applyTheme();
  render();
})();
