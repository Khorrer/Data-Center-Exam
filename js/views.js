/* Views + router */
(function (D) {
  "use strict";
  const h = D.h;
  const V = (D.views = {});
  let keyHandler = null; // current view keyboard handler
  D.setKeys = fn => (keyHandler = fn);

  /* ======================= helpers ======================= */
  const bar = (value, label) => h("div", { class: "bar", role: "img", "aria-label": label || Math.round(value * 100) + "%" }, h("span", { style: { width: Math.round(Math.max(0, Math.min(1, value)) * 100) + "%" } }));
  const accTxt = a => (a == null ? "–" : Math.round(a * 100) + " %");
  const section = (title, ...kids) => h("section", { class: "block" }, title ? h("h2", null, title) : null, kids);
  const btn = (label, onclick, cls) => h("button", { type: "button", class: "btn " + (cls || ""), onclick }, label);
  const link = (label, href, cls) => h("a", { class: "btn " + (cls || ""), href }, label);
  function examDate() { return new Date(D.data.config.examStart); }
  D.countdownText = function (short) {
    let ms = examDate() - Date.now();
    if (ms <= 0) return short ? "Exam day" : "The exam has started - good luck!";
    const d = Math.floor(ms / 864e5); ms -= d * 864e5;
    const hh = Math.floor(ms / 36e5); ms -= hh * 36e5;
    const mm = Math.floor(ms / 6e4); const ss = Math.floor((ms - mm * 6e4) / 1000);
    if (short) return d + "d " + hh + "h " + String(mm).padStart(2, "0") + "m";
    return d + " d  " + String(hh).padStart(2, "0") + " h  " + String(mm).padStart(2, "0") + " m  " + String(ss).padStart(2, "0") + " s";
  };
  function typeStats() {
    const out = {};
    for (const t of Object.keys(D.TYPE_LABEL)) out[t] = { n: 0, ok: 0 };
    for (const q of D.data.questions) { const r = D.progress.q[q.id]; if (r) { out[q.type].n += r.n; out[q.type].ok += r.ok; } }
    return out;
  }
  function gradeFor(pct) {
    const bands = D.data.config.gradeScale.bands;
    for (const b of bands) if (pct >= b.min) return b.grade;
    return bands[bands.length - 1].grade;
  }

  /* ======================= DASHBOARD ======================= */
  V.dashboard = function (root) {
    const due = D.dueItems().length, box = D.boxItems().length;
    const lect = D.lectures().map(l => Object.assign({ n: l.n, title: l.title }, D.lectureStats(l.n)));
    const totalQ = D.data.questions.length;
    const seen = lect.reduce((a, l) => a + l.seen, 0);
    const att = lect.reduce((a, l) => a + l.attempts, 0), ok = lect.reduce((a, l) => a + l.ok, 0);
    const cd = h("div", { class: "countdown mono", "aria-live": "off" }, D.countdownText());
    const tick = setInterval(() => { if (!document.body.contains(cd)) return clearInterval(tick); cd.textContent = D.countdownText(); }, 1000);

    const weak = lect.filter(l => l.attempts >= 3).sort((a, b) => a.acc - b.acc).slice(0, 3).filter(l => l.acc < 0.9);
    const calcWeak = Object.keys(D.CALC_CATS).map(c => ({ c, s: D.progress.calc[c] || { n: 0, ok: 0 } })).filter(x => x.s.n >= 3 && x.s.ok / x.s.n < 0.85);
    const missed = D.boxItems().sort((a, b) => (D.progress.q[b.id].wrong - D.progress.q[a.id].wrong)).slice(0, 6);
    const ts = typeStats();
    const exams = D.progress.exams.slice(-5).reverse();
    const ee = lect.find(l => l.n === 5);

    root.append(
      h("div", { class: "page-head" },
        h("div", null, h("p", { class: "eyebrow" }, D.data.config.course), h("h1", null, "Exam on Thursday, 10 Dec 2026, 09:30"), h("p", { class: "muted" }, D.data.config.examPlace + " · 55 questions · 75 minutes · no calculator · pass at 30 %")),
        cd),
      h("div", { class: "grid-3" },
        h("div", { class: "card stat" }, h("p", { class: "label" }, "Questions seen"), h("p", { class: "big mono" }, seen + " / " + totalQ), bar(seen / totalQ)),
        h("div", { class: "card stat" }, h("p", { class: "label" }, "Accuracy (all answers)"), h("p", { class: "big mono" }, accTxt(att ? ok / att : null)), bar(att ? ok / att : 0)),
        h("div", { class: "card stat" }, h("p", { class: "label" }, "Mistake box"), h("p", { class: "big mono" }, box + (due ? "  (" + due + " due)" : "")),
          box ? link(due ? "Review " + due + " due" : "Review mistakes", "#/review", "btn-small") : h("p", { class: "muted small" }, "Empty - wrong answers land here until you get them right 3 times in a row."))),
      h("div", { class: "actions" },
        link("Start mock exam (55 q · 75 min)", "#/exam", "btn-primary"),
        link("Calculation trainer", "#/calc"),
        link("Practice Energy Efficiency (PUE)", "#/practice?l=5"),
        link("Flashcards", "#/cards")),
      section("Progress per lecture",
        h("div", { class: "table-wrap" }, h("table", { class: "table" },
          h("thead", null, h("tr", null, h("th", null, "Lecture"), h("th", null, "Seen"), h("th", { class: "w-bar" }, ""), h("th", null, "Accuracy"), h("th", null, "In box"), h("th", null, ""))),
          h("tbody", null, lect.map(l => h("tr", null,
            h("td", null, h("a", { href: "#/topic/" + l.n }, l.n + ". " + l.title)),
            h("td", { class: "mono" }, l.seen + "/" + l.total),
            h("td", { class: "w-bar" }, bar(l.seen / l.total)),
            h("td", { class: "mono" }, accTxt(l.acc)),
            h("td", { class: "mono" }, l.box || "–"),
            h("td", null, h("a", { href: "#/practice?l=" + l.n, class: "small" }, "Practice")))))))),
      h("div", { class: "grid-2" },
        section("Weak spots",
          (weak.length || calcWeak.length || missed.length) ? h("ul", { class: "list" },
            weak.map(l => h("li", null, h("a", { href: "#/practice?l=" + l.n }, "Lecture " + l.n + ": " + l.title), h("span", { class: "mono muted" }, " " + accTxt(l.acc)))),
            calcWeak.map(x => h("li", null, h("a", { href: "#/calc?c=" + x.c }, "Calculations: " + D.CALC_CATS[x.c]), h("span", { class: "mono muted" }, " " + D.pct(x.s.ok, x.s.n) + " %"))),
            missed.map(q => h("li", { class: "small" }, h("span", { class: "mono muted" }, q.id + " "), q.question.replace(/\{\{\d\}\}/g, "___").slice(0, 110) + (q.question.length > 110 ? "…" : ""))))
            : h("p", { class: "muted" }, "No weak spots yet. Answer some questions and they will show up here."),
          ee && ee.attempts < 20 ? h("p", { class: "note" }, "Your quiz result in Energy Efficiency was 70 %. That lecture has " + ee.total + " questions incl. 16 PUE calculations - plus endless PUE tasks in the trainer.") : null),
        section("Accuracy by question type",
          h("table", { class: "table" }, h("tbody", null, Object.keys(ts).map(t => h("tr", null, h("td", null, D.TYPE_LABEL[t]), h("td", { class: "w-bar" }, bar(ts[t].n ? ts[t].ok / ts[t].n : 0)), h("td", { class: "mono" }, accTxt(ts[t].n ? ts[t].ok / ts[t].n : null)))))),
          h("h3", null, "Calculation trainer"),
          h("table", { class: "table" }, h("tbody", null, Object.keys(D.CALC_CATS).map(c => { const s = D.progress.calc[c] || { n: 0, ok: 0 }; return h("tr", null, h("td", null, h("a", { href: "#/calc?c=" + c }, D.CALC_CATS[c])), h("td", { class: "mono" }, s.n ? s.ok + "/" + s.n : "–"), h("td", { class: "mono" }, s.n ? D.pct(s.ok, s.n) + " %" : "–")); }))))),
      section("Mock exam history",
        exams.length ? h("table", { class: "table" },
          h("thead", null, h("tr", null, h("th", null, "Date"), h("th", null, "Points"), h("th", null, "Result"), h("th", null, "Grade (est.)"), h("th", null, ""))),
          h("tbody", null, exams.map((e, i) => h("tr", null,
            h("td", null, new Date(e.date).toLocaleString()), h("td", { class: "mono" }, D.fmt(e.score) + " / " + e.max),
            h("td", { class: "mono" }, e.pct + " %"), h("td", { class: "mono" }, e.grade),
            h("td", null, h("a", { href: "#/exam/result/" + (D.progress.exams.length - 1 - i) }, "Review"))))))
          : h("p", { class: "muted" }, "No mock exam yet."))
    );
  };

  /* ======================= TOPICS ======================= */
  V.topics = function (root) {
    root.append(h("div", { class: "page-head" }, h("div", null, h("h1", null, "Lectures"), h("p", { class: "muted" }, "Condensed summaries of the 11 lectures, with comparison tables, memory aids and typical traps - plus short notes for every slide."))),
      h("div", { class: "topic-list" }, D.data.topics.map(t => {
        const s = D.lectureStats(t.lecture);
        return h("a", { class: "card topic-card", href: "#/topic/" + t.lecture },
          h("span", { class: "num mono" }, String(t.lecture).padStart(2, "0")),
          h("span", { class: "tt" }, t.title),
          h("span", { class: "muted small mono" }, s.total + " questions · " + accTxt(s.acc) + " · slides " + slidesRead(t.lecture) + "/" + slideNotes(t.lecture).length),
          bar(s.seen / s.total));
      })));
  };
  /* slide notes: data/slides.json, read marks in progress.slides["<lecture>-<slide>"] */
  const slideNotes = n => ((D.data.slides || []).find(x => x.lecture === n) || { slides: [] }).slides;
  const slideKey = (n, s) => n + "-" + s;
  const slidesRead = n => slideNotes(n).filter(s => (D.progress.slides || {})[slideKey(n, s.slide)]).length;
  function topicHead(n, t, tab) {
    const cards = D.data.flashcards.filter(c => c.lecture === n);
    const qCount = {}; D.data.questions.filter(q => q.lecture === n).forEach(q => (qCount[q.type] = (qCount[q.type] || 0) + 1));
    const notes = slideNotes(n);
    const sub = tab === "slides" ? "/slides" : "";
    return [
      h("div", { class: "page-head" }, h("div", null, h("p", { class: "eyebrow mono" }, "Lecture " + n + " · " + t.file), h("h1", null, t.title),
        h("p", { class: "muted small mono" }, Object.keys(qCount).map(k => qCount[k] + " " + D.TYPE_LABEL[k].toLowerCase()).join(" · "))),
        h("div", { class: "actions" }, link("Practice this lecture", "#/practice?l=" + n, "btn-primary"), link("Flashcards (" + cards.length + ")", "#/cards?l=" + n))),
      h("nav", { class: "seg", "aria-label": "Lecture view" },
        [["overview", "#/topic/" + n, "Overview"], ["slides", "#/topic/" + n + "/slides", "Slide notes · " + slidesRead(n) + "/" + notes.length]].map(([k, href, label]) =>
          h("a", { class: "seg-btn" + (k === tab ? " on" : ""), href, "aria-current": k === tab ? "page" : null }, label))),
      h("div", { class: "topic-nav" },
        n > 1 ? h("a", { href: "#/topic/" + (n - 1) + sub }, "← " + D.lectureTitle(n - 1)) : h("span"),
        n < 11 ? h("a", { href: "#/topic/" + (n + 1) + sub }, D.lectureTitle(n + 1) + " →") : h("span"))];
  }
  V.slides = function (root, n) {
    n = +n; const t = D.data.topics.find(x => x.lecture === n);
    if (!t) { root.append(h("p", null, "Unknown lecture.")); return; }
    const notes = slideNotes(n);
    D.progress.slides = D.progress.slides || {};
    const count = h("span", { class: "mono small" });
    const meter = h("div", { class: "slides-meter" }, count, h("div", { class: "bar" }, h("span")));
    const paintMeter = () => {
      const r = slidesRead(n);
      count.textContent = r + "/" + notes.length + " slides marked as read";
      meter.querySelector(".bar span").style.width = (notes.length ? Math.round(r / notes.length * 100) : 0) + "%";
      const tabLink = root.querySelector('.seg a[href$="/slides"]'); if (tabLink) tabLink.textContent = "Slide notes · " + r + "/" + notes.length;
    };
    const list = h("ol", { class: "slide-notes" }, notes.map(s => {
      const key = slideKey(n, s.slide);
      const cb = h("input", { type: "checkbox", checked: !!D.progress.slides[key], "aria-label": "Slide " + s.slide + " read" });
      const li = h("li", { class: "slide-note" + (cb.checked ? " read" : ""), id: "s" + s.slide },
        h("div", { class: "slide-head" },
          h("span", { class: "slide-no mono" }, "S" + String(s.slide).padStart(2, "0")),
          h("h3", null, s.title),
          h("label", { class: "slide-read small" }, cb, h("span", null, "read"))),
        h("ul", { class: "bullets" }, s.points.map(p => h("li", null, p))));
      cb.addEventListener("change", () => {
        if (cb.checked) D.progress.slides[key] = 1; else delete D.progress.slides[key];
        li.classList.toggle("read", cb.checked); D.save(); paintMeter();
      });
      return li;
    }));
    root.append(topicHead(n, t, "slides"),
      h("p", { class: "muted small" }, "Short notes for every content slide of " + t.file + ", in slide order (S = slide number in the PDF). Title slides and pure photo slides are skipped. Tick a slide once you know it."),
      meter, list,
      h("div", { class: "topic-nav slides-end" },
        n > 1 ? h("a", { href: "#/topic/" + (n - 1) + "/slides" }, "← " + D.lectureTitle(n - 1)) : h("span"),
        n < 11 ? h("a", { href: "#/topic/" + (n + 1) + "/slides" }, D.lectureTitle(n + 1) + " →") : h("span")));
    paintMeter();
  };
  V.topic = function (root, n) {
    n = +n; const t = D.data.topics.find(x => x.lecture === n);
    if (!t) { root.append(h("p", null, "Unknown lecture.")); return; }
    const cards = D.data.flashcards.filter(c => c.lecture === n);
    const s = D.lectureStats(n);
    root.append(
      topicHead(n, t, "overview"),
      section("Key points", h("ul", { class: "bullets" }, t.summary.map(x => h("li", null, x)))),
      t.tables.map(tb => section(tb.title, h("div", { class: "table-wrap" }, h("table", { class: "table compare" },
        h("thead", null, h("tr", null, tb.headers.map(x => h("th", null, x)))),
        h("tbody", null, tb.rows.map(r => h("tr", null, r.map((c, i) => h(i === 0 ? "th" : "td", i === 0 ? { scope: "row" } : null, c))))))))),
      h("div", { class: "grid-2" },
        section("Remember", h("ul", { class: "bullets" }, t.remember.map(x => h("li", null, x)))),
        section("Typical traps", h("ul", { class: "bullets traps" }, t.traps.map(x => h("li", null, x))))),
      section("Terms", h("dl", { class: "terms" }, cards.map(c => [h("dt", null, c.term), h("dd", null, c.definition)]))),
      h("p", { class: "muted small" }, "Your stats: " + s.seen + "/" + s.total + " seen · accuracy " + accTxt(s.acc) + " · " + s.box + " in mistake box"));
  };

  /* ======================= PRACTICE ======================= */
  const parseQS = () => { const q = location.hash.split("?")[1] || ""; const o = {}; q.split("&").forEach(p => { const [k, v] = p.split("="); if (k) o[k] = decodeURIComponent(v || ""); }); return o; };
  D.session = null;

  V.practice = function (root) {
    const qs = parseQS();
    const pref = D.prefs.practice || {};
    const selL = new Set(qs.l ? qs.l.split(",").map(Number) : (pref.l || D.lectures().map(l => l.n)));
    const selT = new Set(pref.t || Object.keys(D.TYPE_LABEL));
    let src = pref.src || "all", size = pref.size || 20, order = pref.order || "smart";
    const count = () => pool().length;
    const pool = () => D.data.questions.filter(q => selL.has(q.lecture) && selT.has(q.type) && (src === "all" || (src === "quiz" ? q.fromQuiz : !q.fromQuiz)));
    const info = h("p", { class: "mono muted" });
    const upd = () => (info.textContent = count() + " questions match");
    const chk = (set, val, label) => { const i = h("input", { type: "checkbox", checked: set.has(val) }); i.addEventListener("change", () => { i.checked ? set.add(val) : set.delete(val); upd(); }); return h("label", { class: "check" }, i, " ", label); };
    const radio = (name, val, cur, label, set) => { const i = h("input", { type: "radio", name, value: val, checked: cur === val }); i.addEventListener("change", () => { set(val); upd(); }); return h("label", { class: "check" }, i, " ", label); };
    const allL = btn("All", () => { D.lectures().forEach(l => selL.add(l.n)); rerender(); }, "btn-small");
    const noneL = btn("None", () => { selL.clear(); rerender(); }, "btn-small");
    function rerender() { root.innerHTML = ""; D.prefs.practice = { l: [...selL], t: [...selT], src, size, order }; V.practiceForm(); }
    V.practiceForm = () => {
      root.append(
        h("div", { class: "page-head" }, h("div", null, h("h1", null, "Practice"), h("p", { class: "muted" }, "Immediate feedback after every answer. Keys: 1-9 choose, Enter submit / next."))),
        h("div", { class: "card form" },
          h("fieldset", null, h("legend", null, "Lectures ", allL, " ", noneL), h("div", { class: "checks cols" }, D.lectures().map(l => chk(selL, l.n, l.n + ". " + l.title)))),
          h("fieldset", null, h("legend", null, "Question types"), h("div", { class: "checks" }, Object.keys(D.TYPE_LABEL).map(t => chk(selT, t, D.TYPE_LABEL[t])))),
          h("fieldset", null, h("legend", null, "Source"), h("div", { class: "checks" },
            radio("src", "all", src, "All", v => (src = v)), radio("src", "quiz", src, "Only my quiz questions", v => (src = v)), radio("src", "own", src, "Only questions from slides", v => (src = v)))),
          h("fieldset", null, h("legend", null, "Session"), h("div", { class: "checks" },
            [10, 20, 40, 0].map(n => radio("size", String(n), String(size), n ? n + " questions" : "All", v => (size = +v))))),
          h("fieldset", null, h("legend", null, "Order"), h("div", { class: "checks" },
            radio("order", "smart", order, "Smart (mistakes due first, then unseen, then weakest)", v => (order = v)), radio("order", "random", order, "Random", v => (order = v)))),
          h("div", { class: "row" }, info, btn("Start", () => { D.prefs.practice = { l: [...selL], t: [...selT], src, size, order }; D.savePrefs(); startSession(pool(), { size, order, title: "Practice" }); }, "btn-primary"))));
      upd();
    };
    V.practiceForm();
  };

  function smartOrder(list) {
    const now = Date.now();
    const score = q => {
      const r = D.progress.q[q.id];
      if (!r) return 2 + Math.random();                       // unseen
      if (r.box && (r.due || 0) <= now) return 0 + Math.random(); // due mistakes first
      if (r.box) return 3 + Math.random();
      return 4 + (r.ok / r.n) * 2 + Math.random();             // weaker first
    };
    return list.map(q => [score(q), q]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  }
  function startSession(list, opt) {
    if (!list.length) { D.toast("No questions match this selection."); return; }
    let ordered = opt.order === "random" ? D.shuffle(list) : smartOrder(list);
    if (opt.size) ordered = ordered.slice(0, opt.size);
    D.session = { title: opt.title, queue: ordered.map(q => q.id), i: 0, score: 0, max: 0, results: [], reinserted: {}, back: opt.back || "#/practice" };
    location.hash = "#/run";
  }
  D.startSession = startSession;

  V.run = function (root) {
    const S = D.session;
    if (!S) { location.hash = "#/practice"; return; }
    if (S.i >= S.queue.length) return sessionSummary(root, S);
    const q = D.byId(S.queue[S.i]);
    let submitted = false;
    const qv = D.QuestionView(q, { seed: (S.i + 1) * 7919 });
    const fbBox = h("div", { class: "fb-slot" });
    const submitBtn = btn("Submit", submit, "btn-primary");
    const nextBtn = btn(S.i + 1 < S.queue.length ? "Next question" : "Finish", next, "btn-primary");
    nextBtn.hidden = true;
    const r = D.progress.q[q.id];
    root.append(
      h("div", { class: "run-head" },
        h("span", { class: "mono" }, S.title + " · " + (S.i + 1) + " / " + S.queue.length),
        h("span", { class: "mono muted", id: "sessScore" }, D.fmt(S.score) + " / " + S.max + " p"),
        h("a", { href: S.back, class: "small" }, "End session")),
      bar(S.i / S.queue.length),
      r && r.box ? h("p", { class: "box-hint small" }, "From your mistake box · correct in a row: " + r.streak + "/" + D.STREAK_TO_LEAVE) : null,
      h("div", { class: "card qcard" }, qv.el, fbBox, h("div", { class: "row end" }, h("span", { class: "muted small" }, "Enter = " + "submit / next"), submitBtn, nextBtn)));
    setTimeout(() => qv.focus && qv.focus(), 30);
    function submit() {
      if (submitted) return;
      const ans = qv.getAnswer();
      const res = D.score(q, ans);
      if (!res.answered && !confirm("You have not answered. Submit anyway (counts as wrong)?")) return;
      submitted = true;
      qv.reveal();
      const rec = D.record(q, res);
      S.score += res.score; S.max += res.max;
      S.results.push({ id: q.id, score: res.score, max: res.max });
      const sc = document.getElementById("sessScore"); if (sc) sc.textContent = D.fmt(S.score) + " / " + S.max + " p";
      fbBox.appendChild(D.feedbackPanel(q, res, ans));
      if (rec.box && rec.streak === 0 && !S.reinserted[q.id] && S.queue.length - S.i > 2) { // see it again later in this session
        S.reinserted[q.id] = true; S.queue.splice(Math.min(S.queue.length, S.i + 4 + Math.floor(Math.random() * 3)), 0, q.id);
        fbBox.appendChild(h("p", { class: "muted small" }, "This question will come back later in this session."));
      }
      submitBtn.hidden = true; nextBtn.hidden = false; nextBtn.focus();
    }
    function next() { S.i++; D.render(); }
    D.setKeys(e => {
      if (e.key === "Enter" && !(e.target && e.target.tagName === "SELECT")) { e.preventDefault(); submitted ? next() : submit(); return; }
      if (e.key === "Enter" && e.target && e.target.tagName === "SELECT" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submitted ? next() : submit(); return; }
      if (!submitted && /^[1-9]$/.test(e.key) && !(e.target && e.target.tagName === "INPUT")) { e.preventDefault(); qv.pressNumber && qv.pressNumber(+e.key); }
    });
  };
  function sessionSummary(root, S) {
    const wrong = S.results.filter(r => r.score < r.max - 1e-9);
    root.append(h("div", { class: "page-head" }, h("div", null, h("h1", null, "Session finished"), h("p", { class: "big mono" }, D.fmt(S.score) + " / " + S.max + " points · " + D.pct(S.score, S.max) + " %"))),
      wrong.length ? section("Not fully correct (" + wrong.length + ")", h("ul", { class: "list" }, [...new Set(wrong.map(w => w.id))].map(id => { const q = D.byId(id); return h("li", null, h("span", { class: "mono muted" }, id + " "), q.question.replace(/\{\{\d\}\}/g, "___")); })),
        h("p", { class: "muted small" }, "These are in your mistake box now. They come back until you answer them correctly 3 times in a row.")) : h("p", null, "All correct. Well done."),
      h("div", { class: "actions" }, link("New practice session", "#/practice", "btn-primary"), wrong.length ? btn("Practice these again", () => startSession([...new Set(wrong.map(w => w.id))].map(D.byId), { order: "random", title: "Retry" })) : null, link("Dashboard", "#/")));
    D.session = null;
  }

  /* ======================= REVIEW (mistake box) ======================= */
  V.review = function (root) {
    const box = D.boxItems(), due = D.dueItems();
    const byL = {}; box.forEach(q => (byL[q.lecture] = (byL[q.lecture] || 0) + 1));
    root.append(h("div", { class: "page-head" }, h("div", null, h("h1", null, "Mistake box"),
      h("p", { class: "muted" }, "Every question you answer wrong (or only partly right) goes in here. It leaves the box after " + D.STREAK_TO_LEAVE + " correct answers in a row. After each correct answer it is due again after 10 minutes, then 1 hour."))),
      h("div", { class: "grid-3" },
        h("div", { class: "card stat" }, h("p", { class: "label" }, "In the box"), h("p", { class: "big mono" }, box.length)),
        h("div", { class: "card stat" }, h("p", { class: "label" }, "Due now"), h("p", { class: "big mono" }, due.length)),
        h("div", { class: "card stat" }, h("p", { class: "label" }, "Left the box"), h("p", { class: "big mono" }, Object.values(D.progress.q).reduce((a, r) => a + (r.graduated ? 1 : 0), 0)))),
      h("div", { class: "actions" },
        due.length ? btn("Review " + due.length + " due questions", () => startSession(due, { order: "random", title: "Mistake review", back: "#/review" }), "btn-primary") : null,
        box.length ? btn("Review the whole box (" + box.length + ")", () => startSession(box, { order: "smart", title: "Mistake review", back: "#/review" })) : null),
      box.length ? section("By lecture", h("ul", { class: "list" }, Object.keys(byL).sort((a, b) => a - b).map(l => h("li", null, h("a", { href: "#/topic/" + l }, l + ". " + D.lectureTitle(+l)), h("span", { class: "mono muted" }, " " + byL[l]),
        " ", btn("Review", () => startSession(box.filter(q => q.lecture === +l), { order: "smart", title: "Mistakes L" + l, back: "#/review" }), "btn-small"))))) : h("p", { class: "muted" }, "Your mistake box is empty."),
      box.length ? section("Questions in the box", h("table", { class: "table" }, h("thead", null, h("tr", null, h("th", null, "ID"), h("th", null, "Question"), h("th", null, "Wrong"), h("th", null, "Streak"))),
        h("tbody", null, box.map(q => { const r = D.progress.q[q.id]; return h("tr", null, h("td", { class: "mono small" }, q.id), h("td", { class: "small" }, q.question.replace(/\{\{\d\}\}/g, "___")), h("td", { class: "mono" }, r.wrong), h("td", { class: "mono" }, r.streak + "/" + D.STREAK_TO_LEAVE)); })))) : null);
  };

  /* ======================= CALC TRAINER ======================= */
  V.calc = function (root) {
    const qs = parseQS();
    let cat = qs.c || (D.prefs.calcCat || "all");
    let task = D.genCalc(cat), submitted = false, streak = 0;
    const view = h("div");
    const FORMULAS = h("div", { class: "grid-3 formulas" },
        h("div", { class: "card" }, h("h3", null, "PUE (L5)"), h("p", { class: "mono" }, "PUE = Total / IT"), h("p", { class: "mono" }, "Total = PUE × IT"), h("p", { class: "mono" }, "IT = Total / PUE"), h("p", { class: "mono" }, "DCiE = 1 / PUE"), h("p", { class: "mono" }, "Overhead = Total − IT")),
        h("div", { class: "card" }, h("h3", null, "UPS (L2)"), h("p", { class: "mono" }, "kW = kVA × 0.9"), h("p", { class: "mono" }, "kVA = kW / 0.9"), h("p", { class: "mono" }, "N = load / module size"), h("p", { class: "mono" }, "N+1, 2N, 2N+1"), h("p", { class: "mono" }, "< 40 % load → lower efficiency"), h("p", { class: "mono" }, "+10 °C → battery life ÷ 2")),
        h("div", { class: "card" }, h("h3", null, "RAID (L8)"), h("p", { class: "mono" }, "0: n   1/10/100: n/2"), h("p", { class: "mono" }, "5: n−1   6: n−2"), h("p", { class: "mono" }, "50: (n−1) × sets"), h("p", { class: "mono" }, "60: (n−2) × sets"), h("p", { class: "mono" }, "Min disks: 0/1:2 5:3 6/10:4 50:6 100:8")));
    root.append(h("div", { class: "page-head" }, h("div", null, h("h1", null, "Calculation trainer"),
      h("p", { class: "muted" }, "Endless random tasks, solvable without a calculator. Number only, decimal point, no units - like the exam (2 points each)."))),
      h("div", { class: "seg", role: "tablist" }, [["all", "Mixed"]].concat(Object.entries(D.CALC_CATS)).map(([k, v]) => {
        const b = h("button", { type: "button", role: "tab", class: "seg-btn" + (k === cat ? " on" : ""), "aria-selected": k === cat ? "true" : "false" }, v);
        b.addEventListener("click", () => { cat = k; D.prefs.calcCat = k; D.savePrefs(); root.querySelectorAll(".seg-btn").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b ? "true" : "false"); }); newTask(); });
        return b;
      })), view,
      (() => {
        const det = h("details", { class: "formula-box", open: !!D.prefs.showFormulas },
          h("summary", { class: "btn" }, h("span", { class: "when-closed" }, "Show formulas"), h("span", { class: "when-open" }, "Hide formulas")));
        det.addEventListener("toggle", () => { D.prefs.showFormulas = det.open; D.savePrefs(); });
        det.append(FORMULAS);
        return det;
      })());
    function newTask() { task = D.genCalc(cat); submitted = false; paint(); }
    function paint() {
        h("div", { class: "card" }, h("h3", null, "PUE (L5)"), h("p", { class: "mono" }, "PUE = Total / IT"), h("p", { class: "mono" }, "Total = PUE × IT"), h("p", { class: "mono" }, "IT = Total / PUE"), h("p", { class: "mono" }, "DCiE = 1 / PUE"), h("p", { class: "mono" }, "Overhead = Total − IT")),
        h("div", { class: "card" }, h("h3", null, "UPS (L2)"), h("p", { class: "mono" }, "kW = kVA × 0.9"), h("p", { class: "mono" }, "kVA = kW / 0.9"), h("p", { class: "mono" }, "N = load / module size"), h("p", { class: "mono" }, "N+1, 2N, 2N+1"), h("p", { class: "mono" }, "< 40 % load → lower efficiency"), h("p", { class: "mono" }, "+10 °C → battery life ÷ 2")),
      view.innerHTML = "";
      const s = D.progress.calc[task.cat] || { n: 0, ok: 0 };
      const inp = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", class: "num-input big-input", "aria-label": "Your answer (number only)", placeholder: "e.g. 1.5" });
      const fb = h("div", { class: "fb-slot" });
      const go = btn("Check", check, "btn-primary"); const nx = btn("Next task", newTask, "btn-primary"); nx.hidden = true;
      view.append(h("div", { class: "card qcard" },
        h("div", { class: "q-meta" }, h("span", { class: "tag" }, D.CALC_CATS[task.cat]), h("span", { class: "tag tag-ghost" }, "2 points"), h("span", { class: "tag tag-ghost mono" }, "streak " + streak), h("span", { class: "tag tag-ghost mono" }, s.n ? D.pct(s.ok, s.n) + " % of " + s.n : "new")),
        h("p", { class: "q-text" }, task.question),
        h("div", { class: "calc-row" }, h("label", { class: "muted" }, "Answer:"), inp, go, nx), fb));
      inp.focus();
      function check() {
        if (submitted) return;
        const p = D.parseNumber(inp.value);
        if (p.empty) { D.toast("Type a number first."); return; }
        submitted = true;
        const ok = p.ok && Math.abs(p.value - task.answer) <= 0.011;
        const st = D.progress.calc[task.cat] || { n: 0, ok: 0 }; st.n++; if (ok) st.ok++; D.progress.calc[task.cat] = st; D.save();
        streak = ok ? streak + 1 : 0;
        inp.disabled = true; inp.parentNode.classList.add(ok ? "is-ok" : "is-bad");
        fb.append(h("div", { class: "feedback fb-" + (ok ? "ok" : "bad"), role: "status" },
          h("div", { class: "fb-head" }, h("strong", null, ok ? "✓ Correct" : "✗ Wrong"), h("span", { class: "mono" }, "Answer: " + D.fmt(task.answer))),
          p.comma ? h("p", { class: "warn-line" }, "Use a decimal point in the exam (1.5, not 1,5).") : null,
          p.invalid ? h("p", { class: "warn-line" }, "Digits only - no units, no spaces.") : null,
          h("ol", { class: "steps mono" }, task.steps.map(x => h("li", null, x))),
          h("p", { class: "fb-src" }, "Source: ", h("span", { class: "mono" }, task.source))));
        go.hidden = true; nx.hidden = false; nx.focus();
      }
      D.setKeys(e => { if (e.key === "Enter") { e.preventDefault(); submitted ? newTask() : check(); } });
    }
    paint();
  };

  /* ======================= MOCK EXAM ======================= */
  function buildExam() {
    const cfg = D.data.config;
    const used = new Set(); const ids = [];
    const byLT = {};
    D.data.questions.forEach(q => { const k = q.lecture + ":" + q.type; (byLT[k] = byLT[k] || []).push(q); });
    for (const l of D.lectures()) {
      for (const slot of cfg.mockMix.slots) {
        const types = D.shuffle(slot.split("|"));
        let picked = null;
        for (const t of types.concat(["mc", "scenario"])) {
          const cand = D.shuffle((byLT[l.n + ":" + t] || []).filter(q => !used.has(q.id)));
          if (cand.length) { picked = cand[0]; break; }
        }
        if (picked) { used.add(picked.id); ids.push(picked.id); }
      }
    }
    const order = D.shuffle(ids).slice(0, cfg.exam.questions);
    const now = Date.now();
    return { ids: order, seeds: order.map(() => Math.floor(Math.random() * 1e6)), answers: {}, flags: {}, start: now, deadline: now + cfg.exam.minutes * 60e3, cur: 0 };
  }
  function answeredState(q, a) {
    if (a == null) return false;
    return D.score(q, a).answered;
  }
  V.exam = function (root) {
    const X = D.progress.examDraft;
    if (!X) {
      root.append(h("div", { class: "page-head" }, h("div", null, h("h1", null, "Mock exam"),
        h("p", { class: "muted" }, "55 questions · 75 minutes · 5 per lecture · all question types · scored exactly like the real exam."))),
        h("div", { class: "card prose" }, h("h2", null, "Rules (as in the real exam)"), h("ul", { class: "bullets" },
          h("li", null, "Multiple choice (1 p): the question says how many to choose. Each wrong choice cancels one correct choice. Minimum 0."),
          h("li", null, "Matching (2 p) and fill in the blanks (2 p): points per correct pair/blank. Not all options are used."),
          h("li", null, "Calculations (2 p): number only, no units, decimal point."),
          h("li", null, "Scenarios (2 p): pick the BEST answer(s)."),
          h("li", null, "Move freely and change answers until you submit. At 0:00 the attempt is submitted automatically."),
          h("li", null, "No feedback until you submit. Answer every question - guessing is not penalized in single-answer questions.")),
          h("div", { class: "actions" }, btn("Start the 75-minute attempt", () => { D.progress.examDraft = buildExam(); D.save(); D.render(); }, "btn-primary"))));
      return;
    }
    if (Date.now() >= X.deadline) { finishExam(true); return; }
    const q = D.byId(X.ids[X.cur]);
    const timer = h("span", { class: "timer mono", role: "timer", "aria-label": "Time left" });
    const paintTimer = () => {
      const ms = Math.max(0, X.deadline - Date.now()); const m = Math.floor(ms / 6e4), s = Math.floor((ms % 6e4) / 1000);
      timer.textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
      timer.classList.toggle("low", ms < 5 * 60e3);
      if (ms <= 0) { clearInterval(D._examTick); finishExam(true); }
    };
    clearInterval(D._examTick); D._examTick = setInterval(() => { if (!document.body.contains(timer)) return clearInterval(D._examTick); paintTimer(); }, 500);
    paintTimer();
    const qv = D.QuestionView(q, { seed: X.seeds[X.cur], answer: X.answers[q.id], showMeta: false, onChange: a => { X.answers[q.id] = a; D.save(); paintNav(); } });
    const nav = h("div", { class: "qnav", role: "navigation", "aria-label": "Questions" });
    function paintNav() {
      nav.innerHTML = "";
      X.ids.forEach((id, i) => {
        const qq = D.byId(id); const done = answeredState(qq, X.answers[id]);
        const b = h("button", { type: "button", class: "qn" + (done ? " done" : "") + (X.flags[id] ? " flag" : "") + (i === X.cur ? " cur" : ""), "aria-label": "Question " + (i + 1) + (done ? ", answered" : ", not answered") + (X.flags[id] ? ", flagged" : ""), "aria-current": i === X.cur ? "true" : null }, String(i + 1));
        b.addEventListener("click", () => go(i));
        nav.appendChild(b);
      });
    }
    paintNav();
    function go(i) { X.cur = Math.max(0, Math.min(X.ids.length - 1, i)); D.save(); D.render(); }
    const flagBtn = btn(X.flags[q.id] ? "⚑ Flagged" : "⚐ Flag for review", () => { X.flags[q.id] = !X.flags[q.id]; D.save(); flagBtn.textContent = X.flags[q.id] ? "⚑ Flagged" : "⚐ Flag for review"; paintNav(); }, "btn-small");
    root.append(
      h("div", { class: "exam-bar" }, h("span", { class: "mono" }, "Question " + (X.cur + 1) + " of " + X.ids.length), h("span", { class: "muted small" }, q.points + (q.points === 1 ? " point" : " points") + " · " + D.TYPE_LABEL[q.type]), timer),
      h("div", { class: "exam-grid" },
        h("div", null, h("div", { class: "card qcard" }, qv.el),
          h("div", { class: "row" }, btn("← Previous", () => go(X.cur - 1), X.cur === 0 ? "btn-ghost hidden-v" : "btn-ghost"), flagBtn,
            X.cur < X.ids.length - 1 ? btn("Next →", () => go(X.cur + 1), "btn-primary") : link("Finish attempt…", "#/exam/summary", "btn-primary"))),
        h("aside", { class: "card side" }, h("p", { class: "label" }, "Quiz navigation"), nav,
          h("p", { class: "muted small" }, Object.keys(X.answers).filter(id => answeredState(D.byId(id), X.answers[id])).length + " of " + X.ids.length + " answered"),
          link("Finish attempt…", "#/exam/summary", "btn-small"))));
    setTimeout(() => qv.focus && qv.focus(), 30);
    D.setKeys(e => {
      const tag = e.target && e.target.tagName;
      if (/^[1-9]$/.test(e.key) && tag !== "INPUT" && tag !== "SELECT") { e.preventDefault(); qv.pressNumber && qv.pressNumber(+e.key); }
      else if (e.key === "Enter" && tag !== "SELECT" && tag !== "BUTTON" && tag !== "A") { e.preventDefault(); if (X.cur < X.ids.length - 1) go(X.cur + 1); else location.hash = "#/exam/summary"; }
    });
  };
  V.examSummary = function (root) {
    const X = D.progress.examDraft;
    if (!X) { location.hash = "#/exam"; return; }
    const timer = h("span", { class: "timer mono" });
    clearInterval(D._examTick);
    D._examTick = setInterval(() => { const ms = X.deadline - Date.now(); if (ms <= 0) { clearInterval(D._examTick); finishExam(true); return; } timer.textContent = String(Math.floor(ms / 6e4)).padStart(2, "0") + ":" + String(Math.floor((ms % 6e4) / 1000)).padStart(2, "0"); }, 500);
    const rows = X.ids.map((id, i) => { const q = D.byId(id); const done = answeredState(q, X.answers[id]); return { i, id, done, flag: X.flags[id] }; });
    const open = rows.filter(r => !r.done).length;
    root.append(h("div", { class: "exam-bar" }, h("span", { class: "mono" }, "Summary of attempt"), timer),
      h("div", { class: "card" },
        open ? h("p", { class: "warn-line" }, open + " question(s) not answered. There is no penalty for guessing in single-answer questions - answer every question.") : h("p", null, "All questions answered."),
        h("div", { class: "table-wrap" }, h("table", { class: "table" }, h("thead", null, h("tr", null, h("th", null, "Question"), h("th", null, "Status"), h("th", null, ""))),
          h("tbody", null, rows.map(r => h("tr", { class: r.done ? "" : "row-open" },
            h("td", null, h("a", { href: "#/exam", onclick: () => { X.cur = r.i; D.save(); } }, "Question " + (r.i + 1))),
            h("td", null, r.done ? "Answer saved" : "✗ Not yet answered", r.flag ? "  ⚑ flagged" : ""),
            h("td", null))))))),
        h("div", { class: "actions" }, link("Return to attempt", "#/exam", "btn-ghost"),
          btn("Submit all and finish", () => { if (confirm("Submit the attempt? You cannot change your answers afterwards.")) finishExam(false); }, "btn-primary")));
  };
  function finishExam(auto) {
    const X = D.progress.examDraft; if (!X) return;
    clearInterval(D._examTick);
    let score = 0, max = 0; const perL = {}, perT = {}, items = [];
    X.ids.forEach(id => {
      const q = D.byId(id); const a = X.answers[id]; const r = D.score(q, a);
      score += r.score; max += r.max;
      const L = perL[q.lecture] = perL[q.lecture] || { s: 0, m: 0 }; L.s += r.score; L.m += r.max;
      const T = perT[q.type] = perT[q.type] || { s: 0, m: 0 }; T.s += r.score; T.m += r.max;
      items.push({ id, a: a == null ? null : a, s: Math.round(r.score * 1000) / 1000, m: r.max });
      D.record(q, r);
    });
    const pct = Math.round((score / max) * 1000) / 10;
    const res = { date: Date.now(), auto, score: Math.round(score * 100) / 100, max, pct, grade: gradeFor(pct), pass: pct >= D.data.config.exam.passPercent, perL, perT, items, seeds: X.seeds, used: Math.round((Math.min(Date.now(), X.deadline) - X.start) / 1000) };
    D.progress.exams.push(res); D.progress.examDraft = null; D.save();
    location.hash = "#/exam/result/" + (D.progress.exams.length - 1);
    if (auto) D.toast("Time is up - your attempt was submitted automatically.");
    D.render();
  }
  D.finishExam = finishExam;
  V.examResult = function (root, idx) {
    const E = D.progress.exams[+idx];
    if (!E) { location.hash = "#/exam"; return; }
    let filter = "notfull";
    const listBox = h("div");
    const gs = D.data.config.gradeScale;
    const mm = Math.floor(E.used / 60), ss = E.used % 60;
    root.append(h("div", { class: "page-head" }, h("div", null, h("p", { class: "eyebrow" }, new Date(E.date).toLocaleString() + (E.auto ? " · submitted automatically" : "")),
      h("h1", null, E.pct + " %  ·  " + D.fmt(E.score) + " / " + E.max + " points"),
      h("p", null, h("strong", null, E.pass ? "✓ Passed" : "✗ Not passed"), " (pass mark " + D.data.config.exam.passPercent + " %) · estimated grade ", h("strong", { class: "mono" }, E.grade), " · time used " + mm + ":" + String(ss).padStart(2, "0")),
      gs.assumed ? h("p", { class: "muted small" }, gs.note) : null)),
      h("div", { class: "grid-2" },
        section("By lecture", h("table", { class: "table" }, h("tbody", null, Object.keys(E.perL).sort((a, b) => a - b).map(l => h("tr", null,
          h("td", null, h("a", { href: "#/topic/" + l }, l + ". " + D.lectureTitle(+l))), h("td", { class: "w-bar" }, bar(E.perL[l].s / E.perL[l].m)), h("td", { class: "mono" }, D.fmt(E.perL[l].s) + "/" + E.perL[l].m)))))),
        section("By type", h("table", { class: "table" }, h("tbody", null, Object.keys(E.perT).map(t => h("tr", null,
          h("td", null, D.TYPE_LABEL[t]), h("td", { class: "w-bar" }, bar(E.perT[t].s / E.perT[t].m)), h("td", { class: "mono" }, D.fmt(E.perT[t].s) + "/" + E.perT[t].m))))))),
      section("Review",
        h("div", { class: "seg" }, [["notfull", "Not full points"], ["all", "All 55"]].map(([k, v]) => { const b = h("button", { type: "button", class: "seg-btn" + (k === filter ? " on" : "") }, v); b.addEventListener("click", () => { filter = k; root.querySelectorAll(".seg .seg-btn").forEach(x => x.classList.toggle("on", x === b)); paint(); }); return b; })),
        listBox),
      h("div", { class: "actions" }, link("New mock exam", "#/exam", "btn-primary"), link("Review mistakes", "#/review"), link("Dashboard", "#/")));
    function paint() {
      listBox.innerHTML = "";
      E.items.forEach((it, i) => {
        if (filter === "notfull" && it.s >= it.m - 1e-9) return;
        const q = D.byId(it.id); if (!q) return;
        const det = h("details", { class: "card review-item" + (it.s >= it.m - 1e-9 ? " r-ok" : it.s > 0 ? " r-part" : " r-bad") },
          h("summary", null, h("span", { class: "mono" }, (i + 1) + ". "), h("span", { class: "mono r-pts" }, D.fmt(it.s) + "/" + it.m), " ", q.question.replace(/\{\{\d\}\}/g, "___").slice(0, 120)));
        det.addEventListener("toggle", () => {
          if (!det.open || det.dataset.done) return; det.dataset.done = "1";
          const qv = D.QuestionView(q, { seed: E.seeds ? E.seeds[i] : 1, answer: it.a });
          qv.reveal(); det.append(qv.el, D.feedbackPanel(q, D.score(q, it.a), it.a));
        });
        listBox.append(det);
      });
      if (!listBox.children.length) listBox.append(h("p", { class: "muted" }, "Nothing to show - full points everywhere."));
    }
    paint();
  };

  /* ======================= FLASHCARDS ======================= */
  V.cards = function (root) {
    const qs = parseQS();
    let L = qs.l ? +qs.l : (D.prefs.cardsL || 0);
    let onlyUnknown = !!D.prefs.cardsUnknown;
    const key = c => c.lecture + "|" + c.term;
    const deckOf = () => D.data.flashcards.filter(c => (!L || c.lecture === L) && (!onlyUnknown || !(D.progress.cards[key(c)] || {}).know));
    let deck = D.shuffle(deckOf()), i = 0, flipped = false, known = 0;
    const view = h("div");
    const sel = h("select", { "aria-label": "Lecture" }, h("option", { value: "0" }, "All lectures"), D.lectures().map(l => h("option", { value: String(l.n) }, l.n + ". " + l.title)));
    sel.value = String(L);
    sel.addEventListener("change", () => { L = +sel.value; D.prefs.cardsL = L; D.savePrefs(); restart(); });
    const cb = h("input", { type: "checkbox", checked: onlyUnknown });
    cb.addEventListener("change", () => { onlyUnknown = cb.checked; D.prefs.cardsUnknown = onlyUnknown; D.savePrefs(); restart(); });
    const total = D.data.flashcards.length, knownAll = D.data.flashcards.filter(c => (D.progress.cards[key(c)] || {}).know).length;
    root.append(h("div", { class: "page-head" }, h("div", null, h("h1", null, "Flashcards"), h("p", { class: "muted" }, "Space = flip · K or → = I know it · J or ← = I don't know it. Unknown cards come back in the same round."),
      h("p", { class: "mono muted small" }, knownAll + " / " + total + " cards marked as known"))),
      h("div", { class: "row wrap" }, sel, h("label", { class: "check" }, cb, " Only cards I don't know yet")), view);
    function restart() { deck = D.shuffle(deckOf()); i = 0; flipped = false; known = 0; paint(); }
    function mark(know) {
      const c = deck[i]; if (!c) return;
      const r = D.progress.cards[key(c)] || { n: 0, know: false }; r.n++; r.know = know; D.progress.cards[key(c)] = r; D.save();
      if (know) known++; else deck.push(c);
      i++; flipped = false; paint();
    }
    function paint() {
      view.innerHTML = "";
      if (!deck.length) { view.append(h("p", { class: "muted" }, "No cards in this selection.")); return; }
      if (i >= deck.length) { view.append(h("div", { class: "card" }, h("h2", null, "Round finished"), h("p", null, known + " cards known."), btn("Start again", restart, "btn-primary"))); return; }
      const c = deck[i];
      const card = h("button", { type: "button", class: "flash" + (flipped ? " flipped" : ""), "aria-label": flipped ? "Definition shown. Press to show the term." : "Term shown. Press to show the definition." },
        h("span", { class: "flash-meta mono" }, "L" + c.lecture + " · " + (i + 1) + " / " + deck.length),
        flipped ? h("span", { class: "flash-def" }, c.definition) : h("span", { class: "flash-term" }, c.term),
        h("span", { class: "flash-hint muted small" }, flipped ? c.term : "Press Space or tap to flip"));
      card.addEventListener("click", () => { flipped = !flipped; paint(); });
      view.append(card, h("div", { class: "row center" }, btn("✗ I don't know it", () => mark(false), "btn-ghost"), btn("✓ I know it", () => mark(true), "btn-primary")));
    }
    D.setKeys(e => {
      if (e.target && (e.target.tagName === "SELECT" || e.target.tagName === "INPUT")) return;
      if (e.key === " ") { e.preventDefault(); flipped = !flipped; paint(); }
      else if (e.key === "k" || e.key === "ArrowRight") { e.preventDefault(); mark(true); }
      else if (e.key === "j" || e.key === "ArrowLeft") { e.preventDefault(); mark(false); }
    });
    paint();
  };

  /* ======================= SETTINGS ======================= */
  /* ======================= ABBREVIATIONS ======================= */
  V.abbr = function (root) {
    const all = (D.data.abbreviations || []).slice();
    const cats = [...new Set(all.map(a => a.cat))];
    const st = { q: "", l: D.prefs.abbrLecture || "" };
    const search = h("input", { type: "text", placeholder: "Search abbreviation or term …", "aria-label": "Search abbreviations", autocomplete: "off", spellcheck: "false" });
    const lecSel = h("select", { "aria-label": "Filter by lecture" }, h("option", { value: "" }, "All lectures"),
      D.lectures().map(l => h("option", { value: String(l.n), selected: String(l.n) === st.l }, l.n + ". " + l.title)));
    const count = h("p", { class: "muted small mono", "aria-live": "polite" });
    const out = h("div");
    const norm = s => s.toLowerCase().replace(/[^a-z0-9+]+/g, " ").trim();
    function paint() {
      const q = norm(st.q), L = +st.l || 0;
      const hit = a => (!L || a.lectures.includes(L)) && (!q || norm(a.abbr + " " + a.full + " " + a.def).includes(q));
      const rows = all.filter(hit);
      count.textContent = rows.length + " of " + all.length + " abbreviations";
      out.innerHTML = "";
      if (!rows.length) { out.append(h("p", { class: "muted" }, "No match.")); return; }
      for (const c of cats) {
        const list = rows.filter(a => a.cat === c).sort((a, b) => a.abbr.localeCompare(b.abbr, "en", { sensitivity: "base" }));
        if (!list.length) continue;
        out.append(h("section", { class: "block" }, h("h2", null, c, h("span", { class: "muted mono small" }, " " + list.length)),
          h("dl", { class: "abbr-list" }, list.map(a => h("div", { class: "abbr-row" },
            h("dt", { class: "mono" }, a.abbr),
            h("dd", null,
              h("span", { class: "abbr-full" }, a.full),
              h("span", { class: "abbr-def" }, a.def),
              h("span", { class: "abbr-lec small mono" }, a.lectures.map(n => h("a", { href: "#/topic/" + n + "/slides", title: D.lectureTitle(n) }, "L" + n)))))))));
      }
    }
    search.addEventListener("input", () => { st.q = search.value; paint(); });
    lecSel.addEventListener("change", () => { st.l = lecSel.value; D.prefs.abbrLecture = st.l; D.savePrefs(); paint(); });
    root.append(
      h("div", { class: "page-head" }, h("div", null, h("h1", null, "Abbreviations"),
        h("p", { class: "muted" }, "All abbreviations from the 11 lectures: full form, what the slides say about it, and the lectures where it appears (links open the slide notes)."))),
      h("div", { class: "abbr-tools" }, search, lecSel), count, out,
      h("p", { class: "muted small" }, "Definitions summarize the slides. Full forms are the standard expansions; some slides use an abbreviation without writing it out."));
    paint();
    D.setKeys(e => { if (e.key === "/" && document.activeElement !== search) { e.preventDefault(); search.focus(); } });
  };

  V.settings = function (root) {
    const P = D.profiles();
    const nameIn = h("input", { type: "text", placeholder: "Name of new profile", maxlength: "40", "aria-label": "Name of new profile" });
    const file = h("input", { type: "file", accept: "application/json,.json", class: "sr-only", id: "imp" });
    file.addEventListener("change", () => {
      const f = file.files[0]; if (!f) return;
      f.text().then(t => { try { D.importProgress(t); D.toast("Progress imported."); D.render(); } catch (e) { D.toast("Import failed: " + e.message); } });
    });
    const answered = Object.keys(D.progress.q).length;
    root.append(h("div", { class: "page-head" }, h("div", null, h("h1", null, "Profiles & data"))),
      section("Profiles",
        h("p", { class: "muted" }, "Progress is stored in this browser (localStorage), separately for each profile. Several people can learn on the same device, and each visitor of the published site gets their own progress automatically."),
        h("table", { class: "table" }, h("tbody", null, P.list.map(p => h("tr", null,
          h("td", null, p.name, p.id === P.active ? h("span", { class: "tag" }, "active") : null),
          h("td", null, p.id === P.active ? null : btn("Switch", () => { D.switchProfile(p.id); D.toast("Switched to " + p.name); D.render(); }, "btn-small")),
          h("td", null, P.list.length > 1 ? btn("Delete", () => { if (confirm("Delete profile '" + p.name + "' and all its progress?")) { D.deleteProfile(p.id); D.render(); } }, "btn-small btn-ghost") : null))))),
        h("div", { class: "row" }, nameIn, btn("Add profile", () => { if (!nameIn.value.trim()) { nameIn.focus(); return; } D.addProfile(nameIn.value); D.toast("Profile created."); D.render(); }))),
      section("Backup and move progress",
        h("p", { class: "muted" }, "Export your progress as a file to move it to another device or browser, then import it there."),
        h("div", { class: "row" }, btn("Export progress", D.exportProgress), h("label", { class: "btn", for: "imp" }, "Import progress…"), file)),
      section("Reset",
        h("p", { class: "muted" }, "Profile '" + D.activeProfile().name + "': " + answered + " questions answered, " + D.progress.exams.length + " mock exams."),
        btn("Reset progress of this profile", () => { if (confirm("Delete ALL progress of profile '" + D.activeProfile().name + "'? This cannot be undone.")) { D.resetProgress(); D.toast("Progress reset."); D.render(); } }, "btn-danger")),
      section("Editing the content",
        h("p", null, "All questions live in ", h("code", null, "data/questions.json"), ", the lecture summaries in ", h("code", null, "data/topics.json"), ", flashcards in ", h("code", null, "data/flashcards.json"), ". After editing, run ", h("code", null, "npm run build"), " so the double-click version (", h("code", null, "data/bundle.js"), ") is updated. With ", h("code", null, "npm run dev"), " the JSON files are read directly.")),
      section("Pool statistics", poolStats()));
  };
  function poolStats() {
    const types = Object.keys(D.TYPE_LABEL);
    return h("div", { class: "table-wrap" }, h("table", { class: "table" },
      h("thead", null, h("tr", null, h("th", null, "Lecture"), types.map(t => h("th", null, D.TYPE_LABEL[t])), h("th", null, "Quiz"), h("th", null, "Total"))),
      h("tbody", null, D.lectures().map(l => { const qs = D.data.questions.filter(q => q.lecture === l.n); return h("tr", null, h("td", null, l.n), types.map(t => h("td", { class: "mono" }, qs.filter(q => q.type === t).length)), h("td", { class: "mono" }, qs.filter(q => q.fromQuiz).length), h("td", { class: "mono" }, qs.length)); }),
        h("tr", null, h("th", null, "All"), types.map(t => h("td", { class: "mono" }, D.data.questions.filter(q => q.type === t).length)), h("td", { class: "mono" }, D.data.questions.filter(q => q.fromQuiz).length), h("td", { class: "mono" }, D.data.questions.length)))));
  }

  /* ======================= ROUTER ======================= */
  const ROUTES = [
    [/^#?\/?$/, V.dashboard, "dash"],
    [/^#\/topics$/, V.topics, "topics"],
    [/^#\/topic\/(\d+)$/, V.topic, "topics"],
    [/^#\/topic\/(\d+)\/slides$/, V.slides, "topics"],
    [/^#\/practice/, V.practice, "practice"],
    [/^#\/run$/, V.run, "practice"],
    [/^#\/calc/, V.calc, "calc"],
    [/^#\/exam$/, V.exam, "exam"],
    [/^#\/exam\/summary$/, V.examSummary, "exam"],
    [/^#\/exam\/result\/(\d+)$/, V.examResult, "exam"],
    [/^#\/review$/, V.review, "review"],
    [/^#\/cards/, V.cards, "cards"],
    [/^#\/settings$/, V.settings, "settings"],
    [/^#\/abbr$/, V.abbr, "abbr"],
  ];
  D.render = function () {
    const root = document.getElementById("main");
    const hash = location.hash || "#/";
    D.setKeys(null);
    root.innerHTML = "";
    const path = hash.split("?")[0];
    for (const [re, fn, nav] of ROUTES) {
      const m = (re.source.includes("practice") || re.source.includes("calc") || re.source.includes("cards") ? hash : path).match(re);
      if (m) {
        document.querySelectorAll(".nav a").forEach(a => a.classList.toggle("on", a.dataset.nav === nav));
        fn(root, m[1]);
        root.focus({ preventScroll: true });
        D.updateChrome();
        return;
      }
    }
    root.append(h("p", null, "Page not found. ", h("a", { href: "#/" }, "Dashboard")));
  };
  document.addEventListener("keydown", e => {
    if (e.altKey || (e.ctrlKey && e.key !== "Enter") || e.metaKey) return;
    if (keyHandler) keyHandler(e);
  });
})(window.DCE);
