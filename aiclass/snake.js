const SnakeGame = (() => {
  const DIRECTIONS = Object.freeze([
    Object.freeze({ x: 1, y: 0 }),
    Object.freeze({ x: -1, y: 0 }),
    Object.freeze({ x: 0, y: 1 }),
    Object.freeze({ x: 0, y: -1 })
  ]);

  function createGame(random = Math.random) {
    const state = {
      size: 20,
      snake: [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }],
      dir: { x: 1, y: 0 },
      food: null,
      score: 0,
      over: false,
      paused: false
    };
    spawnFood(state, random);
    return state;
  }

  function isDirection(direction) {
    return DIRECTIONS.some(candidate =>
      candidate.x === direction?.x && candidate.y === direction?.y
    );
  }

  function isOpposite(first, second) {
    return first.x === -second.x && first.y === -second.y;
  }

  function queueDirection(state, next) {
    if (!state || !next || !isDirection(next) || isOpposite(state.dir, next)) return false;
    state.dir = { x: next.x, y: next.y };
    return true;
  }

  function queueTurn(queue, current, next) {
    if (!Array.isArray(queue) || queue.length >= 2 || !next || !isDirection(next)) return false;
    const previous = queue.length ? queue[queue.length - 1] : current;
    if (isOpposite(previous, next)) return false;
    queue.push({ x: next.x, y: next.y });
    return true;
  }

  function spawnFood(state, random = Math.random) {
    const freeCells = [];
    for (let y = 0; y < state.size; y++) {
      for (let x = 0; x < state.size; x++) {
        if (!state.snake.some(segment => segment.x === x && segment.y === y)) {
          freeCells.push({ x, y });
        }
      }
    }
    if (!freeCells.length) {
      state.food = null;
      return false;
    }
    const index = Math.min(freeCells.length - 1, Math.floor(random() * freeCells.length));
    state.food = freeCells[index];
    return true;
  }

  function movesPerSecond(score) {
    return Math.min(16, 8 + Math.floor(score / 5));
  }

  function speedForScore(score) {
    return Math.min(16, 8 + Math.floor(score / 5) * 2);
  }

  function step(state, random = Math.random) {
    const head = {
      x: (state.snake[0].x + state.dir.x + state.size) % state.size,
      y: (state.snake[0].y + state.dir.y + state.size) % state.size
    };
    const eats = head.x === state.food?.x && head.y === state.food?.y;
    const body = eats ? state.snake : state.snake.slice(0, -1);
    if (body.some(segment => segment.x === head.x && segment.y === head.y)) {
      state.over = true;
      return false;
    }

    state.snake.unshift(head);
    if (head.x === state.food?.x && head.y === state.food?.y) {
      state.score++;
      if (!spawnFood(state, random)) state.over = true;
      return "ate";
    }
    state.snake.pop();
    return "move";
  }

  function checkSnake() {
    let passed = 0;
    let failed = 0;
    const check = (name, condition) => {
      if (condition) {
        passed++;
        console.log(`PASS ${name}`);
      } else {
        failed++;
        console.error(`FAIL ${name}`);
      }
    };

    const initial = createGame(() => 0);
    check("initial state has three segments and free-cell food",
      initial.size === 20 && initial.snake.length === 3 &&
      initial.snake[0].x === 10 && initial.snake[0].y === 10 &&
      initial.dir.x === 1 && initial.dir.y === 0 &&
      initial.food && !initial.snake.some(segment =>
        segment.x === initial.food.x && segment.y === initial.food.y));

    const moving = createGame(() => 0);
    check("one tick moves the head exactly one cell",
      step(moving) === "move" && moving.snake[0].x === 11 && moving.snake[0].y === 10);

    const growing = createGame(() => 0);
    growing.food = { x: 11, y: 10 };
    check("eating grows by one and increments score",
      step(growing, () => 0) === "ate" && growing.snake.length === 4 && growing.score === 1);

    const wrapRight = createGame();
    wrapRight.snake = [{ x: 19, y: 10 }, { x: 18, y: 10 }, { x: 17, y: 10 }];
    check("right-edge wrap re-enters left", step(wrapRight) === "move" && wrapRight.snake[0].x === 0);
    const wrapLeft = createGame();
    wrapLeft.snake = [{ x: 0, y: 10 }, { x: 1, y: 10 }, { x: 2, y: 10 }];
    wrapLeft.dir = { x: -1, y: 0 };
    check("left-edge wrap re-enters right", step(wrapLeft) === "move" && wrapLeft.snake[0].x === 19);
    const wrapDown = createGame();
    wrapDown.snake = [{ x: 10, y: 19 }, { x: 9, y: 19 }, { x: 8, y: 19 }];
    wrapDown.dir = { x: 0, y: 1 };
    check("bottom-edge wrap re-enters top", step(wrapDown) === "move" && wrapDown.snake[0].y === 0);
    const wrapUp = createGame();
    wrapUp.snake = [{ x: 10, y: 0 }, { x: 10, y: 1 }, { x: 10, y: 2 }];
    wrapUp.dir = { x: 0, y: -1 };
    check("top-edge wrap re-enters bottom", step(wrapUp) === "move" && wrapUp.snake[0].y === 19);

    const self = createGame();
    self.snake = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 9, y: 11 }, { x: 9, y: 10 }];
    self.dir = { x: 0, y: 1 };
    check("self collision ends the game", step(self) === false && self.over);

    const reverse = createGame();
    check("direct reversal is rejected", !queueDirection(reverse, { x: -1, y: 0 }));

    const queued = [];
    const queueAcceptsTurns = queueTurn(queued, { x: 1, y: 0 }, { x: 0, y: -1 }) &&
      !queueTurn(queued, { x: 1, y: 0 }, { x: 0, y: 1 }) &&
      queueTurn(queued, { x: 1, y: 0 }, { x: -1, y: 0 }) &&
      !queueTurn(queued, { x: 1, y: 0 }, { x: 1, y: 0 });
    check("direction queue caps at two and rejects reversing the queued turn", queueAcceptsTurns);

    const food = createGame();
    spawnFood(food, () => 0);
    check("food never spawns on the snake",
      !food.snake.some(segment => segment.x === food.food.x && segment.y === food.food.y));

    check("speed starts at eight and increases by one per five foods to sixteen",
      movesPerSecond(0) === 8 && movesPerSecond(5) === 9 &&
      movesPerSecond(40) === 16 && movesPerSecond(100) === 16);

    console.log(`Snake tests: ${passed} passed, ${failed} failed.`);
    return { passed, failed };
  }

  return {
    createGame,
    isDirection,
    isOpposite,
    queueDirection,
    queueTurn,
    spawnFood,
    movesPerSecond,
    speedForScore,
    step,
    checkSnake,
    runSnakeTests: checkSnake
  };
})();

