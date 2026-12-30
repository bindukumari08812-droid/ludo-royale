const SnakesLaddersLogic = (() => {
  const PLAYER_COLORS = ["red", "green", "yellow", "blue"];
  const LADDERS = Object.freeze({ 4: 14, 9: 31, 20: 38, 28: 84, 40: 59, 51: 67, 63: 81, 71: 91 });
  const SNAKES = Object.freeze({ 17: 7, 54: 34, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 99: 78 });

  function createGame(playerCount = 2, aiCount = 0, difficulty = "casual") {
    if (!Number.isInteger(playerCount) || playerCount < 2 || playerCount > 4 ||
        !Number.isInteger(aiCount) || aiCount < 0 || aiCount >= playerCount ||
        !["casual", "smart"].includes(difficulty)) {
      throw new RangeError("Invalid Snakes & Ladders setup.");
    }
    return {
      players: PLAYER_COLORS.slice(0, playerCount).map((color, index) => ({
        color, position: 0, isAi: index >= playerCount - aiCount
      })),
      current: 0,
      rolled: null,
      sixStreak: 0,
      gameOver: false,
      winner: null,
      difficulty
    };
  }

  function squareCoordinate(square) {
    if (!Number.isInteger(square) || square < 1 || square > 100) return null;
    const rowFromBottom = Math.floor((square - 1) / 10);
    const offset = (square - 1) % 10;
    const col = rowFromBottom % 2 === 0 ? offset : 9 - offset;
    return [9 - rowFromBottom, col];
  }

  function rollDice(state, value = Math.floor(Math.random() * 6) + 1) {
    if (!isValidState(state) || state.gameOver || state.rolled !== null ||
        !Number.isInteger(value) || value < 1 || value > 6) return { type: "invalid" };
    const player = state.players[state.current];
    if (value === 6 && state.sixStreak === 2) {
      state.sixStreak = 0;
      state.current = (state.current + 1) % state.players.length;
      return { type: "forfeit", value, player };
    }
    state.sixStreak = value === 6 ? state.sixStreak + 1 : 0;
    state.rolled = value;
    return { type: "roll", value, player };
  }

  function planMove(state) {
    if (!isValidState(state) || state.gameOver || state.rolled === null) return null;
    const from = state.players[state.current].position;
    const target = from + state.rolled;
    const steps = target > 100
      ? []
      : Array.from({ length: state.rolled }, (_, index) => from + index + 1);
    const landing = steps.length ? steps[steps.length - 1] : from;
    const destination = LADDERS[landing] || SNAKES[landing] || landing;
    return {
      playerIndex: state.current,
      from,
      roll: state.rolled,
      steps,
      landing,
      destination,
      jump: destination === landing ? null : LADDERS[landing] ? "ladder" : "snake"
    };
  }

  function applyMove(state) {
    const plan = planMove(state);
    if (!plan) return null;
    const player = state.players[plan.playerIndex];
    player.position = plan.destination;
    const finished = player.position === 100;
    state.rolled = null;
    if (finished) {
      state.gameOver = true;
      state.winner = plan.playerIndex;
    } else if (plan.roll !== 6) {
      state.current = (state.current + 1) % state.players.length;
    }
    return { ...plan, player, finished, nextPlayer: state.current };
  }

  function isValidState(state) {
    return Boolean(state && Array.isArray(state.players) &&
      state.players.length >= 2 && state.players.length <= 4 &&
      Number.isInteger(state.current) && state.current >= 0 && state.current < state.players.length &&
      (state.rolled === null || Number.isInteger(state.rolled) && state.rolled >= 1 && state.rolled <= 6) &&
      Number.isInteger(state.sixStreak) && state.sixStreak >= 0 && state.sixStreak <= 2 &&
      state.players.every(player => player && Number.isInteger(player.position) &&
        player.position >= 0 && player.position <= 100 && PLAYER_COLORS.includes(player.color)) &&
      (state.winner === null || Number.isInteger(state.winner) && state.winner >= 0 &&
        state.winner < state.players.length));
  }

  function runSnakesLaddersTests() {
    const coordinates = Array.from({ length: 100 }, (_, index) => squareCoordinate(index + 1));
    const unique = new Set(coordinates.map(([row, col]) => `${row},${col}`));
    const state = createGame(2);
    state.players[0].position = 96;
    state.rolled = 5;
    const overshoot = planMove(state);
    const allSquaresValid = coordinates.every(([row, col]) =>
      Number.isInteger(row) && row >= 0 && row < 10 && Number.isInteger(col) && col >= 0 && col < 10
    );
    const passes = unique.size === 100 && allSquaresValid && !overshoot.steps.length &&
      overshoot.destination === 96;
    console.log(`${passes ? "PASS" : "FAIL"} Snakes & Ladders: 100 unique zig-zag squares and exact finish`);
    return { passed: passes ? 1 : 0, failed: passes ? 0 : 1 };
  }

  return Object.freeze({
    PLAYER_COLORS, LADDERS, SNAKES, createGame, squareCoordinate,
    rollDice, planMove, applyMove, isValidState, runSnakesLaddersTests
  });
})();

