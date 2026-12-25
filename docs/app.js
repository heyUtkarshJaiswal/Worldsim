import {
  create,
  step,
  agents,
  scenarios,
  W,
  H,
  decide,
  dist,
} from "./engine.js";
import { draw } from "./render.js";
const $ = (id) => document.getElementById(id),
  val = (id) => Number($(id).value);
const { model, curve, test, parity } = await (await fetch("model.json")).json();
for (const [k, v] of Object.entries(model))
  if (v.indexOf(Math.max(...v)) !== parity[k])
    throw Error("Model parity failed");
function menu(id, items) {
  items.forEach((a, i) => $(id).add(new Option(a, i)));
}
menu("scenario", scenarios);
menu("agent", agents);
menu("filter", ["All scenarios", ...scenarios]);
$("scenario").value = 1;
$("agent").value = 2;
let types,
  history = [],
  at = 0,
  timer,
  compare = false;
const config = () => ({
  h: val("h"),
  aware: $("aware").checked,
  safe: $("safe").checked,
  noise: val("noise") / 100,
});
function pause() {
  clearTimeout(timer);
  timer = null;
  $("run").textContent = "Play";
}
function reset() {
  pause();
  types = compare ? [0, 1, 2] : [val("agent")];
  at = 0;
  history = [
    types.map(() => create(val("seed"), val("scenario"), val("count"))),
  ];
  $("maps").innerHTML = types
    .map(
      () =>
        "<figure><canvas width=1020 height=660></canvas><figcaption></figcaption></figure>",
    )
    .join("");
  document.querySelectorAll("canvas").forEach(
    (canvas) =>
      (canvas.onclick = (e) => {
        pause();
        let p =
          Math.floor((e.offsetX / canvas.clientWidth) * W) +
          W * Math.floor((e.offsetY / canvas.clientHeight) * H);
        if (
          history[at].some((s) =>
            [s.p, s.pick, s.goal, ...s.fleet.map((a) => a.p)].includes(p),
          )
        )
          return;
        for (let s of history[at]) {
          if ($("edit").selectedIndex) {
            if (!s.walls.has(p)) s.goal = p;
          } else if (s.walls.has(p)) s.walls.delete(p);
          else s.walls.add(p);
        }
        history.length = at + 1;
        render();
      }),
  );
  render();
}
function render() {
  $("time").max = history.length - 1;
  $("time").value = at;
  $("tick").textContent = "T + " + at;
  $("inspect").textContent = "";
  $("log").textContent = "";
  history[at].forEach((s, i) => {
    let figure = $("maps").children[i],
      name = agents[types[i]];
    let plan = s.status === "Running" ? history[at + 1]?.[i].plan : null;
    if (!plan && s.status === "Running" && types[i] === 2) {
      let copy = structuredClone(s);
      step(copy, 2, model, config());
      plan = copy.plan;
    }
    let displayed = s,
      overlay = $("imagine").checked ? plan : null;
    if (types[i] === 2) {
      $("offset").max = plan?.future?.length ?? 1;
      let dt = val("offset"),
        record = history[at + dt]?.[i],
        mode = $("view").selectedIndex;
      let pred = plan?.future?.[dt - 1];
      let available = record?.t === s.t + dt;
      $("delta").textContent =
        "+" +
        dt +
        " ticks · " +
        (available ? "Recorded" : "Play then rewind for actuals");
      if (pred && mode === 1) {
        displayed = { ...s, p: plan.beam[0].path[dt], fleet: pred };
        overlay = null;
      }
      if (available && mode >= 2) {
        displayed = record;
        overlay = null;
        if (mode === 3 && pred) {
          let ids = s.audit.length;
          let actual = history[at + 1][i].audit[ids].visible.map(
            (j) => record.fleet[j],
          );
          overlay = { errors: pred.map((a, j) => [a.p, actual[j].p]) };
          $("delta").textContent += " · Red lines join forecast to actual";
        }
      }
    }
    draw(figure.firstChild, displayed, overlay);
    figure.lastChild.textContent =
      name +
      "  ·  " +
      s.status +
      "  ·  " +
      s.t +
      " ticks  ·  " +
      (s.status === "Delivered"
        ? "Unloaded"
        : s.loaded
          ? "Carrying"
          : "To pickup") +
      "  ·  " +
      s.audit.filter((a) => a.decision === "Hold").length +
      " holds";
    if (plan?.beam) {
      let scores = plan.beam
        .slice(0, 5)
        .map((b) => b.cost.toFixed(1))
        .join(" / ");
      let f = plan.future[0];
      $("inspect").textContent =
        "Horizon " +
        plan.future.length +
        "  ·  Best costs (lower wins) " +
        scores +
        "  ·  Mean first-step uncertainty " +
        (f.length
          ? ((100 * f.reduce((z, a) => z + a.u, 0)) / f.length).toFixed(1) + "%"
          : "—") +
        "  ·  Last traffic error " +
        (s.audit.at(-1)?.error?.toFixed(2) ?? "—") +
        " cells. Blue branches are alternatives. Red marks forecast hazards. Orange dots show predicted traffic. Scrub forward to see the actual white trail.";
    }
    $("log").textContent +=
      name +
      "\n" +
      s.audit
        .slice(-6)
        .map((a) => JSON.stringify(a))
        .join("\n") +
      "\n";
  });
}
function advance() {
  if (at === history.length - 1) {
    let states = history[at].map((s, i) => {
      let copy = {
        ...s,
        audit: [...s.audit],
        trail: [...s.trail],
        walls: new Set(s.walls),
      };
      step(copy, types[i], model, config());
      return copy;
    });
    history.push(states);
  }
  at++;
  render();
  if (history[at].every((s) => s.status !== "Running")) pause();
}
function play() {
  timer = setTimeout(play, 440 / val("speed"));
  advance();
}
$("run").onclick = () => {
  if (timer) return pause();
  if (history[at].every((s) => s.status !== "Running")) at = 0;
  $("run").textContent = "Pause";
  play();
};
$("next").onclick = () => {
  pause();
  if (history[at].some((s) => s.status === "Running")) advance();
};
$("reset").onclick = reset;
$("time").oninput = () => {
  pause();
  at = val("time");
  render();
};
$("compare").onclick = () => {
  compare = !compare;
  $("compare").classList.toggle("active", compare);
  $("agent").disabled = compare;
  reset();
};
$("newmap").onclick = () => {
  $("seed").value = Math.floor(Math.random() * 999999);
  reset();
};
$("scenario").onchange = () => {
  $("count").value = val("scenario") === 4 ? 10 : 5;
  $("noise").value = val("scenario") === 5 ? 35 : 0;
  reset();
};
$("fail").onclick = () => {
  $("scenario").value = 7;
  $("agent").value = 2;
  $("scenario").onchange();
  $("inspect").prepend(
    "Traffic now reverses 95% of the time. Step to check the error. ",
  );
};
for (let id of ["agent", "count", "seed"]) $(id).onchange = reset;
for (let id of ["aware", "safe", "noise", "h"])
  $(id).onchange = () => {
    history.length = at + 1;
    render();
  };
