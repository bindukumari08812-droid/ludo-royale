const Ludo = window.LudoLogic;
const colors = Ludo.COLORS;
const names = { red: "Red", green: "Green", yellow: "Yellow", blue: "Blue" };
const hex = { red: "#ef4b4b", green: "#45b96f", yellow: "#f3bd39", blue: "#3c78dc" };
const characters = { red: "🦊", green: "🐸", yellow: "🐤", blue: "🐧" };
const SAVE_KEY = "ludoRoyaleSave";
const SETTINGS_KEY = "ludoRoyaleSettings";
let STEP_DELAY = 320;

let gameState = Ludo.createGame();
let aiPlayers = { red: false, green: true, yellow: true, blue: true };
let aiCount = 3;
let aiDifficulty = "smart";
let animationDelay = 120;
let soundEnabled = true;
let audioCtx = null;
let masterGain = null;
let audioContextUnavailable = false;
const activeOscillators = new Set();
let musicEnabled = true;
let diceNoise = null;
let musicTimer = null;
let musicGain = null;
let musicStep = 0;
let musicNextTime = 0;
const MUSIC_BPM = 84;
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
let graphicsQuality = "high";
let selectedTheme = "neon";
let selectedLanguage = "en";
let gameStarted = false;
let rolling = false;
let moving = false;
let visualMove = null;
let aiTimer = null;
let toastTimer;
let shownToasts = new Set();

function createBoard() {
  const board = document.getElementById("board");
  const coordinateKey = (row, col) => `${row},${col}`;
  const safeCells = new Set(Ludo.SAFE_INDEXES.map(index =>
    coordinateKey(...Ludo.MAIN_PATH[index])));
  const laneColors = new Map();
  const startColors = new Map();
  colors.forEach(color => {
    Ludo.HOME_PATHS[color].forEach(([row, col]) => {
      laneColors.set(coordinateKey(row, col), color);
    });
    const [startRow, startCol] = Ludo.MAIN_PATH[Ludo.START_INDEX[color]];
    startColors.set(coordinateKey(startRow, startCol), color);
  });

  board.innerHTML = "";
  for (let row = 0; row < 15; row++) {
    for (let col = 0; col < 15; col++) {
      if ((row < 6 || row > 8) && (col < 6 || col > 8)) continue;
      if (row >= 6 && row <= 8 && col >= 6 && col <= 8) continue;
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.r = row;
      cell.dataset.c = col;
      cell.style.gridRow = String(row + 1);
      cell.style.gridColumn = String(col + 1);
      const key = coordinateKey(row, col);
      if (safeCells.has(key)) cell.classList.add("safe");
      const laneColor = laneColors.get(key);
      if (laneColor) cell.classList.add(`${laneColor}-lane`);
      const startColor = startColors.get(key);
      if (startColor) cell.classList.add(`start-${startColor}`);
      board.appendChild(cell);
    }
  }
  addHomeZone(board, "red", "1 / 1 / 7 / 7");
  addHomeZone(board, "green", "1 / 10 / 7 / 16");
  addHomeZone(board, "yellow", "10 / 10 / 16 / 16");
  addHomeZone(board, "blue", "10 / 1 / 16 / 7");
  const center = document.createElement("div");
  center.id = "centerZone";
  center.className = "center-zone";
  center.style.gridArea = "7 / 7 / 10 / 10";
  board.appendChild(center);
}

function addHomeZone(board, color, area) {
  const zone = document.createElement("div");
  zone.className = `home-${color}`;
  zone.style.gridArea = area;
  const inner = document.createElement("div");
  inner.className = "home-inner";
  for (let index = 0; index < 4; index++) {
    const spot = document.createElement("div");
    spot.className = "cell home";
    spot.dataset.home = `${color}-${index}`;
    inner.appendChild(spot);
  }
  zone.appendChild(inner);
  board.appendChild(zone);
}

function cellAt(row, col) {
  if (row === Ludo.CENTER[0] && col === Ludo.CENTER[1]) {
    return document.getElementById("centerZone");
  }
  return document.getElementById("board")
    .querySelector(`.cell[data-r="${row}"][data-c="${col}"]`);
}

function resetGameState() {
  gameState = Ludo.createGame();
  visualMove = null;
  rolling = false;
  moving = false;
  updateDice(1);
  renderPawns();
  updateUI();
}

function renderPawns() {
  const board = document.getElementById("board");
  board.querySelectorAll(".pawn").forEach(piece => piece.remove());
  colors.forEach(color => {
    gameState.pawns[color].forEach((pawn, index) => {
      const owner = pawn.owner;
      const piece = document.createElement("button");
      piece.type = "button";
      piece.className = `pawn ${owner}`;
      piece.textContent = characters[owner];
      piece.dataset.color = owner;
      piece.dataset.index = index;
      piece.setAttribute("aria-label", `${names[owner]} pawn ${index + 1}`);
      piece.disabled = moving;

      const isAnimatedPawn = visualMove &&
        visualMove.color === owner && visualMove.index === index;
      const location = pawn.progress === -1 && !isAnimatedPawn
        ? board.querySelector(`[data-home="${owner}-${index}"]`)
        : cellAt(...(isAnimatedPawn ? visualMove.coordinate : Ludo.coordinateFor(owner, pawn.progress)));
      if (location) location.appendChild(piece);
    });
  });
  markPlayable();
}

