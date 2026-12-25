// Predefined independent layout groups. The generator repeats every 256 seeds.
import {
  create,
  step,
  context,
  advance,
  random,
  agents,
} from "./docs/engine.js";
import fs from "node:fs";
const { model } = JSON.parse(fs.readFileSync("docs/model.json"));
const seeds = Array.from({ length: 256 }, (_, i) => i)
  .filter(
    (i) =>
      (i >= 81 && i <= 100) ||
      (i >= 113 && i <= 150) ||
      (i >= 163 && i <= 179) ||
      i >= 220,
  )
  .slice(0, 100);
const levels = [0, 0.1, 0.2, 0.35, 0.5, 0.75, 1];
const rows = [],
  calibration = [],
  profiles = [];
// Keep beam, horizon and costs fixed. Persistence assumes stationary traffic.
const stationary = Object.fromEntries(
  Object.keys(model).map((k) => [k, [0, 0, 1, 0, 0, 0]]),
);
for (const scenario of [1, 6, 7]) {
  const bins = new Map();
  for (const seed of seeds) {
    let s = create(seed, scenario);
    for (let t = 0; t < 30; t++) {
      const next = advance(s, random(seed * 7919 + t * 104729));
      s.fleet.forEach((a, j) => {
        const probs = model[context(a, s.walls)],
          confidence = Math.max(...probs);
        const observed = 2 * (next[j].p - a.p + 1) + Number(next[j].v === 1);
        const key = Math.floor(confidence * 10);
        const bin = bins.get(key) ?? {
          n: 0,
          confidence: 0,
          correct: 0,
          brier: 0,
        };
        bin.n++;
        bin.confidence += confidence;
        bin.correct += Number(probs.indexOf(confidence) === observed);
        bin.brier += probs.reduce(
          (sum, p, k) => sum + (p - Number(k === observed)) ** 2,
          0,
        );
        bins.set(key, bin);
      });
      s.fleet = next;
    }
  }
  let binsOut = [...bins].map(([index, b]) => ({
    index,
    n: b.n,
    confidence: b.confidence / b.n,
    accuracy: b.correct / b.n,
    brier: b.brier / b.n,
  }));
  calibration.push({
    scenario,
    bins: binsOut,
    ece:
      binsOut.reduce(
        (z, b) => z + b.n * Math.abs(b.confidence - b.accuracy),
        0,
      ) / 15000,
    brier: binsOut.reduce((z, b) => z + b.n * b.brier, 0) / 15000,
  });
}
for (const [type, name] of [...agents, "Persistence"].entries()) {
  const cpu = process.cpuUsage(),
    start = performance.now();
  for (const noise of levels)
    for (const seed of seeds) {
      let s = create(seed);
      while (s.status === "Running")
        step(s, Math.min(type, 2), type === 3 ? stationary : model, { noise });
      rows.push({
        seed,
        noise,
        name,
        status: s.status,
        ticks: s.t,
        ms: s.audit.reduce((z, a) => z + a.ms, 0) / s.t,
      });
    }
  const { user, system } = process.cpuUsage(cpu);
  profiles.push({
    name,
    cpuSeconds: (user + system) / 1e6,
    seconds: (performance.now() - start) / 1000,
    processPeakKiB: process.resourceUsage().maxRSS,
  });
}
const results = [];
for (const noise of levels) {
  const outcomes = [...agents, "Persistence"].map((name) =>
    rows
      .filter((r) => r.name === name && r.noise === noise)
      .map((r) => Number(r.status === "Delivered")),
  );
  function paired(i) {
    const d = outcomes[2].map((v, j) => v - outcomes[i][j]),
      rng = random(42);
    const samples = Array.from({ length: 10000 }, () =>
      d.reduce((z) => z + d[Math.floor(rng() * 100)], 0),
    ).sort((a, b) => a - b);
    return [samples[250], samples[9749]];
  }
  results.push({
    noise,
    success: outcomes.map((v) => v.reduce((a, b) => a + b)),
    vsAstar: paired(1),
    vsPersistence: paired(3),
  });
}
console.log(results, calibration, profiles);
fs.writeFileSync(
  "docs/study.json",
  JSON.stringify({ results, calibration, profiles, rows }),
);
