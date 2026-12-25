export const W = 17,
  H = 11,
  moves = [0, 1, -1, W, -W],
  x = (p) => p % W,
  y = (p) => Math.floor(p / W),
  dist = (p, q) => Math.abs(x(p) - x(q)) + Math.abs(y(p) - y(q));
export const agents = ["Reactive", "A*", "World Model"],
  scenarios = [
    "Static",
    "Dynamic",
    "Disruption",
    "Unfamiliar",
    "High traffic",
    "Sensor noise",
    "Distribution shift",
    "Model failure",
  ];
export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    z ^= z + Math.imul(z ^ (z >>> 7), 61 | z);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}
export function create(seed, scenario = 1, count = 5) {
  let r = random(Math.imul(seed, 2654435761) + 4321),
    walls = new Set();
  for (let i of scenario === 3 ? [2, 5, 9, 13] : [3, 7, 11, 14])
    for (let j of [1, 6]) {
      let start = j + (((Math.imul(seed, 157) + 43) >> (walls.size / 3)) & 1);
      for (let k = 0; k < 3; k++) walls.add(i + (start + k) * W);
    }
  let fleet = Array.from({ length: scenario === 0 ? 0 : count }, (_, i) => {
    let p;
    do {
      p = 1 + Math.floor(r() * 15) + W * ((i * 3 + 2) % 11);
    } while (walls.has(p) || p === 83);
    return { p, v: r() < 0.5 ? 1 : -1 };
  });
  return {
    seed,
    scenario,
    walls,
    fleet,
    p: 0,
    pick: 83,
    goal: 186,
    t: 0,
    loaded: false,
    energy: 100,
    zones: new Set(),
    workers: new Set(),
    trail: [0],
    audit: [],
    status: "Running",
  };
}
export function legal(p, q, w) {
  return q >= 0 && q < W * H && dist(p, q) <= 1 && !w.has(q);
}
export function context({ p, v }, walls) {
  return [v, +legal(p, p + v, walls), +legal(p, p - v, walls)].join(",");
}
function advance(s, r) {
  return s.fleet.map(({ p, v }) => {
    let z = r();
    if (z < (s.scenario === 7 ? 0.95 : s.scenario >= 6 ? 0.52 : 0.07)) v = -v;
    if (!legal(p, p + v, s.walls) || s.workers.has(p + v)) v = -v;
    if (
      r() < (s.scenario >= 6 ? 0.05 : 0.18) ||
      !legal(p, p + v, s.walls) ||
      s.workers.has(p + v)
    )
      return { p, v };
    return { p: p + v, v };
  });
}
export function experience(seed) {
  let s = create(seed),
    r = random(seed + 829),
    rows = [];
  for (let t = 0; t < 60; t++) {
    let next = advance(s, r);
    s.fleet.forEach((a, i) =>
      rows.push([
        seed,
        t,
        i,
        a.p,
        context(a, s.walls),
        next[i].p - a.p,
        next[i].v,
      ]),
    );
    s.fleet = next;
  }
  return rows;
}
function forecast(o, model, h) {
  let fleet = o.fleet;
  return Array.from({ length: h }, () => {
    fleet = fleet.map((a) => {
      let probs = model[context(a, o.walls)] ?? [0, 0, 0.5, 0.5, 0, 0],
        i = probs.indexOf(Math.max(...probs)),
        d = Math.floor(i / 2) - 1;
      return { p: a.p + d, v: i % 2 ? 1 : -1, u: 1 - probs[i], from: a.p };
    });
    return fleet;
  });
}
function options(p, w) {
  return moves.map((m) => p + m).filter((q) => legal(p, q, w));
}
function astar(o, target) {
  let open = [[o.p, 0, o.p]],
    best = new Map([[o.p, 0]]);
  while (open.length) {
    let [p, g, first] = open.pop();
    if (p === target) return first;
    for (let q of options(p, o.walls)) {
      if (o.fleet.some((a) => a.p === q) || best.get(q) <= g + 1) continue;
      best.set(q, g + 1);
      open.push([q, g + 1, g ? first : q]);
    }
    open.sort((a, b) => b[1] + dist(b[0], target) - a[1] - dist(a[0], target));
  }
  return 0 + o.p;
}
export function decide(
  o,
  type,
  model,
  { h = 5, aware = true, period = 1 } = {},
) {
  let target = o.charging ? 170 : o.loaded ? o.goal : o.pick;
  let visits = (q) => o.trail.slice(-18).filter((p) => p === q).length;
  if (type === 0) {
    let score = (q) =>
      dist(q, target) +
      2.4 * visits(q) +
      100 * o.fleet.some((a) => a.p === q) +
      0.6 * o.fleet.some((a) => dist(q, a.p) === 1);
    return { q: options(o.p, o.walls).sort((a, b) => score(a) - score(b))[0] };
  }
  if (type === 1) return { q: astar(o, target) };
  let future = forecast(o, model, h),
    beam = [{ path: [o.p], cost: 0 }];
  for (let [depth, fleet] of future.entries()) {
    let next = [];
    for (let b of beam) {
      let p = b.path.at(-1);
      for (let q of p === target || (o.t + depth) % period !== 0
        ? [p]
        : options(p, o.walls)) {
        let hit = fleet.some((a) => a.p === q || (a.p === p && a.from === q));
        let risk = fleet.reduce((s, a) => s + (dist(q, a.p) <= 1 ? a.u : 0), 0);
        let cost =
          b.cost +
          dist(q, target) +
          30 * hit +
          (aware ? risk * 3 : 0) +
          (q === target ? 0 : 2 * visits(q) + 2 * b.path.includes(q));
        next.push({
          path: [...b.path, q],
          cost,
          hit: b.hit ?? (hit ? q : null),
        });
      }
    }
    beam = next.sort((a, b) => a.cost - b.cost).slice(0, 18);
  }
  return { q: beam[0].path[1], beam, future };
}
export function step(s, type, model, cfg = {}) {
  if (s.status !== "Running") return;
  if (s.scenario === 2 && s.t === 7) {
    s.goal = 170;
    for (let p of [84, 94, 95, 96])
      if (p !== s.p && !s.fleet.some((a) => a.p === p)) s.walls.add(p);
  }
  let r = random(s.seed * 7919 + s.t * 104729),
    noise = random(s.seed * 7919 + 733 * s.t + 999);
  let o = {
    ...s,
    walls: new Set([...s.walls, ...s.workers, ...(s.denied ?? [])]),
    fleet: s.fleet.filter(
      () => noise() >= (cfg.noise ?? (s.scenario === 5 ? 0.35 : 0)),
    ),
  };
  let start = performance.now(),
    plan = decide(o, type, model, cfg),
    ms = performance.now() - start;
  let risk = o.fleet.some((a) => dist(a.p, plan.q) <= 1),
    moving = plan.q !== s.p,
    slow = s.t % (cfg.period ?? 1) !== 0,
    worker = [...s.workers].some((p) => dist(p, plan.q) <= 1),
    zone = s.zones.has(plan.q),
    uncertain = plan.future?.[0].some(
      (a) => a.u > 0.2 && dist(a.p, plan.q) <= 2,
    ),
    emergency = cfg.safe && moving && (worker || risk),
    review =
      cfg.interactive &&
      cfg.safe &&
      moving &&
      !slow &&
      !emergency &&
      (zone || uncertain),
    rule = slow
      ? "Speed limit"
      : worker
        ? "Worker buffer"
        : risk
          ? "Traffic within one cell"
          : zone
            ? "Restricted access"
            : uncertain
              ? "Uncertain traffic"
              : "Clear",
    stop = slow || emergency || (review && cfg.response !== "Approve");
  if (review && !cfg.response && !cfg.preview) return { rule, q: plan.q };
  s.denied =
    (review && cfg.response === "Reject") || (emergency && worker)
      ? [plan.q]
      : [];
  const decision = slow
    ? "Pace"
    : emergency
      ? "Hold"
      : review
        ? (cfg.response ?? "Pending")
        : "Allow";
  let q = stop ? s.p : plan.q,
    next = advance(s, r);
  let collision = next.some(
    (a, i) => a.p === q || (a.p === s.p && s.fleet[i].p === q),
  );
  s.energy = q === 170 ? 100 : s.energy - Number(q !== s.p);
  if (q === 170) s.charging = false;
  s.t++;
  s.loaded ||= q === s.pick;
  s.status = collision
    ? "Collision"
    : s.loaded && q === s.goal
      ? "Delivered"
      : s.t >= 90
        ? "Timeout"
        : "Running";
  let err = plan.future?.[0].map((a, i) =>
    dist(a.p, next[s.fleet.indexOf(o.fleet[i])].p),
  );
  s.audit.push({
    tick: s.t,
    visible: o.fleet.map((a) => s.fleet.indexOf(a)),
    predictedTraffic: plan.future?.[0].map((a) => a.p),
    actualTraffic: next.map((a) => a.p),
    predictedHit: plan.beam?.[0].hit,
    from: s.p,
    proposed: plan.q,
    risk,
    rule,
    decision,
    zone,
    worker,
    safety: !!cfg.safe,
    violation: s.zones.has(q) && decision !== "Approve" && q !== s.p,
    actual: q,
    outcome: s.status,
    error: err?.length ? err.reduce((a, b) => a + b) / err.length : null,
    ms,
  });
  Object.assign(s, { plan, p: q, fleet: next });
  s.trail.push(q);
}
export { forecast, advance };

export function connected(s) {
  let blocked = new Set([...s.walls, ...s.workers]);
  let reachable = new Set([s.p]);
  for (let p of reachable) for (let q of options(p, blocked)) reachable.add(q);
  return [s.pick, s.goal, 170].every((q) => reachable.has(q));
}
