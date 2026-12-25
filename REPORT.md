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

## Follow-up study · observation loss and model confidence

On 100 unused layouts per row, each entry is the number of completed deliveries. The last column gives the five-step learned planner's advantage over A* in percentage points with pointwise 95% paired bootstrap intervals.

| Dropout | Reactive | A* | Learned | Persistence | Difference |
|---|---:|---:|---:|---:|---:|
| 0% |67|68|83|51|+15 [3, 27]|
| 10% |61|72|78|47|+6 [−5, 17]|
| 20% |55|72|72|44|0 [−11, 11]|
| 35% |44|66|68|39|+2 [−8, 13]|
| 50% |33|63|59|27|−4 [−14, 6]|
| 75% |20|52|38|22|−14 [−25, −3]|
| 100% |4|46|4|4|−42 [−52, −32]|

The earlier 35% dropout disadvantage did not repeat. At total dropout the two beam planners coincide. Their gap to A* then reflects path selection with traffic invisible, so the loss cannot be blamed solely on incorrect predictions. No exact crossover is established.

Expected calibration error grew from 0.36 percentage points in normal traffic to 22.96 under shift and 48.02 under extreme reversals. Corresponding Brier scores were 0.351, 0.556 and 0.913. The model can sound confident as accuracy collapses. An ambiguity-based review trigger alone cannot reliably detect a changed environment.

[Follow-up raw data and compute profile](docs/study.json) · [Protocol](EXPERIMENTS.md)
