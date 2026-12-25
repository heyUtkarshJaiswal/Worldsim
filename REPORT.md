# When does forecasting help warehouse navigation?

## Abstract and objective

Across 320 paired tasks, five-step predictive control delivered 14 more packages than A*. Its observed advantage reversed under sensor dropout and frequent direction changes. We ask whether learned dynamics improve navigation and when a misleading forecast becomes costly.

## Background and architecture

Ha and Schmidhuber's World Models separates representation, prediction and control. PlaNet plans over learned latent dynamics. Dreamer learns behaviour from imagined trajectories. V-JEPA 2 explores predictive video representations. Here structured state replaces image encoding. Following the receding-horizon principle used in learned control such as PETS, we replan after every observation. Unlike PETS, we use a single categorical distribution and modal rollouts. [Primary references and diagram](README.md#research-reading).

## Method and results

[Protocol and seeds](EXPERIMENTS.md) · [Raw measurements](docs/results.json)

![Outcome breakdown](docs/outcomes.svg)

| Controller | Delivered | Collisions | Timeouts | Successful ticks, mean | Mean decision ms |
|---|---:|---:|---:|---:|---:|
| Reactive |192|127|1|30.89|0.002|
| A* |241|79|0|29.37|0.015|
| MPC |255|65|0|29.48|0.066|
| MPC with hold |262|28|30|34.31|0.062|

MPC minus A* was +4.38 percentage points. A paired percentile bootstrap resampled 40 seed groups including all their scenarios 10,000 times with seed 42. The 95% interval was −2.81 to +11.25 points. Success-conditioned time comparisons can favour controllers that fail difficult tasks.

## Discussion

High traffic favoured MPC (30 vs 17 deliveries out of 40). Dropout favoured A* (32 vs 26), as did extreme reversals (28 vs 24). Dynamic traffic error grew from 0.245 cells at one step to 1.795 at eight. Under extreme reversals it grew from 1.00 to 2.485. These contrasts cannot identify a universal break-even error. A controlled corruption sweep would be needed.

Two-step and eight-step MPC delivered 264 and 263 packages. Removing the uncertainty cost reduced five-step deliveries to 219. The uncertainty score measures local ambiguity and can miss distribution shift. A safety hold reduced collisions but introduced 30 timeouts. A stopped robot can still be hit.

## Conclusion and future work

Forecasting helped in some settings. A* was faster and sometimes more successful. The controller also differs in search and cost, so the comparison cannot attribute all gains to learning. Add identical-search persistence and oracle controls, test continuous noise levels and repeat on new seeds. Validate calibration and multi-robot interactions before drawing conclusions outside this simulator.
