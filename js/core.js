/* Core: data loading, storage (profiles), scoring, helpers. Classic script, global namespace DCE. */
window.DCE = window.DCE || {};
(function (D) {
  "use strict";

  /* ---------- tiny DOM helper ---------- */
  D.h = function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.appendChild(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  };
  // Native append() turns null into the text "null"; views pass conditional children, so skip null/false.
  const nativeAppend = Element.prototype.append;
  Element.prototype.append = function (...kids) { return nativeAppend.apply(this, kids.flat(Infinity).filter(k => k != null && k !== false)); };
  D.esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  D.shuffle = function (arr, rnd = Math.random) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  D.seeded = function (seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  D.pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  D.fmt = n => (Math.round(n * 100) / 100).toString();

  /* ---------- data ---------- */
  D.data = null;
  D.loadData = async function () {
    const files = { questions: "data/questions.json", topics: "data/topics.json", flashcards: "data/flashcards.json", config: "data/config.json", slides: "data/slides.json", abbreviations: "data/abbreviations.json" };
    if (location.protocol.startsWith("http")) {
      try {
        const out = {};
        for (const k in files) {
          const r = await fetch(files[k], { cache: "no-store" });
          if (!r.ok) throw new Error(files[k] + " " + r.status);
          out[k] = await r.json();
        }
        D.data = out; return out;
      } catch (e) { console.warn("JSON fetch failed, falling back to bundle.js", e); }
    }
    if (window.DCE_BUNDLE) { D.data = window.DCE_BUNDLE; return D.data; }
    throw new Error("No data. Run `npm run build` to create data/bundle.js, or start `npm run dev`.");
  };
  D.lectures = () => D.data.topics.map(t => ({ n: t.lecture, title: t.title }));
  D.lectureTitle = n => (D.data.topics.find(t => t.lecture === n) || {}).title || "Lecture " + n;
  D.byId = id => D.qIndex[id];
  D.index = function () {
    D.qIndex = {};
    for (const q of D.data.questions) D.qIndex[q.id] = q;
  };
  D.TYPE_LABEL = { mc: "Multiple choice", matching: "Matching", fill: "Fill in the blanks", calc: "Calculation", scenario: "Scenario" };

  /* ---------- storage with profiles ---------- */
  const PKEY = "dce:profiles";
  const safeGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const safeSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const safeDel = k => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } };
  D.prefs = JSON.parse(safeGet("dce:prefs") || "{}");
  D.savePrefs = () => safeSet("dce:prefs", JSON.stringify(D.prefs));

  D.profiles = function () {
    let p = null;
    try { p = JSON.parse(safeGet(PKEY)); } catch (e) { p = null; }
    if (!p || !p.list || !p.list.length) { p = { active: "default", list: [{ id: "default", name: "Me" }] }; safeSet(PKEY, JSON.stringify(p)); }
    return p;
  };
  D.saveProfiles = p => safeSet(PKEY, JSON.stringify(p));
  D.activeProfile = () => { const p = D.profiles(); return p.list.find(x => x.id === p.active) || p.list[0]; };
  D.addProfile = function (name) {
    const p = D.profiles();
    const id = "p" + Date.now().toString(36);
    p.list.push({ id, name: name.trim().slice(0, 40) || "User" }); p.active = id; D.saveProfiles(p); D.progress = D.loadProgress();
  };
  D.switchProfile = function (id) { const p = D.profiles(); p.active = id; D.saveProfiles(p); D.progress = D.loadProgress(); };
  D.deleteProfile = function (id) {
    const p = D.profiles(); if (p.list.length < 2) return false;
    p.list = p.list.filter(x => x.id !== id); safeDel("dce:p:" + id);
    if (p.active === id) p.active = p.list[0].id;
    D.saveProfiles(p); D.progress = D.loadProgress(); return true;
  };
  const emptyProgress = () => ({ v: 1, q: {}, calc: {}, cards: {}, slides: {}, exams: [], examDraft: null, created: Date.now() });
  D.loadProgress = function () {
    const raw = safeGet("dce:p:" + D.profiles().active);
    try { const p = raw ? JSON.parse(raw) : null; return p && p.v ? Object.assign(emptyProgress(), p) : emptyProgress(); } catch (e) { return emptyProgress(); }
  };
  D.save = function () { if (!safeSet("dce:p:" + D.profiles().active, JSON.stringify(D.progress))) D.toast("Could not save progress (storage blocked or full)."); };
  D.resetProgress = function () { D.progress = emptyProgress(); D.save(); };
  D.exportProgress = function () {
    const blob = new Blob([JSON.stringify({ profile: D.activeProfile(), progress: D.progress }, null, 1)], { type: "application/json" });
    const a = D.h("a", { href: URL.createObjectURL(blob), download: "dce-progress-" + D.activeProfile().name.replace(/\W+/g, "_") + ".json" });
    document.body.appendChild(a); a.click(); a.remove();
  };
  D.importProgress = function (text) {
    const obj = JSON.parse(text);
    const prog = obj.progress || obj;
    if (!prog || !prog.q) throw new Error("This file does not contain progress data.");
    D.progress = Object.assign(emptyProgress(), prog); D.save();
  };
  D.progress = D.loadProgress();

  /* ---------- scoring (exam rules) ---------- */
  // Returns { score, max, detail } ; answer formats:
  //  mc/scenario: array of chosen option indices ; matching/fill: array of chosen option index per item/blank (-1 = none)
  //  calc: string
  D.parseNumber = function (s) {
    if (s == null) return { ok: false };
    const t = String(s).trim();
    if (!t) return { ok: false, empty: true };
    const comma = /^-?\d+,\d+$/.test(t);
    const v = Number(t.replace(",", "."));
    if (!isFinite(v) || !/^-?\d*([.,]\d+)?$/.test(t)) return { ok: false, invalid: true };
    return { ok: true, value: v, comma };
  };
  D.score = function (q, ans) {
    const max = q.points;
    if (q.type === "mc" || q.type === "scenario") {
      const chosen = new Set(ans || []);
      const corr = new Set(q.correct);
      let c = 0, w = 0;
      chosen.forEach(i => (corr.has(i) ? c++ : w++));
      const units = Math.max(0, c - w);
      return { score: (units / corr.size) * max, max, c, w, answered: chosen.size > 0 };
    }
    if (q.type === "matching" || q.type === "fill") {
      const n = q.correct.length; let ok = 0; let answered = false;
      q.correct.forEach((c, i) => { if (ans && ans[i] != null && ans[i] >= 0) answered = true; if (ans && ans[i] === c) ok++; });
      return { score: (ok / n) * max, max, ok, n, answered };
    }
    if (q.type === "calc") {
      const p = D.parseNumber(ans);
      if (!p.ok) return { score: 0, max, answered: !p.empty && ans != null && String(ans).trim() !== "", parse: p };
      const tol = q.tolerance != null ? q.tolerance : 0.01;
      const right = Math.abs(p.value - q.correct) <= tol + 1e-9;
      return { score: right ? max : 0, max, answered: true, parse: p };
    }
    return { score: 0, max, answered: false };
  };

  /* ---------- question statistics + mistake box (simple spaced repetition) ---------- */
  // rec: { n: attempts, ok: full-score count, last: ts, streak: consecutive full-score, box: bool, due: ts, wrong: total wrong }
  D.STREAK_TO_LEAVE = 3;
  const GAPS = [0, 10 * 60e3, 60 * 60e3, 6 * 3600e3]; // after 0/1/2 correct answers in a row
  D.record = function (q, res) {
    const r = D.progress.q[q.id] || { n: 0, ok: 0, wrong: 0, streak: 0, box: false, due: 0, last: 0 };
    const full = res.score >= res.max - 1e-9;
    r.n++; r.last = Date.now();
    if (full) {
      r.ok++; r.streak++;
      if (r.box) {
        if (r.streak >= D.STREAK_TO_LEAVE) { r.box = false; r.due = 0; r.graduated = (r.graduated || 0) + 1; }
        else r.due = Date.now() + GAPS[Math.min(r.streak, GAPS.length - 1)];
      }
    } else {
      r.wrong++; r.streak = 0; r.box = true; r.due = Date.now();
    }
    r.lastScore = Math.round((res.score / res.max) * 100) / 100;
    D.progress.q[q.id] = r; D.save();
    return r;
  };
  D.boxItems = () => D.data.questions.filter(q => (D.progress.q[q.id] || {}).box);
  D.dueItems = () => { const now = Date.now(); return D.boxItems().filter(q => (D.progress.q[q.id].due || 0) <= now); };

  D.lectureStats = function (n) {
    const qs = D.data.questions.filter(q => q.lecture === n);
    let seen = 0, attempts = 0, ok = 0, box = 0, mastered = 0;
    for (const q of qs) {
      const r = D.progress.q[q.id]; if (!r) continue;
      seen++; attempts += r.n; ok += r.ok; if (r.box) box++; if (r.streak >= 1 && !r.box) mastered++;
    }
    return { total: qs.length, seen, attempts, ok, acc: attempts ? ok / attempts : null, box, mastered };
  };

  /* ---------- small UI services ---------- */
  D.toast = function (msg) {
    let t = document.getElementById("toast");
    if (!t) { t = D.h("div", { id: "toast", role: "status", "aria-live": "polite" }); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(D._tt); D._tt = setTimeout(() => t.classList.remove("show"), 2600);
  };
  D.confirmDialog = function (msg) { return window.confirm(msg); };
})(window.DCE);
