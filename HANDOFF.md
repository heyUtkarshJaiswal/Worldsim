# Continue WorldSim

Read PROJECT_CONTEXT.md, PROGRESS.md, EXPERIMENTS.md and REPORT.md. Keep private pending explicit release. In the existing Worldsim checkout run npm test and npm start. Open the server printed by Python. Compare seed 184 in Dynamic, run, rewind and inspect Error overlay.

docs/engine.js contains simulator and planners. docs/app.js binds controls and history. docs/render.js draws the warehouse. train.py calls Node for experience and writes docs/model.json. benchmark.js writes docs/results.json. summary.py computes the paired interval and chart. If changing dynamics rerun npm run train, npm run bench, python3 summary.py and npm test. Update all measured claims, screenshot and version archive.

Next implement human review and restricted zones, add safety regression tests, then run a controlled noise sweep and inspect Safari. Request verified personal links before adding them. After approval publish main /docs via GitHub Pages and verify assets and inference on the published URL. The current integration returned HTTP 403 on Pages metadata. Check Pages administration access at release.
