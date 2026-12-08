/* Calculation trainer: endless generated PUE / UPS / RAID tasks with head-friendly numbers.
   Formulas follow the slides: PUE = total / IT, DCiE = 1/PUE (L5); kW = kVA x 0.9, N / N+1 / 2N (L2);
   RAID capacities from the lecture 8 summary table (RAID 60 = (n-2) per set, as in the RAID quiz). */
(function (D) {
  "use strict";
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const r2 = x => Math.round(x * 100) / 100;
  const S5 = "PowerPoint-5.pdf (PUE, DCiE)", S2 = "PowerPoint-2.pdf (kW vs. kVA, redundancy)", S8 = "PowerPoint-8.pdf (Summary of the RAID levels)";

  const PUES = [1.1, 1.2, 1.25, 1.3, 1.4, 1.5, 1.6, 1.8, 2, 2.5];
  const ITS = [100, 200, 400, 500, 800, 1000, 1200, 2000];

  function itFor(pue) { // IT load that gives an integer total
    for (let k = 0; k < 40; k++) { const it = pick(ITS); if (Number.isInteger(r2(it * pue))) return it; }
    return 1000;
  }

  const GEN = {
    pue: [
      () => { const p = pick(PUES), it = itFor(p), tot = r2(it * p);
        return { q: `Total facility power is ${tot} kW and the IT equipment uses ${it} kW. What is the PUE?`, a: p,
          steps: [`PUE = total facility energy / IT equipment energy`, `PUE = ${tot} / ${it} = ${p}`] }; },
      () => { const p = pick(PUES), it = itFor(p), tot = r2(it * p);
        return { q: `The IT load is ${it} kW and the PUE is ${p}. What is the total facility power in kW?`, a: tot,
          steps: [`Total = PUE x IT`, `Total = ${p} x ${it} = ${tot} kW`] }; },
      () => { const p = pick(PUES), it = itFor(p), tot = r2(it * p);
        return { q: `A data center draws ${tot} kW in total at a PUE of ${p}. How many kW reach the IT equipment?`, a: it,
          steps: [`IT = Total / PUE`, `IT = ${tot} / ${p} = ${it} kW`] }; },
      () => { const [p, d] = pick([[1.25, 80], [2, 50], [2.5, 40], [4, 25], [1.6, 62.5], [1, 100], [1.6, 62.5], [1.25, 80], [5, 20]]);
        return { q: `The PUE is ${p}. What is the DCiE in percent?`, a: d,
          steps: [`DCiE = 1 / PUE`, `1 / ${p} = ${r2(1 / p)} = ${d} %`] }; },
      () => { const [p, d] = pick([[1.25, 80], [2, 50], [2.5, 40], [4, 25], [1.6, 62.5], [5, 20]]);
        return { q: `The DCiE is ${d} %. What is the PUE?`, a: p,
          steps: [`PUE = 1 / DCiE`, `1 / ${d / 100} = ${p}`] }; },
      () => { const p = pick([1.2, 1.25, 1.4, 1.5, 1.6, 2]), it = pick([200, 400, 500, 1000]);
        const over = r2(it * (p - 1)); const cool = r2(over * 0.6), ups = r2(over * 0.3), light = r2(over - cool - ups);
        return { q: `IT equipment uses ${it} kW, cooling ${cool} kW, UPS and distribution losses ${ups} kW and lighting ${light} kW. What is the PUE?`, a: p,
          steps: [`Total = ${it} + ${cool} + ${ups} + ${light} = ${r2(it + over)} kW`, `PUE = ${r2(it + over)} / ${it} = ${p}`] }; },
      () => { const p = pick(PUES), it = itFor(p), over = r2(it * (p - 1));
        return { q: `The IT load is ${it} kW and the PUE is ${p}. How many kW are overhead (non-IT: cooling, UPS losses, lighting)?`, a: over,
          steps: [`Overhead = Total - IT = IT x (PUE - 1)`, `${it} x (${p} - 1) = ${over} kW`] }; },
      () => { const it = pick([500, 1000, 2000]); const [a, b] = pick([[2, 1.5], [1.8, 1.2], [1.6, 1.2], [2, 1.2], [1.5, 1.1], [2.5, 1.5]]);
        const s = r2(it * (a - b));
        return { q: `The IT load stays at ${it} kW. The PUE improves from ${a} to ${b}. How many kW of total facility power are saved?`, a: s,
          steps: [`Before: ${a} x ${it} = ${r2(a * it)} kW`, `After: ${b} x ${it} = ${r2(b * it)} kW`, `Saving = ${s} kW`] }; },
      () => { const [p, sh] = pick([[2, 50], [1.25, 20], [4, 75], [2.5, 60], [1.6, 37.5], [5, 80]]);
        return { q: `The PUE is ${p}. What percentage of the total energy is used by support equipment (overhead)?`, a: sh,
          steps: [`IT share = 1 / PUE = ${r2(100 / p)} %`, `Overhead share = 100 % - ${r2(100 / p)} % = ${sh} %`] }; },
      () => { const it = pick([10, 20, 50, 100]), p = pick([1.5, 2, 1.25]); const t = r2(it * p * 24);
        return { q: `IT equipment draws ${it} kW continuously, PUE is ${p}. How many kWh does the whole facility use per day (24 h)?`, a: t,
          steps: [`Total power = ${it} x ${p} = ${r2(it * p)} kW`, `Energy per day = ${r2(it * p)} kW x 24 h = ${t} kWh`] }; },
      () => { const [a, b] = pick([[1.2, 1.5], [1.25, 2], [1.1, 1.6], [1.5, 2]]), it = pick([100, 200, 1000]);
        const d = r2(it * (b - a));
        return { q: `Site A (PUE ${a}) and site B (PUE ${b}) both run ${it} kW of IT. How many kW more total power does site B draw?`, a: d,
          steps: [`A: ${a} x ${it} = ${r2(a * it)} kW`, `B: ${b} x ${it} = ${r2(b * it)} kW`, `Difference = ${d} kW`] }; },
    ],
    ups: [
      () => { const kva = pick([10, 20, 30, 50, 100, 200, 500]); const kw = r2(kva * 0.9);
        return { q: `A UPS is rated ${kva} kVA with the common power factor 0.9. How many kW of equipment can it power?`, a: kw,
          steps: [`kW = kVA x power factor`, `${kva} x 0.9 = ${kw} kW`] }; },
      () => { const kva = pick([10, 20, 30, 50, 100, 200]); const kw = r2(kva * 0.9);
        return { q: `The load is ${kw} kW. With a power factor of 0.9, what is the minimum UPS rating in kVA?`, a: kva,
          steps: [`kVA = kW / power factor`, `${kw} / 0.9 = ${kva} kVA`] }; },
      () => { const m = pick([10, 20, 25, 40, 50, 100]); const n = pick([2, 3, 4, 5, 6]); const load = m * n;
        const [name, f] = pick([["N", x => x], ["N+1", x => x + 1], ["2N", x => 2 * x], ["2N+1", x => 2 * x + 1]]);
        return { q: `The critical load is ${load} kW and each UPS power module delivers ${m} kW. How many modules are installed in a ${name} configuration?`, a: f(n),
          steps: [`N = load / module = ${load} / ${m} = ${n}`, `${name} = ${f(n)} modules`] }; },
      () => { const m = pick([20, 25, 50]); const n = pick([2, 3, 4]); const load = m * n;
        return { q: `A modular UPS in N+1 configuration carries ${load} kW with ${m} kW modules. What is the total installed module capacity in kW?`, a: (n + 1) * m,
          steps: [`N = ${load} / ${m} = ${n}`, `N+1 = ${n + 1} modules`, `${n + 1} x ${m} = ${(n + 1) * m} kW`] }; },
      () => { const rating = pick([100, 200, 400, 500]); const load = pick([20, 25, 30, 35, 40, 50, 60, 75, 80]) * rating / 100;
        const p = r2(load / rating * 100);
        return { q: `A ${rating} kW UPS carries ${load} kW. At what percentage of its rating is it loaded?`, a: p,
          steps: [`${load} / ${rating} x 100 = ${p} %`, p < 40 ? `Below 40 % load the UPS efficiency decreases (lecture 2).` : `At or above 40 % - efficiency is fine (lecture 2: efficiency drops below 40 %).`] }; },
      () => { const y = pick([4, 8, 10, 12, 16]); const dT = pick([10, 20]); const life = r2(y / Math.pow(2, dT / 10));
        return { q: `A lead acid battery is rated for ${y} years at its optimal temperature. Its room is ${dT} C warmer than that. Using the rule from the lecture, how many years will it last?`, a: life,
          steps: [`Life halves with every +10 C`, `${dT} C = ${dT / 10} halving(s): ${y} / ${Math.pow(2, dT / 10)} = ${life} years`] }; },
      () => { const [t, h] = pick([["Tier I", 28.8], ["Tier II", 22], ["Tier III", 1.6], ["Tier IV", 0.8]]);
        return { q: `${t} allows about ${h} hours of downtime per year. How many minutes is that?`, a: r2(h * 60),
          steps: [`${h} h x 60 = ${r2(h * 60)} min`] }; },
      () => { const kw = pick([9, 18, 27, 45, 90]); const m = pick([10, 20, 50]);
        const kva = r2(kw / 0.9); const n = Math.ceil(kva / m);
        return { q: `The load is ${kw} kW (power factor 0.9). UPS modules are rated ${m} kVA. How many modules are needed for N+1?`, a: n + 1,
          steps: [`kVA needed = ${kw} / 0.9 = ${kva} kVA`, `N = ceil(${kva} / ${m}) = ${n}`, `N+1 = ${n + 1}`] }; },
    ],
    raid: [
      () => { const lvl = pick(["0", "1", "5", "6", "10", "50", "60"]); return raidCap(lvl); },
      () => { const lvl = pick(["5", "6", "10", "50", "60"]); return raidCap(lvl); },
      () => { const [lvl, ft, why] = pick([["0", 0, "striping only, no redundancy"], ["1", 1, "a 2-disk mirror survives one failure"], ["5", 1, "single distributed parity"], ["6", 2, "dual distributed parity"], ["10", 1, "guaranteed 1 (more if failures hit different mirror pairs)"], ["50", 1, "guaranteed 1 (one per RAID 5 set if spread)"], ["60", 2, "guaranteed 2 (two per RAID 6 set if spread)"]]);
        return { q: `How many disk failures can a RAID ${lvl} array ALWAYS survive (guaranteed, worst case)?`, a: ft, steps: [`RAID ${lvl}: ${why}.`] }; },
      () => { const n = pick([4, 6, 8, 10, 12, 20]);
        return { q: `A RAID 10 has ${n} disks. In the best case, how many disks can fail without data loss?`, a: n / 2,
          steps: [`RAID 10 = stripe of ${n / 2} mirrors`, `Best case: one disk per mirror pair fails = ${n / 2}`, `(Worst case: 2 failures in the same pair kill the array)`] }; },
      () => { const [lvl, md] = pick([["0", 2], ["1", 2], ["5", 3], ["6", 4], ["10", 4], ["50", 6], ["100", 8]]);
        return { q: `What is the minimum number of disks for RAID ${lvl} (lecture summary table)?`, a: md, steps: [`Summary table: RAID ${lvl} needs at least ${md} disks.`] }; },
      () => { const lvl = pick(["5", "6"]); const n = pick(lvl === "5" ? [4, 5, 10, 20] : [4, 5, 10, 20]);
        const e = r2((n - (lvl === "5" ? 1 : 2)) / n * 100);
        return { q: `What is the storage efficiency in percent of a RAID ${lvl} with ${n} disks?`, a: e,
          steps: [`Usable disks = ${lvl === "5" ? "n-1" : "n-2"} = ${n - (lvl === "5" ? 1 : 2)}`, `${n - (lvl === "5" ? 1 : 2)} / ${n} = ${e} %`] }; },
      () => { const lvl = pick(["5", "6", "10"]); const s = pick([2, 4, 5, 8, 10]); const usable = s * pick([2, 3, 4, 5, 8]);
        const n = lvl === "5" ? usable / s + 1 : lvl === "6" ? usable / s + 2 : usable / s * 2;
        return { q: `You need ${usable} TB usable capacity with ${s} TB disks in RAID ${lvl}. How many disks do you need?`, a: n,
          steps: [lvl === "10" ? `RAID 10 capacity = n/2 x size, so n = 2 x ${usable} / ${s} = ${n}` : `RAID ${lvl} capacity = (n-${lvl === "5" ? 1 : 2}) x size, so n = ${usable} / ${s} + ${lvl === "5" ? 1 : 2} = ${n}`] }; },
    ],
  };

  function raidCap(lvl) {
    const s = pick([1, 2, 3, 4, 5, 8, 10, 12, 16, 20]);
    if (lvl === "0") { const n = pick([2, 3, 4, 5, 6, 8]); return { q: `What is the usable capacity (TB) of a RAID 0 with ${n} disks of ${s} TB?`, a: n * s, steps: [`RAID 0 = n x size`, `${n} x ${s} = ${n * s} TB`] }; }
    if (lvl === "1") { return { q: `What is the usable capacity (TB) of a RAID 1 with 2 disks of ${s} TB?`, a: s, steps: [`RAID 1 = n/2 x size (a mirror)`, `2 / 2 x ${s} = ${s} TB`] }; }
    if (lvl === "5") { const n = pick([3, 4, 5, 6, 8, 10, 12]); return { q: `What is the usable capacity (TB) of a RAID 5 with ${n} disks of ${s} TB?`, a: (n - 1) * s, steps: [`RAID 5 = (n-1) x size`, `(${n} - 1) x ${s} = ${(n - 1) * s} TB`] }; }
    if (lvl === "6") { const n = pick([4, 5, 6, 8, 10, 12]); return { q: `What is the usable capacity (TB) of a RAID 6 with ${n} disks of ${s} TB?`, a: (n - 2) * s, steps: [`RAID 6 = (n-2) x size`, `(${n} - 2) x ${s} = ${(n - 2) * s} TB`] }; }
    if (lvl === "10") { const n = pick([4, 6, 8, 10, 12, 20, 100]); return { q: `What is the usable capacity (TB) of a RAID 10 with ${n} disks of ${s} TB?`, a: n / 2 * s, steps: [`RAID 10 = n/2 x size`, `${n} / 2 x ${s} = ${n / 2 * s} TB`] }; }
    if (lvl === "50") { const k = pick([2, 3, 4]), m = pick([3, 4, 5, 6]); return { q: `A RAID 50 consists of ${k} RAID 5 sets, each with ${m} disks of ${s} TB (${k * m} disks in total). What is the usable capacity in TB?`, a: k * (m - 1) * s, steps: [`RAID 50 = (disks per set - 1) x size x number of sets`, `(${m} - 1) x ${s} x ${k} = ${k * (m - 1) * s} TB`] }; }
    const k = pick([2, 3]), m = pick([4, 5, 6, 10, 50]);
    return { q: `A RAID 60 consists of ${k} RAID 6 sets, each with ${m} disks of ${s} TB (${k * m} disks in total). What is the usable capacity in TB?`, a: k * (m - 2) * s, steps: [`RAID 60 = (disks per set - 2) x size x number of sets`, `(${m} - 2) x ${s} x ${k} = ${k * (m - 2) * s} TB`] };
  }

  D.CALC_CATS = { pue: "PUE / DCiE", ups: "UPS & redundancy", raid: "RAID capacity" };
  D.CALC_SRC = { pue: S5, ups: S2, raid: S8 };
  D.genCalc = function (cat) {
    const c = cat === "all" ? pick(Object.keys(GEN)) : cat;
    const t = pick(GEN[c])();
    return { cat: c, question: t.q, answer: r2(t.a), steps: t.steps, source: D.CALC_SRC[c] };
  };
})(window.DCE);
