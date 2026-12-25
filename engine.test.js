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
