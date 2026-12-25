import { W, H, x, y } from "./engine.js";
export function draw(canvas, s, plan, prev = null, f = 1) {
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
  c.clearRect(0, 0, 1020, 660);
  let floor = c.createLinearGradient(0, 0, 1020, 660);
  floor.addColorStop(0, "#1a3446");
  floor.addColorStop(0.55, "#112332");
  floor.addColorStop(1, "#1b3244");
  for (let p = 0; p < W * H; p++) {
    box(p, 59, 59, y(p) === 5 ? "#213d50" : floor, 0, 0, 1);
    if (y(p) === 5) {
      for (let d of [-26, 26]) box(p, 60, 2, "#83acc077", 0, d);
      if (x(p) % 3 === 1) {
        c.fillStyle = "#91bacc80";
        c.font = "26px sans-serif";
        c.textAlign = "center";
        c.fillText("»", X(p), Y(p) + 8);
      }
    }
    if (s.zones.has(p)) {
      box(p, 56, 56, "#612f44");
      c.save();
      c.translate(X(p), Y(p));
      c.beginPath();
      c.rect(-27, -27, 54, 54);
      c.clip();
      c.rotate(-Math.PI / 4);
      c.fillStyle = "#fe7385aa";
      for (let j = -36; j <= 36; j += 12) c.fillRect(j, -40, 5, 80);
      c.restore();
    }
    if (s.workers.has(p)) {
      box(p, 44, 44, "#ff746438", 0, 0, 22);
      box(p, 34, 19, "#f77351", 0, 6, 8);
      for (let dx of [-9, 9]) box(p, 5, 17, "#ffefae", dx, 6);
      box(p, 23, 23, "#ffe29c", 0, -5, 12);
      box(p, 25, 5, "#fff6de", 0, 0);
    }
    if (s.walls.has(p)) {
      c.shadowColor = "#020914";
      c.shadowBlur = 12;
      c.shadowOffsetY = 7;
      box(p, 52, 55, "#060e17", 2, 2);
      c.shadowBlur = c.shadowOffsetY = 0;
      box(p, 50, 54, "#354f68");
      box(p, 48, 43, "#607f99", 0, -5);
      for (let dx of [-11, 11]) {
        box(p, 20, 36, "#294058", dx, -5, 2);
        let warm = (p + dx) % 3 === 0;
        box(p, 17, 29, warm ? "#bc8960" : "#57748c", dx, -6, 2);
        box(p, 17, 3, warm ? "#f2bb8f" : "#9eb9ce", dx, -19, 1);
        box(p, 7, 4, "#d2e3df", dx + 3, 3, 0);
        box(p, 3, 26, "#24303a77", dx, -6, 0);
      }
      box(p, 48, 3, "#e88744", 0, 18);
      for (let dx of [-22, 22]) box(p, 3, 49, "#aac1cf", dx, -2, 1);
    }
  }
  for (let [p, color, label] of [
    [170, "#8593ff", "ϟ"],
    [s.pick, cyan, "◆"],
    [s.goal, green, "▣"],
  ]) {
    if (p === s.pick && s.loaded) continue;
    c.shadowColor = color;
    c.shadowBlur = 20;
    box(p, 50, 50, color);
    c.shadowBlur = 0;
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
  function shift(p, q) {
    if (q != null)
      c.translate((X(q) - X(p)) * (1 - f), (Y(q) - Y(p)) * (1 - f));
  }
  for (let [i, a] of s.fleet.entries()) {
    c.save();
    shift(a.p, prev?.fleet[i]?.p);
    box(a.p, 42, 33, "#080f18", 0, 4);
    for (let d of [-19, 19]) box(a.p, 26, 7, "#080e16", 0, d);
    box(a.p, 32, 40, gold, -4 * a.v);
    box(a.p, 16, 27, "#704226", -7 * a.v);
    for (let dy of [-10, 10]) box(a.p, 15, 4, "#ffd49d", 18 * a.v, dy);
    box(a.p, 10, 17, "#362d29", -6 * a.v);
    box(a.p, 4, 26, "#ffe5a7", 8 * a.v);
    c.restore();
  }
  for (let [pred, actual] of plan?.errors ?? []) {
    path([pred, actual], "#ff596c", 4);
    box(pred, 12, 12, "#ff596c");
  }
  c.save();
  shift(s.p, prev?.p);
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
  c.restore();
}
