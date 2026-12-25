import {
  create,
  agents,
  scenarios,
  step,
  dist,
  advance,
  random,
  forecast,
} from "./docs/engine.js";
import fs from "node:fs";
const { model } = JSON.parse(fs.readFileSync("docs/model.json"));
const rows = [],
  errors = [];
for (let i = 0; i < 8; i++) {
  let error = Array(8).fill(0),
    n = 0;
  for (let seed = 180; seed < 220; seed++) {
    let count = i === 4 ? 10 : 5;
    let world = create(seed, i, count);
    let f = forecast(world, model, 8);
    f.forEach((a, t) => {
      world.fleet = advance(world, random(seed * 7919 + t * 104729));
      a.forEach((b, j) => (error[t] += dist(b.p, world.fleet[j].p)));
    });
    n += world.fleet.length;
    for (let [type, safe, h, aware] of [
      [0, false, 5, true],
      [1, false, 5, true],
      [2, false, 5, true],
      [2, true, 5, true],
      [2, false, 2, true],
      [2, false, 8, true],
      [2, false, 5, false],
    ]) {
      let s = create(seed, i, count);
      while (s.status === "Running") step(s, type, model, { safe, h, aware });
      let sum = (k) => s.audit.reduce((z, a) => z + Number(a[k]), 0);
      rows.push({
        seed,
        scenario: scenarios[i],
        agent: agents[type],
        safe,
        h,
        aware,
        status: s.status,
        ticks: s.t,
        risks: sum("risk"),
        holds: s.audit.filter((a) => a.decision === "Hold").length,
        ms: sum("ms") / s.t,
        efficiency:
          s.status === "Delivered"
            ? (dist(0, s.pick) + dist(s.pick, s.goal)) / s.t
            : null,
      });
    }
  }
  errors.push(error.map((e) => (n ? e / n : null)));
  console.log(scenarios[i]);
}
fs.writeFileSync("docs/results.json", JSON.stringify({ rows, errors }));
