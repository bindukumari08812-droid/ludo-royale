const CarromLogic = (() => {
  const DEFAULT_BOARD_SIZE = 600;
  const FIXED_STEP = 1 / 120;
  const MEN_RADIUS_RATIO = 0.017;
  const STRIKER_RADIUS_RATIO = 0.026;
  const POCKET_RADIUS_RATIO = 0.04;
  const MAX_AIM_DISTANCE = 150;
  const MIN_SHOT_DISTANCE = 14;
  const MAX_SPEED = 900;
  const STOP_SPEED = 6;
  const POCKETS = [[0.045, 0.045], [0.955, 0.045], [0.045, 0.955], [0.955, 0.955]];

  function createPiece(x, y, radius, extra = {}) {
    return { x, y, vx: 0, vy: 0, radius, pocketed: false, ...extra };
  }

  function createGame(boardSize = DEFAULT_BOARD_SIZE) {
    if (!Number.isFinite(boardSize) || boardSize <= 0) {
      throw new RangeError("Carrom board size must be a positive number.");
    }

    const men = [];
    for (let index = 0; index < 18; index++) {
      const ring = index < 6 ? 0.052 : 0.104;
      const angle = (index < 6 ? index : index - 6) * Math.PI / (index < 6 ? 3 : 6) +
        (index < 6 ? 0 : Math.PI / 12);
      men.push(createPiece(
        boardSize * (0.5 + Math.cos(angle) * ring),
        boardSize * (0.5 + Math.sin(angle) * ring),
        boardSize * MEN_RADIUS_RATIO,
        { id: index, color: index % 2 === 0 ? "ivory" : "black" }
      ));
    }

    return {
      boardSize,
      men,
      queen: createPiece(boardSize * 0.5, boardSize * 0.5, boardSize * MEN_RADIUS_RATIO),
      striker: createPiece(boardSize * 0.5, boardSize * 0.865, boardSize * STRIKER_RADIUS_RATIO),
      current: 0,
      scores: [0, 0],
      gameOver: false,
      winner: null,
      queenPending: null,
      shotPocketed: [],
      strikerFoul: false
    };
  }

  function resizeGame(state, boardSize) {
    if (!isValidState(state) || !Number.isFinite(boardSize) || boardSize <= 0) return false;
    const scale = boardSize / state.boardSize;
    [...state.men, state.queen, state.striker].forEach(piece => {
      piece.x *= scale;
      piece.y *= scale;
      piece.vx *= scale;
      piece.vy *= scale;
      piece.radius *= scale;
    });
    state.boardSize = boardSize;
    return true;
  }

  function clientToBoardCoordinates(clientX, clientY, rect, backingWidth, backingHeight, dpr) {
    if (!rect || !Number.isFinite(rect.width) || !Number.isFinite(rect.height) ||
        rect.width <= 0 || rect.height <= 0 ||
        !Number.isFinite(backingWidth) || !Number.isFinite(backingHeight) ||
        backingWidth <= 0 || backingHeight <= 0 || !Number.isFinite(dpr) || dpr <= 0) return null;
    const logicalWidth = backingWidth / dpr;
    const logicalHeight = backingHeight / dpr;
    return {
      x: (clientX - rect.left) * (backingWidth / rect.width) / dpr,
      y: (clientY - rect.top) * (backingHeight / rect.height) / dpr,
      scaleX: logicalWidth / rect.width,
      scaleY: logicalHeight / rect.height
    };
  }

  function shoot(state, dx, dy, power = 1) {
    if (!isValidState(state) || state.gameOver || isMoving(state) ||
        !Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(power)) return false;
    const distance = Math.hypot(dx, dy);
    if (distance < MIN_SHOT_DISTANCE) return false;

    const strength = Math.min(1, distance / MAX_AIM_DISTANCE) * Math.min(1, Math.max(0, power));
    const speed = MAX_SPEED * strength;
    const baseline = state.current === 0 ? 0.865 : 0.135;
    state.striker.y = state.boardSize * baseline;
    state.striker.vx = dx / distance * speed;
    state.striker.vy = dy / distance * speed;
    state.strikerFoul = false;
    state.shotPocketed = [];
    return true;
  }

  function activePieces(state) {
    return [...state.men, state.queen, state.striker].filter(piece => !piece.pocketed);
  }

  function isMoving(state) {
    return activePieces(state).some(piece => Math.hypot(piece.vx, piece.vy) > STOP_SPEED);
  }

  function settleSlowPieces(state) {
    activePieces(state).forEach(piece => {
      if (Math.hypot(piece.vx, piece.vy) <= STOP_SPEED) {
        piece.vx = 0;
        piece.vy = 0;
      }
    });
  }

  function stopAll(state) {
    if (!isValidState(state)) return false;
    activePieces(state).forEach(piece => { piece.vx = 0; piece.vy = 0; });
    return true;
  }

  function step(state) {
    if (!isValidState(state)) return false;
    settleSlowPieces(state);
    if (!isMoving(state)) return false;

    const pieces = activePieces(state);
    const smallestRadius = Math.min(...pieces.map(piece => piece.radius));
    const fastest = Math.max(...pieces.map(piece => Math.hypot(piece.vx, piece.vy)));
    const maxSubstepDistance = Math.max(1, smallestRadius * 0.45);
    const substeps = Math.max(1, Math.ceil(fastest * FIXED_STEP / maxSubstepDistance));
    const dt = FIXED_STEP / substeps;
    const damping = Math.pow(0.985, 1 / substeps);

    for (let substep = 0; substep < substeps; substep++) {
      pieces.forEach(piece => {
        if (piece.pocketed) return;
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        if (pocketPiece(state, piece)) return;
        bounceFromWalls(state, piece);
      });

      for (let first = 0; first < pieces.length; first++) {
        const a = pieces[first];
        if (a.pocketed) continue;
        for (let second = first + 1; second < pieces.length; second++) {
          const b = pieces[second];
          if (!b.pocketed) resolveCollision(a, b, state.striker);
        }
      }

      pieces.forEach(piece => {
        if (piece.pocketed) return;
        piece.vx *= damping;
        piece.vy *= damping;
        if (Math.hypot(piece.vx, piece.vy) <= STOP_SPEED) {
          piece.vx = 0;
          piece.vy = 0;
        }
      });
    }
    return isMoving(state);
  }

  function pocketPiece(state, piece) {
    const pocketRadius = state.boardSize * POCKET_RADIUS_RATIO;
    const pocketed = POCKETS.some(([x, y]) =>
      Math.hypot(piece.x - x * state.boardSize, piece.y - y * state.boardSize) <= pocketRadius);
    if (!pocketed) return false;

    piece.pocketed = true;
    piece.vx = 0;
    piece.vy = 0;
    if (piece === state.striker) state.strikerFoul = true;
    else state.shotPocketed.push(piece === state.queen ? "queen" : piece.id);
    return true;
  }

  function bounceFromWalls(state, piece) {
    const low = state.boardSize * 0.065 + piece.radius;
    const high = state.boardSize * 0.935 - piece.radius;
    const pocketApproach = POCKETS.some(([x, y]) =>
      Math.abs(piece.x - x * state.boardSize) <= state.boardSize * POCKET_RADIUS_RATIO + piece.radius &&
      Math.abs(piece.y - y * state.boardSize) <= state.boardSize * POCKET_RADIUS_RATIO + piece.radius);
    if (piece.x < low && !pocketApproach) {
      piece.x = low;
      piece.vx = Math.abs(piece.vx) * 0.85;
    } else if (piece.x > high && !pocketApproach) {
      piece.x = high;
      piece.vx = -Math.abs(piece.vx) * 0.85;
    }
    if (piece.y < low && !pocketApproach) {
      piece.y = low;
      piece.vy = Math.abs(piece.vy) * 0.85;
    } else if (piece.y > high && !pocketApproach) {
      piece.y = high;
      piece.vy = -Math.abs(piece.vy) * 0.85;
    }
  }

  function mass(piece, striker) {
    return piece === striker ? 1.8 : 1;
  }

  function resolveCollision(a, b, striker = null) {
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    let distance = Math.hypot(dx, dy);
    const minDistance = a.radius + b.radius;
    if (distance >= minDistance) return;
    if (distance === 0) {
      dx = 1;
      dy = 0;
      distance = 1;
    }

    const nx = dx / distance;
    const ny = dy / distance;
    const inverseA = 1 / mass(a, striker);
    const inverseB = 1 / mass(b, striker);
    const inverseTotal = inverseA + inverseB;
    const overlap = minDistance - distance;
    a.x -= nx * overlap * inverseA / inverseTotal;
    a.y -= ny * overlap * inverseA / inverseTotal;
    b.x += nx * overlap * inverseB / inverseTotal;
    b.y += ny * overlap * inverseB / inverseTotal;

    const relativeVelocity = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (relativeVelocity >= 0) return;
    const impulse = -(1 + 0.96) * relativeVelocity / inverseTotal;
    a.vx -= impulse * inverseA * nx;
    a.vy -= impulse * inverseA * ny;
    b.vx += impulse * inverseB * nx;
    b.vy += impulse * inverseB * ny;
  }

  function completeShot(state) {
    if (!isValidState(state)) return null;
    settleSlowPieces(state);
    if (isMoving(state)) return null;
    const shooter = state.current;
    const ownColor = shooter === 0 ? "ivory" : "black";
    const ownPocketed = state.shotPocketed.filter(id =>
      state.men.some(man => man.id === id && man.color === ownColor));
    const opponentPocketed = state.shotPocketed.filter(id =>
      state.men.some(man => man.id === id && man.color !== ownColor));
    const queenPocketed = state.shotPocketed.includes("queen");
    let queenAwarded = false;

    ownPocketed.forEach(() => { state.scores[shooter]++; });
    opponentPocketed.forEach(id => {
      const man = state.men.find(item => item.id === id);
      if (man) {
        man.pocketed = false;
        man.x = state.boardSize * (0.5 + ((man.id % 3) - 1) * 0.035);
        man.y = state.boardSize * (0.5 + (Math.floor(man.id / 3) - 3) * 0.035);
      }
    });

    if (state.queenPending === shooter) {
      if (ownPocketed.length) {
        state.scores[shooter] += 3;
        queenAwarded = true;
      } else {
        state.queen.pocketed = false;
        state.queen.x = state.boardSize * 0.5;
        state.queen.y = state.boardSize * 0.5;
      }
      state.queenPending = null;
    } else if (queenPocketed && ownPocketed.length) {
      state.scores[shooter] += 3;
      queenAwarded = true;
    } else if (queenPocketed) {
      state.queenPending = shooter;
    }

    const foul = state.strikerFoul;
    if (foul) state.scores[shooter] = Math.max(0, state.scores[shooter] - 1);
    const retainTurn = (ownPocketed.length > 0 || queenPocketed) &&
      opponentPocketed.length === 0 && !foul;
    state.current = retainTurn ? shooter : (shooter + 1) % 2;
    state.striker.pocketed = false;
    state.striker.x = state.boardSize * 0.5;
    state.striker.y = state.boardSize * (state.current === 0 ? 0.865 : 0.135);
    state.striker.vx = 0;
    state.striker.vy = 0;
    state.strikerFoul = false;
    state.shotPocketed = [];

    for (let player = 0; player < 2; player++) {
      const color = player === 0 ? "ivory" : "black";
      const allMenPocketed = state.men.filter(man => man.color === color && man.pocketed).length === 9;
      if (allMenPocketed && state.queen.pocketed && state.queenPending === null) {
        state.gameOver = true;
        state.winner = player;
      }
    }
    return {
      player: shooter,
      ownPocketed: ownPocketed.length,
      opponentPocketed: opponentPocketed.length,
      queenAwarded,
      foul,
      winner: state.winner,
      gameOver: state.gameOver
    };
  }

  function isValidState(state) {
    return Boolean(state && Number.isFinite(state.boardSize) && state.boardSize > 0 &&
      Array.isArray(state.men) && state.men.length === 18 &&
      Array.isArray(state.scores) && state.scores.length === 2 &&
      state.scores.every(score => Number.isInteger(score) && score >= 0) &&
      [0, 1].includes(state.current) && state.queen && state.striker &&
      [...state.men, state.queen, state.striker].every(piece =>
        Number.isFinite(piece.x) && Number.isFinite(piece.y) &&
        Number.isFinite(piece.vx) && Number.isFinite(piece.vy) &&
        Number.isFinite(piece.radius) && piece.radius > 0) &&
      state.men.every(man => ["ivory", "black"].includes(man.color)));
  }

  function runCarromTests() {
    const setup = createGame();
    const setupValid = isValidState(setup) && setup.men.length === 18 &&
      setup.men.filter(man => man.color === "ivory").length === 9;
    const canShoot = shoot(setup, 0, -90);
    const moving = step(setup);
    const passes = setupValid && canShoot && moving && isValidState(setup);
    console.log(`${passes ? "PASS" : "FAIL"} Carrom: setup, shot, and fixed-step physics`);
    return { passed: passes ? 1 : 0, failed: passes ? 0 : 1 };
  }

  return Object.freeze({
    DEFAULT_BOARD_SIZE,
    FIXED_STEP,
    MAX_AIM_DISTANCE,
    MIN_SHOT_DISTANCE,
    MAX_SPEED,
    STOP_SPEED,
    POCKETS,
    createGame,
    resizeGame,
    clientToBoardCoordinates,
    shoot,
    step,
    isMoving,
    stopAll,
    completeShot,
    isValidState,
    runCarromTests
  });
})();

