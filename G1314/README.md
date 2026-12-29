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

After completing Level 1, select `NEXT: DUAL TARGETS` to enter the split-lane tramway chamber. All relevant limits live in `LEVEL_CONFIGS` inside `G1314/games.js` (Level 1 remains unchanged).

- **Difficulty**: `medium`
- **Limits**: `36s` timing window, `9` max activations, adjacent conveyor reversal and lane switch every `3` activations.
- **Physics**: baseline conveyor speed `0.65`, wind amplitude `0.42`, dark-chamber shroud alpha `0.68`.
- **Cyclical thermal surge hazard**:
  - **Standby** (`1.5s`): calm opening window before the first warning.
  - **Warning** (`1.8s`): amber banner, countdown, and split-lane chevron telegraph. Acting just before the active interval still maps sources normally.
  - **Active** (`2.6s`): red-orange banner, dark-chamber shroud, surging conveyors (`2.5x`), crosswind gusts (`2.3x`), and sensor jamming. Acting during the active interval consumes an activation, triggers a jammed marker, and does not map the source.
  - **Recovery** (`2.4s`): mint/teal banner, cleared chamber visibility, normal conveyor speed, and clean verification window before the next warning.
- Pressing `R` restarts the active level and restores its exact opening state (sources, lane lock, conveyor directions, timers, and hazard phase).

### Repeatable Winning Route (Level 2)

During non-`active` windows (`standby`, `warning`, or `recovery`), execute the 5-step route defined in `LEVEL_CONFIGS[2].winningRoute`:

1. `(165, 320)` — map left-lane lower sheave (locks `left` lane).
2. `(365, 170)` — map left-lane upper bolometer.
3. `(365, 170)` — 3rd activation reverses `platforms[4]` conveyor (`1 → -1`) and switches lane to `right`.
4. `(595, 170)` — map right-lane upper sheave.
5. `(795, 320)` — map right-lane lower bolometer to win (`4 / 4` sources, `5 / 9` activations, well inside `36s`).

### Level 2 Verification

Verified via automated simulation against `G1314/games.js` (2026-12-29):

1. Level 1 unchanged: `LEVEL_CONFIGS[1]` (`timeLimitSeconds: null`, `maxActivations: 12`, `reverseEvery: 3`, `hazard: null`, `conveyorBaseSpeed: 0.55`, `windAmplitude: 0.38`); HUD (`0 / 4`, `0`, `00:00`), miss, `R` restart, and winning route all passed.
2. Config immutability: mutating the object returned by `G1314.getLevelConfig(2)` does not alter internal limits.
3. **Hazard cycle (`warning 1.8s` / `active 2.6s` / `recovery 2.4s`)**:
   - **Just before active (`warning`)**: activated `(165, 320)` → `mapped` (`1 / 4`, `1 / 9`, `level2Lane = "left"`).
   - **During active (`active`)**: confirmed `conveyorMultiplier = 2.5`, `windMultiplier = 2.3`; activated `(365, 170)` → `blocked` (`1 / 4`, `2 / 9`, `blockedAttempts = 1`).
   - **After active (`recovery`)**: activated `(365, 170)` (3rd activation) → `mapped` (`2 / 4`, `3 / 9`, `level2Lane = "right"`, `platforms[4].conveyor` flipped `1 → -1`, `cycleCount = 1`).
4. **Repeatable winning route**: ran twice with `R` restart between runs — Run 1 finished with `5 / 9` activations and `36s` remaining; Run 2 (starting in `warning` and waiting through a full `active` surge before finishing in `recovery`) finished with `5 / 9` activations and `30s` remaining.
5. **Tuned failure limits & restart**: verified `36s` timeout (`TIMING WINDOW CLOSED`, `RETRY LEVEL 2`), `9`-activation limit (`SURVEY LIMIT REACHED`, `RETRY LEVEL 2`), and mid-hazard `R` restart restoration (`arrangementMatchesOpening(2) === true`).

Note: Live Chrome DevTools connection was unavailable (`DevToolsActivePort` not found), so hazard, tuning, and input verification ran against the real `G1314/games.js` script in a Node VM harness.