function markPlayable() {
  document.querySelectorAll(".pawn").forEach(piece => piece.classList.remove("playable"));
  if (!gameStarted || moving || rolling || isAiTurn() || gameState.rolled === null) return;
  const legalIndexes = new Set(Ludo.getLegalMoves(gameState).map(move => move.pawnIndex));
  const color = colors[gameState.current];
  legalIndexes.forEach(index => {
    const piece = document.querySelector(`.pawn[data-color="${color}"][data-index="${index}"]`);
    if (piece) piece.classList.add("playable");
  });
}

function isAiTurn() {
  return aiPlayers[colors[gameState.current]] === true;
}

const sleep = delay => new Promise(resolve => setTimeout(resolve, delay));

function getAudio() {
  if (audioContextUnavailable) return null;
  if (!audioCtx) {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      audioContextUnavailable = true;
      console.error("Web Audio API is not supported in this browser.");
      return null;
    }
    audioCtx = new AudioContextConstructor();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = soundEnabled ? 1 : 0;
    masterGain.connect(audioCtx.destination);
    Settings.initAudio(audioCtx);
  }
  return audioCtx;
}

function unlockAudio() {
  const context = getAudio();
  if (context && context.state === "suspended") {
    context.resume().catch(error => {
      console.error("Could not resume Ludo audio:", error);
    });
  }
}

["pointerdown", "touchstart", "keydown", "click"].forEach(type =>
  document.addEventListener(type, unlockAudio, { passive: true })
);

function beep(freq, duration, type = "sine", volume = 0.15, startAt = 0, slideTo = null) {
  if (!soundEnabled) return;
  const ctx = getAudio();
  if (!ctx) return;
  if (ctx.state === "suspended") unlockAudio();

  const t = ctx.currentTime + startAt;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain);
  gain.connect(Settings.getSfxGain ? (Settings.getSfxGain() || masterGain) : masterGain);
  osc.onended = () => activeOscillators.delete(osc);
  activeOscillators.add(osc);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function playStepSound() {
  beep(520, 0.08, "sine", 0.15);
}

function playCaptureSound() {
  beep(420, 0.35, "sawtooth", 0.18, 0, 110);
}

function playHomeSound() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) =>
    beep(freq, 0.16, "triangle", 0.16, index * 0.12)
  );
}

function playDiceSound() {
  if (!soundEnabled) return;
  const ctx = getAudio();
  if (!ctx) return;
  if (ctx.state === "suspended") unlockAudio();

  const now = ctx.currentTime;
  [0, 0.05, 0.11, 0.18, 0.26, 0.35].forEach((offset, index) => {
    diceKnock(ctx, now + offset, 0.16 - index * 0.015, 240 + Math.random() * 60);
  });
  diceKnock(ctx, now + 0.46, 0.2, 170);
}

function getDiceNoise(ctx) {
  if (!diceNoise) {
    diceNoise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
    const data = diceNoise.getChannelData(0);
    for (let index = 0; index < data.length; index++) {
      data[index] = (Math.random() * 2 - 1) * Math.pow(1 - index / data.length, 3);
    }
  }
  return diceNoise;
}

function diceKnock(ctx, time, volume, pitch) {
  const source = ctx.createBufferSource();
  source.buffer = getDiceNoise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900 + Math.random() * 500;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(masterGain);
  source.start(time);

  const oscillator = ctx.createOscillator();
  const oscillatorGain = ctx.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(pitch, time);
  oscillator.frequency.exponentialRampToValueAtTime(pitch * 0.55, time + 0.05);
  oscillatorGain.gain.setValueAtTime(volume * 0.5, time);
  oscillatorGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
  oscillator.connect(oscillatorGain).connect(masterGain);
  oscillator.start(time);
  oscillator.stop(time + 0.08);
}

function mtof(note) {
  return 440 * Math.pow(2, (note - 69) / 12);
}