if (typeof module !== "undefined" && module.exports) module.exports = SnakeGame;

if (typeof document !== "undefined") {
  (() => {
    const S = SnakeGame;
    const screenId = "snakeScreen";
    const screen = document.getElementById(screenId);
    const gamePanel = screen.querySelector(".snake-game");
    const playArea = gamePanel.querySelector(".snake-play");
    const boardArea = gamePanel.querySelector(".snake-board-wrap");
    const canvas = document.getElementById("snakeBoard");
    const startOverlay = document.getElementById("snakeStart");
    const scoreElement = document.getElementById("snakeScore");
    const bestElement = document.getElementById("snakeBest");
    const pauseButton = document.getElementById("snakePause");
    const winner = document.getElementById("snakeWinner");
    const context = canvas.getContext("2d");
    const localBestKey = "ludoRoyaleSnakeBest";
    let state = S.createGame();
    let directionQueue = [];
    let frameId = null;
    let lastFrameTime = 0;
    let accumulator = 0;
    let boardSize = 0;
    let dpr = 1;
    let started = false;
    let paused = false;
    let rewardAwarded = false;
    let pointerStart = null;
    let canvasFrame = document.createElement("div");
    let footer = document.createElement("footer");

    canvasFrame.className = "snake-canvas-frame";
    boardArea.insertBefore(canvasFrame, canvas);
    canvasFrame.append(canvas, startOverlay);

    footer.className = "snake-footer";
    footer.setAttribute("aria-label", "Snake controls");
    pauseButton.classList.remove("games-secondary");
    pauseButton.classList.add("games-primary");
    const restartButton = document.createElement("button");
    restartButton.type = "button";
    restartButton.className = "games-secondary";
    restartButton.textContent = "Restart";
    restartButton.addEventListener("click", prepare);
    footer.append(pauseButton, restartButton);
    gamePanel.insertBefore(footer, winner);

    const headerHome = gamePanel.querySelector(".extra-game-header [data-games-home]");
    if (headerHome) headerHome.textContent = "Home";

    function isScreenVisible() {
      return document.body.dataset.screen === screenId && !screen.hidden;
    }

    function readBest() {
      return Number(localStorage.getItem(localBestKey) || 0);
    }

    function updateBest() {
      const best = Math.max(state.score, readBest());
      if (best !== readBest()) localStorage.setItem(localBestKey, String(best));
      bestElement.textContent = String(best);
    }

    function render(time = performance.now()) {
      if (!boardSize || !context) return;

      const cell = boardSize / state.size;
      const themeBoard = getComputedStyle(document.body).getPropertyValue("--board-bg").trim() || "#06090f";
      context.save();
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, boardSize, boardSize);
      context.fillStyle = themeBoard;
      context.fillRect(0, 0, boardSize, boardSize);

      context.beginPath();
      context.strokeStyle = "rgba(255,255,255,.05)";
      context.lineWidth = 1;
      for (let i = 1; i < state.size; i++) {
        const line = i * cell;
        context.moveTo(line, 0);
        context.lineTo(line, boardSize);
        context.moveTo(0, line);
        context.lineTo(boardSize, line);
      }
      context.stroke();

      if (state.food) {
        const pulse = 0.92 + 0.08 * Math.sin(time / 300);
        context.save();
        context.fillStyle = "#ff4d5e";
        context.shadowColor = "#ff4d5e";
        context.shadowBlur = 16;
        context.beginPath();
        context.arc(
          (state.food.x + 0.5) * cell,
          (state.food.y + 0.5) * cell,
          cell * 0.31 * pulse,
          0,
          Math.PI * 2
        );
        context.fill();
        context.restore();
      }

      const tailIndex = Math.max(1, state.snake.length - 1);
      state.snake.forEach((segment, index) => {
        const head = index === 0;
        const inset = 0.75;
        const x = segment.x * cell + inset;
        const y = segment.y * cell + inset;
        const size = cell - inset * 2;
        context.save();
        context.globalAlpha = head ? 1 : 1 - (index / tailIndex) * 0.65;
        context.fillStyle = "#a3e635";
        context.shadowColor = "#a3e635";
        context.shadowBlur = head ? 14 : 6;
        context.beginPath();
        context.roundRect(x, y, size, size, Math.min(cell * 0.25, 7));
        context.fill();

        if (head) {
          const eyeRadius = Math.max(1.3, cell * 0.07);
          const eyes = state.dir.x > 0
            ? [[x + size * 0.72, y + size * 0.32], [x + size * 0.72, y + size * 0.68]]
            : state.dir.x < 0
              ? [[x + size * 0.28, y + size * 0.32], [x + size * 0.28, y + size * 0.68]]
              : state.dir.y > 0
                ? [[x + size * 0.32, y + size * 0.72], [x + size * 0.68, y + size * 0.72]]
                : [[x + size * 0.32, y + size * 0.28], [x + size * 0.68, y + size * 0.28]];
          context.shadowBlur = 0;
          context.fillStyle = "#18220b";
          for (const [eyeX, eyeY] of eyes) {
            context.beginPath();
            context.arc(eyeX, eyeY, eyeRadius, 0, Math.PI * 2);
            context.fill();
          }
        }
        context.restore();
      });
      context.restore();
      scoreElement.textContent = String(state.score);
      updateBest();
    }

    function resize() {
      const bounds = boardArea.getBoundingClientRect();
      const size = Math.floor(Math.min(bounds.width, bounds.height));
      if (size <= 0) return;

      boardSize = size;
      dpr = window.devicePixelRatio || 1;
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      canvasFrame.style.width = `${size}px`;
      canvasFrame.style.height = `${size}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      render();
    }

    function cancelLoop() {
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = null;
    }

    function scheduleLoop() {
      if (isScreenVisible() && !document.hidden && frameId === null) {
        frameId = requestAnimationFrame(loop);
      }
    }

    function endMatch() {
      started = false;
      paused = true;
      state.paused = true;
      cancelLoop();
      updateBest();
      document.getElementById("snakeWinnerScore").textContent =
        `Score ${state.score} · Best ${readBest()}`;
      winner.hidden = false;
      const reward = Progress.recordResult("Snake", "loss", {
        matchId: `snake:${performance.now()}:${state.score}`,
        foods: state.score
      });
      const rewardLine = winner.querySelector(".snake-reward-line");
      if (rewardLine) rewardLine.textContent = `+${reward.coins} coins   +${reward.xp} XP${reward.levelUp ? " · Level up!" : ""}`;
    }

    function loop(time) {
      frameId = null;
      if (!isScreenVisible() || document.hidden) return;

      const elapsed = Math.min(50, Math.max(0, time - lastFrameTime));
      lastFrameTime = time;
      if (started && !paused && !state.over) {
        accumulator += elapsed;
        let tick = 1000 / S.movesPerSecond(state.score);
        while (accumulator >= tick && !state.over) {
          accumulator -= tick;
          if (directionQueue.length) state.dir = directionQueue.shift();
          const beforeHead = state.snake[0];
          const crossedEdge = beforeHead.x === 19 && state.dir.x === 1 ||
            beforeHead.x === 0 && state.dir.x === -1 ||
            beforeHead.y === 19 && state.dir.y === 1 ||
            beforeHead.y === 0 && state.dir.y === -1;
          if (crossedEdge) Progress.event("snake:edge");
          const result = S.step(state);
          if (result === "ate") {
            if (soundEnabled) beep(380 + state.score * 8, 0.06, "sine", 0.04, 0, 520);
            updateBest();
            if (state.score === 20 && !rewardAwarded) {
              rewardAwarded = true;
              Progress.addCoins(250, "Snake score 20");
            }
          }
          tick = 1000 / S.movesPerSecond(state.score);
        }
        if (state.over) {
          render(time);
          endMatch();
          return;
        }
      }

      render(time);
      scheduleLoop();
    }

    function beginGame() {
      if (started || state.over) return;
      started = true;
      paused = false;
      state.paused = false;
      startOverlay.hidden = true;
      accumulator = 0;
      lastFrameTime = performance.now();
      scheduleLoop();
    }

    function addDirection(direction) {
      if (!isScreenVisible() || state.over) return;
      if (!started) beginGame();
      if (paused) return;
      S.queueTurn(directionQueue, state.dir, direction);
    }

    function setPaused(nextPaused) {
      if (!started || state.over) return;
      paused = nextPaused;
      state.paused = paused;
      pauseButton.textContent = paused ? "Resume" : "Pause";
      if (paused) {
        cancelLoop();
      } else {
        accumulator = 0;
        lastFrameTime = performance.now();
        scheduleLoop();
      }
    }

    function togglePause() {
      setPaused(!paused);
    }

    function prepare() {
      cancelLoop();
      state = S.createGame();
      directionQueue = [];
      started = false;
      paused = false;
      rewardAwarded = false;
      pointerStart = null;
      accumulator = 0;
      lastFrameTime = performance.now();
      startOverlay.hidden = false;
      winner.hidden = true;
      pauseButton.textContent = "Pause";
      updateBest();
      resize();
      render();
      scheduleLoop();
    }

    function key(event) {
      if (!isScreenVisible()) return;

      const directions = {
        ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, A: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }, D: { x: 1, y: 0 },
        ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, W: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, S: { x: 0, y: 1 }
      };
      if (directions[event.key]) {
        event.preventDefault();
        addDirection(directions[event.key]);
      } else if (event.code === "Space" || event.key === "Escape") {
        event.preventDefault();
        togglePause();
      }
    }

    function pointerDown(event) {
      if (!isScreenVisible()) return;
      event.preventDefault();
      pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
      if (boardArea.setPointerCapture) boardArea.setPointerCapture(event.pointerId);
      if (!started) beginGame();
    }

    function pointerMove(event) {
      event.preventDefault();
    }

    function pointerUp(event) {
      event.preventDefault();
      if (!pointerStart || pointerStart.id !== event.pointerId) return;
      const dx = event.clientX - pointerStart.x;
      const dy = event.clientY - pointerStart.y;
      pointerStart = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        addDirection({ x: dx > 0 ? 1 : -1, y: 0 });
      } else {
        addDirection({ x: 0, y: dy > 0 ? 1 : -1 });
      }
    }

    function pointerCancel(event) {
      event.preventDefault();
      pointerStart = null;
    }

    function syncScreen() {
      if (isScreenVisible()) {
        resize();
        render();
        lastFrameTime = performance.now();
        scheduleLoop();
      } else {
        cancelLoop();
      }
    }

    boardArea.addEventListener("pointerdown", pointerDown, { passive: false });
    boardArea.addEventListener("pointermove", pointerMove, { passive: false });
    boardArea.addEventListener("pointerup", pointerUp, { passive: false });
    boardArea.addEventListener("pointercancel", pointerCancel, { passive: false });
    document.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && isScreenVisible()) {
        if (started && !paused) setPaused(true);
        cancelLoop();
      } else if (!document.hidden && isScreenVisible()) {
        lastFrameTime = performance.now();
        scheduleLoop();
      }
    });
    pauseButton.addEventListener("click", togglePause);
    document.getElementById("snakeAgain").addEventListener("click", prepare);
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", resize);

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(() => {
        resize();
        render();
      });
      observer.observe(boardArea);
    }

    const screenObserver = new MutationObserver(syncScreen);
    screenObserver.observe(document.body, { attributes: true, attributeFilter: ["data-screen"] });

    window.SnakeUI = {
      start: prepare,
      prepare,
      pause: () => setPaused(true),
      resume: () => {
        if (started && !state.over) setPaused(false);
        resize();
        render();
        scheduleLoop();
      },
      stop: cancelLoop,
      checkSnake: S.checkSnake,
      getLoopCount: () => frameId === null ? 0 : 1,
      getState: () => state
    };

    updateBest();
    render();
  })();
}
