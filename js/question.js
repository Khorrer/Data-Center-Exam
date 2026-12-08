/* Question component for all five exam types. */
(function (D) {
  "use strict";
  const h = D.h;

  const instruction = q => {
    if (q.type === "mc" || q.type === "scenario") return q.choose === 1 ? "Choose 1 answer." : "Choose " + q.choose + " answers.";
    if (q.type === "matching") return "Match each item with the correct pair. Not every option is used.";
    if (q.type === "fill") return "Select the missing words. Not all options are used.";
    if (q.type === "calc") return "Answer with a number only, no units. Use a decimal point (e.g. 1.5).";
    return "";
  };

  D.metaLine = function (q, extra) {
    return h("div", { class: "q-meta" },
      h("span", { class: "tag" }, "L" + q.lecture),
      h("span", { class: "tag" }, D.TYPE_LABEL[q.type]),
      h("span", { class: "tag" }, q.points + (q.points === 1 ? " point" : " points")),
      q.fromQuiz ? h("span", { class: "tag tag-ghost" }, "Quiz question") : h("span", { class: "tag tag-ghost" }, "From slides"),
      q.unsure ? h("span", { class: "tag tag-warn", title: "The correct answer could not be confirmed from the sources" }, "Unsure") : null,
      extra || null);
  };

  // opts: { seed, answer, onChange, showMeta }
  D.QuestionView = function (q, opts = {}) {
    const rnd = D.seeded(opts.seed || (Date.now() & 0xffff));
    const root = h("div", { class: "question q-" + q.type, "data-qid": q.id });
    let answer = opts.answer != null ? JSON.parse(JSON.stringify(opts.answer)) : null;
    let locked = false;
    const changed = () => opts.onChange && opts.onChange(answer);
    if (opts.showMeta !== false) root.appendChild(D.metaLine(q));

    const api = { el: root, q, getAnswer: () => answer, isLocked: () => locked };

    if (q.type === "mc" || q.type === "scenario") {
      if (!Array.isArray(answer)) answer = [];
      const order = D.shuffle(q.options.map((_, i) => i), rnd);
      root.appendChild(h("p", { class: "q-text" }, q.question));
      root.appendChild(h("p", { class: "q-instr" }, instruction(q)));
      const list = h("div", { class: "opts", role: q.choose === 1 ? "radiogroup" : "group", "aria-label": "Answer options" });
      const btns = [];
      order.forEach((oi, pos) => {
        const b = h("button", { type: "button", class: "opt", role: q.choose === 1 ? "radio" : "checkbox", "aria-checked": "false", "data-oi": oi },
          h("span", { class: "opt-key", "aria-hidden": "true" }, String(pos + 1)),
          h("span", { class: "opt-box", "aria-hidden": "true" }),
          h("span", { class: "opt-text" }, q.options[oi]),
          h("span", { class: "opt-mark", "aria-hidden": "true" }));
        b.addEventListener("click", () => toggle(oi));
        btns.push(b); list.appendChild(b);
      });
      root.appendChild(list);
      const paint = () => btns.forEach(b => { const on = answer.includes(+b.dataset.oi); b.classList.toggle("on", on); b.setAttribute("aria-checked", on ? "true" : "false"); });
      function toggle(oi) {
        if (locked) return;
        if (q.choose === 1) answer = answer[0] === oi ? [] : [oi];
        else answer = answer.includes(oi) ? answer.filter(x => x !== oi) : answer.concat(oi);
        paint(); changed();
      }
      paint();
      api.pressNumber = n => { const b = btns[n - 1]; if (b) toggle(+b.dataset.oi); };
      api.reveal = function () {
        locked = true;
        btns.forEach(b => {
          const oi = +b.dataset.oi, chosen = answer.includes(oi), right = q.correct.includes(oi);
          b.disabled = true;
          const mark = b.querySelector(".opt-mark");
          if (chosen && right) { b.classList.add("is-ok"); mark.textContent = "✓ Correct"; }
          else if (chosen && !right) { b.classList.add("is-bad"); mark.textContent = "✗ Wrong"; }
          else if (!chosen && right) { b.classList.add("is-missed"); mark.textContent = "○ Missed"; }
        });
      };
      api.focus = () => btns[0] && btns[0].focus();
    }

    else if (q.type === "matching") {
      if (!Array.isArray(answer)) answer = q.items.map(() => -1);
      const order = D.shuffle(q.options.map((_, i) => i), rnd);
      root.appendChild(h("p", { class: "q-text" }, q.question));
      root.appendChild(h("p", { class: "q-instr" }, instruction(q)));
      const rows = h("div", { class: "match" });
      const sels = [];
      q.items.forEach((item, i) => {
        const sel = h("select", { "aria-label": "Pair for: " + item },
          h("option", { value: "-1" }, "Choose…"),
          order.map(oi => h("option", { value: String(oi) }, q.options[oi])));
        sel.value = String(answer[i] != null ? answer[i] : -1);
        sel.addEventListener("change", () => { answer[i] = +sel.value; changed(); });
        sels.push(sel);
        rows.appendChild(h("div", { class: "match-row" },
          h("div", { class: "match-item" }, h("span", { class: "opt-key", "aria-hidden": "true" }, String(i + 1)), item),
          h("div", { class: "match-pick" }, sel, h("span", { class: "fix" }))));
      });
      root.appendChild(rows);
      api.pressNumber = n => { if (sels[n - 1]) sels[n - 1].focus(); };
      api.reveal = function () {
        locked = true;
        sels.forEach((sel, i) => {
          sel.disabled = true;
          const ok = answer[i] === q.correct[i];
          const row = sel.closest(".match-row");
          row.classList.add(ok ? "is-ok" : (answer[i] >= 0 ? "is-bad" : "is-missed"));
          row.querySelector(".fix").textContent = ok ? "✓" : (answer[i] >= 0 ? "✗ Correct: " : "○ Correct: ") + (ok ? "" : q.options[q.correct[i]]);
        });
      };
      api.focus = () => sels[0] && sels[0].focus();
    }

    else if (q.type === "fill") {
      const nBlanks = q.correct.length;
      if (!Array.isArray(answer)) answer = Array(nBlanks).fill(-1);
      const order = D.shuffle(q.options.map((_, i) => i), rnd);
      root.appendChild(h("p", { class: "q-instr" }, instruction(q)));
      const p = h("p", { class: "q-text fill-text" });
      const sels = [];
      q.question.split(/(\{\{\d\}\})/).forEach(part => {
        const m = part.match(/^\{\{(\d)\}\}$/);
        if (!m) { if (part) p.appendChild(document.createTextNode(part)); return; }
        const bi = +m[1] - 1;
        const sel = h("select", { class: "blank", "aria-label": "Blank " + (bi + 1) },
          h("option", { value: "-1" }, "(" + (bi + 1) + ") …"),
          order.map(oi => h("option", { value: String(oi) }, q.options[oi])));
        sel.value = String(answer[bi] != null ? answer[bi] : -1);
        sel.addEventListener("change", () => { answer[bi] = +sel.value; changed(); });
        sels[bi] = sel;
        p.appendChild(h("span", { class: "blank-wrap" }, sel, h("span", { class: "fix" })));
      });
      root.appendChild(p);
      root.appendChild(h("p", { class: "word-bank", "aria-label": "Word bank" }, h("span", { class: "muted" }, "Options: "), order.map(oi => h("span", { class: "chip" }, q.options[oi]))));
      api.pressNumber = n => { if (sels[n - 1]) sels[n - 1].focus(); };
      api.reveal = function () {
        locked = true;
        sels.forEach((sel, i) => {
          sel.disabled = true;
          const ok = answer[i] === q.correct[i];
          const wrap = sel.parentNode;
          wrap.classList.add(ok ? "is-ok" : (answer[i] >= 0 ? "is-bad" : "is-missed"));
          wrap.querySelector(".fix").textContent = ok ? " ✓" : " → " + q.options[q.correct[i]];
        });
      };
      api.focus = () => sels[0] && sels[0].focus();
    }

    else if (q.type === "calc") {
      if (typeof answer !== "string") answer = "";
      root.appendChild(h("p", { class: "q-text" }, q.question));
      root.appendChild(h("p", { class: "q-instr" }, instruction(q)));
      const inp = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", spellcheck: "false", class: "num-input", "aria-label": "Your answer (number only)", placeholder: "e.g. 1.5" });
      inp.value = answer;
      inp.addEventListener("input", () => { answer = inp.value; changed(); });
      const fix = h("span", { class: "fix" });
      root.appendChild(h("div", { class: "calc-row" }, h("label", { class: "muted" }, "Answer:"), inp, fix));
      api.reveal = function () {
        locked = true; inp.disabled = true;
        const r = D.score(q, answer);
        const row = inp.parentNode;
        row.classList.add(r.score > 0 ? "is-ok" : (String(answer).trim() ? "is-bad" : "is-missed"));
        fix.textContent = r.score > 0 ? "✓" : "Correct: " + D.fmt(q.correct);
      };
      api.focus = () => inp.focus();
    }
    return api;
  };

  // Feedback panel shown after an answer (practice) or in the exam review
  D.feedbackPanel = function (q, res, answer) {
    const ratio = res.max ? res.score / res.max : 0;
    const state = ratio >= 0.999 ? "ok" : ratio > 0 ? "part" : "bad";
    const label = { ok: "✓ Correct", part: "◐ Partly correct", bad: "✗ Wrong" }[state];
    const extra = [];
    if (q.type === "calc" && res.parse && res.parse.comma) extra.push(h("p", { class: "warn-line" }, "Note: the exam expects a decimal point (1.5), not a comma (1,5)."));
    if (q.type === "calc" && res.parse && res.parse.invalid) extra.push(h("p", { class: "warn-line" }, "Your input is not a plain number. Write digits only, no units."));
    if ((q.type === "mc" || q.type === "scenario") && res.w > 0 && res.c > 0) extra.push(h("p", { class: "muted small" }, res.w + " wrong choice(s) cancelled " + Math.min(res.w, res.c) + " correct choice(s)."));
    return h("div", { class: "feedback fb-" + state, role: "status", "aria-live": "polite" },
      h("div", { class: "fb-head" }, h("strong", null, label), h("span", { class: "mono" }, D.fmt(res.score) + " / " + res.max + " p")),
      extra,
      h("p", { class: "fb-expl" }, q.explanation),
      q.unsure ? h("p", { class: "warn-line" }, "Unsure: the correct answer is not fully confirmed by the sources. " + (q.note || "")) : (q.note ? h("p", { class: "muted small" }, q.note) : null),
      h("p", { class: "fb-src" }, "Source: ", h("span", { class: "mono" }, q.source), " ", h("a", { href: "#/topic/" + q.lecture }, "Open lecture " + q.lecture + " summary")));
  };
})(window.DCE);