if (typeof module !== "undefined" && module.exports) module.exports = SnakesLaddersLogic;
if (typeof window !== "undefined") {
  window.SnakesLaddersLogic = SnakesLaddersLogic;
  window.SnakesLadders = SnakesLaddersLogic;
}

if (typeof document !== "undefined") {
  (() => {
    const emojis = { red: "🦊", green: "🐸", yellow: "🐤", blue: "🐧" };
    const playerNames = ["Player 1", "Player 2", "Player 3", "Player 4"];
    const board = document.getElementById("slBoard");
    const overlay = document.getElementById("slPaths");
    let game = null;
    let visualPositions = null;
    let busy = false;
    let currentAiCount = 0;
    let aiTimer = null;
    let rollTimer = null;

    function renderBoard() {
      board.replaceChildren();
      const bySquare = new Map();
      game.players.forEach((player, index) => {
        const square = visualPositions ? visualPositions[index] : player.position;
        if (square > 0) {
          if (!bySquare.has(square)) bySquare.set(square, []);
          bySquare.get(square).push({ player, index });
        }
      });
      for (let square = 1; square <= 100; square++) {
        const [row, col] = SnakesLaddersLogic.squareCoordinate(square);
        const cell = document.createElement("div");
        cell.className = `sl-cell${(row + col) % 2 ? " alt" : ""}`;
        cell.style.gridRow = String(row + 1);
        cell.style.gridColumn = String(col + 1);
        const number = document.createElement("span");
        number.className = "sl-number";
        number.textContent = square;
        cell.appendChild(number);
        const occupants = bySquare.get(square) || [];
        occupants.forEach(({ player, index }) => {
          const token = document.createElement("span");
          token.className = `sl-token ${player.color}`;
          token.title = playerNames[index];
          token.textContent = emojis[player.color];
          cell.appendChild(token);
        });
        board.appendChild(cell);
      }
      renderPaths();
      updateStatus();
    }

    function renderPaths() {
      const point = square => {
        const [row, col] = SnakesLaddersLogic.squareCoordinate(square);
        return `${(col + 0.5) * 10},${(row + 0.5) * 10}`;
      };
      overlay.replaceChildren();
      Object.entries(SnakesLaddersLogic.LADDERS).forEach(([start, end]) => {
        const [x1, y1] = point(Number(start)).split(",").map(Number);
        const [x2, y2] = point(end).split(",").map(Number);
        const dx = x2 - x1;
        const dy = y2 - y1;
        const length = Math.hypot(dx, dy) || 1;
        const offsetX = -dy / length * 1.15;
        const offsetY = dx / length * 1.15;
        [[offsetX, offsetY], [-offsetX, -offsetY]].forEach(([ox, oy]) => {
          const rail = document.createElementNS("http://www.w3.org/2000/svg", "line");
          rail.setAttribute("x1", String(x1 + ox));
          rail.setAttribute("y1", String(y1 + oy));
          rail.setAttribute("x2", String(x2 + ox));
          rail.setAttribute("y2", String(y2 + oy));
          rail.setAttribute("class", "sl-ladder");
          overlay.appendChild(rail);
        });
        for (let fraction = 0.18; fraction < 0.9; fraction += 0.16) {
          const rung = document.createElementNS("http://www.w3.org/2000/svg", "line");
          rung.setAttribute("x1", String(x1 + dx * fraction + offsetX));
          rung.setAttribute("y1", String(y1 + dy * fraction + offsetY));
          rung.setAttribute("x2", String(x1 + dx * fraction - offsetX));
          rung.setAttribute("y2", String(y1 + dy * fraction - offsetY));
          rung.setAttribute("class", "sl-ladder-rung");
          overlay.appendChild(rung);
        }
      });
      Object.entries(SnakesLaddersLogic.SNAKES).forEach(([start, end], index) => {
        const [x1, y1] = point(Number(start)).split(",").map(Number);
        const [x2, y2] = point(end).split(",").map(Number);
        const bend = index % 2 ? -7 : 7;
        const snake = document.createElementNS("http://www.w3.org/2000/svg", "path");
        snake.setAttribute("d", `M ${x1} ${y1} C ${x1 + bend} ${y1 + (y2 - y1) * 0.25}, ${x2 - bend} ${y2 - (y2 - y1) * 0.25}, ${x2} ${y2}`);
        snake.setAttribute("class", "sl-snake");
        overlay.appendChild(snake);
      });
    }

    function updateStatus() {
      if (!game) return;
      document.getElementById("slTurn").textContent =
        `${playerNames[game.current]}${game.players[game.current].isAi ? " · AI" : ""}`;
      document.getElementById("slPosition").textContent =
        game.players.map((player, index) => `${playerNames[index]} ${player.position}`).join(" · ");
      document.getElementById("slRoll").disabled = busy || game.rolled !== null ||
        game.gameOver || game.players[game.current].isAi;
      updateDice(game.rolled || 1);
    }

    function updateDice(value) {
      const patterns = {
        1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9],
        5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9]
      };
      const face = document.getElementById("slDiceFace");
      face.replaceChildren();
      for (let spot = 1; spot <= 9; spot++) {
        const pip = document.createElement("span");
        if (patterns[value].includes(spot)) pip.className = "pip";
        face.appendChild(pip);
      }
      document.getElementById("slDice").setAttribute("aria-label", `Dice showing ${value}`);
    }

    function beginGame() {
      clearTimeout(aiTimer);
      clearTimeout(rollTimer);
      const count = Number(document.getElementById("slPlayerCount").value);
      currentAiCount = Number(document.getElementById("slAiCount").value);
      game = SnakesLaddersLogic.createGame(count, Math.min(currentAiCount, count - 1),
        document.getElementById("slDifficulty").value);
      shownToasts.clear();
      visualPositions = null;
      busy = false;
      document.getElementById("slSetup").hidden = true;
      document.getElementById("slPlayPanel").hidden = false;
      document.getElementById("slWinnerPanel").hidden = true;
      showScreen("slScreen");
      renderBoard();
    }

    async function animateMove(plan) {
      busy = true;
      updateStatus();
      visualPositions = game.players.map(player => player.position);
      for (const square of plan.steps) {
        if (document.body.dataset.screen !== "slScreen") {
          visualPositions = null;
          busy = false;
          return;
        }
        visualPositions[plan.playerIndex] = square;
        renderBoard();
        playStepSound();
        await sleep(STEP_DELAY);
      }
      const result = SnakesLaddersLogic.applyMove(game);
      if (result.jump) {
        if (document.body.dataset.screen !== "slScreen") {
          visualPositions = null;
          busy = false;
          return;
        }
        visualPositions[result.playerIndex] = result.destination;
        renderBoard();
        beep(result.jump === "ladder" ? 620 : 260, 0.18, "sine", 0.08,
          0, result.jump === "ladder" ? 920 : 120);
        await sleep(220);
      }
      visualPositions = null;
      busy = false;
      renderBoard();
      if (result.finished) {
        playHomeSound();
        const reward = game.aiCount && result.playerIndex !== 0
          ? Progress.recordResult("Snakes & Ladders", "loss", { matchId:`sl:${Date.now()}` })
          : Progress.recordResult("Snakes & Ladders", result.playerIndex === 0 ? "win" : "draw", { matchId:`sl:${Date.now()}` });
        const rewardLine = document.createElement("p");
        rewardLine.textContent = `+${reward.coins} coins   +${reward.xp} XP${reward.levelUp ? " · Level up!" : ""}`;
        document.getElementById("slWinnerPanel").appendChild(rewardLine);
        showWinner("sl", playerNames[result.playerIndex], "🏆");
      } else {
        if (result.roll === 6) {
          showToastOnce("sl-six", `${playerNames[result.playerIndex]} rolled a 6! Extra turn.`);
        }
        scheduleAi();
      }
    }

    function roll(byAi = false) {
      if (!game || busy || game.rolled !== null || game.gameOver ||
          game.players[game.current].isAi !== byAi) return;
      playDiceSound();
      const dice = document.getElementById("slDice");
      dice.classList.remove("rolling");
      void dice.offsetWidth;
      dice.classList.add("rolling");
      const outcome = SnakesLaddersLogic.rollDice(game);
      if (outcome.type === "forfeit") {
        const forfeitedPlayer = game.players.indexOf(outcome.player);
        busy = true;
        rollTimer = setTimeout(() => {
          busy = false;
          dice.classList.remove("rolling");
          showToastOnce("sl-forfeit", `${playerNames[forfeitedPlayer]} rolled three 6s. Turn forfeited.`);
          renderBoard();
          scheduleAi();
        }, 450);
        return;
      }
      if (outcome.type !== "roll") return;
      busy = true;
      renderBoard();
      const plan = SnakesLaddersLogic.planMove(game);
      if (!plan) {
        busy = false;
        return;
      }
      if (plan.steps.length === 0) {
        showToastOnce("sl-overshoot", "Exact roll needed to reach 100. Stay on your square.");
      }
      rollTimer = setTimeout(() => {
        dice.classList.remove("rolling");
        animateMove(plan);
      }, 450);
    }

    function scheduleAi() {
      clearTimeout(aiTimer);
      if (!game || game.gameOver || !game.players[game.current].isAi) return;
      aiTimer = setTimeout(() => {
        if (document.body.dataset.screen === "slScreen") roll(true);
      }, game.difficulty === "smart" ? 700 : 450);
    }

    function showWinner(prefix, winner, trophy, humanWinner = true) {
      document.getElementById(`${prefix}Winner`).textContent = `${winner} wins!`;
      document.getElementById(`${prefix}WinnerIcon`).textContent = trophy;
      document.querySelector(`#${prefix}WinnerPanel > p:last-of-type`).textContent =
        humanWinner ? "+250 coins awarded" : "Match complete";
      document.getElementById(`${prefix}PlayAgain`).hidden = false;
      document.getElementById(`${prefix}WinnerPanel`).hidden = false;
    }

    document.getElementById("slStart").addEventListener("click", beginGame);
    document.getElementById("slRoll").addEventListener("click", () => roll(false));
    document.getElementById("slPlayAgain").addEventListener("click", () => {
      document.getElementById("slWinnerPanel").hidden = true;
      beginGame();
    });
    document.getElementById("slBackToSetup").addEventListener("click", () => {
      document.getElementById("slWinnerPanel").hidden = true;
      showScreen("gamesHubScreen");
    });
    document.getElementById("slAiCount").addEventListener("change", event => {
      const players = Number(document.getElementById("slPlayerCount").value);
      if (Number(event.currentTarget.value) >= players) event.currentTarget.value = String(players - 1);
    });
    document.getElementById("slPlayerCount").addEventListener("change", () => {
      const players = Number(document.getElementById("slPlayerCount").value);
      const ai = document.getElementById("slAiCount");
      ai.value = String(Math.min(Number(ai.value), players - 1));
      Array.from(ai.options).forEach(option => { option.disabled = Number(option.value) >= players; });
    });
    document.getElementById("slRoll").disabled = true;
    window.SnakesLaddersUI = {
      beginGame,
      prepare() {
        clearTimeout(aiTimer);
        clearTimeout(rollTimer);
        aiTimer = null;
        rollTimer = null;
        busy = false;
        document.getElementById("slSetup").hidden = false;
        document.getElementById("slPlayPanel").hidden = true;
        document.getElementById("slWinnerPanel").hidden = true;
      },
      pause() {
        clearTimeout(aiTimer);
        clearTimeout(rollTimer);
        aiTimer = null;
        rollTimer = null;
      }
    };
  })();
}
