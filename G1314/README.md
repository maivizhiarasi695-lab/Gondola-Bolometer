# G1314: Radiant Tramway

Open `index.html` locally in a modern browser.

## Level 1

Map all four cable-sheave bolometer heat sources in the calm mountain tramway chamber. Sweep the radiant sensor, activate a mechanism, and avoid the crosswind cable sway.

Controls:

- `A` / `D` or left / right arrows: move
- `Space`: jump
- Mouse: aim / sweep
- Arrow keys: move the sensor on the grid
- Click or `F`: activate the sensor
- `R`: clean restart

The first activation reverses no conveyors. Every third activation reverses adjacent conveyor directions.

## Level 1 Verification

Fresh-load test performed on 2026-12-29:

1. Loaded `index.html` from a fresh page.
   - Input: reload.
   - Observed: opening overlay shown, starter hint visible, sources `0 / 4`, activations `0`, timer `00:00`.
2. Started the survey and aimed at `(400, 365)` in logical canvas coordinates.
   - Input: click at the mapped canvas point.
   - Observed: unverified marker placed, sources remained `0 / 4`, activations became `1`, and the starter hint remained visible.
3. Restarted with `R`.
   - Input: `R`.
   - Observed: sources `0 / 4`, activations `0`, timer `00:00`, starter hint restored, and clean opening objects restored.
4. Completed the winning sequence.
   - Input: activate at logical points `(365,365)`, `(613,305)`, `(220,235)`, and `(718,125)`.
   - Observed: sources advanced to `4 / 4`, activations reached `4`, completion overlay showed `CHAMBER MAP COMPLETE`, and elapsed time stopped.

The test used canvas-coordinate mapping through the canvas bounding rectangle.
