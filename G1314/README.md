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

## Final Victory Check (Both Stages)

`evaluateVictory()` in `G1314/games.js` enforces every mandatory condition before declaring `FINAL VICTORY · BOTH STAGES CLEARED`:

1. Stage 1 (Level 1) cleared (`stageProgress.level1Cleared === true`).
2. All `4` dark-chamber heat sources mapped (`4 / 4`).
3. Both split lanes mapped (`LEFT 2/2`, `RIGHT 2/2`).
4. Every 3rd-activation conveyor direction reversal engaged (`reversalCount >= 1`).
5. Activations within the level limit (`<= 9` on Level 2, `<= 12` on Level 1).
6. Completed inside the `36s` timing window (`elapsedSeconds < 36`).
7. Final lock verified outside an active surge blackout (`hazard.phase !== "active"`).

On failure or victory, the overlay renders `#overlayChecklist` (`PASS` / `MISS`), states the exact failure reason (including unmapped source coordinates and lanes on near wins), and locks `outcomeLocked` / `resultsShownCount` so only one result can ever appear per run. Retrying Level 2 preserves `stageProgress.level1Cleared` while restoring Level 2's opening state.

### Final Victory Verification

Verified via automated Node VM simulation against `G1314/games.js` (`verify_goal.mjs` and `verify_tuning.mjs`, 2026-12-29):

1. **Level 2 without Stage 1**: rejected with `VICTORY CONDITIONS NOT MET`, exact reason `Stage 1 incomplete`, `stage1Cleared` marked `MISS`, `resultsShownCount === 1`.
2. **Stage 1 clear + Level 2 brief**: `CHAMBER MAP COMPLETE` displays the Dual Targets brief, `stageProgress.level1Cleared === true`, clicks during the `650ms` `finishTimer` delay are ignored, `resultsShownCount === 1`.
3. **Near win A (`3 / 4` sources, activation limit)**: `SURVEY LIMIT REACHED` at `9 / 9` explicitly reports `RIGHT (795, 320)` unmapped; extra clicks and timeout leave `resultsShownCount === 1`.
4. **Near win B (`3 / 4` sources, `36s` limit)**: `TIMING WINDOW CLOSED` explicitly reports `36s limit` and `RIGHT (795, 320)` unmapped; extra clicks leave `resultsShownCount === 1`.
5. **Valid clear (both stages)**: 5-step route with spam clicks during the `650ms` delay produces `FINAL VICTORY · BOTH STAGES CLEARED`, all 7 mandatory conditions `PASS`, `activations === 5`, `resultsShownCount === 1`; post-victory clicks/time still leave `resultsShownCount === 1`.
6. **Retry after victory**: `RUN LEVEL 2 AGAIN` restores Level 2 opening state (`arrangementMatchesOpening(2) === true`, `resultsShownCount === 0`, checklist hidden, `level1Cleared === true`) and replays cleanly to a single result.

## Motion Feedback & Accessibility

- **Sensor grid sweep**: visual reticle (`sensorVisualAim`) eases smoothly toward logical `aim` and highlights the snapped `48px` grid cell, while hit detection and marker placement always read logical `aim` directly.
- **Distance-based heat reading**: live `#heatReading` and `#heatMeterFill` fall monotonically with distance (`100` at source center → `0` at `420px+`), paired with a radiant falloff ring around the reticle.
- **Aligned circular collision & per-marker verification**: `isPointInMechanism()` aligns selection, hit detection, and `verified` marker checks to the exact drawn `r = 18` circle. Every placed marker stays visible and individually verified (`verified`, `blocked`, `wrongLane`, `distance`, tether to matched source).
- **Cable sheave bolometer motion & distinct cues**:
  - Rotating spokes (`sheave`) and aperture vanes (`bolometer`) spin up sharply on verified hits (`spinVelocity`), emit an expanding mint/cyan **success outline**, beam pulse, and `#heatPanel[data-state="success"]`.
  - Invalid actions (miss, wrong lane, already mapped, or jammed during surge) trigger a distinct horizontal-jitter coral/amber dashed X cue (`invalidCue`), dashed invalid ring, beam pulse, and `#heatPanel[data-state="invalid"]` without spinning the sheave.
- **Reduced motion (`prefers-reduced-motion: reduce`)**: snaps `sensorVisualAim` immediately to `aim`, halts ambient/impulse rotation, suppresses camera shake, invalid-cue jitter, cable sway, conveyor scrolling, and CSS pulse/transition animations (via `matchMedia` and `@media (prefers-reduced-motion: reduce)`).

### Motion Feedback Verification

Verified via automated Node VM simulation (`verify_motion.mjs`, plus `verify_goal.mjs` and `verify_tuning.mjs` regressions, 2026-12-29):

