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

## Level 2: Dual-Target Challenge

After completing Level 1, select `NEXT: DUAL TARGETS` to enter the split-lane tramway chamber.

- Map all four hidden heat sources across left and right split lanes inside the `45s` timing window and `12` activation limit.
- Every third activation reverses adjacent conveyor directions and switches the active lane.
- Cyclical thermal surge hazard:
  - **Standby** (`1.5s`): calm opening window before the first warning.
  - **Warning** (`2.0s`): amber banner, countdown, and split-lane chevron telegraph. Acting just before the active interval still maps sources normally.
  - **Active** (`2.5s`): red-orange banner, dark-chamber shroud, surging conveyors (`2.4x`), crosswind gusts (`2.2x`), and sensor jamming. Acting during the active interval consumes an activation, triggers a jammed marker, and does not map the source.
  - **Recovery** (`3.0s`): mint/teal banner, cleared chamber visibility, normal conveyor speed, and clean verification window before the next warning.
- Pressing `R` restarts the active level and restores its exact opening state (sources, lane lock, conveyor directions, timers, and hazard phase).

### Level 2 Hazard Verification

Verified via automated simulation against `G1314/games.js` (2026-12-29):

1. Level 1 regression: fresh load (`0 / 4`, `0`, `00:00`, starter hint visible, hazard banner hidden), miss at `(400,365)`, `R` restart restores opening state, completion unlocks `NEXT: DUAL TARGETS`, and `R` within `650ms` cancels the completion timeout.
2. Entered Level 2 (`00:00 / 00:45`, hazard banner visible in `standby`, conveyors `[1, -1, -1, 1, 1, -1, -1, 1]`).
3. **Just before active (`warning`)**: activated `(165, 320)` → `mapped` (`1 / 4`, activations `1`, `level2Lane = "left"`, `blockedAttempts = 0`).
4. **During active (`active`)**: confirmed `conveyorMultiplier = 2.4`, `windMultiplier = 2.2`, `CROSSWIND GUST`; activated `(365, 170)` → `blocked` (`1 / 4`, activations `2`, `blockedAttempts = 1`, `marker.blocked = true`).
5. **After active (`recovery`)**: activated `(365, 170)` (3rd activation) → `mapped` (`2 / 4`, activations `3`, `level2Lane = "right"`, `platforms[4].conveyor` flipped `1 → -1`, `cycleCount = 1`).
6. **Restart mid-active hazard**: pressed `R` during cycle 2 `active` → `arrangementMatchesOpening(2) === true`, hazard reset to `standby`, `cycleCount = 0`, `blockedAttempts = 0`, `level2Lane = null`, conveyors restored to `[1, -1, -1, 1, 1, -1, -1, 1]`.
7. Verified wrong-lane rejection, Level 2 win (`DUAL-TARGET MAP COMPLETE`), `45s` timeout (`TIMING WINDOW CLOSED` + `RETRY LEVEL 2`), and `12`-activation limit (`SURVEY LIMIT REACHED` + `RETRY LEVEL 2`).

Note: Live Chrome DevTools connection was unavailable (`DevToolsActivePort` not found), so hazard and input verification ran against the real `G1314/games.js` script in a Node VM harness.