function musicNote(frequency, time, duration, type, volume, attack) {
  const ctx = getAudio();
  if (!ctx || !musicGain) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(volume, time + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  oscillator.connect(gain).connect(musicGain);
  oscillator.start(time);
  oscillator.stop(time + duration + 0.05);
}

function scheduleMusic() {
  const ctx = getAudio();
  if (!ctx || !musicGain) return;
  const eighth = 60 / MUSIC_BPM / 2;
  const arp = [0, 1, 2, 1, 2, 1, 0, 1];
  while (musicNextTime < ctx.currentTime + 0.4) {
    const chord = CHORDS[Math.floor(musicStep / 8) % 4];
    const index = musicStep % 8;
    if (index === 0) {
      chord.forEach(note => musicNote(mtof(note - 12), musicNextTime, eighth * 8, "sine", 0.035, 0.4));
      musicNote(mtof(chord[0] - 24), musicNextTime, eighth * 4, "triangle", 0.07, 0.03);
    }
    musicNote(mtof(chord[arp[index]] + 12), musicNextTime, eighth * 0.9, "triangle", 0.03, 0.01);
    musicNextTime += eighth;
    musicStep++;
  }
}

function startMusic() {
  if (musicTimer || !soundEnabled || !musicEnabled) return;
  const ctx = getAudio();
  if (!ctx) return;
  if (ctx.state === "suspended") unlockAudio();
  musicGain = ctx.createGain();
  musicGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  musicGain.gain.exponentialRampToValueAtTime(0.6, ctx.currentTime + 1.5);
  musicGain.connect(Settings.getMusicGain ? (Settings.getMusicGain() || masterGain) : masterGain);
  musicStep = 0;
  musicNextTime = ctx.currentTime + 0.1;
  musicTimer = setInterval(scheduleMusic, 100);
}

function stopMusic() {
  if (!musicTimer) return;
  clearInterval(musicTimer);
  musicTimer = null;
  const ctx = getAudio();
  const gain = musicGain;
  musicGain = null;
  if (!ctx || !gain) return;
  gain.gain.cancelScheduledValues(ctx.currentTime);
  gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
  setTimeout(() => gain.disconnect(), 600);
}

function syncMusic() {
  const screen = document.body.dataset.screen;
  const extraGameVisible = ["slScreen", "tttScreen", "memScreen", "carromScreen", "c4Screen", "checkersScreen", "g2048Screen", "snakeScreen"].includes(screen);
  if (((screen === "game" && gameStarted) || extraGameVisible) && soundEnabled && musicEnabled) {
    startMusic();
  } else {
    stopMusic();
  }
}

function movePawn(color, index, byAi = false) {
  unlockAudio();
  if (!gameStarted || gameState.gameOver || moving || rolling ||
      color !== colors[gameState.current] || gameState.rolled === null ||
      isAiTurn() !== byAi) return;
  const plan = Ludo.planMove(gameState, color, index);
  if (!plan) return;

  moving = true;
  document.querySelectorAll(".pawn").forEach(piece => piece.classList.remove("playable"));
  updateUI();
  animateMove(plan);
}

async function animateMove(plan) {
  for (const step of plan.steps) {
    visualMove = { color: plan.color, index: plan.pawnIndex, coordinate: step.coordinate };
    renderPawns();
    playStepSound();
    await sleep(STEP_DELAY);
  }

  const result = Ludo.applyMove(gameState, plan.color, plan.pawnIndex);
  if (!result) {
    visualMove = null;
    moving = false;
    document.getElementById("moveHistory").textContent =
      `${names[plan.color].toUpperCase()} MOVE CANCELLED · ${plan.dice}`;
    renderPawns();
    updateUI();
    showToast("That move is no longer legal. Choose another pawn.");
    return;
  }

  if (result.finishes) playHomeSound();
  let captureSoundPlayed = false;
  plan.captures.forEach(({ color, index }) => {
    const piece = document.querySelector(`.pawn[data-color="${color}"][data-index="${index}"]`);
    if (piece) {
      piece.classList.add("returning");
      if (!captureSoundPlayed) {
        playCaptureSound();
        captureSoundPlayed = true;
      }
    }
  });
  if (plan.captures.length && !captureSoundPlayed) playCaptureSound();
  if (plan.captures.length) await sleep(380);

  visualMove = null;
  moving = false;
  renderPawns();
  updateUI();
  saveGame();

  if (result.winner) {
    document.getElementById("winnerTitle").textContent = `${names[result.winner]} wins!`;
    document.getElementById("winnerSummary").textContent =
      `${names[result.winner]} brought all four pawns home.`;
    document.getElementById("winnerPawns").textContent = "4 / 4";
    const matchId = `ludo:${gameState.matchId || Date.now()}`;
    const humanWinner = result.winner === "red";
    const resultType = aiCount === 0 ? "win" : humanWinner ? "win" : "loss";
    const reward = aiCount === 0
      ? Progress.recordResult("Ludo", "draw", { matchId, passAndPlay: true })
      : Progress.recordResult("Ludo", resultType, { matchId });
    document.querySelector(".reward").textContent =
      `+${reward.coins} ◆   +${reward.xp} XP${reward.levelUp ? " · Level up!" : ""}`;
    if (humanWinner) Progress.event("ludo:redWin");
    if (typeof Effects !== "undefined") Effects.confettiBurst();
    showScreen("gameOverScreen");
    return;
  }
  if (result.captures.length) {
    Settings.vibrate([20,40,20]);
    showToastOnce("capture", `${result.captures.length} pawn${result.captures.length === 1 ? "" : "s"} sent home.`);
  } else if (result.finishes) {
    showToastOnce("home", `${names[result.color]} pawn reached home.`);
  }
  if (result.dice === 6) {
    scheduleAiTurn();
  } else {
    scheduleAiTurn();
  }
}

function rollDice() {
  unlockAudio();
  if (!gameStarted || gameState.gameOver || moving || rolling || gameState.rolled !== null) return;
  rolling = true;
  updateUI();
  const dice = document.getElementById("dice");
  dice.classList.remove("rolling");
  void dice.offsetWidth;
  dice.classList.add("rolling");
  playDiceSound();
  const value = Math.floor(Math.random() * 6) + 1;

  setTimeout(() => {
    rolling = false;
    updateDice(value);
    const outcome = Ludo.rollDice(gameState, value);
    if (outcome.type === "invalid") {
      updateUI();
      showToast("Dice roll could not be applied. Try again.");
      return;
    }

    updateUI();
    document.getElementById("moveHistory").textContent =
      `${names[outcome.color].toUpperCase()} ROLLED · ${value}`;
    saveGame();
    if (outcome.type === "forfeit") {
      showToastOnce("forfeit", `${names[outcome.color]} rolled three 6s. Turn forfeited.`);
      scheduleAiTurn();
    } else if (outcome.type === "pass") {
      showToastOnce("no-move", `No legal move for ${names[outcome.color]}.`);
      scheduleAiTurn();
    } else {
      const extraTurnOnSix = value === 6 &&
        (outcome.type === "moves" || outcome.type === "extra-roll");
      if (extraTurnOnSix) {
        showToastOnce("six", `${names[outcome.color]} rolled a 6! Extra turn.`);
      }
      if (outcome.type === "extra-roll") {
        scheduleAiTurn();
      } else if (isAiTurn()) {
        aiTimer = setTimeout(chooseAiPawn, 450);
      } else if (!extraTurnOnSix) {
        showToastOnce("tap-pawn", `${names[outcome.color]}: tap a highlighted pawn.`);
      }
    }
  }, 450);
}

function chooseAiPawn() {
  aiTimer = null;
  if (!gameStarted || gameState.gameOver || !isAiTurn() ||
      gameState.rolled === null || moving || rolling) return;
  const color = colors[gameState.current];
  const choices = Ludo.getLegalMoves(gameState);
  if (!choices.length) return;

  if (aiDifficulty === "casual") {
    const choice = choices[Math.floor(Math.random() * choices.length)];
    movePawn(color, choice.pawnIndex, true);
    return;
  }
  choices.sort((a, b) => scoreAiMove(color, b) - scoreAiMove(color, a));
  movePawn(color, choices[0].pawnIndex, true);
}

function scoreAiMove(color, plan) {
  if (plan.finishes) return 10000;
  let score = plan.to * 2;
  if (plan.from === -1) score += 100;
  if (plan.captures.length) score += 700;
  if (plan.to <= Ludo.OUTER_TRACK_LAST) {
    const trackIndex = Ludo.trackIndexFor(color, plan.to);
    if (Ludo.isSafeProgress(color, plan.to)) score += 80;
    if (isThreatened(color, trackIndex)) score -= 90;
  }
  return score;
}

function isThreatened(color, targetTrackIndex) {
  return colors.some(otherColor => otherColor !== color &&
    gameState.pawns[otherColor].some(enemy => {
      if (enemy.progress < 0 || enemy.progress > Ludo.OUTER_TRACK_LAST) return false;
      const enemyTrackIndex = Ludo.trackIndexFor(otherColor, enemy.progress);
      const distance = (targetTrackIndex - enemyTrackIndex + Ludo.OUTER_TRACK.length) % Ludo.OUTER_TRACK.length;
      return distance >= 1 && distance <= 6;
    }));
}

function updateDice(value) {
  const face = document.getElementById("diceFace");
  const patterns = {
    1: [5], 2: [1,9], 3: [1,5,9], 4: [1,3,7,9], 5: [1,3,5,7,9], 6: [1,3,4,6,7,9]
  };
  face.innerHTML = "";
  for (let spot = 1; spot <= 9; spot++) {
    const pip = document.createElement("span");
    if (patterns[value].includes(spot)) pip.className = "pip";
    face.appendChild(pip);
  }
  document.getElementById("dice").setAttribute("aria-label", `Dice showing ${value}`);
}

function updateUI() {
  const color = colors[gameState.current];
  const name = names[color];
  const aiTurn = isAiTurn();
  document.getElementById("turnName").textContent = aiTurn ? `${name} · AI` : name;
  document.getElementById("turnHint").textContent = moving
    ? "Moving…"
    : rolling
      ? "Rolling…"
      : gameState.rolled !== null
        ? "Choose a highlighted pawn"
        : aiTurn
          ? "AI is thinking"
          : gameState.sixStreak
            ? `Roll again · ${gameState.sixStreak}/2 sixes`
            : "Roll the dice";
  document.getElementById("turnDot").style.background = hex[color];
  document.getElementById("turnDot").style.boxShadow = `0 3px 10px ${hex[color]}55`;
  document.getElementById("rollButton").disabled =
    !gameStarted || gameState.gameOver || gameState.rolled !== null || moving || rolling || aiTurn;
  document.getElementById("homeButton").disabled = moving || rolling;
  document.getElementById("pauseButton").disabled = !gameStarted || moving || rolling;

  const players = document.getElementById("players");
  players.innerHTML = "";
  colors.forEach((playerColor, index) => {
    const row = document.createElement("div");
    row.className = `player-row${index === gameState.current ? " active" : ""}`;
    const finished = gameState.pawns[playerColor]
      .filter(piece => piece.progress === Ludo.FINISH_PROGRESS).length;
    const seat = aiPlayers[playerColor] ? " · AI" : index === 0 ? " · You" : "";
    row.innerHTML = `<span class="mini-pawn" style="background:${hex[playerColor]}"></span><strong>${names[playerColor]}${seat}</strong><span class="count">${finished}/4</span>`;
    players.appendChild(row);
  });
  markPlayable();
}

function showScreen(screenId) {
  const previousScreen = document.body.dataset.screen;
  const fixedViewportScreens = ["gamesHubScreen", "slScreen", "tttScreen", "memScreen", "carromScreen", "c4Screen", "checkersScreen", "g2048Screen", "snakeScreen"];
  if (previousScreen === "carromScreen" && screenId !== "carromScreen" && window.CarromUI) {
    window.CarromUI.pause();
  }
  document.querySelectorAll(".screen-overlay").forEach(screen => {
    screen.hidden = screen.id !== screenId;
    if (!screen.hidden) {
      screen.classList.remove("screen-enter");
      void screen.offsetWidth;
      screen.classList.add("screen-enter");
    } else {
      screen.classList.remove("screen-enter");
    }
  });
  document.body.dataset.screen = screenId || "game";
  if (fixedViewportScreens.includes(screenId)) {
    document.body.style.overflow = "hidden";
  } else {
    document.body.style.removeProperty("overflow");
  }
  if (screenId === "gamesHubScreen" && typeof window.resetFeaturedHub === "function") {
    window.resetFeaturedHub();
  }
  syncMusic();
  if (screenId === "carromScreen" && window.CarromUI) window.CarromUI.resume();
}

function startNewMatch(selectedAiCount, selectedDifficulty) {
  shownToasts.clear();
  clearTimeout(aiTimer);
  aiCount = selectedAiCount;
  aiDifficulty = selectedDifficulty;
  aiPlayers = {
    red: false,
    green: selectedAiCount >= 1,
    yellow: selectedAiCount >= 2,
    blue: selectedAiCount >= 3
  };
  gameState = Ludo.createGame();
  gameStarted = true;
  visualMove = null;
  rolling = false;
  moving = false;
  updateDice(1);
  document.getElementById("moveHistory").textContent = "MATCH STARTED";
  showScreen("");
  renderPawns();
  updateUI();
  saveGame();
  showToast(selectedAiCount ? "Match started. Red is your seat." : "Pass-and-play match started.");
  scheduleAiTurn();
}

function scheduleAiTurn() {
  clearTimeout(aiTimer);
  aiTimer = null;
  if (!gameStarted || gameState.gameOver || !isAiTurn()) return;
  aiTimer = setTimeout(() => {
    aiTimer = null;
    if (gameState.rolled === null && !rolling && !moving) rollDice();
    else if (gameState.rolled !== null && !moving) chooseAiPawn();
  }, 650);
}

function saveGame() {
  if (!gameStarted) return;
  localStorage.setItem(SAVE_KEY, JSON.stringify({
    version: 3,
    gameState,
    aiPlayers,
    aiCount,
    aiDifficulty
  }));
  syncResumeButton();
}

function migrateLegacySave(saved) {
  if (!saved || (saved.version !== 1 && saved.version !== 2)) return null;
  const oldState = saved.version === 1 ? saved : saved.gameState;
  if (!oldState || !oldState.pawns) return null;
  const migrated = Ludo.createGame();
  if (!Number.isInteger(oldState.current) || oldState.current < 0 || oldState.current >= colors.length) return null;

  for (const color of colors) {
    if (!Array.isArray(oldState.pawns[color]) || oldState.pawns[color].length !== 4) return null;
    migrated.pawns[color] = oldState.pawns[color].map(oldPawn => {
      if (!oldPawn || !Number.isInteger(oldPawn.position) ||
          oldPawn.position < -1 || oldPawn.position > (saved.version === 1 ? 57 : Ludo.FINISH_PROGRESS)) return null;
      let progress = oldPawn.position;
      if (saved.version === 1) {
        if (oldPawn.finished || progress === 57) progress = Ludo.FINISH_PROGRESS;
        else if (progress >= 52) progress -= 1;
        else if (progress === 51) progress = Ludo.OUTER_TRACK_LAST;
      } else if (oldPawn.finished || progress === Ludo.FINISH_PROGRESS) {
        progress = Ludo.FINISH_PROGRESS;
      }
      if (progress < -1 || progress > Ludo.FINISH_PROGRESS) return null;
      return { owner: color, progress };
    });
    if (migrated.pawns[color].some(pawn => pawn === null)) return null;
  }

  migrated.current = oldState.current;
  migrated.rolled = Number.isInteger(oldState.rolled) && oldState.rolled >= 1 && oldState.rolled <= 6
    ? oldState.rolled
    : null;
  migrated.sixStreak = Number.isInteger(oldState.sixStreak) && oldState.sixStreak >= 0 && oldState.sixStreak <= 2
    ? oldState.sixStreak
    : 0;
  migrated.gameOver = oldState.gameOver === true &&
    colors.some(color => migrated.pawns[color].every(pawn => pawn.progress === Ludo.FINISH_PROGRESS));

  const migratedSave = {
    version: 3,
    gameState: migrated,
    aiPlayers: saved.aiPlayers,
    aiCount: saved.aiCount,
    aiDifficulty: saved.aiDifficulty
  };
  return isValidSave(migratedSave) ? migratedSave : null;
}

function isValidSave(saved) {
  return saved && saved.version === 3 &&
    Ludo.isValidState(saved.gameState) &&
    Number.isInteger(saved.aiCount) && saved.aiCount >= 0 && saved.aiCount <= 3 &&
    (saved.aiDifficulty === "casual" || saved.aiDifficulty === "smart") &&
    saved.aiPlayers && colors.every(color => typeof saved.aiPlayers[color] === "boolean");
}

function readSavedGame() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw);
    if (isValidSave(saved)) return saved;
    return migrateLegacySave(saved);
  } catch (error) {
    console.error("Could not read the saved Ludo game:", error);
    return null;
  }
}

