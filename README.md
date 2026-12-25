# <img src="docs/logo.svg" width="32" alt=""> WorldSim — Predictive Intelligence for Autonomous Agents

[Launch WorldSim](https://heyutkarshjaiswal.github.io/Worldsim/) · [Portfolio](https://utkarshjaiswal.pages.dev) · [LinkedIn](https://www.linkedin.com/in/utkarshjaiswal-ai-engineer/)

Can a delivery robot do better by predicting traffic? This student research prototype compares a reactive policy, replanning A* and model predictive control (MPC) under identical seeded conditions. Inspired by Satyajith (Jith M) Mundakkal's suggestion to study world models.

![Simulation and forecast paths](docs/preview.png)

## Try it on a Mac

Install Node.js 22+ and Python 3.10+ from their official installers. In Terminal type `cd `, drag the extracted Worldsim folder into Terminal and press Return. Run the following from the repository root.

```sh
npm test
npm start
```

Open the local address printed by Python in Safari or Chrome. Select Compare, press Play and pause. Drag the timeline back, choose Error overlay and increase Look ahead. The red lines connect predicted vehicle locations to recorded positions. Click an empty cell to block it. Click again to undo. Press Control-C in Terminal to stop the server.

No npm or pip dependencies, GPU, backend, keys or network inference. GitHub Pages can serve main's /docs directory directly.

## How it works

```mermaid
flowchart LR
  A[Traffic observations] --> B[Learned transition table]
  B --> C[Forecast vehicles]
  C --> D[Score candidate robot paths]
  D --> E[Optional safety hold]
  E --> F[Execute first action]
  F --> A
```

The model learns how other vehicles move. The robot knows its controls. For each decision it asks which short path looks best given the forecast, takes one step and looks again. The learned component is a small conditional probability table. JavaScript can read the Python weights directly, so ONNX and neural accelerators add no value here.

## Reproduce

```sh
npm run train
npm run bench
python3 summary.py
npm test
```

Training replaces the checkpoint. Benchmarking replaces raw data and timing. Summary regenerates the outcome chart. See [experiment log](EXPERIMENTS.md), [report](REPORT.md), [handoff](HANDOFF.md) and [presentation drafts](PORTFOLIO.md).

![Outcomes](docs/outcomes.svg)

The default model delivered 255/320 vs 241/320 for A*. The confidence interval includes zero. Dropped observations and unexpected reversals exposed failure cases. Next steps include independent replications, calibration and richer interacting traffic. This is a grid experiment with simplified dynamics and no industrial certification.

## Research reading

[World Models](https://arxiv.org/abs/1803.10122) · [PlaNet](https://arxiv.org/abs/1811.04551) · [Dreamer](https://arxiv.org/abs/1912.01603) · [DreamerV3](https://arxiv.org/abs/2301.04104) · [V-JEPA 2](https://arxiv.org/abs/2506.09985) · [PETS](https://arxiv.org/abs/1805.12114)

Utkarsh Jaiswal · AI-assisted student project. Codex generated substantial implementation, experiment and writing drafts. Results come from executed simulations.

## Additional experiments · v0.2.0

Run `npm run study` to repeat the additional 2,800 trials and calibration analysis. Scroll to the dropout chart and select 75% to inspect a failure case. [Read the follow-up](REPORT.md#follow-up-study--observation-loss-and-model-confidence).

In Current view, place a worker or stripe a restricted cell using Click map. Drag objects to reposition them. Safety hold pauses restricted or uncertain moves for approval. Reject holds for one tick and excludes that proposal on the next plan. Close traffic or workers trigger automatic holds. Robot pace changes movement frequency while playback controls wall time. Visit charger adds a waypoint and restores the battery on arrival. The battery is illustrative and starts above the episode move limit.

For optional UI tests install Python Playwright and its browser binaries in a development environment. With npm start running, run `python3 browser_test.py` or `ENGINE=webkit python3 browser_test.py`. Real Safari testing remains separate.