if (typeof module !== "undefined" && module.exports) module.exports = CarromLogic;
if (typeof window !== "undefined") window.CarromLogic = CarromLogic;

if (typeof document !== "undefined") {
  (() => {
    const canvas = document.getElementById("carromBoard");
    const context = canvas.getContext("2d");
    const turnLabel = document.getElementById("carromTurn");
    let game = null;
    let running = false;
    let raf = 0;
    let computerTimer = 0;
    let lastFrameTime = 0;
    let shotStartedAt = 0;
    let pausedAt = 0;
    let accumulator = 0;
    let dpr = 1;
    let drag = null;

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const oldSize = game ? game.boardSize : 0;
      const size = Math.min(rect.width, rect.height);
      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (game && Math.abs(oldSize - size) > 0.5) CarromLogic.resizeGame(game, size);
      draw();
    }

    function boardPoint(event) {
      const rect = canvas.getBoundingClientRect();
      return CarromLogic.clientToBoardCoordinates(
        event.clientX, event.clientY, rect, canvas.width, canvas.height, dpr
      );
    }

    function draw() {
      if (!game) return;
      const size = game.boardSize;
      context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      context.save();
      context.strokeStyle = "rgba(0,229,255,.55)";
      context.lineWidth = size * 0.008;
      context.strokeRect(size * 0.06, size * 0.06, size * 0.88, size * 0.88);
      context.strokeStyle = "rgba(255,43,214,.42)";
      context.lineWidth = size * 0.003;
      context.strokeRect(size * 0.12, size * 0.12, size * 0.76, size * 0.76);
      CarromLogic.POCKETS.forEach(([x, y]) => {
        context.beginPath();
        context.arc(x * size, y * size, size * 0.04, 0, Math.PI * 2);
        context.fillStyle = "#02050d";
        context.fill();
        context.strokeStyle = "rgba(0,229,255,.58)";
        context.lineWidth = size * 0.003;
        context.stroke();
      });

      [0, 1].forEach(player => {
        const y = size * (player === 0 ? 0.865 : 0.135);
        context.strokeStyle = player === game.current ? "#00e5ff" : "rgba(255,255,255,.22)";
        context.lineWidth = size * 0.003;
        context.beginPath();
        context.moveTo(size * 0.22, y);
        context.lineTo(size * 0.78, y);
        context.stroke();
        [0.22, 0.78].forEach(x => {
          context.beginPath();
          context.arc(size * x, y, size * 0.03, 0, Math.PI * 2);
          context.stroke();
        });
      });

      if (!game.queen.pocketed) drawDisc(game.queen, "#ff2bd6", "Q");
      game.men.forEach(man => {
        if (!man.pocketed) drawDisc(man, man.color === "ivory" ? "#e8f4ff" : "#18243d");
      });
      if (!game.striker.pocketed) drawDisc(game.striker, "#00e5ff", "●");

      if (drag && drag.mode === "aim" && drag.aim) {
        context.beginPath();
        context.moveTo(game.striker.x, game.striker.y);
        context.lineTo(game.striker.x + drag.aim.x, game.striker.y + drag.aim.y);
        context.strokeStyle = "rgba(0,229,255,.75)";
        context.lineWidth = size * 0.004;
        context.setLineDash([size * 0.012, size * 0.01]);
        context.stroke();
        context.setLineDash([]);
        drawPowerBar(size, Math.min(1, Math.hypot(drag.aim.x, drag.aim.y) /
          CarromLogic.MAX_AIM_DISTANCE));
      }
      context.restore();

      document.getElementById("carromScore").textContent =
        `Ivory ${game.scores[0]} · Black ${game.scores[1]}`;
      turnLabel.textContent = game.current === 0
        ? "Player 1 · Ivory to shoot"
        : running ? "Computer · Black is shooting" : "Computer · Black to shoot";
    }

    function drawDisc(piece, fill, text = "") {
      context.beginPath();
      context.arc(piece.x, piece.y, piece.radius, 0, Math.PI * 2);
      context.fillStyle = fill;
      context.shadowColor = fill;
      context.shadowBlur = piece.radius * 0.8;
      context.fill();
      context.shadowBlur = 0;
      context.strokeStyle = "rgba(255,255,255,.8)";
      context.lineWidth = Math.max(1, piece.radius * 0.12);
      context.stroke();
      if (text) {
        context.fillStyle = "#07101e";
        context.font = `bold ${piece.radius * 0.9}px sans-serif`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(text, piece.x, piece.y);
      }
    }

    function drawPowerBar(size, power) {
      const width = size * 0.28;
      const height = Math.max(4, size * 0.012);
      const x = (size - width) / 2;
      const y = size * 0.94;
      context.fillStyle = "rgba(255,255,255,.16)";
      context.fillRect(x, y, width, height);
      context.fillStyle = "#00e5ff";
      context.fillRect(x, y, width * power, height);
    }

    function preventPointerDefault(event) {
      if (event.cancelable) event.preventDefault();
    }

    function onPointerDown(event) {
      preventPointerDefault(event);
      if (!game || running || game.gameOver || game.current !== 0 ||
          CarromLogic.isMoving(game)) return;
      const point = boardPoint(event);
      if (!point) return;
      const baselineY = game.boardSize * 0.865;
      const nearStriker = Math.hypot(point.x - game.striker.x, point.y - baselineY) <=
        game.striker.radius * 2.2;
      if (!nearStriker) return;

      drag = {
        pointerId: event.pointerId,
        startX: point.x,
        startY: point.y,
        strikerOffsetX: point.x - game.striker.x,
        mode: null,
        aim: null
      };
      canvas.setPointerCapture(event.pointerId);
      draw();
    }

    function onPointerMove(event) {
      preventPointerDefault(event);
      if (!drag || drag.pointerId !== event.pointerId) return;
      const point = boardPoint(event);
      if (!point) return;
      const dx = point.x - drag.startX;
      const dy = point.y - drag.startY;
      if (!drag.mode && Math.hypot(dx, dy) >= 8) {
        drag.mode = Math.abs(dx) >= Math.abs(dy) ? "position" : "aim";
      }
      if (drag.mode === "position") {
        game.striker.x = findFreeBaselineX(game, point.x - drag.strikerOffsetX);
      } else if (drag.mode === "aim") {
        const aimX = drag.startX - point.x;
        const aimY = drag.startY - point.y;
        const length = Math.hypot(aimX, aimY);
        const limited = Math.min(length, CarromLogic.MAX_AIM_DISTANCE);
        drag.aim = length
          ? { x: aimX / length * limited, y: aimY / length * limited }
          : null;
      }
      draw();
    }

    function onPointerUp(event) {
      preventPointerDefault(event);
      if (!drag || drag.pointerId !== event.pointerId) return;
      const aim = drag.mode === "aim" ? drag.aim : null;
      drag = null;
      if (aim && Math.hypot(aim.x, aim.y) >= CarromLogic.MIN_SHOT_DISTANCE) {
        launchShot(aim.x, aim.y);
      } else {
        draw();
      }
    }

    function onPointerCancel(event) {
      preventPointerDefault(event);
      if (!drag || drag.pointerId !== event.pointerId) return;
      drag = null;
      draw();
    }

    function findFreeBaselineX(state, requestedX) {
      const min = state.boardSize * 0.22;
      const max = state.boardSize * 0.78;
      const step = Math.max(1, state.boardSize * 0.003);
      const center = Math.min(max, Math.max(min, requestedX));
      const candidates = [];
      for (let x = min; x <= max; x += step) candidates.push(x);
      candidates.sort((a, b) => Math.abs(a - center) - Math.abs(b - center));
      const baseline = state.boardSize * (state.current === 0 ? 0.865 : 0.135);
      const pieces = state.queen.pocketed ? state.men : [...state.men, state.queen];
      const clear = candidates.find(x => pieces.every(piece => piece.pocketed ||
        Math.hypot(x - piece.x, baseline - piece.y) >= state.striker.radius + piece.radius));
      return clear === undefined ? center : clear;
    }

    function launchShot(dx, dy) {
      if (!game || running || game.current !== 0 && game.current !== 1 ||
          !CarromLogic.shoot(game, dx, dy)) return false;
      running = true;
      shotStartedAt = performance.now();
      pausedAt = 0;
      accumulator = 0;
      startAnimationLoop();
      draw();
      return true;
    }

    function startAnimationLoop() {
      if (raf || !running || document.body.dataset.screen !== "carromScreen") return;
      lastFrameTime = performance.now();
      raf = requestAnimationFrame(animate);
    }

    function animate(timestamp) {
      raf = 0;
      if (!running || document.body.dataset.screen !== "carromScreen") return;
      const elapsed = Math.min(Math.max(0, timestamp - lastFrameTime), 50) / 1000;
      lastFrameTime = timestamp;
      accumulator += elapsed;
      while (accumulator >= CarromLogic.FIXED_STEP) {
        CarromLogic.step(game);
        accumulator -= CarromLogic.FIXED_STEP;
      }

      if (timestamp - shotStartedAt >= 12000 && CarromLogic.isMoving(game)) {
        CarromLogic.stopAll(game);
      }
      if (CarromLogic.isMoving(game)) {
        draw();
        raf = requestAnimationFrame(animate);
        return;
      }

      running = false;
      accumulator = 0;
      finishShot();
    }

    function finishShot() {
      const result = CarromLogic.completeShot(game);
      if (!result) return;
      if (result.ownPocketed || result.opponentPocketed || result.queenAwarded) {
        beep(400, 0.12, "sine", 0.07, 0, result.ownPocketed ? 650 : 220);
      }
      draw();
      if (result.gameOver) {
        const rewardType = result.winner === 0 ? "win" : "loss";
        const reward = Progress.recordResult("Carrom", rewardType, { matchId:`carrom:${Date.now()}` });
        const panel = document.getElementById("carromWinnerPanel");
        const rewardNode = document.createElement("p");
        rewardNode.textContent = `+${reward.coins} coins   +${reward.xp} XP${reward.levelUp ? " · Level up!" : ""}`;
        panel.appendChild(rewardNode);
        playHomeSound();
        const winner = result.winner === 0 ? "Player 1" : "Computer";
        document.getElementById("carromWinner").textContent = `${winner} wins!`;
        document.getElementById("carromWinnerPanel").hidden = false;
      } else {
        scheduleComputerTurn();
      }
    }

    function scheduleComputerTurn() {
      clearTimeout(computerTimer);
      if (!game || game.gameOver || game.current !== 1 ||
          document.body.dataset.screen !== "carromScreen") return;
      computerTimer = setTimeout(takeComputerShot, 650);
    }

    function takeComputerShot() {
      computerTimer = 0;
      if (!game || game.gameOver || game.current !== 1 || running ||
          document.body.dataset.screen !== "carromScreen") return;
      const size = game.boardSize;
      const baseline = size * 0.135;
      game.striker.x = findFreeBaselineX(game, size * (0.4 + Math.random() * 0.2));
      game.striker.y = baseline;
      const targets = game.men.filter(man => !man.pocketed && man.color === "black");
      const fallback = game.men.filter(man => !man.pocketed);
      if (!game.queen.pocketed) fallback.push(game.queen);
      const targetPool = targets.length ? targets : fallback;
      if (!targetPool.length) {
        CarromLogic.stopAll(game);
        finishShot();
        return;
      }
      const target = targetPool.reduce((nearest, piece) =>
        Math.hypot(piece.x - game.striker.x, piece.y - baseline) <
          Math.hypot(nearest.x - game.striker.x, nearest.y - baseline) ? piece : nearest);
      const dx = target.x - game.striker.x;
      const dy = target.y - baseline;
      const length = Math.hypot(dx, dy) || 1;
      launchShot(dx / length * CarromLogic.MAX_AIM_DISTANCE,
        dy / length * CarromLogic.MAX_AIM_DISTANCE);
    }

    function start() {
      cancelAnimationFrame(raf);
      clearTimeout(computerTimer);
      raf = 0;
      computerTimer = 0;
      game = CarromLogic.createGame(readBoardSize());
      shownToasts.clear();
      running = false;
      pausedAt = 0;
      accumulator = 0;
      drag = null;
      document.getElementById("carromWinnerPanel").hidden = true;
      requestAnimationFrame(resizeCanvas);
    }

    function readBoardSize() {
      const rect = canvas.getBoundingClientRect();
      return Math.max(1, Math.min(rect.width || CarromLogic.DEFAULT_BOARD_SIZE,
        rect.height || CarromLogic.DEFAULT_BOARD_SIZE));
    }

    function prepare() {
      if (!game) start();
      else requestAnimationFrame(resizeCanvas);
    }

    function resume() {
      if (!game || document.body.dataset.screen !== "carromScreen") return;
      if (pausedAt) {
        shotStartedAt += performance.now() - pausedAt;
        pausedAt = 0;
      }
      requestAnimationFrame(resizeCanvas);
      if (running) {
        if (CarromLogic.isMoving(game)) startAnimationLoop();
        else finishShot();
      } else {
        scheduleComputerTurn();
      }
    }

    function pause() {
      clearTimeout(computerTimer);
      computerTimer = 0;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (running && !pausedAt) pausedAt = performance.now();
      drag = null;
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("orientationchange", () => requestAnimationFrame(resizeCanvas));
    document.getElementById("carromAgain").addEventListener("click", start);
    resizeCanvas();

    window.CarromUI = { start, prepare, resume, pause };
  })();
}