function syncResumeButton() {
  const saved = readSavedGame();
  const button = document.getElementById("menuResume");
  button.disabled = !saved || saved.gameState.gameOver;
  button.textContent = saved && !saved.gameState.gameOver ? "Resume game" : "Resume game · no save";
}

function resumeGame() {
  const saved = readSavedGame();
  if (!saved || saved.gameState.gameOver) {
    showToast("No saved match is available.");
    syncResumeButton();
    return;
  }
  gameState = saved.gameState;
  aiPlayers = saved.aiPlayers;
  aiCount = saved.aiCount;
  aiDifficulty = saved.aiDifficulty;
  gameStarted = true;
  rolling = false;
  moving = false;
  visualMove = null;
  showScreen("");
  updateDice(gameState.rolled || 1);
  renderPawns();
  updateUI();
  saveGame();
  showToast("Match resumed.");
  if (gameState.rolled !== null && isAiTurn()) aiTimer = setTimeout(chooseAiPawn, 400);
  else scheduleAiTurn();
}

function loadSettings() {
  aiDifficulty = Settings.get("aiDifficulty");
  soundEnabled = Settings.get("soundEnabled");
  musicEnabled = Settings.get("musicEnabled");
  graphicsQuality = Settings.get("graphicsQuality");
  selectedTheme = Settings.get("theme");
  selectedLanguage = Settings.get("language");
  applySettings();
}

