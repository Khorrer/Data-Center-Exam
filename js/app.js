/* Bootstrapping, theme + black/white switch, header chrome. */
(function (D) {
  "use strict";
  const root = document.documentElement;

  function systemDark() { return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches; }
  D.applyTheme = function () {
    const theme = D.prefs.theme || (systemDark() ? "dark" : "light");
    root.setAttribute("data-theme", theme);
    root.setAttribute("data-marks", D.prefs.marks || "color");
    const tb = document.getElementById("themeBtn"), mb = document.getElementById("marksBtn");
    if (tb) { tb.setAttribute("aria-pressed", theme === "dark" ? "true" : "false"); tb.querySelector(".lbl").textContent = theme === "dark" ? "Dark" : "Light"; }
    if (mb) { const mono = (D.prefs.marks || "color") === "mono"; mb.setAttribute("aria-pressed", mono ? "true" : "false"); mb.querySelector(".lbl").textContent = mono ? "B/W" : "Color"; }
  };
  D.applyTheme();

  D.updateChrome = function () {
    const c = document.getElementById("cdChip"); if (c && D.data) c.textContent = D.countdownText(true);
    const p = document.getElementById("profileChip"); if (p) p.textContent = D.activeProfile().name;
    const b = document.getElementById("boxCount"); if (b && D.data) { const n = D.dueItems().length; b.textContent = n ? String(n) : ""; b.hidden = !n; }
  };

  document.addEventListener("DOMContentLoaded", async () => {
    document.getElementById("themeBtn").addEventListener("click", () => {
      const cur = root.getAttribute("data-theme"); D.prefs.theme = cur === "dark" ? "light" : "dark"; D.savePrefs(); D.applyTheme();
    });
    document.getElementById("marksBtn").addEventListener("click", () => {
      D.prefs.marks = (D.prefs.marks || "color") === "mono" ? "color" : "mono"; D.savePrefs(); D.applyTheme();
    });
    D.applyTheme();
    const main = document.getElementById("main");
    try {
      await D.loadData();
      D.index();
    } catch (e) {
      main.innerHTML = "";
      main.append(D.h("div", { class: "card" }, D.h("h1", null, "Data could not be loaded"), D.h("p", null, e.message)));
      return;
    }
    window.addEventListener("hashchange", D.render);
    D.render();
    setInterval(D.updateChrome, 30e3);
  });
})(window.DCE);