1. Animated grid sweep eases `visualAim` toward `aim` and highlights snapped `48px` cell `(96, 96)`.
2. Heat reading falls monotonically with distance: `100` (`0px`) → `88` (`50px`) → `64` (`150px`) → `29` (`300px`) → `0` (`460px`).
3. Aligned circular collision: old square corner `(365+17, 365+17)` (`dist = 24.04 > 18`) misses with invalid cue and `spinVelocity === 0`; inner point `(365+12, 365+12)` (`dist = 16.97 <= 18`) hits with `spinVelocity > 0.4`, expanding success ring, beam pulse, and rotating sheave angle.
4. Multiple placed markers retained and verified individually across Level 1 (miss + hit) and Level 2 (verified + `wrongLane`).
5. Reduced motion snaps `visualAim` immediately, keeps `spinVelocity === 0` and `angle === 0` after activation, and supports live runtime toggling back to normal motion.

## Sound Cues & Mute Toggle

Original procedural Web Audio cues (no external audio assets) initialized lazily **only after user input** (`pointerdown`, `keydown`, or button click):

- **Valid action** (`valid`): rising 2-note `triangle` fifth (`523.25 Hz → 783.99 Hz`), visual equivalent `#audioCueBadge[data-cue="valid"]` (`✓ LOCK CHIME`) plus expanding mint/cyan ring and sheave spin-up.
- **Warning** (`warning`): 2-blip low-passed `square` pulse (`330 Hz → 277.18 Hz`; surge variant `392 Hz → 293.66 Hz`), visual equivalent `#audioCueBadge[data-cue="warning"]` (`▲ WARN TONE` / `▲ SURGE TONE`) plus amber/red hazard banner and frame.
- **Invalid action** (`invalid`): short descending low-passed `sawtooth` buzz (`190 Hz → 128 Hz`), visual equivalent `#audioCueBadge[data-cue="invalid"]` (`✕ ERR BUZZ`) plus dashed coral/amber X recoil cue.
- **Completion** (`completion`): ascending major arpeggio — 3 notes on Stage 1 clear (`★ CLEAR CHORD`), 4 notes with octave on Final Victory (`★ FINAL CHORD`), visual equivalent `#audioCueBadge[data-cue="completion"]` plus overlay checklist.

Controls: click `SOUND ON` / `MUTED` (`#muteButton`) or press `M` to toggle mute. Mute preference persists across restarts via `localStorage` (`g1314_muted`).

### Sound Cue Verification

Verified via automated Node VM simulation with a `MockAudioContext` (`verify_audio.mjs`, plus `verify_motion.mjs`, `verify_goal.mjs`, and `verify_tuning.mjs`, 2026-12-29):

1. Fresh load creates no `AudioContext` (`unlocked === false`, `contextState === "none"`).
2. First gesture (`START SURVEY`) unlocks and resumes `AudioContext`.
3. Confirmed distinct waveforms/contours/note counts for `valid` (`triangle`, rising 2-note), `warning` (`square`, stepping-down 2-blip), `invalid` (`sawtooth`, descending 1-note), and `completion` (3-note Stage 1 / 4-note Final Victory).
4. **Full muted two-stage run**: toggled mute via `#muteButton` (`aria-pressed="true"`, `MUTED`), reset and completed both Stage 1 and Stage 2 while triggering `invalid`, `valid`, `warning`, and `completion` — **0 oscillators played** while all 4 visual cue equivalents fired cleanly (`✓ LOCK CHIME`, `▲ WARN TONE`, `✕ ERR BUZZ`, `★ FINAL CHORD`).
5. Verified `M` shortcut toggles mute back off and updates `localStorage`.

## Complete Level Flow & Loop Safety

Connected end-to-end progression preserving the rotating cable-sheave bolometer mechanic across both distinct playable stages:

- **Opening** (`flowState = "opening"`): Level 1 tutorial overlay (`START SURVEY`), `#starterHint` visible, `#nextButton` and `#playAgainButton` hidden.
- **Level 1** (`flowState = "playing"`): calm chamber survey with keyboard (`A`/`D`, `Space`, `Arrow*`, `F`, `M`, `R`) and mouse input.
  - **Loss**: `RETRY SURVEY` resets Level 1 and restores the tutorial.
  - **Stage clear**: `RETRY LEVEL 1` resets Level 1 + tutorial; `NEXT: DUAL TARGETS` advances to Level 2 while keeping `stageProgress.level1Cleared = true`.
- **Level 2** (`flowState = "playing"`): split-lane dark-chamber dual targets with timed surge hazard, 3rd-activation conveyor reversal, and `36s` / `9`-activation limits.
  - **Loss**: `RETRY LEVEL 2` resets Level 2 only (preserving `stageProgress.level1Cleared`); `PLAY AGAIN` (`#playAgainButton`) resets the full run to Level 1 with the tutorial restored.
  - **Final victory**: `PLAY AGAIN` (`#startButton[data-action="play-again"]`) restores Level 1 and the tutorial (`#starterHint` visible, `stageProgress` cleared).