function saveSettings() {
  document.getElementById("newGameDifficulty").value = aiDifficulty;
  showScreen("startScreen");
  showToast(I18n.t("toast.preferences"));
}

function applySettings() {
  Settings.apply();
  document.getElementById("settingsDifficulty").value = aiDifficulty;
  document.getElementById("soundSetting").checked = soundEnabled;
  document.getElementById("musicSetting").checked = musicEnabled;
  document.getElementById("soundVolume").value = Settings.get("soundVolume");
  document.getElementById("musicVolume").value = Settings.get("musicVolume");
  document.getElementById("vibrationSetting").checked = Settings.get("vibrationEnabled");
  document.getElementById("vibrationRow").hidden = !("vibrate" in navigator);
  document.getElementById("animationSpeed").value = Settings.get("animationSpeed");
  document.getElementById("graphicsQuality").value = graphicsQuality;
  document.getElementById("themeSelection").value = selectedTheme;
  document.getElementById("languageSelection").value = selectedLanguage;
  updateSoundButton();
}

function updateSoundButton() {
  const button = document.getElementById("soundButton");
  button.classList.toggle("muted", !soundEnabled);
  button.setAttribute("aria-label", soundEnabled ? "Mute sound" : "Enable sound");
  button.title = soundEnabled ? "Mute sound" : "Enable sound";
}

