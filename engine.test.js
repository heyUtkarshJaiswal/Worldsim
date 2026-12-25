import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  create,
  step,
  legal,
  forecast,
  context,
  scenarios,
  agents,
} from "./docs/engine.js";
const { model, parity } = JSON.parse(fs.readFileSync("docs/model.json"));
test("disjoint maps and clear endpoints", () => {
  const maps = new Set();
  for (let seed = 1; seed <= 219; seed++) {
    for (let i of [1, 3]) {
      let s = create(seed, i),
        key = JSON.stringify([...s.walls]);
      assert(!maps.has(key));
      maps.add(key);
      for (let q of [s.p, s.pick, s.goal]) assert(!s.walls.has(q));
    }
  }
});
test("boundaries, obstacles and no diagonal moves", () => {
  for (let [p, q] of [
    [16, 17],
    [0, -1],
    [186, 187],
    [0, 18],
    [0, 1],
  ])
    assert(!legal(p, q, new Set([1])));
});
test("Python and JS forecasts match across every trained context", () => {
  let seen = new Set();
  for (let p = 0; p < 17; p++)
    for (let v of [-1, 1]) {
      let a = { p, v },
        walls = new Set(),
        k = context(a, walls);
      let b = forecast({ fleet: [a], walls }, model, 1)[0][0];
      assert.equal(2 * (b.p - p + 1) + (b.v === 1), parity[k]);
      assert(Math.abs(model[k].reduce((a, b) => a + b) - 1) < 1e-10);
      seen.add(k);
    }
  assert.equal(seen.size, Object.keys(model).length);
});
test("all controllers complete static maps", () => {
  for (let i = 0; i < 3; i++)
    for (let seed = 180; seed < 220; seed++) {
      let s = create(seed, 0);
      while (s.status === "Running") {
        let p = s.p;
        step(s, i, model);
        assert(legal(p, s.p, s.walls));
      }
      assert.equal(s.status, "Delivered");
    }
});
test("replicate stored trials for each scenario and controller", () => {
  let { rows } = JSON.parse(fs.readFileSync("docs/results.json"));
  assert.equal(rows.length, 2240);
  for (let row of rows.filter((r) => r.seed === 184)) {
    let i = scenarios.indexOf(row.scenario),
      s = create(184, i, i === 4 ? 10 : 5);
    while (s.status === "Running")
      step(s, agents.indexOf(row.agent), model, row);
    assert.equal(s.status, row.status);
    assert.equal(s.t, row.ticks);
  }
});

test("review blocks time, rejection reroutes, approval is logged", () => {
  const cfg = { safe: true, interactive: true };
  for (let response of ["Approve", "Reject"]) {
    const s = create(184, 0);
    s.zones.add(1);
    assert.equal(step(s, 0, model, cfg).q, 1);
    assert.equal(s.t, 0);
    step(s, 0, model, { ...cfg, response });
    assert.equal(s.audit[0].decision, response);
    assert.equal(s.p, response === "Approve" ? 1 : 0);
    if (response === "Reject") {
      step(s, 0, model, cfg);
      assert.equal(s.p, 17);
    }
  }
});
test("worker buffer cannot be overridden by supervisor", () => {
  const s = create(184, 0);
  s.workers.add(2);
  step(s, 0, model, { safe: true, interactive: true, response: "Approve" });
  assert.equal(s.p, 0);
  assert.equal(s.audit[0].decision, "Hold");
});
test("pace limits robot without retiming traffic", () => {
  const a = create(184),
    b = create(184);
  for (let i = 0; i < 2; i++) {
    step(a, 2, model, { period: 2 });
    step(b, 2, model);
  }
  assert.equal(a.trail[1], a.trail[2]);
  assert.deepEqual(a.fleet, b.fleet);
});
test("noise trials paired on unseen layouts, no forecast advantage at total dropout", () => {
  const { rows, results, calibration } = JSON.parse(
    fs.readFileSync("docs/study.json"),
  );
  const maps = new Set(
    Array.from({ length: 256 }, (_, i) => JSON.stringify([...create(i).walls])),
  );
  assert.equal(maps.size, 256);
  assert.equal(rows.length, 2800);
  for (let { noise, success } of results) {
    const baseline = rows
      .filter((r) => r.noise === noise && r.name === "Reactive")
      .map((r) => r.seed);
    assert.equal(new Set(baseline).size, 100);
    for (let seed of baseline)
      assert(
        seed > 80 &&
          !(seed >= 101 && seed <= 112) &&
          !(seed >= 151 && seed <= 162) &&
          !(seed >= 180 && seed <= 219),
      );
    for (let [i, name] of [...agents, "Persistence"].entries()) {
      let trials = rows.filter((r) => r.name === name && r.noise === noise);
      assert.deepEqual(
        trials.map((r) => r.seed),
        baseline,
      );
      assert.equal(
        success[i],
        trials.filter((r) => r.status === "Delivered").length,
      );
    }
  }
  for (let c of calibration)
    assert.equal(
      c.bins.reduce((z, b) => z + b.n, 0),
      15000,
    );
  assert.equal(results.at(-1).success[2], results.at(-1).success[3]);
});
test("charging route restores energy and resumes delivery", () => {
  const s = create(184, 0);
  s.charging = true;
  for (let i = 0; i < 10; i++) step(s, 1, model);
  assert.equal(s.p, 170);
  assert.equal(s.energy, 100);
  assert.equal(s.charging, false);
  while (s.status === "Running") step(s, 1, model);
  assert.equal(s.status, "Delivered");
});
