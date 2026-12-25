# Drafts for review before release

## LinkedIn

A suggestion from my mentor, Satyajith (Jith M) Mundakkal, sent me down a rabbit hole about world models. After writing about the idea, I wanted to see where it breaks.

In WorldSim, a robot learns traffic patterns and considers several paths before moving. Across 320 matched tasks it completed 255 deliveries, compared with 241 for A*. But when I hid some traffic observations, A* won 32 to 26. The overall lead is statistically uncertain.

The most surprising result for me was the safety rule. Waiting when traffic came close cut collisions from 65 to 28 and introduced 30 timeouts. What should a warehouse optimise when the safest-looking move can leave a robot stranded?

This is an AI-assisted student simulation. I’m sharing the assumptions and raw results so others can challenge them.

## Follow-up article · The cost of looking ahead

In my earlier exploration of world models I focused on the promise of rehearsing decisions before acting. A warehouse makes that idea concrete. Imagine crossing an aisle while a forklift approaches. A planner that sees only the current position may walk straight into the next one. A predictor can anticipate that crossing.

WorldSim learns from six local contexts. Each forecast reuses the previous predicted position. That is also how mistakes accumulate. In ordinary traffic the average error rose from about a quarter of a cell after one step to nearly two after eight. When forklifts reversed unusually often, even the first prediction missed by a cell on average.

Longer planning did not reliably improve delivery. A two-step planner completed 264 tasks and an eight-step planner completed 263. The more useful question for my next experiment is how to recognise when the model has stopped being reliable.

For governance, I would log the proposed move, the independent veto and the real outcome separately. That lets a reviewer ask two questions. Which hazards did the model miss? Which interventions created new problems? The simulation provides a way to practise asking them before considering real equipment.

## Recording script and shot list · about 75 seconds

- 0–15 s, open Dynamic and seed 184. “This robot has a pickup and a delivery to make. The forklifts sometimes stop or reverse. Can a robot that predicts them outperform one that just reacts?”
- 15–30 s, select Compare and Play. “All three robots see the same traffic. The first uses local cues. The second recalculates a route with A*. The third learns how forklifts move from 24,000 examples.”
- 30–45 s, pause and rewind. “Blue paths are alternatives. Cyan is the cheapest candidate. The robot takes one step, observes again and updates its plan.”
- 45–60 s, open Failure lab, play, rewind and show Error overlay. “Here the traffic reverses far more often than in training. Red lines show where the predicted and actual positions disagree.”
- 60–75 s, filter results. “The learned planner had a small overall lead, but the evidence is uncertain. It lost under sensor dropout. I want to learn when a robot should trust its forecast.”

## Portfolio and résumé

WorldSim is an interactive, AI-assisted experiment in predictive navigation with live browser inference, replayable traffic forecasts and an independent safety veto.

- Developed a Python and JavaScript simulation with categorical dynamics and beam-search model predictive control using AI assistance.
- Evaluated seven controller configurations across 2,240 simulated episodes and measured the collision and timeout trade-off of action vetoes.

## Interview practice

**What is learned?** The robot counts what vehicles tend to do next given their direction and free space. Robot movement is known.

**Why replan?** The next observation corrects earlier errors before the robot commits to the whole path.

**What prevents leakage?** Layout and episode seeds are separated. Only current visible actors enter forecasting. The planner never calls the traffic transition engine.

**Does this prove the model wins?** No. The paired interval includes zero. The search strategies differ and this is one small simulator.

**How would you explain it to engineers?** A Laplace-smoothed categorical transition estimator drives modal rollouts. A width-18 beam approximates finite-horizon cost minimisation with a proximity-weighted ambiguity penalty and an optional independent veto.

Suggested repository description: Browser-based warehouse navigation study comparing reactive control, A* and learned predictive planning.
Suggested topics: world-models, model-predictive-control, pathfinding, robotics, simulation, ai-safety.