$("view").onchange = render;
$("offset").oninput = render;
$("imagine").onchange = render;
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : $("lab").requestFullscreen();
$("save").onclick = () => {
  let a = document.createElement("a");
  a.download = "audit.json";
  a.href = URL.createObjectURL(
    new Blob([
      JSON.stringify(
        history[at].map((s, i) => ({
          agent: agents[types[i]],
          audit: s.audit,
        })),
      ),
    ]),
  );
  a.click();
  URL.revokeObjectURL(a.href);
};
reset();
$("run").textContent = "Launch simulation";
$("architecture").innerHTML = [
  "Observe | Each visible vehicle gives a heading and two bits for free space ahead and behind.",
  "Learn | Count six possible displacement and heading pairs per context. Add one to each count and normalise.",
  "Imagine | Repeat the most probable transition. Uncertainty is one minus its probability at each step.",
  "Act | Keep 18 low-cost paths. Penalise distance, revisits, predicted crashes and nearby uncertainty. Execute one move and replan.",
]
  .map((a) => {
    let [title, body] = a.split(" | ");
    return "<details><summary>" + title + "</summary>" + body + "</details>";
  })
  .join("");
const { rows, errors } = await (await fetch("results.json")).json();
function chart() {
  let j = val("filter") - 1,
    html =
      "<table><tr><th>Controller</th><th>Delivered</th><th>Collision</th><th>Ticks</th><th>Efficiency</th><th>ms / decision</th></tr>";
  [
    ...agents,
    "Model + hold",
    "Model H2",
    "Model H8",
    "Model − uncertainty",
  ].forEach((name, i) => {
    let data = rows.filter(
        (a, k) => k % 7 === i && (j < 0 || a.scenario === scenarios[j]),
      ),
      done = data.filter((a) => a.status === "Delivered");
    let avg = (d, k) => (d.reduce((z, a) => z + a[k], 0) / d.length).toFixed(3);
    let rate = (100 * done.length) / data.length;
    html +=
      "<tr><td>" +
      name +
      "</td><td><meter max=100 value=" +
      rate +
      "></meter> " +
      rate.toFixed(1) +
      "%</td><td>" +
      (
        (100 * data.filter((a) => a.status === "Collision").length) /
        data.length
      ).toFixed(1) +
      "%</td><td>" +
      avg(done, "ticks") +
      "</td><td>" +
      avg(done, "efficiency") +
      "</td><td>" +
      avg(data, "ms") +
      "</td></tr>";
  });
  function bars(arr) {
    return arr
      .map(
        (a, i) =>
          '<div style="margin:5px;width:' +
          (80 * a) / Math.max(...arr) +
          '%;background:#214763;white-space:nowrap;padding:3px">' +
          (i + 1) +
          " · " +
          a.toFixed(4) +
          "</div>",
      )
      .join("");
  }
  $("charts").innerHTML =
    html +
    "</table><h3>Traffic error by forecast step · cells · " +
    scenarios[j < 0 ? 1 : j] +
    "</h3>" +
    (j === 0 ? "No traffic" : bars(errors[j < 0 ? 1 : j])) +
    "<details><summary>Training and validation loss · test NLL " +
    test.toFixed(4) +
    "</summary>3,000 transitions per increment · training" +
    bars(curve.map((a) => a[1])) +
    "Validation" +
    bars(curve.map((a) => a[2])) +
    "</details>";
}
$("filter").onchange = chart;
chart();
