# v0.2.0 · private review

Implemented drag editing with station connectivity checks, stationary workers, restricted zones, independent movement cadence, charging waypoint, supervisor approval and rejection with replanning, worker and traffic stops, and uncertainty review. Updated warehouse graphics and motion. Added matched dropout sweeps, persistence control, calibration and resource profiling. See REPORT.md for measured findings.

Validated 10 Node tests and Chromium at widths 320, 390, 768 and 1440. Playwright WebKit download failed with HTTP 403. Safari on macOS and iOS remains unverified.

Scope limits include independent horizontal vehicle lanes, stationary workers, idealised battery, and synchronous grid collisions. Predicted view represents visible traffic. Safety holds can still lead to collisions. Interactive controls are outside the original automated benchmark. No certification.

Release checklist: keep private and Pages disabled until Utkarsh approves. Before publication, remind Utkarsh to provide LinkedIn and portfolio URLs. Leave both blank until supplied. Test Safari before release.
