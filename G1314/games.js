(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const startButton = document.getElementById("startButton");
  const nextButton = document.getElementById("nextButton");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayText = document.getElementById("overlayText");
  const sourceCount = document.getElementById("sourceCount");
  const activationCount = document.getElementById("activationCount");
  const windValue = document.getElementById("windValue");
  const starterHint = document.getElementById("starterHint");
  const heatReading = document.getElementById("heatReading");
  const elapsedTime = document.getElementById("elapsedTime");
  const progressFill = document.getElementById("progressFill");

  const W = 960;
  const H = 540;
  const gravity = 0.55;
  const keys = new Set();
  const sensorGridSize = 48;
  let running = false;
  let completed = false;
  let activations = 0;
  let mapped = 0;
  let lastTime = 0;
  let aim = { x: 620, y: 220 };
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
  let marker = null;
  let activationInputHeld = false;
  let elapsedSeconds = 0;
  let elapsedAccumulator = 0;
  let currentLevel = 1;
  let level2Lane = null;
  let level2LaneLock = false;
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

  function resetWorld(level = currentLevel) {
    currentLevel = level;
    player = { x: 78, y: 406, w: 28, h: 38, vx: 0, vy: 0, grounded: false, facing: 1 };
    const platformConfig = level === 2 ? level2PlatformValues : resetPlatformValues;
    const mechanismConfig = level === 2 ? level2MechanismValues : resetMechanismValues;
    platforms = platformConfig.map((platform) => ({ ...platform }));
    mechanisms = mechanismConfig.map((mechanism) => ({ ...mechanism, linked: [...mechanism.linked] }));
    particles = [];
    activations = 0;
    mapped = 0;
    completed = false;
    sensorFlash = 0;
    shake = 0;
    windPhase = 0;
    starterComplete = level === 2;
    heatLevel = 0;
    marker = null;
    activationInputHeld = false;
    elapsedSeconds = 0;
    elapsedAccumulator = 0;
    level2Lane = null;
    level2LaneLock = false;
    heatReading.textContent = "HEAT --";
    aim = { x: 620, y: 220 };
    starterHint.classList.remove("hidden");
    updateHud();
  }

  function updateHud() {
    sourceCount.textContent = `${mapped} / ${mechanisms.length}`;
    activationCount.textContent = activations;
    progressFill.style.width = `${(mapped / mechanisms.length) * 100}%`;
    elapsedTime.textContent = formatElapsed(elapsedSeconds);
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
    resetWorld();
    running = true;
    overlay.classList.add("hidden");
    canvas.focus();
  }

  function startLevel2() {
    resetWorld(2);
    running = true;
    starterComplete = true;
    level2Lane = null;
    level2LaneLock = false;
    mechanisms.forEach((mechanism) => { mechanism.active = true; });
    starterHint.classList.add("hidden");
    overlay.classList.add("hidden");
    nextButton.hidden = true;
    canvas.focus();
  }

  function finishGame() {
    running = false;
    completed = true;
    elapsedTime.textContent = formatElapsed(elapsedSeconds);
    overlayTitle.textContent = currentLevel === 1 ? "CHAMBER MAP COMPLETE" : "DUAL-TARGET MAP COMPLETE";
    overlayText.textContent = currentLevel === 1
      ? `All hidden heat sources were mapped in ${activations} activations. The tramway remains stable despite the crosswind.`
      : `Both split-lane targets were mapped in ${activations} activations before the tighter timing window closed.`;
    startButton.textContent = "RUN SURVEY AGAIN";
    nextButton.hidden = currentLevel !== 1;
    overlay.classList.remove("hidden");
  }

  function retryGame() {
    const reason = missionReason();
    resetWorld(currentLevel);
    if (currentLevel === 2) {
      starterComplete = true;
      mechanisms.forEach((mechanism) => { mechanism.active = true; });
      starterHint.classList.add("hidden");
    }
    running = true;
    overlayTitle.textContent = "SURVEY RESTARTED";
    overlayText.textContent = `${reason} The opening arrangement has been restored.`;
    overlay.classList.add("hidden");
    canvas.focus();
  }

  function retryReason() {
    return missionReason();
  }

  function openingArrangement() {
    return {
      player: { x: 78, y: 406, w: 28, h: 38, vx: 0, vy: 0, grounded: false, facing: 1 },
      platforms: resetPlatformValues.map((platform) => ({ ...platform })),
      mechanisms: resetMechanismValues.map((mechanism) => ({ ...mechanism, linked: [...mechanism.linked] })),
      activations: 0,
      mapped: 0,
      starterComplete: false,
      aim: { x: 620, y: 220 }
    };
  }

  function arrangementMatchesOpening() {
    const expected = openingArrangement();
    return (
      player.x === expected.player.x &&
      player.y === expected.player.y &&
      activations === expected.activations &&
      mapped === expected.mapped &&
      starterComplete === expected.starterComplete &&
      platforms.every((platform, index) => platform.conveyor === expected.platforms[index].conveyor) &&
      mechanisms.every((mechanism, index) =>
        mechanism.x === expected.mechanisms[index].x &&
        mechanism.y === expected.mechanisms[index].y &&
        mechanism.mapped === expected.mechanisms[index].mapped &&
        mechanism.active === expected.mechanisms[index].active
      )
    );
  }

  window.G1314 = {
    resetWorld,
    startLevel2,
    openingArrangement,
    arrangementMatchesOpening,
    getHeatLevel: () => heatLevel,
    getMarker: () => marker ? { ...marker } : null,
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

  function mechanismState(mechanism) {
    if (mechanism.mapped) return "completed";
    const selected = Math.hypot(aim.x - mechanism.x, aim.y - mechanism.y) <= mechanism.r + 12;
    return selected && mechanism.active ? "selected" : "idle";
  }

  function nearestSourceDistance() {
    const available = mechanisms.filter((mechanism) => mechanism.active && !mechanism.mapped);
    if (!available.length) return Infinity;
    return Math.min(...available.map((mechanism) => Math.hypot(aim.x - mechanism.x, aim.y - mechanism.y)));
  }

  function updateHeatReading() {
    const distance = nearestSourceDistance();
    heatLevel = distance === Infinity ? 0 : Math.max(0, Math.round(100 * (1 - distance / 420)));
    heatReading.textContent = `HEAT ${String(heatLevel).padStart(3, "0")}°`;
  }

  function placeMarker() {
    const nearest = mechanisms
      .filter((mechanism) => mechanism.active)
      .sort((a, b) => Math.hypot(aim.x - a.x, aim.y - a.y) - Math.hypot(aim.x - b.x, aim.y - b.y))[0];
    if (!nearest) return false;
    const distance = Math.hypot(aim.x - nearest.x, aim.y - nearest.y);
    marker = { x: aim.x, y: aim.y, sourceX: nearest.x, sourceY: nearest.y, verified: distance <= nearest.r + 8 };
    return marker.verified;
  }

  function mechanismHitBySensor() {
    const hit = mechanisms.findIndex((mechanism) =>
      mechanism.active &&
      aim.x >= mechanism.x - mechanism.r &&
      aim.x <= mechanism.x + mechanism.r &&
      aim.y >= mechanism.y - mechanism.r &&
      aim.y <= mechanism.y + mechanism.r
    );
    return hit === -1 ? null : hit;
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

  function activateSensor() {
    if (!running || activationInputHeld) return;
    activationInputHeld = true;
    placeMarker();
    const hit = mechanismHitBySensor();

    activations += 1;
    sensorFlash = 12;
    shake = 4;
    if (hit !== null) {
      const mechanism = mechanisms[hit];
      const targetAllowed = level2TargetRule(mechanism);
      if (!mechanism.mapped && targetAllowed) {
        if (marker) marker.verified = true;
        mechanism.mapped = true;
        mechanism.state = "completed";
        mapped += 1;
        if (!starterComplete) {
          starterComplete = true;
          starterHint.classList.add("hidden");
          mechanisms.forEach((item, index) => {
            if (index > 0) item.active = true;
          });
        }
        for (let i = 0; i < 24; i += 1) {
          const angle = Math.random() * Math.PI * 2;
          particles.push({ x: mechanism.x, y: mechanism.y, vx: Math.cos(angle) * (1 + Math.random() * 3), vy: Math.sin(angle) * (1 + Math.random() * 3), life: 40 });
        }
      }
      if (!targetAllowed) {
        marker.verified = false;
        sensorFlash = 16;
        shake = 6;
      }
    }
    if (starterComplete && activations % 3 === 0) {
      reverseAdjacentConveyors((activations / 3 - 1) % mechanisms.length);
      if (currentLevel === 2) switchLevel2Lane();
      shake = 10;
    }
    updateHud();
    if (activations >= 12 && mapped < mechanisms.length) {
      running = false;
      overlayTitle.textContent = "SURVEY LIMIT REACHED";
      overlayText.textContent = "Failure: twelve activations were used before all four hidden heat sources were verified. Press R or Retry to restore the opening arrangement.";
      startButton.textContent = "RETRY SURVEY";
      overlay.classList.remove("hidden");
      return;
    }
    if (mapped === mechanisms.length) {
      setTimeout(finishGame, 650);
    }
  }

  function missionReason() {
    if (mapped === mechanisms.length) return "Mission complete: all four hidden heat sources were verified.";
    if (activations >= 12) return "Survey halted: twelve activations used before all sources were verified.";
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
    if (!running) return;
    const step = Math.min(dt / 16.667, 2);
    if (currentLevel === 2 && elapsedSeconds >= 45 && mapped < mechanisms.length) {
      running = false;
      overlayTitle.textContent = "TIMING WINDOW CLOSED";
      overlayText.textContent = "Failure: the split-lane survey exceeded the tighter 45-second timing window. Press R or Retry to restart Level 2.";
      startButton.textContent = "RETRY LEVEL 2";
      nextButton.hidden = true;
      overlay.classList.remove("hidden");
      return;
    }
    elapsedAccumulator += dt;
    if (elapsedAccumulator >= 1000) {
      elapsedSeconds += Math.floor(elapsedAccumulator / 1000);
      elapsedAccumulator %= 1000;
      elapsedTime.textContent = formatElapsed(elapsedSeconds);
    }
    updateHeatReading();
    windPhase += 0.018 * step;
    wind = Math.sin(windPhase) * 0.38;
    windValue.textContent = Math.abs(wind) > .28 ? "SWAY" : "CALM";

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
        player.x += platform.conveyor * 0.55 * step;
      }
    });

    if (player.y > H + 80) {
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
    sensorFlash = Math.max(0, sensorFlash - step);
    shake = Math.max(0, shake - step);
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
    const sway = Math.sin(windPhase * 2) * 12;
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

  function drawPlatforms() {
    platforms.forEach((platform) => {
      ctx.fillStyle = "#1b333d";
      ctx.fillRect(platform.x, platform.y, platform.w, platform.h);
      ctx.fillStyle = "#5d7d89";
      ctx.fillRect(platform.x, platform.y, platform.w, 4);
      ctx.strokeStyle = platform.conveyor > 0 ? "#70f4ff" : "#ffb347";
      ctx.lineWidth = 2;
      for (let x = platform.x + 12; x < platform.x + platform.w - 4; x += 24) {
        const offset = (platform.conveyor > 0 ? 1 : -1) * ((windPhase * 40) % 24);
        ctx.beginPath();
        ctx.moveTo(x + offset, platform.y + 13);
        ctx.lineTo(x + 8 + offset, platform.y + 9);
        ctx.stroke();
      }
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
      ctx.strokeStyle = state === "completed" ? "#70f4ff" : state === "selected" ? "#ffffff" : usable ? "#cfffff" : "#8a5d45";
      ctx.fillStyle = state === "completed" ? "#1b5d67" : state === "selected" ? "#28586a" : usable ? "#153d47" : "#282126";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, mechanism.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = mechanism.mapped ? "#70f4ff" : "#ffb347";
      ctx.fillRect(-3, -3, 6, 6);
      if (state === "selected") {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 31, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (state === "idle" && usable) {
        ctx.strokeStyle = "rgba(112,244,255,.28)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 27 + Math.sin(windPhase * 4) * 3, 0, Math.PI * 2);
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
    ctx.save();
    ctx.strokeStyle = sensorFlash > 0 ? "#ffffff" : "rgba(112,244,255,.72)";
    ctx.lineWidth = sensorFlash > 0 ? 3 : 1;
    ctx.setLineDash(sensorFlash > 0 ? [] : [7, 7]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(aim.x, aim.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#70f4ff";
    ctx.beginPath();
    ctx.arc(aim.x, aim.y, sensorFlash > 0 ? 7 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (currentLevel === 2) {
      ctx.fillStyle = level2Lane === "left" ? "#70f4ff" : level2Lane === "right" ? "#ffb347" : "#dceaf0";
      ctx.font = "700 13px Segoe UI";
      ctx.fillText(level2ConstraintStatus(), 18, H - 18);
    }
    if (marker) {
      ctx.strokeStyle = marker.verified ? "#70f4ff" : "#ff6f61";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(marker.x - 8, marker.y);
      ctx.lineTo(marker.x + 8, marker.y);
      ctx.moveTo(marker.x, marker.y - 8);
      ctx.lineTo(marker.x, marker.y + 8);
      ctx.stroke();
      ctx.fillStyle = marker.verified ? "rgba(112,244,255,.16)" : "rgba(255,111,97,.16)";
      ctx.beginPath();
      ctx.arc(marker.x, marker.y, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles() {
    particles.forEach((particle) => {
      ctx.fillStyle = `rgba(112,244,255,${Math.max(0, particle.life / 40)})`;
      ctx.fillRect(particle.x, particle.y, 3, 3);
    });
  }

  function draw() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    drawBackground();
    drawCable();
    drawPlatforms();
    drawMechanisms();
    drawPlayer();
    drawSensor();
    drawParticles();
    ctx.restore();
  }

  function frame(time) {
    const dt = lastTime ? time - lastTime : 16.667;
    lastTime = time;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  window.addEventListener("keydown", (event) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) event.preventDefault();
    keys.add(event.code);
    if (event.code === "Space" && player && player.grounded && running) player.vy = -10.5;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.code) && running) moveSensorAim(event.code);
    if (event.code === "KeyF" && !event.repeat) activateSensor();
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
  });
  canvas.addEventListener("pointerdown", (event) => {
    aim = pointerToCanvas(event);
    activateSensor();
  });
  canvas.addEventListener("pointerup", releaseSensorActivation);
  canvas.addEventListener("pointercancel", releaseSensorActivation);
  canvas.addEventListener("pointerleave", releaseSensorActivation);
  startButton.addEventListener("click", () => {
    if (completed || !running && startButton.textContent === "RETRY SURVEY") {
      retryGame();
      return;
    }
    startGame();
  });
  nextButton.addEventListener("click", startLevel2);

  resetWorld();
  requestAnimationFrame(frame);
})();