function setSoundEnabled(enabled) {
  soundEnabled = enabled;
  Settings.set("soundEnabled", enabled);
  musicEnabled = enabled;
  Settings.set("musicEnabled", enabled);
  if (audioCtx && masterGain) {
    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(enabled ? 1 : 0, now);
    if (!enabled) {
      activeOscillators.forEach(oscillator => oscillator.stop());
      activeOscillators.clear();
    }
  }
  document.getElementById("soundSetting").checked = enabled;
  updateSoundButton();
  syncMusic();
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1700);
}

function showToastOnce(key, message) {
  if (shownToasts.has(key)) return;
  shownToasts.add(key);
  showToast(message);
}

document.getElementById("rollButton").addEventListener("click", () => {
  unlockAudio();
  rollDice();
});
document.getElementById("homeButton").addEventListener("click", () => {
  clearTimeout(aiTimer);
  aiTimer = null;
  saveGame();
  showScreen("startScreen");
  syncResumeButton();
});
document.getElementById("soundButton").addEventListener("click", () => {
  const enabled = !soundEnabled;
  setSoundEnabled(enabled);
  if (enabled) unlockAudio();
});
document.getElementById("pauseButton").addEventListener("click", () => {
  if (!gameStarted || moving || rolling) return;
  clearTimeout(aiTimer);
  aiTimer = null;
  saveGame();
  showScreen("pauseScreen");
});
document.getElementById("resumePaused").addEventListener("click", () => {
  showScreen("");
  scheduleAiTurn();
});
document.getElementById("pauseHome").addEventListener("click", () => {
  showScreen("startScreen");
  syncResumeButton();
});
document.getElementById("menuNewGame").addEventListener("click", () => showScreen("newGameScreen"));
document.getElementById("menuResume").addEventListener("click", resumeGame);
document.getElementById("menuSettings").addEventListener("click", () => {
  applySettings();
  showScreen("settingsScreen");
});
document.getElementById("menuFriends").addEventListener("click", () => {
  document.getElementById("aiCount").value = "0";
  showScreen("newGameScreen");
});
document.getElementById("menuComputer").addEventListener("click", () => {
  document.getElementById("aiCount").value = "3";
  document.getElementById("newGameDifficulty").value = aiDifficulty;
  showScreen("newGameScreen");
});
document.getElementById("startMatch").addEventListener("click", () => {
  startNewMatch(
    Number(document.getElementById("aiCount").value),
    document.getElementById("newGameDifficulty").value
  );
});
document.getElementById("saveSettings")?.addEventListener("click", saveSettings);
document.getElementById("soundSetting").addEventListener("change", event => {
  setSoundEnabled(event.currentTarget.checked);
  syncMusic();
});
document.getElementById("musicSetting").addEventListener("change", event => {
  musicEnabled = event.currentTarget.checked;
  Settings.set("musicEnabled", musicEnabled);
  syncMusic();
});
document.getElementById("soundVolume").addEventListener("input", event => Settings.set("soundVolume", Number(event.currentTarget.value)));
document.getElementById("musicVolume").addEventListener("input", event => Settings.set("musicVolume", Number(event.currentTarget.value)));
document.getElementById("vibrationSetting").addEventListener("change", event => Settings.set("vibrationEnabled", event.currentTarget.checked));
document.getElementById("animationSpeed").addEventListener("change", event => {
  Settings.set("animationSpeed", event.currentTarget.value);
  STEP_DELAY = Settings.stepDelay();
});
document.getElementById("graphicsQuality").addEventListener("change", event => {
  graphicsQuality = event.currentTarget.value;
  Settings.set("graphicsQuality", graphicsQuality);
});
document.getElementById("themeSelection").addEventListener("change", event => {
  selectedTheme = event.currentTarget.value;
  Settings.set("theme", selectedTheme);
});
document.getElementById("languageSelection").addEventListener("change", event => {
  selectedLanguage = event.currentTarget.value;
  Settings.set("language", selectedLanguage);
  I18n.setLanguage(selectedLanguage);
});
document.getElementById("settingsDifficulty").addEventListener("change", event => {
  aiDifficulty = event.currentTarget.value;
  Settings.set("aiDifficulty", aiDifficulty);
  document.getElementById("newGameDifficulty").value = aiDifficulty;
});
document.getElementById("resetProgress").addEventListener("click", async () => {
  const confirmed = await UiKit.confirmDialog("Reset progress?", "This clears coins, XP, achievements and settings.", "Reset");
  if (!confirmed) return;
  Progress.reset();
  Settings.reset();
  location.reload();
});
document.querySelectorAll("[data-back]").forEach(button => {
  button.addEventListener("click", () => showScreen(button.dataset.back));
});
document.getElementById("playAgain").addEventListener("click", () => startNewMatch(aiCount, aiDifficulty));
document.getElementById("returnToMenu").addEventListener("click", () => {
  showScreen("startScreen");
  syncResumeButton();
});
document.addEventListener("keydown", event => {
  if (event.code !== "Space" || event.target.closest("button, select, input")) return;
  if (!document.getElementById("startScreen").hidden ||
      !document.getElementById("newGameScreen").hidden ||
      !document.getElementById("settingsScreen").hidden ||
      !document.getElementById("gameOverScreen").hidden) return;
  event.preventDefault();
  unlockAudio();
  rollDice();
});