- **Single-loop guard**: `startLoop()` ensures only one `requestAnimationFrame` loop ever runs (`loopStartCount === 1`, `pendingRafs === 1`) and `frame()` clamps `dt <= 100ms`.

### Level Flow Verification

Verified via automated Node VM simulation (`verify_flow.mjs`, plus `verify_audio.mjs`, `verify_motion.mjs`, `verify_goal.mjs`, and `verify_tuning.mjs`, 2026-12-29):

1. Exercised full path `opening → START → Level 1 (keyboard movement/grid/F + mouse) → loss → RETRY SURVEY → win → NEXT → Level 2 → loss → RETRY LEVEL 2 (preserves Stage 1) → KeyR instant restart → Final Victory → PLAY AGAIN (restores Level 1 + tutorial)`.
2. Repeated 3 additional full cycles mixing Level 2 losses (`#playAgainButton`) and victories (`#startButton`) across `6,921` simulated frames — confirmed `loopStartCount === 1` and `pendingRafs === 1` on every single transition.

## Sequential Regression Tests (`L1 → L2`)

Full automated regression run (`verify_regression.mjs`, plus re-runs of `verify_flow.mjs`, `verify_audio.mjs`, `verify_motion.mjs`, `verify_goal.mjs`, and `verify_tuning.mjs`, 2026-12-29):

### Regression Found & Fixed
- **Post-conveyor horizontal boundary clamp (`G1314/games.js`)**: conveyor push ran *after* `player.x` was clamped to `[0, W - player.w]`, allowing `player.x` to drift to `0.549` (or off-screen under reversed/surging conveyors). Added a final clamp immediately after the platform collision/conveyor loop.

### Actual Recorded Results (14 / 14 PASS)
1. **Fresh load**: L1 opening overlay, tutorial visible, `#hazardBanner` hidden, audio locked (`unlocked: false`), `1` `rAF` loop.
2. **Input hold/release guards**: scaled `0.5x` canvas pointer mapping, double `pointerdown` and `KeyF` repeat (`repeat: true`) blocked, `pointerleave` cleanly resets hold.
3. **Boundary clamping & jump**: aim clamped to `[0..960, 0..540]`; player clamped inside `[0, W - player.w]` even with conveyor push; `Space` jump rises upward.
4. **Large `dt` clamp**: `5000ms` single frame clamped safely (`dt <= 100ms`) with no crash or extra loop.
5. **Restart #1 (`KeyR` mid-Level 1)**: restored opening L1 state, tutorial visible, `0 / 4`, `0` activations.
6. **Circular hitbox boundary (`r = 18`)**: `dist = 18.01` missed (`verified: false`); `dist = 18.00` exact edge hit (`verified: true`) and dismissed starter hint.
7. **Stage 1 sequential clear**: `4 / 4` in `5` activations (`1` boundary miss + mixed pointer/`KeyF`), `reversalCount = 1`, spam click during `650ms` delay blocked, `1` result shown.
8. **L2 near-win timeout failure**: `3 / 4` mapped → `TIMING WINDOW CLOSED` naming `RIGHT (795, 320)`, `PLAY AGAIN` visible, `1` result shown.
9. **L2 3rd-activation during active surge**: shot jammed (`blockedAttempts = 1`) while still reversing `platforms[4]` and switching lane to `right`.
10. **Restart #2 (`KeyR` mid-surge in Level 2)**: restored L2 opening state, `standby` phase, `0` blocked, `0` cycles, `level2Lane = null`, `stage1Cleared` preserved.
11. **L2 valid victory (after 4 misses + 2 reversals)**: `4 / 4` in `8 / 9` activations, all `7` mandatory checks `PASS`, `FINAL VICTORY · BOTH STAGES CLEARED`.
12. **Restart #3 (`PLAY AGAIN`)**: restored Level 1 + tutorial, cleared `stage1Cleared` / `stage2Cleared`, `1` `rAF` loop.
13. **L1 activation limit failure**: `12 / 12` → `SURVEY LIMIT REACHED` naming unmapped `(365, 365)`.
14. **L2 exact `9 / 9` clutch win**: mapping 4th source on activation `9 / 9` awarded `FINAL VICTORY` (not limit failure).
- All 6 suites passed (`oscillators = 109`, `loopStartCount = 1`, `pendingRafs = 1`).

### Unrun Checks (Not Executed in This Environment)
- **Live browser visual/rendering pass (Chrome/Edge)**: unrun because Chrome remote debugging was unavailable (`DevToolsActivePort` missing).
- **Physical Web Audio speaker output**: unrun; verified structurally via `MockAudioContext` oscillator/filter/envelope logs.
- **Mobile / touch device gestures & responsive viewport layout**: unrun; canvas scaling math was verified with a mocked `0.5x` `getBoundingClientRect()`.
