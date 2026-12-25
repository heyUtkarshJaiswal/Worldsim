import { W, H, x, y } from "./engine.js";
export function draw(canvas, s, plan) {
  let c = canvas.getContext("2d"),
    cyan = "#58edf7",
    gold = "#ffb455",
    green = "#69f2af";
  const X = (p) => x(p) * 60 + 30,
    Y = (p) => y(p) * 60 + 30;
  function box(p, w, h, color, dx = 0, dy = 0, r = 5) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(X(p) - w / 2 + dx, Y(p) - h / 2 + dy, w, h, r);
    c.fill();
  }
  function path(points, color, width, dash = []) {
    c.beginPath();
    c.setLineDash(dash);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineJoin = "round";
    points.forEach((p) => c.lineTo(X(p), Y(p)));
    c.stroke();
  }
  for (let p = 0; p < W * H; p++) {
    box(p, 59, 59, y(p) === 5 ? "#182c3c" : "#122130", 0, 0, 1);
    if (y(p) === 5) path([p, p + 1], "#415465", 2, [8, 10]);
    if (s.walls.has(p)) {
      box(p, 52, 57, "#080f18", 2, 3);
      box(p, 50, 54, "#354f68");
      box(p, 48, 43, "#607f99", 0, -5);
      for (let dx of [-11, 11]) {
        box(p, 20, 36, "#294058", dx, -5, 2);
        box(p, 15, 28, "#3b566f", dx, -6, 2);
        box(p, 3, 26, "#506c83", dx, -6, 0);
      }
      box(p, 38, 3, "#93a8bb", 0, 20);
    }
  }
  for (let [p, color, label] of [
    [170, "#8593ff", "ϟ"],
    [s.pick, cyan, "◆"],
    [s.goal, green, "▣"],
  ]) {
    if (p === s.pick && s.loaded) continue;
    box(p, 50, 50, color);
    box(p, 46, 46, "#112739");
    c.fillStyle = color;
    c.font = "bold 34px system-ui";
    c.textAlign = "center";
    c.fillText(label, X(p), Y(p) + 11);
  }
  path(s.trail, s.status === "Delivered" ? green : "#f4f9ff", 4);
  if (plan?.beam) {
    for (let b of plan.beam) {
      path(b.path, b.hit != null ? "#ff526844" : "#428bff44", 8);
      if (b.hit != null) box(b.hit, 20, 20, "#ff5368aa");
    }
    plan.future.forEach((fleet, t) =>
      fleet.forEach((a) => {
        box(a.p, 14 + t * 2, 14 + t * 2, "#ffab4933");
        box(a.p, 7, 7, gold);
      }),
    );
    path(plan.beam[0].path, cyan, 6, [11, 6]);
  }
  for (let a of s.fleet) {
    box(a.p, 42, 33, "#080f18", 0, 4);
    box(a.p, 32, 40, gold, -4 * a.v);
    box(a.p, 16, 27, "#704226", -7 * a.v);
    for (let dy of [-10, 10]) box(a.p, 15, 4, "#ffd49d", 18 * a.v, dy);
  }
  for (let [pred, actual] of plan?.errors ?? []) {
    path([pred, actual], "#ff596c", 4);
    box(pred, 12, 12, "#ff596c");
  }
  c.shadowBlur = 18;
  c.shadowColor = cyan;
  box(s.p, 43, 43, s.status === "Collision" ? "#ff4455" : "#edf8ff", 0, 0, 15);
  c.shadowBlur = 0;
  box(s.p, 32, 16, "#122130", 0, -5);
  for (let d of [-7, 7]) box(s.p, 5, 6, cyan, d, -5);
  box(
    s.p,
    s.loaded ? 22 : 12,
    s.loaded ? 10 : 4,
    s.loaded ? gold : "#277596",
    0,
    11,
  );
}