createBoard();
document.getElementById("board").addEventListener("click", event => {
  const pawn = event.target instanceof Element ? event.target.closest(".pawn") : null;
  if (!pawn) return;
  unlockAudio();
  movePawn(pawn.dataset.color, Number(pawn.dataset.index));
});
loadSettings();
document.getElementById("newGameDifficulty").value = aiDifficulty;
resetGameState();
showScreen("splashScreen");
syncResumeButton();

let previousCoins = Progress.get().coins;
Progress.subscribe(state => {
  document.querySelectorAll("#coinBalance, #hubCoinBalance").forEach(element => {
    if (element.id === "hubCoinBalance") {
      const next = state.coins;
      UiKit.countUp(element, previousCoins, next);
      element.textContent = `◆ ${element.textContent.replace(/[^0-9]/g, "") || next}`;
      element.textContent = `◆ ${next.toLocaleString("en-US")}`;
    } else {
      UiKit.countUp(element, previousCoins, state.coins);
    }
  });
  const profileChipName = document.querySelector(".profile-chip strong");
  if (profileChipName) profileChipName.textContent = state.profile.name;
  const profileAvatar = document.querySelector(".profile-avatar");
  if (profileAvatar) profileAvatar.textContent = state.profile.avatar;
  previousCoins = state.coins;
});

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("service-worker.js").catch(error => {
    console.error("Could not register the offline game cache:", error);
  });
}

