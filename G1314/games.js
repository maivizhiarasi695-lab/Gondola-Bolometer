(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const startButton = document.getElementById("startButton");
  const nextButton = document.getElementById("nextButton");
  const playAgainButton = document.getElementById("playAgainButton");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayText = document.getElementById("overlayText");
  const overlayChecklist = document.getElementById("overlayChecklist");
  const sourceCount = document.getElementById("sourceCount");
  const activationCount = document.getElementById("activationCount");
  const windValue = document.getElementById("windValue");
  const starterHint = document.getElementById("starterHint");
  const hazardBanner = document.getElementById("hazardBanner");
  const hazardPhaseLabel = document.getElementById("hazardPhaseLabel");
  const hazardCue = document.getElementById("hazardCue");
  const hazardCountdown = document.getElementById("hazardCountdown");
  const hazardFill = document.getElementById("hazardFill");
  const heatPanel = document.getElementById("heatPanel");
  const heatReading = document.getElementById("heatReading");
  const heatMeterFill = document.getElementById("heatMeterFill");
  const muteButton = document.getElementById("muteButton");
  const audioCueBadge = document.getElementById("audioCueBadge");
  const elapsedTime = document.getElementById("elapsedTime");
  const progressFill = document.getElementById("progressFill");

  const W = 960;
  const H = 540;
  const gravity = 0.55;
  const keys = new Set();
  const sensorGridSize = 48;
  const motionQuery = typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  let reducedMotion = Boolean(motionQuery && motionQuery.matches);
  if (motionQuery && typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", (event) => {
      reducedMotion = Boolean(event.matches);
      if (reducedMotion) {
        shake = 0;
        if (sensorVisualAim && aim) {
          sensorVisualAim.x = aim.x;
          sensorVisualAim.y = aim.y;
        }
      }
    });
  }
  let running = false;
  let completed = false;
  let flowState = "opening";
  let rafId = null;
  let loopRunning = false;
  let loopStartCount = 0;
  let frameCount = 0;
  let activations = 0;
  let mapped = 0;
  let lastTime = 0;
  let aim = { x: 620, y: 220 };
  let sensorVisualAim = { x: 620, y: 220 };
  let sensorFlash = 0;
  let windPhase = 0;
  let wind = 0;
  let shake = 0;
  let player;
  let platforms;
  let mechanisms;
  let particles;
  let starterComplete = false;
  let heatLevel = 0;
  let nearestHeatDistance = Infinity;
  let heatPanelTimer = 0;
  let marker = null;
  let markers = [];
  let feedbackRings = [];
  let beamPulse = null;
  let invalidCue = null;
  let activationInputHeld = false;
  let audioCtx = null;
  let audioUnlocked = false;
  let muted = loadInitialMute();
  let lastAudioCue = null;
  let audioCueCount = 0;
  let audioCueLog = [];
  let cueBadgeTimer = 0;
  const CUE_LABELS = {
    idle: "CUE --",
    valid: "✓ LOCK CHIME",
    warning: "▲ WARN TONE",
    invalid: "✕ ERR BUZZ",
    completion: "★ CLEAR CHORD",
    victory: "★ FINAL CHORD"
  };
  let elapsedSeconds = 0;
  let elapsedAccumulator = 0;
  let currentLevel = 1;
  let level2Lane = null;
  let level2LaneLock = false;
  let conveyorScroll = 0;
  let finishTimer = null;
  let toast = null;
  let outcomeLocked = false;
  let outcome = null;
  let resultsShownCount = 0;
  let reversalCount = 0;
  let cableSwayFalls = 0;
  const stageProgress = {
    level1Cleared: false,
    level2Cleared: false,
    level1Summary: null,
    level2Summary: null
  };
  const resetMechanismValues = [
    { x: 365, y: 365, r: 18, mapped: false, active: true, state: "idle", resetState: "idle", linked: [1], shape: "sheave" },
    { x: 613, y: 305, r: 18, mapped: false, active: false, state: "idle", resetState: "idle", linked: [2], shape: "bolometer" },
    { x: 220, y: 235, r: 18, mapped: false, active: false, state: "idle", resetState: "idle", linked: [4], shape: "sheave" },
    { x: 718, y: 125, r: 18, mapped: false, active: false, state: "idle", resetState: "idle", linked: [6], shape: "bolometer" }
  ];
  const resetPlatformValues = [
    { x: 0, y: 446, w: 230, h: 94, shape: "conveyor", state: "idle", resetState: "idle", conveyor: 1, directionReset: 1 },
    { x: 270, y: 390, w: 190, h: 24, shape: "conveyor", state: "idle", resetState: "idle", conveyor: 1, directionReset: 1 },
    { x: 520, y: 330, w: 180, h: 24, shape: "conveyor", state: "idle", resetState: "idle", conveyor: -1, directionReset: -1 },
    { x: 755, y: 398, w: 205, h: 142, shape: "conveyor", state: "idle", resetState: "idle", conveyor: 1, directionReset: 1 },
    { x: 150, y: 260, w: 155, h: 22, shape: "conveyor", state: "idle", resetState: "idle", conveyor: -1, directionReset: -1 },
    { x: 390, y: 205, w: 170, h: 22, shape: "conveyor", state: "idle", resetState: "idle", conveyor: 1, directionReset: 1 },
    { x: 650, y: 150, w: 145, h: 22, shape: "conveyor", state: "idle", resetState: "idle", conveyor: -1, directionReset: -1 }
  ];
  const level2MechanismValues = [
    { x: 165, y: 320, r: 18, mapped: false, active: true, state: "idle", resetState: "idle", linked: [4], shape: "sheave" },
    { x: 365, y: 170, r: 18, mapped: false, active: true, state: "idle", resetState: "idle", linked: [5], shape: "bolometer" },
    { x: 595, y: 170, r: 18, mapped: false, active: true, state: "idle", resetState: "idle", linked: [6], shape: "sheave" },
    { x: 795, y: 320, r: 18, mapped: false, active: true, state: "idle", resetState: "idle", linked: [2], shape: "bolometer" }
  ];
  const level2PlatformValues = [
    { x: 0, y: 446, w: 210, h: 94, shape: "conveyor", state: "idle", resetState: "idle", conveyor: 1, directionReset: 1 },
    { x: 750, y: 446, w: 210, h: 94, shape: "conveyor", state: "idle", resetState: "idle", conveyor: -1, directionReset: -1 },
    { x: 285, y: 355, w: 160, h: 24, shape: "conveyor", state: "idle", resetState: "idle", conveyor: -1, directionReset: -1 },
    { x: 515, y: 355, w: 160, h: 24, shape: "conveyor", state: "idle", resetState: "idle", conveyor: 1, directionReset: 1 },
    { x: 80, y: 250, w: 180, h: 22, shape: "conveyor", state: "idle", resetState: "idle", conveyor: 1, directionReset: 1 },
    { x: 700, y: 250, w: 180, h: 22, shape: "conveyor", state: "idle", resetState: "idle", conveyor: -1, directionReset: -1 },
    { x: 305, y: 120, w: 120, h: 22, shape: "conveyor", state: "idle", resetState: "idle", conveyor: -1, directionReset: -1 },
    { x: 535, y: 120, w: 120, h: 22, shape: "conveyor", state: "idle", resetState: "idle", conveyor: 1, directionReset: 1 }
  ];
  const LEVEL_CONFIGS = {
    1: {
      id: 1,
      name: "CHAMBER SURVEY",
      difficulty: "calm",
      timeLimitSeconds: null,
      maxActivations: 12,
      reverseEvery: 3,
      splitLanes: false,
      darkChamberAlpha: 0,
      conveyorBaseSpeed: 0.55,
      windAmplitude: 0.38,
      retryButtonLabel: "RETRY SURVEY",
      hazard: null,
      winningRoute: [
        { x: 365, y: 365, note: "Map lower-left cable sheave" },
        { x: 613, y: 305, note: "Map lower-right bolometer" },
        { x: 220, y: 235, note: "Map mid-left cable sheave (3rd activation reverses conveyor)" },
        { x: 718, y: 125, note: "Map upper-right bolometer" }
      ],
      mechanisms: resetMechanismValues,
      platforms: resetPlatformValues
    },
    2: {
      id: 2,
      name: "DUAL-TARGET CHAMBER",
      difficulty: "medium",
      timeLimitSeconds: 36,
      maxActivations: 9,
      reverseEvery: 3,
      splitLanes: true,
      darkChamberAlpha: 0.68,
      conveyorBaseSpeed: 0.65,
      windAmplitude: 0.42,
      retryButtonLabel: "RETRY LEVEL 2",
      hazard: {
        standby: 1.5,
        warning: 1.8,
        active: 2.6,
        recovery: 2.4,
        conveyorMultiplier: 2.5,
        windMultiplier: 2.3
      },
      winningRoute: [
        { x: 165, y: 320, lane: "left", note: "Map left-lane lower sheave (locks left lane)" },
        { x: 365, y: 170, lane: "left", note: "Map left-lane upper bolometer" },
        { x: 365, y: 170, lane: "switch", note: "3rd activation reverses conveyor[4] and switches lane to right" },
        { x: 595, y: 170, lane: "right", note: "Map right-lane upper sheave" },
        { x: 795, y: 320, lane: "right", note: "Map right-lane lower bolometer" }
      ],
      mechanisms: level2MechanismValues,
      platforms: level2PlatformValues
    }
  };
  let hazard = createOpeningHazard(1);

  function getConfig(level = currentLevel) {
    return LEVEL_CONFIGS[level] || LEVEL_CONFIGS[1];
  }

  function cloneLevelConfig(level = currentLevel) {
    const cfg = getConfig(level);
    return {
      ...cfg,
      hazard: cfg.hazard ? { ...cfg.hazard } : null,
      winningRoute: cfg.winningRoute.map((step) => ({ ...step })),
      mechanisms: cfg.mechanisms.map((mechanism) => ({ ...mechanism, linked: [...mechanism.linked] })),
      platforms: cfg.platforms.map((platform) => ({ ...platform }))
    };
  }

  function createOpeningHazard(level) {
    const cfg = getConfig(level);
    if (!cfg.hazard) {
      return {
        phase: "off",
        phaseElapsed: 0,
        phaseDuration: 0,
        cycleCount: 0,
        blockedAttempts: 0,
        lastActionPhase: null,
        lastActionResult: null,
        conveyorMultiplier: 1,
        windMultiplier: 1
      };
    }
    return {
      phase: "standby",
      phaseElapsed: 0,
      phaseDuration: cfg.hazard.standby,
      cycleCount: 0,
      blockedAttempts: 0,
      lastActionPhase: null,
      lastActionResult: null,
      conveyorMultiplier: 1,
      windMultiplier: 1
    };
  }

  function loadInitialMute() {
    try {
      return typeof window.localStorage !== "undefined" && window.localStorage.getItem("g1314_muted") === "1";
    } catch {
      return false;
    }
  }

  function persistMute(value) {
    try {
      if (typeof window.localStorage !== "undefined") {
        window.localStorage.setItem("g1314_muted", value ? "1" : "0");
      }
    } catch {
      // ignore storage restrictions
    }
  }

  function updateMuteButton() {
    if (!muteButton) return;
    muteButton.setAttribute("aria-pressed", muted ? "true" : "false");
    muteButton.textContent = muted ? "MUTED" : "SOUND ON";
  }

  function setMuted(value) {
    muted = Boolean(value);
    persistMute(muted);
    updateMuteButton();
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function setCueBadge(kind, labelOverride = null, holdSeconds = 1.1) {
    if (!audioCueBadge) return;
    const dataCue = kind === "victory" ? "completion" : kind;
    audioCueBadge.dataset.cue = dataCue;
    audioCueBadge.textContent = labelOverride || CUE_LABELS[kind] || CUE_LABELS.idle;
    cueBadgeTimer = holdSeconds;
  }

  function unlockAudio() {
    audioUnlocked = true;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioCtx) {
      try {
        audioCtx = new AudioCtor();
      } catch {
        audioCtx = null;
        return null;
      }
    }
    if (audioCtx && audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
      try {
        const res = audioCtx.resume();
        if (res && typeof res.catch === "function") res.catch(() => {});
      } catch {
        // ignore resume failures
      }
    }
    return audioCtx;
  }

  function scheduleTone(context, { type, startOffset, duration, freqStart, freqEnd, gainPeak, filterFreq }) {
    const now = context.currentTime + startOffset;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== undefined && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    let tail = gain;
    if (filterFreq && typeof context.createBiquadFilter === "function") {
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(filterFreq, now);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    tail.connect(context.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function cueDefinition(kind, options = {}) {
    if (kind === "valid") {
      return [
        { type: "triangle", startOffset: 0, duration: 0.09, freqStart: 523.25, freqEnd: 523.25, gainPeak: 0.14 },
        { type: "triangle", startOffset: 0.08, duration: 0.14, freqStart: 783.99, freqEnd: 783.99, gainPeak: 0.16 }
      ];
    }
    if (kind === "warning") {
      const urgent = Boolean(options.urgent);
      return [
        { type: "square", startOffset: 0, duration: 0.1, freqStart: urgent ? 392 : 330, freqEnd: urgent ? 392 : 330, gainPeak: 0.08, filterFreq: 950 },
        { type: "square", startOffset: 0.13, duration: 0.12, freqStart: urgent ? 293.66 : 277.18, freqEnd: urgent ? 293.66 : 277.18, gainPeak: 0.09, filterFreq: 900 }
      ];
    }
    if (kind === "invalid") {
      return [
        { type: "sawtooth", startOffset: 0, duration: 0.15, freqStart: 190, freqEnd: 128, gainPeak: 0.09, filterFreq: 680 }
      ];
    }
    if (kind === "completion") {
      const notes = options.final
        ? [523.25, 659.25, 783.99, 1046.5]
        : [523.25, 659.25, 783.99];
      return notes.map((freq, index) => ({
        type: index === notes.length - 1 ? "triangle" : "sine",
        startOffset: index * 0.095,
        duration: index === notes.length - 1 ? 0.24 : 0.14,
        freqStart: freq,
        freqEnd: freq,
        gainPeak: 0.15
      }));
    }
    return [];
  }

  function playCue(kind, options = {}) {
    const badgeKey = kind === "completion" && options.final ? "victory" : kind;
    const hold = kind === "completion" ? 0 : 1.1;
    setCueBadge(badgeKey, options.urgent ? "▲ SURGE TONE" : null, hold);

    let played = false;
    const notes = cueDefinition(kind, options);
    if (!muted && audioUnlocked && audioCtx && audioCtx.state !== "closed" && notes.length) {
      try {
        notes.forEach((note) => scheduleTone(audioCtx, note));
        played = true;
      } catch {
        played = false;
      }
    }
    const record = {
      kind,
      final: Boolean(options.final),
      urgent: Boolean(options.urgent),
      muted,
      unlocked: audioUnlocked,
      played,
      noteCount: notes.length,
      visualCue: audioCueBadge ? audioCueBadge.dataset.cue : badgeKey,
      time: elapsedSeconds
    };
    lastAudioCue = record;
    audioCueCount += 1;
    audioCueLog.push(record);
    if (audioCueLog.length > 40) audioCueLog.shift();
    return record;
  }

  function showToast(text, color = "#70f4ff", duration = 1.2) {
    toast = { text, color, life: duration, maxLife: duration };
  }

  function updateHazardBanner() {
    if (!hazardBanner) return;
    const cfg = getConfig();
    if (!cfg.hazard) {
      hazardBanner.classList.add("hidden");
      hazardBanner.dataset.phase = "off";
      return;
    }
    hazardBanner.classList.remove("hidden");
    hazardBanner.dataset.phase = hazard.phase;
    const remaining = Math.max(0, hazard.phaseDuration - hazard.phaseElapsed);
    const ratio = hazard.phaseDuration > 0 ? Math.max(0, Math.min(1, remaining / hazard.phaseDuration)) : 0;
    const windowLeft = cfg.timeLimitSeconds !== null ? Math.max(0, cfg.timeLimitSeconds - elapsedSeconds) : null;
    const windowTag = windowLeft !== null ? `${windowLeft}s` : "--";
    const phaseMeta = {
      standby: { label: "STANDBY", cue: `SURGE INCOMING · WINDOW ${windowTag}` },
      warning: { label: "WARNING", cue: `SURGE IMMINENT · ${windowTag} LEFT` },
      active: { label: "ACTIVE", cue: "SENSOR JAMMED · BELTS SURGING" },
      recovery: { label: "RECOVERY", cue: `CLEAR WINDOW · MAP NOW (${windowTag})` }
    };
    const meta = phaseMeta[hazard.phase] || phaseMeta.standby;
    hazardPhaseLabel.textContent = meta.label;
    hazardCue.textContent = meta.cue;
    hazardCountdown.textContent = `${remaining.toFixed(1)}s`;
    hazardFill.style.width = `${ratio * 100}%`;
  }

  function advanceHazard(dtSeconds) {
    const cfg = getConfig();
    if (!cfg.hazard || dtSeconds <= 0) return;
    let remainingDt = dtSeconds;
    while (remainingDt > 0) {
      const timeToNext = hazard.phaseDuration - hazard.phaseElapsed;
      if (remainingDt < timeToNext) {
        hazard.phaseElapsed += remainingDt;
        remainingDt = 0;
      } else {
        remainingDt -= timeToNext;
        if (hazard.phase === "standby") {
          hazard.phase = "warning";
          hazard.phaseElapsed = 0;
          hazard.phaseDuration = cfg.hazard.warning;
          hazard.conveyorMultiplier = 1;
          hazard.windMultiplier = 1;
          playCue("warning");
          showToast(`WARNING · SURGE IN ${cfg.hazard.warning.toFixed(1)}s`, "#ffb347", 1.15);
        } else if (hazard.phase === "warning") {
          hazard.phase = "active";
          hazard.phaseElapsed = 0;
          hazard.phaseDuration = cfg.hazard.active;
          hazard.conveyorMultiplier = cfg.hazard.conveyorMultiplier;
          hazard.windMultiplier = cfg.hazard.windMultiplier;
          shake = Math.max(shake, 7);
          playCue("warning", { urgent: true });
          showToast("SURGE ACTIVE · SENSOR JAMMED", "#ff5b4d", 1.3);
        } else if (hazard.phase === "active") {
          hazard.phase = "recovery";
          hazard.phaseElapsed = 0;
          hazard.phaseDuration = cfg.hazard.recovery;
          hazard.cycleCount += 1;
          hazard.conveyorMultiplier = 1;
          hazard.windMultiplier = 1;
          showToast("RECOVERY WINDOW · CLEAR TO MAP", "#4ef2c3", 1.3);
        } else if (hazard.phase === "recovery") {
          hazard.phase = "warning";
          hazard.phaseElapsed = 0;
          hazard.phaseDuration = cfg.hazard.warning;
          hazard.conveyorMultiplier = 1;
          hazard.windMultiplier = 1;
          playCue("warning");
          showToast(`WARNING · NEXT SURGE IN ${cfg.hazard.warning.toFixed(1)}s`, "#ffb347", 1.15);
        } else {
          break;
        }
      }
    }
  }

  function nextReversePlatformIndices() {
    const cfg = getConfig();
    if (!starterComplete || activations % cfg.reverseEvery !== cfg.reverseEvery - 1) return new Set();
    const mechanismIndex = Math.floor(activations / cfg.reverseEvery) % mechanisms.length;
    return new Set(mechanisms[mechanismIndex].linked);
  }

  function resetWorld(level = currentLevel) {
    if (finishTimer !== null) {
      clearTimeout(finishTimer);
      finishTimer = null;
    }
    const cfg = getConfig(level);
    currentLevel = cfg.id;
    player = { x: 78, y: 406, w: 28, h: 38, vx: 0, vy: 0, grounded: false, facing: 1 };
    platforms = cfg.platforms.map((platform) => ({ ...platform }));
    mechanisms = cfg.mechanisms.map((mechanism) => ({
      ...mechanism,
      linked: [...mechanism.linked],
      angle: 0,
      spinVelocity: 0
    }));
    particles = [];
    markers = [];
    feedbackRings = [];
    beamPulse = null;
    invalidCue = null;
    activations = 0;
    mapped = 0;
    completed = false;
    outcomeLocked = false;
    outcome = null;
    resultsShownCount = 0;
    reversalCount = 0;
    cableSwayFalls = 0;
    if (currentLevel === 1) {
      stageProgress.level1Cleared = false;
      stageProgress.level2Cleared = false;
      stageProgress.level1Summary = null;
      stageProgress.level2Summary = null;
    } else {
      stageProgress.level2Cleared = false;
      stageProgress.level2Summary = null;
    }
    sensorFlash = 0;
    shake = 0;
    windPhase = 0;
    wind = 0;
    conveyorScroll = 0;
    toast = null;
    starterComplete = cfg.splitLanes;
    heatLevel = 0;
    nearestHeatDistance = Infinity;
    heatPanelTimer = 0;
    marker = null;
    activationInputHeld = false;
    elapsedSeconds = 0;
    elapsedAccumulator = 0;
    level2Lane = null;
    level2LaneLock = false;
    hazard = createOpeningHazard(currentLevel);
    heatReading.textContent = "HEAT --";
    if (heatPanel) heatPanel.dataset.state = "idle";
    if (heatMeterFill) {
      heatMeterFill.style.width = "0%";
      heatMeterFill.style.background = "#70f4ff";
    }
    windValue.textContent = "CALM";
    aim = { x: 620, y: 220 };
    sensorVisualAim = { x: 620, y: 220 };
    if (cfg.splitLanes) {
      starterHint.classList.add("hidden");
    } else {
      starterHint.classList.remove("hidden");
    }
    hideChecklist();
    setCueBadge("idle", null, 0);
    updateMuteButton();
    startButton.dataset.action = "start";
    if (nextButton) nextButton.hidden = true;
    if (playAgainButton) playAgainButton.hidden = true;
    updateHazardBanner();
    updateHud();
  }

  function hideChecklist() {
    if (!overlayChecklist) return;
    overlayChecklist.hidden = true;
    overlayChecklist.textContent = "";
  }

  function renderChecklist(checks) {
    if (!overlayChecklist) return;
    overlayChecklist.textContent = "";
    if (!checks || !checks.length) {
      overlayChecklist.hidden = true;
      return;
    }
    checks.forEach((item) => {
      const li = document.createElement("li");
      li.className = item.passed ? "pass" : "fail";
      const label = document.createElement("span");
      label.textContent = item.label;
      const badge = document.createElement("span");
      badge.className = "check-badge";
      badge.textContent = item.passed ? "PASS" : "MISS";
      li.appendChild(label);
      li.appendChild(badge);
      overlayChecklist.appendChild(li);
    });
    overlayChecklist.hidden = false;
  }

  function unmappedSourceSummary() {
    const missing = mechanisms.filter((mechanism) => !mechanism.mapped);
    if (!missing.length) return "none";
    const cfg = getConfig();
    return missing.map((mechanism) => {
      if (cfg.splitLanes) {
        const lane = mechanism.x < W / 2 ? "LEFT" : "RIGHT";
        return `${lane} (${mechanism.x}, ${mechanism.y})`;
      }
      return `(${mechanism.x}, ${mechanism.y})`;
    }).join(", ");
  }

  function evaluateVictory(level = currentLevel) {
    const cfg = getConfig(level);
    const totalSources = mechanisms.length;
    const missingCount = totalSources - mapped;
    const leftTotal = mechanisms.filter((m) => m.x < W / 2).length;
    const leftMapped = mechanisms.filter((m) => m.x < W / 2 && m.mapped).length;
    const rightTotal = mechanisms.filter((m) => m.x >= W / 2).length;
    const rightMapped = mechanisms.filter((m) => m.x >= W / 2 && m.mapped).length;

    const checks = [];
    if (cfg.id === 2) {
      checks.push({
        id: "stage1Cleared",
        label: "Stage 1 (dark chamber) cleared",
        passed: stageProgress.level1Cleared,
        detail: stageProgress.level1Cleared
          ? "Stage 1 completed."
          : "Stage 1 incomplete: clear Level 1 before claiming the final two-stage victory."
      });
    }
    checks.push({
      id: "allSourcesMapped",
      label: `All ${totalSources} heat sources mapped (${mapped} / ${totalSources})`,
      passed: mapped === totalSources,
      detail: mapped === totalSources
        ? "All chamber heat sources verified."
        : `${missingCount} heat source${missingCount === 1 ? "" : "s"} remained unmapped: ${unmappedSourceSummary()}.`
    });
    if (cfg.splitLanes) {
      checks.push({
        id: "bothLanesMapped",
        label: `Both split lanes mapped (L ${leftMapped}/${leftTotal}, R ${rightMapped}/${rightTotal})`,
        passed: leftMapped === leftTotal && rightMapped === rightTotal,
        detail: leftMapped === leftTotal && rightMapped === rightTotal
          ? "Both split lanes completed."
          : `Split-lane target incomplete (LEFT ${leftMapped}/${leftTotal}, RIGHT ${rightMapped}/${rightTotal}).`
      });
      checks.push({
        id: "reversalTriggered",
        label: `Every ${cfg.reverseEvery}rd activation reversal engaged (${reversalCount})`,
        passed: reversalCount >= 1,
        detail: reversalCount >= 1
          ? `Conveyor reversal triggered ${reversalCount} time${reversalCount === 1 ? "" : "s"}.`
          : `No 3rd-activation conveyor reversal triggered (0 / 1 required).`
      });
    }
    checks.push({
      id: "withinActivationLimit",
      label: `Within ${cfg.maxActivations}-activation limit (${activations} / ${cfg.maxActivations})`,
      passed: activations <= cfg.maxActivations,
      detail: activations <= cfg.maxActivations
        ? "Activation count within limit."
        : `Activation limit exceeded (${activations} / ${cfg.maxActivations}).`
    });
    if (cfg.timeLimitSeconds !== null) {
      checks.push({
        id: "withinTimeLimit",
        label: `Within ${cfg.timeLimitSeconds}s timing window (${elapsedSeconds}s / ${cfg.timeLimitSeconds}s)`,
        passed: elapsedSeconds < cfg.timeLimitSeconds,
        detail: elapsedSeconds < cfg.timeLimitSeconds
          ? "Finished inside the timing window."
          : `Timing window closed (${elapsedSeconds}s >= ${cfg.timeLimitSeconds}s limit).`
      });
    }
    if (cfg.hazard) {
      checks.push({
        id: "clearOfActiveSurge",
        label: "Final lock outside active surge blackout",
        passed: hazard.phase !== "active",
        detail: hazard.phase !== "active"
          ? `Cleared during ${hazard.phase} window.`
          : "Sensor jammed: final lock attempted during active surge interval."
      });
    }

    const failedChecks = checks.filter((check) => !check.passed);
    const passed = failedChecks.length === 0;
    const isFinalVictory = cfg.id === 2 && passed;
    const reason = passed
      ? isFinalVictory
        ? `Both tramway stages cleared in ${activations} / ${cfg.maxActivations} activations (${elapsedSeconds}s / ${cfg.timeLimitSeconds}s, ${reversalCount} conveyor reversal${reversalCount === 1 ? "" : "s"}).`
        : `All ${totalSources} hidden heat sources mapped in ${activations} activations while avoiding crosswind cable sway.`
      : failedChecks.map((check) => check.detail).join(" ");

    return {
      passed,
      level: cfg.id,
      isFinalVictory,
      checks,
      failedChecks,
      reason
    };
  }

  function showOutcome(type, title, reason, checks, buttonLabel, showNext, options = {}) {
    if (outcomeLocked) return false;
    outcomeLocked = true;
    running = false;
    completed = type === "stage_clear" || type === "final_victory";
    flowState = type === "final_victory" ? "victory" : type === "stage_clear" ? "stage_clear" : "loss";
    resultsShownCount += 1;
    outcome = {
      type,
      title,
      reason,
      level: currentLevel,
      checks: checks.map((check) => ({ ...check })),
      resultCount: resultsShownCount,
      elapsedSeconds,
      activations,
      mapped
    };
    elapsedTime.textContent = getConfig().timeLimitSeconds !== null
      ? `${formatElapsed(elapsedSeconds)} / ${formatElapsed(getConfig().timeLimitSeconds)}`
      : formatElapsed(elapsedSeconds);
    overlayTitle.textContent = title;
    overlayText.textContent = reason;
    renderChecklist(checks);
    startButton.textContent = buttonLabel;
    startButton.dataset.action = options.primaryAction || "retry";
    nextButton.hidden = !showNext;
    if (playAgainButton) playAgainButton.hidden = !options.showPlayAgain;
    overlay.classList.remove("hidden");
    return true;
  }

  function failLevel(title, exactReason) {
    if (outcomeLocked || finishTimer !== null) return false;
    const cfg = getConfig();
    const evaluation = evaluateVictory(cfg.id);
    return showOutcome("failure", title, exactReason, evaluation.checks, cfg.retryButtonLabel, false, {
      primaryAction: "retry",
      showPlayAgain: cfg.id === 2
    });
  }

  function updateHud() {
    const cfg = getConfig();
    sourceCount.textContent = `${mapped} / ${mechanisms.length}`;
    activationCount.textContent = cfg.id === 1
      ? activations
      : `${activations} / ${cfg.maxActivations}`;
    progressFill.style.width = `${(mapped / mechanisms.length) * 100}%`;
    elapsedTime.textContent = cfg.timeLimitSeconds !== null
      ? `${formatElapsed(elapsedSeconds)} / ${formatElapsed(cfg.timeLimitSeconds)}`
      : formatElapsed(elapsedSeconds);
  }

  function level2ConstraintStatus() {
    return currentLevel === 2
      ? `DUAL-LANE ${level2Lane ? level2Lane.toUpperCase() : "SELECT"}`
      : "DUAL-LANE OFF";
  }

  function hudSnapshot() {
    return {
      sources: `${mapped} / ${mechanisms.length}`,
      activations,
      elapsed: formatElapsed(elapsedSeconds),
      progress: mapped / mechanisms.length
    };
  }

  function formatElapsed(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  }

  function pointerToCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * W / rect.width,
      y: (event.clientY - rect.top) * H / rect.height
    };
  }

  function startGame() {
    resetWorld(1);
    keys.clear();
    lastTime = 0;
    running = true;
    flowState = "playing";
    overlay.classList.add("hidden");
    startLoop();
    canvas.focus();
  }

  function startLevel2() {
    resetWorld(2);
    keys.clear();
    lastTime = 0;
    running = true;
    flowState = "playing";
    starterComplete = true;
    level2Lane = null;
    level2LaneLock = false;
    mechanisms.forEach((mechanism) => { mechanism.active = true; });
    starterHint.classList.add("hidden");
    overlay.classList.add("hidden");
    nextButton.hidden = true;
    if (playAgainButton) playAgainButton.hidden = true;
    startLoop();
    canvas.focus();
  }

  function playAgain() {
    resetWorld(1);
    keys.clear();
    lastTime = 0;
    starterComplete = false;
    starterHint.classList.remove("hidden");
    overlayTitle.textContent = "Map the hidden heat.";
    overlayText.textContent = "Use A/D or arrows to move, Space to jump, and aim the radiant sensor with the mouse. Click or press F to activate a cable sheave. Every third activation reverses adjacent conveyors. Map all four sources to win; press R at any time for a clean retry.";
    startButton.textContent = "START SURVEY";
    startButton.dataset.action = "start";
    running = true;
    flowState = "playing";
    overlay.classList.add("hidden");
    nextButton.hidden = true;
    if (playAgainButton) playAgainButton.hidden = true;
    startLoop();
    canvas.focus();
  }

  function finishGame() {
    finishTimer = null;
    if (outcomeLocked) return;
    const cfg = getConfig();
    const evaluation = evaluateVictory(cfg.id);
    if (!evaluation.passed) {
      showOutcome(
        "failure",
        "VICTORY CONDITIONS NOT MET",
        `Victory denied: ${evaluation.reason}`,
        evaluation.checks,
        cfg.retryButtonLabel,
        false,
        { primaryAction: "retry", showPlayAgain: cfg.id === 2 }
      );
      return;
    }
    if (cfg.id === 1) {
      stageProgress.level1Cleared = true;
      stageProgress.level1Summary = { activations, elapsedSeconds, cableSwayFalls };
      playCue("completion", { final: false });
      showOutcome(
        "stage_clear",
        "CHAMBER MAP COMPLETE",
        `${evaluation.reason} Next brief — Dual Targets: map hidden heat sources across split lanes while every third activation reverses adjacent conveyor directions under tighter ${getConfig(2).timeLimitSeconds}s timing.`,
        evaluation.checks,
        "RETRY LEVEL 1",
        true,
        { primaryAction: "retry", showPlayAgain: false }
      );
      return;
    }
    stageProgress.level2Cleared = true;
    stageProgress.level2Summary = { activations, elapsedSeconds, reversalCount, blockedAttempts: hazard.blockedAttempts, cableSwayFalls };
    playCue("completion", { final: true });
    showOutcome(
      "final_victory",
      "FINAL VICTORY · BOTH STAGES CLEARED",
      `${evaluation.reason} (${hazard.cycleCount} surge cycle${hazard.cycleCount === 1 ? "" : "s"}, ${hazard.blockedAttempts} jammed).`,
      evaluation.checks,
      "PLAY AGAIN",
      false,
      { primaryAction: "play-again", showPlayAgain: false }
    );
  }

  function retryGame() {
    const reason = missionReason();
    resetWorld(currentLevel);
    lastTime = 0;
    if (currentLevel === 2) {
      starterComplete = true;
      mechanisms.forEach((mechanism) => { mechanism.active = true; });
      starterHint.classList.add("hidden");
    } else {
      starterComplete = false;
      starterHint.classList.remove("hidden");
    }
    running = true;
    flowState = "playing";
    overlayTitle.textContent = "SURVEY RESTARTED";
    overlayText.textContent = `${reason} The opening arrangement has been restored.`;
    overlay.classList.add("hidden");
    startLoop();
    canvas.focus();
  }

  function retryReason() {
    return missionReason();
  }

  function openingArrangement(level = currentLevel) {
    const cfg = getConfig(level);
    return {
      level: cfg.id,
      player: { x: 78, y: 406, w: 28, h: 38, vx: 0, vy: 0, grounded: false, facing: 1 },
      platforms: cfg.platforms.map((platform) => ({ ...platform })),
      mechanisms: cfg.mechanisms.map((mechanism) => ({ ...mechanism, linked: [...mechanism.linked] })),
      activations: 0,
      mapped: 0,
      elapsedSeconds: 0,
      starterComplete: cfg.splitLanes,
      level2Lane: null,
      hazard: createOpeningHazard(cfg.id),
      aim: { x: 620, y: 220 }
    };
  }

  function arrangementMatchesOpening(level = currentLevel) {
    const expected = openingArrangement(level);
    const baseMatch = (
      currentLevel === expected.level &&
      player.x === expected.player.x &&
      player.y === expected.player.y &&
      activations === expected.activations &&
      mapped === expected.mapped &&
      elapsedSeconds === expected.elapsedSeconds &&
      starterComplete === expected.starterComplete &&
      platforms.length === expected.platforms.length &&
      platforms.every((platform, index) => platform.conveyor === expected.platforms[index].conveyor) &&
      mechanisms.length === expected.mechanisms.length &&
      mechanisms.every((mechanism, index) =>
        mechanism.x === expected.mechanisms[index].x &&
        mechanism.y === expected.mechanisms[index].y &&
        mechanism.mapped === expected.mechanisms[index].mapped &&
        mechanism.active === expected.mechanisms[index].active
      )
    );
    if (!baseMatch) return false;
    if (!getConfig(level).hazard) return true;
    return (
      level2Lane === null &&
      level2LaneLock === false &&
      hazard.phase === expected.hazard.phase &&
      hazard.phaseElapsed === 0 &&
      hazard.cycleCount === 0 &&
      hazard.blockedAttempts === 0 &&
      hazard.conveyorMultiplier === 1 &&
      hazard.windMultiplier === 1
    );
  }

  window.G1314 = {
    resetWorld,
    startGame,
    startLevel2,
    retryGame,
    playAgain,
    openingArrangement,
    arrangementMatchesOpening,
    getLevelConfig: cloneLevelConfig,
    getVictoryCheck: evaluateVictory,
    getOutcome: () => outcome ? { ...outcome, checks: outcome.checks.map((check) => ({ ...check })) } : null,
    getFlowState: () => flowState,
    isTutorialVisible: () => !starterHint.classList.contains("hidden"),
    getLoopStats: () => ({
      loopRunning,
      loopStartCount,
      frameCount,
      hasPendingRaf: rafId !== null,
      hasPendingFinishTimer: finishTimer !== null
    }),
    getStageProgress: () => ({
      ...stageProgress,
      reversalCount,
      cableSwayFalls,
      resultsShownCount
    }),
    getHeatLevel: () => heatLevel,
    getHeatDistance: () => nearestHeatDistance,
    getMarker: () => marker ? { ...marker } : null,
    getMarkers: () => markers.map((entry) => ({ ...entry })),
    isReducedMotion: () => reducedMotion,
    isMuted: () => muted,
    setMuted,
    toggleMute,
    getAudioState: () => ({
      unlocked: audioUnlocked,
      muted,
      contextState: audioCtx ? audioCtx.state : "none",
      lastCue: lastAudioCue ? { ...lastAudioCue } : null,
      cueCount: audioCueCount,
      cueLog: audioCueLog.map((entry) => ({ ...entry })),
      visualCue: audioCueBadge ? audioCueBadge.dataset.cue : "idle"
    }),
    getMotionState: () => ({
      reducedMotion,
      aim: { ...aim },
      visualAim: { ...sensorVisualAim },
      gridCell: {
        x: Math.floor(aim.x / sensorGridSize) * sensorGridSize,
        y: Math.floor(aim.y / sensorGridSize) * sensorGridSize,
        size: sensorGridSize
      },
      feedbackRingCount: feedbackRings.length,
      hasInvalidCue: Boolean(invalidCue),
      hasBeamPulse: Boolean(beamPulse),
      mechanisms: mechanisms.map(({ x, y, r, angle, spinVelocity, state, mapped: isMapped }) => ({
        x, y, r, angle, spinVelocity, state, mapped: isMapped
      }))
    }),
    getHud: hudSnapshot,
    getWorld: () => ({
      player: { ...player },
      platforms: platforms.map((platform) => ({ ...platform })),
      mechanisms: mechanisms.map((mechanism) => ({ ...mechanism, linked: [...mechanism.linked] })),
      aim: { ...aim }
    }),
    getRetryReason: retryReason,
    getLevel: () => currentLevel,
    getLevel2Lane: () => level2Lane,
    getLevel2Constraint: level2ConstraintStatus,
    getHazardState: () => {
      const cfg = getConfig();
      return {
        ...hazard,
        phaseRemaining: Math.max(0, hazard.phaseDuration - hazard.phaseElapsed),
        timeRemaining: cfg.timeLimitSeconds !== null ? Math.max(0, cfg.timeLimitSeconds - elapsedSeconds) : null,
        activationsRemaining: Math.max(0, cfg.maxActivations - activations)
      };
    },
    isRunning: () => running,
    isCompleted: () => completed,
    getActivationState: () => ({
      activations,
      mapped,
      mechanisms: mechanisms.map(({ x, y, r, mapped: isMapped, active, state }) => ({ x, y, r, mapped: isMapped, active, state }))
    })
  };

  function reverseAdjacentConveyors(index) {
    const target = mechanisms[index];
    target.linked.forEach((platformIndex) => {
      platforms[platformIndex].conveyor *= -1;
    });
  }

  function isPointInMechanism(x, y, mechanism) {
    return Math.hypot(x - mechanism.x, y - mechanism.y) <= mechanism.r;
  }

  function mechanismState(mechanism) {
    if (mechanism.mapped) return "completed";
    const selected = isPointInMechanism(aim.x, aim.y, mechanism);
    return selected && mechanism.active ? "selected" : "idle";
  }

  function nearestSourceDistance() {
    const available = mechanisms.filter((mechanism) => mechanism.active && !mechanism.mapped);
    if (!available.length) return Infinity;
    return Math.min(...available.map((mechanism) => Math.hypot(aim.x - mechanism.x, aim.y - mechanism.y)));
  }

  function setHeatPanelState(state, duration = 0.55) {
    if (heatPanel) heatPanel.dataset.state = state;
    heatPanelTimer = state === "idle" ? 0 : duration;
  }

  function updateHeatReading() {
    const distance = nearestSourceDistance();
    nearestHeatDistance = distance;
    heatLevel = distance === Infinity ? 0 : Math.max(0, Math.round(100 * (1 - distance / 420)));
    heatReading.textContent = `HEAT ${String(heatLevel).padStart(3, "0")}°`;
    if (heatMeterFill) {
      heatMeterFill.style.width = `${heatLevel}%`;
      heatMeterFill.style.background = heatLevel >= 85
        ? "#4ef2c3"
        : heatLevel >= 45
          ? "#ffb347"
          : "#70f4ff";
    }
  }

  function placeMarker() {
    const nearest = mechanisms
      .filter((mechanism) => mechanism.active)
      .sort((a, b) => Math.hypot(aim.x - a.x, aim.y - a.y) - Math.hypot(aim.x - b.x, aim.y - b.y))[0];
    if (!nearest) return false;
    const distance = Math.hypot(aim.x - nearest.x, aim.y - nearest.y);
    const placed = {
      x: aim.x,
      y: aim.y,
      sourceX: nearest.x,
      sourceY: nearest.y,
      distance,
      verified: isPointInMechanism(aim.x, aim.y, nearest),
      blocked: false,
      wrongLane: false,
      age: 0
    };
    marker = placed;
    markers.push(placed);
    return placed.verified;
  }

  function mechanismHitBySensor() {
    const hit = mechanisms.findIndex((mechanism) =>
      mechanism.active && isPointInMechanism(aim.x, aim.y, mechanism)
    );
    return hit === -1 ? null : hit;
  }

  function triggerSuccessCue(mechanism) {
    mechanism.spinVelocity = reducedMotion ? 0 : 0.52;
    feedbackRings.push({
      x: mechanism.x,
      y: mechanism.y,
      r: mechanism.r,
      maxR: mechanism.r + 32,
      life: 0.65,
      maxLife: 0.65,
      kind: "success"
    });
    beamPulse = { progress: 0, kind: "success", tx: mechanism.x, ty: mechanism.y };
    setHeatPanelState("success", 0.55);
  }

  function triggerInvalidCue(kind, x = aim.x, y = aim.y) {
    invalidCue = {
      x,
      y,
      kind,
      life: 0.55,
      maxLife: 0.55
    };
    feedbackRings.push({
      x,
      y,
      r: 8,
      maxR: 30,
      life: 0.45,
      maxLife: 0.45,
      kind: "invalid"
    });
    beamPulse = { progress: 0, kind: "invalid", tx: x, ty: y };
    setHeatPanelState("invalid", 0.5);
  }

  function level2TargetRule(mechanism) {
    if (currentLevel !== 2) return true;
    const lane = mechanism.x < W / 2 ? "left" : "right";
    if (level2Lane === null) {
      level2Lane = lane;
      level2LaneLock = true;
      return true;
    }
    return lane === level2Lane;
  }

  function switchLevel2Lane() {
    if (currentLevel !== 2 || level2Lane === null) return;
    level2Lane = level2Lane === "left" ? "right" : "left";
  }

  function spawnBurst(x, y, count, color = "#70f4ff") {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * (1 + Math.random() * 3),
        vy: Math.sin(angle) * (1 + Math.random() * 3),
        life: 40,
        color
      });
    }
  }

  function activateSensor() {
    if (!running || outcomeLocked || finishTimer !== null || activationInputHeld) return;
    activationInputHeld = true;
    placeMarker();
    const hit = mechanismHitBySensor();
    const hazardBlocked = currentLevel === 2 && hazard.phase === "active";
    const actionPhase = hazard.phase;

    activations += 1;
    sensorFlash = 12;
    shake = reducedMotion ? 0 : 4;

    if (hazardBlocked) {
      hazard.blockedAttempts += 1;
      hazard.lastActionPhase = actionPhase;
      hazard.lastActionResult = "blocked";
      if (marker) {
        marker.verified = false;
        marker.blocked = true;
      }
      sensorFlash = 18;
      shake = reducedMotion ? 0 : 8;
      triggerInvalidCue("blocked", aim.x, aim.y);
      playCue("invalid");
      spawnBurst(aim.x, aim.y, reducedMotion ? 6 : 16, "#ff5b4d");
      showToast("JAMMED! WAIT FOR RECOVERY", "#ff5b4d", 1.25);
    } else if (hit !== null) {
      const mechanism = mechanisms[hit];
      const targetAllowed = level2TargetRule(mechanism);
      if (!mechanism.mapped && targetAllowed) {
        if (marker) {
          marker.verified = true;
          marker.blocked = false;
          marker.wrongLane = false;
          marker.sourceX = mechanism.x;
          marker.sourceY = mechanism.y;
          marker.distance = Math.hypot(marker.x - mechanism.x, marker.y - mechanism.y);
        }
        mechanism.mapped = true;
        mechanism.state = "completed";
        mapped += 1;
        hazard.lastActionPhase = actionPhase;
        hazard.lastActionResult = "mapped";
        if (!starterComplete) {
          starterComplete = true;
          starterHint.classList.add("hidden");
          mechanisms.forEach((item, index) => {
            if (index > 0) item.active = true;
          });
        }
        triggerSuccessCue(mechanism);
        playCue("valid");
        spawnBurst(mechanism.x, mechanism.y, reducedMotion ? 8 : 24, "#4ef2c3");
        if (currentLevel === 2) {
          showToast(
            actionPhase === "recovery" ? "MAPPED IN RECOVERY WINDOW" : "HEAT SOURCE VERIFIED",
            actionPhase === "recovery" ? "#4ef2c3" : "#70f4ff",
            1.1
          );
        }
      } else if (!targetAllowed) {
        if (marker) {
          marker.verified = false;
          marker.blocked = false;
          marker.wrongLane = true;
        }
        hazard.lastActionPhase = actionPhase;
        hazard.lastActionResult = "wrong-lane";
        sensorFlash = 16;
        shake = reducedMotion ? 0 : 6;
        triggerInvalidCue("wrong-lane", aim.x, aim.y);
        playCue("invalid");
        showToast(`WRONG LANE · USE ${level2Lane.toUpperCase()}`, "#ffb347", 1.25);
      } else {
        if (marker) marker.verified = false;
        hazard.lastActionPhase = actionPhase;
        hazard.lastActionResult = "already-mapped";
        triggerInvalidCue("already-mapped", aim.x, aim.y);
        playCue("invalid");
      }
    } else {
      if (marker) marker.verified = false;
      hazard.lastActionPhase = actionPhase;
      hazard.lastActionResult = "miss";
      triggerInvalidCue("miss", aim.x, aim.y);
      playCue("invalid");
    }

    const cfg = getConfig();
    if (starterComplete && activations % cfg.reverseEvery === 0) {
      reverseAdjacentConveyors((activations / cfg.reverseEvery - 1) % mechanisms.length);
      reversalCount += 1;
      if (cfg.splitLanes) switchLevel2Lane();
      shake = reducedMotion ? 0 : 10;
      const reversalNote = cfg.splitLanes && level2Lane
        ? `CONVEYORS REVERSED · LANE: ${level2Lane.toUpperCase()}`
        : "CONVEYORS REVERSED";
      showToast(reversalNote, hazardBlocked ? "#ff5b4d" : "#ffb347", 1.35);
    }

    updateHud();
    if (mapped === mechanisms.length) {
      if (finishTimer === null) {
        finishTimer = setTimeout(finishGame, 650);
      }
      return;
    }
    if (activations >= cfg.maxActivations) {
      const remaining = mechanisms.length - mapped;
      const exactReason = cfg.splitLanes
        ? `Activation limit reached (${activations} / ${cfg.maxActivations}): ${remaining} heat source${remaining === 1 ? "" : "s"} remained unmapped (${unmappedSourceSummary()}).`
        : `Activation limit reached (${activations} / ${cfg.maxActivations}): ${remaining} hidden heat source${remaining === 1 ? "" : "s"} remained unmapped (${unmappedSourceSummary()}).`;
      failLevel("SURVEY LIMIT REACHED", exactReason);
      return;
    }
  }

  function missionReason() {
    if (outcome && outcome.reason) return outcome.reason;
    const cfg = getConfig();
    if (mapped === mechanisms.length) {
      const evaluation = evaluateVictory(cfg.id);
      return evaluation.reason;
    }
    if (activations >= cfg.maxActivations) {
      return `Survey halted: ${cfg.maxActivations} activations used with ${mechanisms.length - mapped} source(s) unmapped (${unmappedSourceSummary()}).`;
    }
    return "Survey reset: the chamber survey restarted from its opening arrangement.";
  }

  function releaseSensorActivation() {
    activationInputHeld = false;
  }

  function moveSensorAim(direction) {
    const offsets = {
      ArrowLeft: [-sensorGridSize, 0],
      ArrowRight: [sensorGridSize, 0],
      ArrowUp: [0, -sensorGridSize],
      ArrowDown: [0, sensorGridSize]
    };
    const [dx, dy] = offsets[direction];
    aim.x = Math.max(0, Math.min(W, aim.x + dx));
    aim.y = Math.max(0, Math.min(H, aim.y + dy));
  }

  function update(dt) {
    if (!running || outcomeLocked) return;
    const cfg = getConfig();
    const step = Math.min(dt / 16.667, 2);
    const dtSeconds = (step * 16.667) / 1000;
    if (cfg.timeLimitSeconds !== null && finishTimer === null && elapsedSeconds >= cfg.timeLimitSeconds && mapped < mechanisms.length) {
      const remaining = mechanisms.length - mapped;
      failLevel(
        "TIMING WINDOW CLOSED",
        `Timing window closed (${cfg.timeLimitSeconds}s limit): ${remaining} heat source${remaining === 1 ? "" : "s"} remained unmapped (${unmappedSourceSummary()}).`
      );
      return;
    }
    elapsedAccumulator += dt;
    if (elapsedAccumulator >= 1000) {
      elapsedSeconds += Math.floor(elapsedAccumulator / 1000);
      elapsedAccumulator %= 1000;
      updateHud();
    }
    if (cfg.hazard && finishTimer === null) {
      advanceHazard(dtSeconds);
      updateHazardBanner();
    }
    updateHeatReading();
    if (reducedMotion) {
      sensorVisualAim.x = aim.x;
      sensorVisualAim.y = aim.y;
    } else {
      const ease = 1 - Math.exp(-0.28 * step);
      sensorVisualAim.x += (aim.x - sensorVisualAim.x) * ease;
      sensorVisualAim.y += (aim.y - sensorVisualAim.y) * ease;
    }
    windPhase += 0.018 * step * hazard.windMultiplier;
    wind = Math.sin(windPhase) * cfg.windAmplitude * hazard.windMultiplier;
    windValue.textContent = hazard.phase === "active"
      ? "GUST"
      : Math.abs(wind) > .28 ? "SWAY" : "CALM";
    if (!reducedMotion) {
      conveyorScroll += 0.72 * hazard.conveyorMultiplier * step;
    }
    mechanisms.forEach((mechanism) => {
      if (reducedMotion) {
        mechanism.spinVelocity = 0;
        return;
      }
      const ambientRate = mechanism.mapped ? 0.032 : mechanism.active ? 0.016 : 0.004;
      mechanism.angle += (ambientRate + mechanism.spinVelocity) * step;
      mechanism.spinVelocity *= Math.pow(0.91, step);
      if (mechanism.spinVelocity < 0.002) mechanism.spinVelocity = 0;
    });
    markers.forEach((entry) => {
      entry.age += dtSeconds;
    });
    feedbackRings = feedbackRings.filter((ring) => {
      ring.life -= dtSeconds;
      return ring.life > 0;
    });
    if (beamPulse) {
      beamPulse.progress += dtSeconds * (reducedMotion ? 5 : 3.2);
      if (beamPulse.progress >= 1) beamPulse = null;
    }
    if (invalidCue) {
      invalidCue.life -= dtSeconds;
      if (invalidCue.life <= 0) invalidCue = null;
    }
    if (heatPanelTimer > 0) {
      heatPanelTimer -= dtSeconds;
      if (heatPanelTimer <= 0 && heatPanel) {
        heatPanelTimer = 0;
        heatPanel.dataset.state = "idle";
      }
    }
    if (cueBadgeTimer > 0) {
      cueBadgeTimer -= dtSeconds;
      if (cueBadgeTimer <= 0) {
        cueBadgeTimer = 0;
        setCueBadge("idle", null, 0);
      }
    }

    const direction = (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) - (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0);
    player.vx = direction * 3.4;
    if (direction) player.facing = direction;
    player.vy += gravity * step;
    player.x += (player.vx + wind) * step;
    player.y += player.vy * step;
    player.x = Math.max(0, Math.min(W - player.w, player.x));

    player.grounded = false;
    platforms.forEach((platform) => {
      const previousBottom = player.y + player.h - player.vy * step;
      if (
        player.x + player.w > platform.x &&
        player.x < platform.x + platform.w &&
        previousBottom <= platform.y + 2 &&
        player.y + player.h >= platform.y &&
        player.vy >= 0
      ) {
        player.y = platform.y - player.h;
        player.vy = 0;
        player.grounded = true;
        player.x += platform.conveyor * cfg.conveyorBaseSpeed * hazard.conveyorMultiplier * step;
      }
    });
    player.x = Math.max(0, Math.min(W - player.w, player.x));

    if (player.y > H + 80) {
      cableSwayFalls += 1;
      player.x = 78;
      player.y = 406;
      player.vx = 0;
      player.vy = 0;
    }
    particles = particles.filter((particle) => {
      particle.x += particle.vx * step;
      particle.y += particle.vy * step;
      particle.vy += .04 * step;
      particle.life -= step;
      return particle.life > 0;
    });
    if (toast) {
      toast.life -= dtSeconds;
      if (toast.life <= 0) toast = null;
    }
    sensorFlash = Math.max(0, sensorFlash - step);
    shake = reducedMotion ? 0 : Math.max(0, shake - step);
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, "#07131c");
    gradient.addColorStop(1, "#02070b");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#102735";
    ctx.beginPath();
    ctx.moveTo(0, 270);
    ctx.lineTo(130, 165);
    ctx.lineTo(240, 250);
    ctx.lineTo(340, 120);
    ctx.lineTo(470, 230);
    ctx.lineTo(610, 90);
    ctx.lineTo(780, 220);
    ctx.lineTo(960, 130);
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.fill();

    ctx.fillStyle = "#071219";
    ctx.beginPath();
    ctx.moveTo(0, 355);
    ctx.lineTo(105, 302);
    ctx.lineTo(220, 350);
    ctx.lineTo(335, 270);
    ctx.lineTo(470, 336);
    ctx.lineTo(590, 285);
    ctx.lineTo(735, 355);
    ctx.lineTo(860, 290);
    ctx.lineTo(960, 330);
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.fill();

    ctx.fillStyle = "rgba(112,244,255,.035)";
    for (let x = 22; x < W; x += 84) {
      ctx.fillRect(x, 112 + (x % 3) * 20, 1, 180);
    }

    ctx.strokeStyle = "rgba(112,244,255,.12)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 70, H);
      ctx.stroke();
    }
  }

  function drawCable() {
    const sway = reducedMotion ? 0 : Math.sin(windPhase * 2) * 12;
    ctx.strokeStyle = "#526a74";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(60, 85);
    ctx.quadraticCurveTo(480, 70 + sway, 900, 92);
    ctx.stroke();
    ctx.strokeStyle = "rgba(112,244,255,.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(60, 88);
    ctx.quadraticCurveTo(480, 73 + sway, 900, 95);
    ctx.stroke();

    ctx.fillStyle = "#7f9ba6";
    ctx.fillRect(52, 76, 16, 22);
    ctx.fillRect(892, 82, 16, 22);
    ctx.fillStyle = "#d5edf2";
    ctx.fillRect(58, 80, 4, 4);
    ctx.fillRect(898, 86, 4, 4);
  }

  function drawSplitLaneOverlay() {
    if (currentLevel !== 2) return;
    ctx.save();
    if (level2Lane === "left") {
      ctx.fillStyle = "rgba(112, 244, 255, 0.045)";
      ctx.fillRect(0, 0, W / 2, H);
    } else if (level2Lane === "right") {
      ctx.fillStyle = "rgba(255, 179, 71, 0.045)";
      ctx.fillRect(W / 2, 0, W / 2, H);
    }
    const dividerColor = hazard.phase === "active"
      ? "rgba(255, 91, 77, 0.85)"
      : hazard.phase === "warning"
        ? "rgba(255, 179, 71, 0.8)"
        : hazard.phase === "recovery"
          ? "rgba(78, 242, 195, 0.55)"
          : "rgba(112, 244, 255, 0.3)";
    ctx.strokeStyle = dividerColor;
    ctx.lineWidth = hazard.phase === "warning" || hazard.phase === "active" ? 2.5 : 1.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(W / 2, 62);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    ctx.setLineDash([]);

    if (hazard.phase === "warning") {
      const pulse = 0.45 + 0.55 * Math.abs(Math.sin(hazard.phaseElapsed * 10));
      ctx.strokeStyle = `rgba(255, 179, 71, ${pulse})`;
      ctx.lineWidth = 2;
      for (let y = 90; y < H - 30; y += 54) {
        ctx.beginPath();
        ctx.moveTo(W / 2 - 9, y);
        ctx.lineTo(W / 2, y + 9);
        ctx.lineTo(W / 2 + 9, y);
        ctx.stroke();
      }
    }

    ctx.font = "700 11px Segoe UI";
    ctx.fillStyle = level2Lane === "left" ? "#70f4ff" : "rgba(176, 210, 222, 0.55)";
    ctx.fillText(level2Lane === "left" ? "LEFT LANE · ACTIVE" : "LEFT LANE", 18, 28);
    ctx.textAlign = "right";
    ctx.fillStyle = level2Lane === "right" ? "#ffb347" : "rgba(176, 210, 222, 0.55)";
    ctx.fillText(level2Lane === "right" ? "RIGHT LANE · ACTIVE" : "RIGHT LANE", W - 18, 28);
    ctx.restore();
  }

  function drawDarkChamberShroud() {
    const cfg = getConfig();
    if (!cfg.hazard || hazard.phase !== "active" || cfg.darkChamberAlpha <= 0) return;
    ctx.save();
    ctx.fillStyle = `rgba(3, 6, 10, ${cfg.darkChamberAlpha})`;
    ctx.fillRect(0, 0, W, H);
    const playerCx = player.x + player.w / 2;
    const playerCy = player.y + player.h / 2;
    const glow = ctx.createRadialGradient(playerCx, playerCy, 14, playerCx, playerCy, 130);
    glow.addColorStop(0, "rgba(255, 120, 90, 0.16)");
    glow.addColorStop(1, "rgba(255, 91, 77, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(playerCx, playerCy, 130, 0, Math.PI * 2);
    ctx.fill();

    const aimGlow = ctx.createRadialGradient(aim.x, aim.y, 10, aim.x, aim.y, 92);
    aimGlow.addColorStop(0, "rgba(255, 91, 77, 0.22)");
    aimGlow.addColorStop(1, "rgba(255, 91, 77, 0)");
    ctx.fillStyle = aimGlow;
    ctx.beginPath();
    ctx.arc(aim.x, aim.y, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHazardFrame() {
    if (currentLevel !== 2) return;
    ctx.save();
    if (hazard.phase === "warning") {
      const alpha = 0.25 + 0.35 * Math.abs(Math.sin(hazard.phaseElapsed * 9));
      ctx.strokeStyle = `rgba(255, 179, 71, ${alpha})`;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);
    } else if (hazard.phase === "active") {
      const alpha = 0.55 + 0.35 * Math.abs(Math.sin(hazard.phaseElapsed * 14));
      ctx.strokeStyle = `rgba(255, 91, 77, ${alpha})`;
      ctx.lineWidth = 9;
      ctx.strokeRect(4.5, 4.5, W - 9, H - 9);
    } else if (hazard.phase === "recovery") {
      const alpha = 0.22 + 0.18 * Math.abs(Math.sin(hazard.phaseElapsed * 4));
      ctx.strokeStyle = `rgba(78, 242, 195, ${alpha})`;
      ctx.lineWidth = 5;
      ctx.strokeRect(2.5, 2.5, W - 5, H - 5);
    }
    ctx.restore();
  }

  function drawPlatforms() {
    const impendingReverse = nextReversePlatformIndices();
    platforms.forEach((platform, index) => {
      const surge = currentLevel === 2 && hazard.phase === "active";
      ctx.save();
      ctx.fillStyle = surge ? "#2b1c20" : "#1b333d";
      ctx.fillRect(platform.x, platform.y, platform.w, platform.h);
      ctx.fillStyle = surge ? "#ff7b6b" : "#5d7d89";
      ctx.fillRect(platform.x, platform.y, platform.w, 4);

      if (impendingReverse.has(index)) {
        const pulse = 0.55 + 0.45 * Math.abs(Math.sin(windPhase * 9));
        ctx.strokeStyle = `rgba(255, 179, 71, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(platform.x - 1, platform.y - 1, platform.w + 2, platform.h + 2);
        ctx.setLineDash([]);
      }

      ctx.beginPath();
      ctx.rect(platform.x + 2, platform.y + 4, platform.w - 4, 16);
      ctx.clip();
      ctx.strokeStyle = surge
        ? "#ff5b4d"
        : platform.conveyor > 0 ? "#70f4ff" : "#ffb347";
      ctx.lineWidth = 2;
      const stepX = 24;
      const offset = ((platform.conveyor > 0 ? 1 : -1) * conveyorScroll) % stepX;
      const dir = platform.conveyor > 0 ? 1 : -1;
      for (let x = platform.x - stepX; x < platform.x + platform.w + stepX; x += stepX) {
        const cx = x + offset;
        ctx.beginPath();
        ctx.moveTo(cx - 4 * dir, platform.y + 8);
        ctx.lineTo(cx + 3 * dir, platform.y + 12);
        ctx.lineTo(cx - 4 * dir, platform.y + 16);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  function drawMechanisms() {
    mechanisms.forEach((mechanism) => {
      ctx.save();
      ctx.translate(mechanism.x, mechanism.y);
      const state = mechanismState(mechanism);
      mechanism.state = state;
      const usable = mechanism.active;
      ctx.globalAlpha = mechanism.active ? 1 : .28;

      // Exact circular collision outline
      ctx.strokeStyle = state === "completed" ? "#4ef2c3" : state === "selected" ? "#ffffff" : usable ? "#cfffff" : "#8a5d45";
      ctx.fillStyle = state === "completed" ? "#124e54" : state === "selected" ? "#28586a" : usable ? "#153d47" : "#282126";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, mechanism.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating cable sheave / bolometer inner mechanism
      ctx.save();
      ctx.rotate(mechanism.angle || 0);
      ctx.strokeStyle = state === "completed" ? "#70f4ff" : state === "selected" ? "#ffffff" : "rgba(207,255,255,.72)";
      ctx.lineWidth = 2;
      if (mechanism.shape === "sheave") {
        for (let i = 0; i < 4; i += 1) {
          const a = (i * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
          ctx.lineTo(Math.cos(a) * (mechanism.r - 3), Math.sin(a) * (mechanism.r - 3));
          ctx.stroke();
        }
      } else {
        for (let i = 0; i < 4; i += 1) {
          const a = (i * Math.PI) / 2 + Math.PI / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
          ctx.lineTo(Math.cos(a) * (mechanism.r - 3), Math.sin(a) * (mechanism.r - 3));
          ctx.stroke();
        }
      }
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Thermal core
      ctx.fillStyle = mechanism.mapped ? "#4ef2c3" : "#ffb347";
      ctx.fillRect(-3, -3, 6, 6);

      // Clear double success outline once verified
      if (state === "completed") {
        ctx.strokeStyle = "#4ef2c3";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, mechanism.r + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "rgba(112,244,255,.55)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, mechanism.r + 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (state === "selected") {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, mechanism.r + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (state === "idle" && usable) {
        const pulseRadius = reducedMotion ? 0 : Math.sin(windPhase * 4) * 3;
        ctx.strokeStyle = "rgba(112,244,255,.28)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 27 + pulseRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(112,244,255,.08)";
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  }

  function drawPlayer() {
    ctx.save();
    ctx.translate(player.x + player.w / 2, player.y + player.h / 2);
    ctx.fillStyle = "#d6f5f8";
    ctx.fillRect(-12, -14, 24, 28);
    ctx.fillStyle = "#70f4ff";
    ctx.fillRect(-9, -10, 18, 6);
    ctx.fillStyle = "#ffb347";
    ctx.fillRect(player.facing > 0 ? 6 : -12, 4, 6, 8);
    ctx.restore();
  }

  function drawSensor() {
    const sx = player.x + player.w / 2;
    const sy = player.y + player.h / 2;
    const vx = sensorVisualAim.x;
    const vy = sensorVisualAim.y;
    const jammed = currentLevel === 2 && hazard.phase === "active";
    const heatNorm = heatLevel / 100;
    ctx.save();

    // Active snapped grid cell sweep highlight
    const cellX = Math.floor(aim.x / sensorGridSize) * sensorGridSize;
    const cellY = Math.floor(aim.y / sensorGridSize) * sensorGridSize;
    ctx.fillStyle = jammed
      ? "rgba(255, 91, 77, 0.08)"
      : `rgba(112, 244, 255, ${0.04 + heatNorm * 0.07})`;
    ctx.fillRect(cellX, cellY, sensorGridSize, sensorGridSize);
    ctx.strokeStyle = jammed
      ? "rgba(255, 91, 77, 0.35)"
      : `rgba(112, 244, 255, ${0.18 + heatNorm * 0.28})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(cellX, cellY, sensorGridSize, sensorGridSize);

    // Radiant heat falloff ring around visual aim
    if (heatLevel > 0) {
      const ringRadius = 12 + heatNorm * 24;
      ctx.strokeStyle = heatLevel >= 85
        ? `rgba(78, 242, 195, ${0.35 + heatNorm * 0.45})`
        : heatLevel >= 45
          ? `rgba(255, 179, 71, ${0.25 + heatNorm * 0.4})`
          : `rgba(112, 244, 255, ${0.16 + heatNorm * 0.28})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(vx, vy, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sensor sweep beam
    ctx.strokeStyle = sensorFlash > 0 ? "#ffffff" : jammed ? "rgba(255,91,77,.78)" : "rgba(112,244,255,.72)";
    ctx.lineWidth = sensorFlash > 0 ? 3 : 1.5;
    ctx.setLineDash(sensorFlash > 0 ? [] : jammed ? [3, 6] : [7, 7]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(vx, vy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Traveling sweep pulse along the beam on activation
    if (beamPulse) {
      const px = sx + (beamPulse.tx - sx) * beamPulse.progress;
      const py = sy + (beamPulse.ty - sy) * beamPulse.progress;
      ctx.fillStyle = beamPulse.kind === "success" ? "#4ef2c3" : "#ff5b4d";
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Visual reticle dot
    ctx.fillStyle = jammed ? "#ff5b4d" : "#70f4ff";
    ctx.beginPath();
    ctx.arc(vx, vy, sensorFlash > 0 ? 7 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (jammed) {
      ctx.strokeStyle = "#ff5b4d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(vx - 10, vy - 10);
      ctx.lineTo(vx + 10, vy + 10);
      ctx.moveTo(vx + 10, vy - 10);
      ctx.lineTo(vx - 10, vy + 10);
      ctx.stroke();
    }

    // All placed markers verified against their source
    markers.forEach((entry) => {
      const markerColor = entry.verified
        ? "#4ef2c3"
        : entry.blocked
          ? "#ff5b4d"
          : entry.wrongLane
            ? "#ffb347"
            : "#ff6f61";
      if (entry.verified) {
        ctx.strokeStyle = "rgba(78, 242, 195, 0.32)";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(entry.x, entry.y);
        ctx.lineTo(entry.sourceX, entry.sourceY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.strokeStyle = markerColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (entry.verified) {
        ctx.moveTo(entry.x - 6, entry.y);
        ctx.lineTo(entry.x - 1, entry.y + 5);
        ctx.lineTo(entry.x + 7, entry.y - 5);
      } else {
        ctx.moveTo(entry.x - 7, entry.y - 7);
        ctx.lineTo(entry.x + 7, entry.y + 7);
        ctx.moveTo(entry.x + 7, entry.y - 7);
        ctx.lineTo(entry.x - 7, entry.y + 7);
      }
      ctx.stroke();
      ctx.fillStyle = entry.verified
        ? "rgba(78, 242, 195, 0.14)"
        : entry.blocked
          ? "rgba(255, 91, 77, 0.22)"
          : "rgba(255, 111, 97, 0.14)";
      ctx.beginPath();
      ctx.arc(entry.x, entry.y, 12, 0, Math.PI * 2);
      ctx.fill();
    });

    // Expanding success rings / static feedback rings under reduced motion
    feedbackRings.forEach((ring) => {
      const progress = reducedMotion ? 0.5 : 1 - Math.max(0, ring.life / ring.maxLife);
      const radius = ring.r + (ring.maxR - ring.r) * progress;
      const alpha = reducedMotion ? 0.85 : Math.max(0, ring.life / ring.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ring.kind === "success" ? "#4ef2c3" : "#ff5b4d";
      ctx.lineWidth = ring.kind === "success" ? 3 : 2;
      if (ring.kind === "invalid") ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    });

    // Distinct invalid action cue (recoil shake when motion allowed)
    if (invalidCue) {
      const progress = 1 - Math.max(0, invalidCue.life / invalidCue.maxLife);
      const jitter = reducedMotion ? 0 : Math.sin(progress * Math.PI * 6) * 5 * (1 - progress);
      const cueColor = invalidCue.kind === "wrong-lane" ? "#ffb347" : "#ff5b4d";
      ctx.save();
      ctx.translate(jitter, 0);
      ctx.strokeStyle = cueColor;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(invalidCue.x, invalidCue.y, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(invalidCue.x - 10, invalidCue.y - 10);
      ctx.lineTo(invalidCue.x + 10, invalidCue.y + 10);
      ctx.moveTo(invalidCue.x + 10, invalidCue.y - 10);
      ctx.lineTo(invalidCue.x - 10, invalidCue.y + 10);
      ctx.stroke();
      ctx.restore();
    }

    if (currentLevel === 2) {
      const cfg = getConfig();
      ctx.fillStyle = level2Lane === "left" ? "#70f4ff" : level2Lane === "right" ? "#ffb347" : "#dceaf0";
      ctx.font = "700 13px Segoe UI";
      ctx.fillText(level2ConstraintStatus(), 18, H - 18);
      if (activations % cfg.reverseEvery === cfg.reverseEvery - 1) {
        ctx.fillStyle = "#ffb347";
        ctx.font = "700 12px Segoe UI";
        ctx.fillText("NEXT ACT: REVERSES CONVEYOR + SWITCHES LANE", 18, H - 36);
      }
    }
    if (toast) {
      const alpha = reducedMotion ? 1 : Math.max(0, Math.min(1, toast.life / Math.min(0.4, toast.maxLife)));
      ctx.globalAlpha = alpha;
      ctx.font = "800 13px Segoe UI";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(5, 14, 20, 0.86)";
      const textWidth = ctx.measureText(toast.text).width + 24;
      ctx.fillRect(W / 2 - textWidth / 2, H - 62, textWidth, 26);
      ctx.strokeStyle = toast.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(W / 2 - textWidth / 2, H - 62, textWidth, 26);
      ctx.fillStyle = toast.color;
      ctx.fillText(toast.text, W / 2, H - 44);
    }
    ctx.restore();
  }

  function drawParticles() {
    particles.forEach((particle) => {
      const alpha = Math.max(0, particle.life / 40);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.color || "#70f4ff";
      ctx.fillRect(particle.x, particle.y, 3, 3);
      ctx.restore();
    });
  }

  function draw() {
    ctx.save();
    if (!reducedMotion && shake > 0) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    drawBackground();
    drawSplitLaneOverlay();
    drawCable();
    drawPlatforms();
    drawMechanisms();
    drawDarkChamberShroud();
    drawPlayer();
    drawSensor();
    drawParticles();
    drawHazardFrame();
    ctx.restore();
  }

  function frame(time) {
    rafId = null;
    frameCount += 1;
    const dt = lastTime ? Math.min(time - lastTime, 100) : 16.667;
    lastTime = time;
    update(dt);
    draw();
    rafId = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (loopRunning) return false;
    loopRunning = true;
    loopStartCount += 1;
    lastTime = 0;
    rafId = requestAnimationFrame(frame);
    return true;
  }

  window.addEventListener("keydown", (event) => {
    unlockAudio();
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) event.preventDefault();
    keys.add(event.code);
    if (event.code === "Space" && player && player.grounded && running) player.vy = -10.5;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.code) && running) moveSensorAim(event.code);
    if (event.code === "KeyF" && !event.repeat) activateSensor();
    if (event.code === "KeyM" && !event.repeat) toggleMute();
    if (event.code === "KeyR" && !event.repeat) retryGame();
  });
  window.addEventListener("keyup", (event) => {
    keys.delete(event.code);
    if (event.code === "KeyF") releaseSensorActivation();
  });
  window.addEventListener("blur", () => {
    keys.clear();
    releaseSensorActivation();
  });
  canvas.addEventListener("pointermove", (event) => {
    aim = pointerToCanvas(event);
    if (running) updateHeatReading();
  });
  canvas.addEventListener("pointerdown", (event) => {
    unlockAudio();
    aim = pointerToCanvas(event);
    activateSensor();
  });
  canvas.addEventListener("pointerup", releaseSensorActivation);
  canvas.addEventListener("pointercancel", releaseSensorActivation);
  canvas.addEventListener("pointerleave", releaseSensorActivation);
  if (muteButton) {
    muteButton.addEventListener("click", () => {
      unlockAudio();
      toggleMute();
    });
  }
  if (playAgainButton) {
    playAgainButton.addEventListener("click", () => {
      unlockAudio();
      playAgain();
    });
  }
  startButton.addEventListener("click", () => {
    unlockAudio();
    const action = startButton.dataset.action;
    if (action === "play-again") {
      playAgain();
      return;
    }
    if (action === "retry" || completed) {
      retryGame();
      return;
    }
    startGame();
  });
  nextButton.addEventListener("click", () => {
    unlockAudio();
    startLevel2();
  });

  resetWorld(1);
  startLoop();
})();