function renderProfile() {
  const state = Progress.get();
  const nameInput = document.getElementById("profileName");
  if (nameInput) nameInput.value = state.profile.name;
  document.getElementById("profileLevel").textContent = `Level ${state.level}`;
  const needed = Progress.xpNeeded(state.level);
  document.getElementById("profileXpBar").style.width = `${Math.min(100, state.xp / needed * 100)}%`;
  document.getElementById("profileXpText").textContent = `${state.xp} / ${needed} XP`;
  document.getElementById("profileWins").textContent = state.wins;
  document.getElementById("profileLosses").textContent = state.losses;
  document.getElementById("profileDraws").textContent = state.draws;

  const avatars = ["🦊","🐸","🐤","🐧","🐼","🦁","🐙","🦄"];
  const picker = document.getElementById("profileAvatars");
  picker.replaceChildren();
  avatars.forEach(avatar => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = avatar;
    button.className = avatar === state.profile.avatar ? "selected" : "";
    button.addEventListener("click", () => {
      Progress.setProfile(nameInput.value, avatar);
      renderProfile();
    });
    picker.appendChild(button);
  });

  const achievements = document.getElementById("achievementsList");
  achievements.replaceChildren();
  Object.entries(Progress.achievementDefs).forEach(([id, def]) => {
    const item = document.createElement("div");
    item.className = `achievement${state.achievements[id] ? " unlocked" : ""}`;
    item.innerHTML = `<strong>${def.title}</strong><small>${def.hint}</small>`;
    achievements.appendChild(item);
  });

  const status = Progress.dailyStatus();
  const streak = document.getElementById("dailyStreak");
  const rewards = [50,75,100,125,150,200,300];
  streak.replaceChildren();
  rewards.forEach((reward, index) => {
    const day = document.createElement("span");
    day.textContent = `Day ${index + 1}\n◆ ${reward}`;
    if (index + 1 <= status.streak) day.classList.add("claimed");
    streak.appendChild(day);
  });
  document.getElementById("dailyClaim").disabled = !status.available;
}

document.getElementById("profileChip")?.addEventListener("click", () => {
  renderProfile();
  showScreen("profileScreen");
});
document.getElementById("profileName")?.addEventListener("change", event => {
  Progress.setProfile(event.currentTarget.value, Progress.get().profile.avatar);
});
document.querySelectorAll("[data-profile-tab]").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-profile-tab]").forEach(tab => tab.classList.toggle("active", tab === button));
    ["profile","achievements","daily"].forEach(name => {
      document.getElementById(`profileTab${name === "profile" ? "Profile" : name === "achievements" ? "Achievements" : "Daily"}`).hidden =
        button.dataset.profileTab !== name;
    });
  });
});
document.getElementById("dailyClaim")?.addEventListener("click", () => {
  const result = Progress.claimDaily();
  if (result.claimed) {
    Effects.confettiBurst(30);
    showToast(`+${result.coins} coins`);
    renderProfile();
  }
});
Progress.subscribe(renderProfile);

window.checkProgress = () => console.log("checkProgress", Progress.checkProgress());
window.checkSettings = () => console.log("checkSettings", Settings.checkSettings());
window.checkSnake = () => console.log("checkSnake", typeof SnakeUI !== "undefined" ? SnakeUI.checkSnake() : "SnakeUI not loaded");
window.checkAchievements = () => {
  const before = Progress.get().coins;
  Progress.event("__none__", {});
  Progress.event("ludo:redWin");
  const once = Progress.get().coins;
  Progress.event("ludo:redWin");
  const twice = Progress.get().coins;
  console.log("checkAchievements", {
    firstWinUnlocked: !!Progress.get().achievements.firstWin,
    ludoChampionUnlocked: !!Progress.get().achievements.ludoChampion,
    singleUnlockCoinDelta: once - before,
    repeatedEventCoinDelta: twice - once
  });
};
