const Checkers = (() => {
  const PLAYERS = Object.freeze(["red", "cyan"]);

  function normalizeColor(color) {
    return color === "pink" ? "red" : color;
  }

  function createGame(mode = "computer") {
    const board = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 8; col++) {
        if ((row + col) % 2) board[row][col] = { color: "cyan", king: false };
      }
    }
    for (let row = 5; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        if ((row + col) % 2) board[row][col] = { color: "red", king: false };
      }
    }
    return {
      board,
      mode,
      currentPlayer: "red",
      moves: 0,
      quietMoves: 0,
      continuationFrom: null,
      over: false,
      winner: null
    };
  }

  function otherPlayer(player) {
    return normalizeColor(player) === "red" ? "cyan" : "red";
  }

  function isHumanTurn(mode, humanColor, currentPlayer, busy, gameOver) {
    return !gameOver && !busy && (mode === "two" || currentPlayer === humanColor);
  }

  function canSelectPiece(mode, humanColor, currentPlayer, pieceColor, busy, gameOver) {
    return isHumanTurn(mode, humanColor, currentPlayer, busy, gameOver) &&
      normalizeColor(pieceColor) === (mode === "two" ? currentPlayer : humanColor);
  }

  function turnLabel(mode, humanColor, currentPlayer, busy, gameOver, winner = null) {
    if (gameOver) return winner ? `${winner === humanColor ? "You" : winner === "red" ? "Red" : "Cyan"} wins!` : "Draw!";
    if (mode === "two") return currentPlayer === "red" ? "Red's turn" : "Cyan's turn";
    if (currentPlayer === humanColor) return "Your turn";
    return "Computer thinking...";
  }

  function directions(piece) {
    if (piece.king) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    return normalizeColor(piece.color) === "red" ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
  }

  function capturesFrom(board, row, col) {
    const piece = board[row]?.[col];
    if (!piece) return [];
    const moves = [];
    for (const [dr, dc] of directions(piece)) {
      const middleRow = row + dr;
      const middleCol = col + dc;
      const toRow = row + dr * 2;
      const toCol = col + dc * 2;
      if (toRow < 0 || toRow > 7 || toCol < 0 || toCol > 7) continue;
      const middle = board[middleRow][middleCol];
      if (middle && normalizeColor(middle.color) !== normalizeColor(piece.color) && !board[toRow][toCol]) {
        moves.push({
          from: [row, col],
          to: [toRow, toCol],
          capture: [middleRow, middleCol]
        });
      }
    }
    return moves;
  }

  function getLegalMoves(player, board, forcedFrom = null) {
    player = normalizeColor(player);
    if (!PLAYERS.includes(player) || !Array.isArray(board) || board.length !== 8) return [];
    if (forcedFrom) return capturesFrom(board, forcedFrom[0], forcedFrom[1]);

    const captures = [];
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        if (normalizeColor(board[row][col]?.color) === player) captures.push(...capturesFrom(board, row, col));
      }
    }
    if (captures.length) return captures;

    const moves = [];
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (!piece || normalizeColor(piece.color) !== player) continue;
        for (const [dr, dc] of directions(piece)) {
          const toRow = row + dr;
          const toCol = col + dc;
          if (toRow >= 0 && toRow < 8 && toCol >= 0 && toCol < 8 &&
              !board[toRow][toCol]) {
            moves.push({ from: [row, col], to: [toRow, toCol] });
          }
        }
      }
    }
    return moves;
  }

  function isPromotion(piece, row) {
    const color = normalizeColor(piece.color);
    return !piece.king && ((color === "red" && row === 0) ||
      (color === "cyan" && row === 7));
  }

  function applyMove(state, move, player = state.currentPlayer || "red", forcedFrom = state.continuationFrom) {
    const legal = getLegalMoves(player, state.board, forcedFrom);
    if (!legal.some(candidate => candidate.from[0] === move.from[0] &&
        candidate.from[1] === move.from[1] && candidate.to[0] === move.to[0] &&
        candidate.to[1] === move.to[1])) return false;

    const [row, col] = move.from;
    const [toRow, toCol] = move.to;
    const piece = state.board[row][col];
    state.board[row][col] = null;
    if (move.capture) state.board[move.capture[0]][move.capture[1]] = null;
    state.board[toRow][toCol] = piece;
    const promoted = isPromotion(piece, toRow);
    if (promoted) piece.king = true;

    state.moves++;
    state.quietMoves = move.capture || promoted ? 0 : state.quietMoves + 1;
    state.continuationFrom = null;

    if (move.capture && !promoted && capturesFrom(state.board, toRow, toCol).length) {
      state.continuationFrom = [toRow, toCol];
      return "continue";
    }
    return promoted ? "promoted" : true;
  }

  function hasNoMoves(state, player) {
    player = normalizeColor(player);
    let hasPiece = false;
    for (const row of state.board) {
      if (row.some(piece => normalizeColor(piece?.color) === player)) {
        hasPiece = true;
        break;
      }
    }
    return !hasPiece || getLegalMoves(player, state.board).length === 0;
  }

  function completeTurn(state, mover) {
    const next = otherPlayer(mover);
    state.currentPlayer = next;
    state.continuationFrom = null;
    if (state.quietMoves >= 40) {
      state.over = true;
      state.winner = null;
      return { over: true, draw: true, winner: null, currentPlayer: next };
    }
    if (hasNoMoves(state, next)) {
      state.over = true;
      state.winner = mover;
      return { over: true, draw: false, winner: mover, currentPlayer: next };
    }
    return { over: false, draw: false, winner: null, currentPlayer: next };
  }

  function cloneState(state) {
    return {
      ...state,
      board: state.board.map(row => row.map(piece => piece ? { ...piece } : null)),
      continuationFrom: state.continuationFrom ? [...state.continuationFrom] : null
    };
  }

  function evaluate(state, perspective) {
    let score = 0;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = state.board[row][col];
        if (!piece) continue;
        const sign = piece.color === perspective ? 1 : -1;
        const advancement = piece.color === "red" ? 7 - row : row;
        const backRow = piece.color === "red" ? row === 7 : row === 0;
        score += sign * ((piece.king ? 1.6 : 1) + advancement * 0.035 + (backRow ? 0.12 : 0));
      }
    }
    return score;
  }

  function applySearchMove(state, move, player) {
    const next = cloneState(state);
    const outcome = applyMove(next, move, player, next.continuationFrom);
    const continuation = outcome === "continue";
    if (!continuation) next.currentPlayer = otherPlayer(player);
    return { state: next, continuation };
  }

  function minimax(state, player, perspective, depth, alpha, beta, forcedFrom = null) {
    const moves = getLegalMoves(player, state.board, forcedFrom);
    if (!moves.length) return player === perspective ? -1000 - depth : 1000 + depth;
    if (depth === 0) return evaluate(state, perspective);

    const maximizing = player === perspective;
    let best = maximizing ? -Infinity : Infinity;
    for (const move of moves) {
      const applied = applySearchMove(state, move, player);
      const nextPlayer = applied.continuation ? player : otherPlayer(player);
      const nextForced = applied.continuation ? applied.state.continuationFrom : null;
      const value = minimax(applied.state, nextPlayer, perspective, depth - 1,
        alpha, beta, nextForced);
      best = maximizing ? Math.max(best, value) : Math.min(best, value);
      if (maximizing) alpha = Math.max(alpha, best);
      else beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }

  function aiMove(state, level = "easy", player = state.currentPlayer || "cyan", forcedFrom = state.continuationFrom) {
    const moves = getLegalMoves(player, state.board, forcedFrom);
    if (!moves.length) return null;
    if (level !== "smart") return moves[Math.floor(Math.random() * moves.length)];

    let bestMove = moves[0];
    let bestScore = -Infinity;
    for (const move of moves) {
      const applied = applySearchMove(state, move, player);
      const nextPlayer = applied.continuation ? player : otherPlayer(player);
      const nextForced = applied.continuation ? applied.state.continuationFrom : null;
      const score = minimax(applied.state, nextPlayer, player, 3,
        -Infinity, Infinity, nextForced);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
    return bestMove;
  }

  function isComputerRunValid(runId, activeRunId, mode, currentPlayer, computerColor, gameOver) {
    return runId === activeRunId && mode === "computer" &&
      currentPlayer === computerColor && !gameOver;
  }

  function checkCheckersTurns() {
    let passed = 0;
    let failed = 0;
    function check(name, condition) {
      if (condition) {
        passed++;
        console.log(`PASS ${name}`);
      } else {
        failed++;
        console.error(`FAIL ${name}`);
      }
    }
    function computerRepliesAfterRedPosition(board, redMove) {
      const state = { board, currentPlayer: "red", quietMoves: 0, continuationFrom: null, over: false, winner: null };
      const moveResult = applyMove(state, redMove, "red");
      if (moveResult === "continue") {
        let next;
        do {
          next = getLegalMoves("red", state.board, state.continuationFrom)[0];
          if (!next) return false;
          const result = applyMove(state, next, "red", state.continuationFrom);
          if (result !== "continue") break;
        } while (true);
      }
      const turn = completeTurn(state, "red");
      if (turn.over) return false;
      const reply = aiMove(state, "easy", "cyan");
      if (!reply || applyMove(state, reply, "cyan") === false) return false;
      if (state.continuationFrom) {
        while (state.continuationFrom) {
          const follow = getLegalMoves("cyan", state.board, state.continuationFrom)[0];
          if (!follow) break;
          if (applyMove(state, follow, "cyan", state.continuationFrom) !== "continue") break;
        }
      }
      const response = completeTurn(state, "cyan");
      return !response.over && state.currentPlayer === "red" &&
        turnLabel("computer", "red", state.currentPlayer, false, false) === "Your turn";
    }

    const fresh = createGame("computer");
    check("new computer match starts with red and Your turn",
      fresh.currentPlayer === "red" &&
      turnLabel("computer", "red", fresh.currentPlayer, false, false) === "Your turn");

    const simpleBoard = createGame().board;
    const simpleMove = getLegalMoves("red", simpleBoard)[0];
    const simpleState = { board: simpleBoard, currentPlayer: "red", quietMoves: 0, continuationFrom: null, over: false, winner: null };
    applyMove(simpleState, simpleMove, "red");
    completeTurn(simpleState, "red");
    const simpleReply = aiMove(simpleState, "easy", "cyan");
    if (simpleReply) applyMove(simpleState, simpleReply, "cyan");
    completeTurn(simpleState, "cyan");
    check("red simple move receives a computer reply",
      simpleState.currentPlayer === "red" &&
      turnLabel("computer", "red", simpleState.currentPlayer, false, false) === "Your turn");

    const captureBoard = Array.from({ length: 8 }, () => Array(8).fill(null));
    captureBoard[5][0] = { color: "red", king: false };
    captureBoard[4][1] = { color: "cyan", king: false };
    captureBoard[0][3] = { color: "cyan", king: false };
    const captureMove = getLegalMoves("red", captureBoard)[0];
    check("computer replies after a red capture",
      Boolean(captureMove?.capture) && computerRepliesAfterRedPosition(captureBoard, captureMove));

    const jumpBoard = Array.from({ length: 8 }, () => Array(8).fill(null));
    jumpBoard[5][0] = { color: "red", king: false };
    jumpBoard[4][1] = { color: "cyan", king: false };
    jumpBoard[2][3] = { color: "cyan", king: false };
    jumpBoard[0][7] = { color: "cyan", king: false };
    const jumpMove = getLegalMoves("red", jumpBoard)[0];
    check("computer replies after a red multi-jump",
      Boolean(jumpMove?.capture) && computerRepliesAfterRedPosition(jumpBoard, jumpMove));

    const promotionBoard = Array.from({ length: 8 }, () => Array(8).fill(null));
    promotionBoard[1][0] = { color: "red", king: false };
    promotionBoard[0][3] = { color: "cyan", king: false };
    const promotionMove = getLegalMoves("red", promotionBoard)[0];
    check("computer replies after red promotion",
      promotionMove?.to[0] === 0 && computerRepliesAfterRedPosition(promotionBoard, promotionMove));

    check("cyan taps and busy-state taps are rejected",
      !canSelectPiece("computer", "red", "red", "cyan", false, false) &&
      !isHumanTurn("computer", "red", "cyan", true, false));
    check("cancelled computer timer cannot act in a rematch",
      !isComputerRunValid(4, 5, "computer", "cyan", "cyan", false));

    const two = createGame("two");
    const redTurn = turnLabel("two", "red", two.currentPlayer, false, false);
    completeTurn(two, "red");
    check("two-player mode alternates red and cyan labels",
      redTurn === "Red's turn" && two.currentPlayer === "cyan" &&
      turnLabel("two", "red", two.currentPlayer, false, false) === "Cyan's turn");

    console.log(`Checkers turn tests: ${passed} passed, ${failed} failed.`);
    return { passed, failed };
  }

  function legalMoves(state, row, col) {
    const piece = state?.board?.[row]?.[col];
    if (!piece) return [];
    return getLegalMoves(normalizeColor(piece.color), state.board)
      .filter(move => move.from[0] === row && move.from[1] === col);
  }

  function captures(state, row, col) {
    const piece = state?.board?.[row]?.[col];
    return piece ? capturesFrom(state.board, row, col) : [];
  }

  return Object.freeze({
    createGame,
    otherPlayer,
    isHumanTurn,
    canSelectPiece,
    turnLabel,
    getLegalMoves,
    legalMoves,
    captures,
    applyMove,
    hasNoMoves,
    completeTurn,
    aiMove,
    isComputerRunValid,
    checkCheckersTurns
  });
})();

if (typeof module !== "undefined" && module.exports) module.exports = Checkers;

if (typeof document !== "undefined") {
  (() => {
    const C = Checkers;
    const humanColor = "red";
    const computerColor = "cyan";
    const boardElement = document.getElementById("checkersBoard");
    const statusElement = document.getElementById("checkersStatus");
    const sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
    let mode = "computer";
    let level = "easy";
    let game = C.createGame(mode);
    let currentPlayer = humanColor;
    let busy = false;
    let gameOver = false;
    let selected = null;
    let continuationFrom = null;
    let animationMove = null;
    let computerTimer = null;
    let runId = 0;

    function isHumanTurn() {
      return C.isHumanTurn(mode, humanColor, currentPlayer, busy, gameOver);
    }

    function clearComputerTimer() {
      clearTimeout(computerTimer);
      computerTimer = null;
      runId++;
    }

    function render() {
      const legalMoves = C.getLegalMoves(
        currentPlayer,
        game.board,
        continuationFrom
      );
      const movablePieces = new Set(legalMoves.map(move => move.from.join(",")));
      const board = boardElement;
      board.replaceChildren();

      const selectedMoves = selected
        ? legalMoves.filter(move => move.from[0] === selected[0] &&
          move.from[1] === selected[1])
        : [];
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const square = document.createElement("button");
          square.type = "button";
          square.className = `ck-cell ${(row + col) % 2 ? "dark" : "light"}`;
          square.dataset.row = String(row);
          square.dataset.col = String(col);
          square.disabled = !isHumanTurn();

          let piece = game.board[row][col];
          let moving = false;
          if (animationMove && animationMove.move.from[0] === row &&
              animationMove.move.from[1] === col) {
            piece = null;
          }
          if (animationMove && animationMove.move.to[0] === row &&
              animationMove.move.to[1] === col) {
            piece = animationMove.piece;
            moving = true;
          }
          if (piece) {
            const disc = document.createElement("span");
            disc.className = `ck-piece ${piece.color}${piece.king ? " king" : ""}${moving ? " ck-moving" : ""}`;
            disc.textContent = piece.king ? "♛" : "";
            if (moving) {
              const fromRow = animationMove.move.from[0];
              const fromCol = animationMove.move.from[1];
              disc.style.transform = `translate(${(fromCol - col) * 100}%, ${(fromRow - row) * 100}%)`;
              requestAnimationFrame(() => { disc.style.transform = "translate(0, 0)"; });
            }
            square.appendChild(disc);
          }

          if (movablePieces.has(`${row},${col}`)) square.classList.add("legal-piece");
          if (selectedMoves.some(move => move.to[0] === row && move.to[1] === col)) {
            square.classList.add("destination");
          }
          if (selected && selected[0] === row && selected[1] === col) {
            square.classList.add("selected");
          }
          board.appendChild(square);
        }
      }

      statusElement.textContent = C.turnLabel(
        mode, humanColor, currentPlayer, busy, gameOver, game.winner
      );
    }

    function finishMatch(winner, draw = false) {
      gameOver = true;
      game.over = true;
      game.winner = winner;
      selected = null;
      continuationFrom = null;
      clearComputerTimer();
      if (!draw && winner) {
        playHomeSound();
      }
      const winnerLabel = draw ? "Draw" :
        winner === humanColor ? "Player 1" : mode === "computer" ? "Computer" : "Player 2";
      document.getElementById("checkersWinnerTitle").textContent =
        draw ? "Draw!" : `${winnerLabel} wins!`;
      const rewardType = draw ? "draw" : winner === humanColor ? "win" : "loss";
      const reward = mode === "two"
        ? Progress.recordResult("Checkers", "draw", { matchId:`checkers:${Date.now()}`, passAndPlay:true })
        : Progress.recordResult("Checkers", rewardType, { matchId:`checkers:${Date.now()}` });
      let rewardNode = document.getElementById("checkersReward");
      if (!rewardNode) {
        rewardNode = document.createElement("p");
        rewardNode.id = "checkersReward";
        document.getElementById("checkersWinner").appendChild(rewardNode);
      }
      rewardNode.textContent = `+${reward.coins} coins   +${reward.xp} XP${reward.levelUp ? " · Level up!" : ""}`;
      document.getElementById("checkersWinner").hidden = false;
    }

    function endTurn() {
      selected = null;
      continuationFrom = null;
      const result = C.completeTurn(game, currentPlayer);
      currentPlayer = result.currentPlayer;
      gameOver = result.over;
      if (gameOver) {
        finishMatch(result.winner, result.draw);
        return;
      }
      render();
      maybeRunComputer();
    }

    function maybeRunComputer() {
      clearTimeout(computerTimer);
      computerTimer = null;
      if (mode === "computer" && currentPlayer === computerColor && !gameOver && !busy) {
        const scheduledRun = runId;
        computerTimer = setTimeout(() => {
          if (scheduledRun === runId) runComputerMove();
        }, 600);
      }
    }

    async function animateMove(move, player, activeRunId = runId) {
      const piece = game.board[move.from[0]][move.from[1]];
      if (!piece) return false;
      animationMove = { move, piece: { ...piece, color: player } };
      render();
      await sleep(170);
      if (activeRunId !== runId || gameOver) {
        animationMove = null;
        return false;
      }
      animationMove = null;
      if (soundEnabled) playStepSound();
      const result = C.applyMove(game, move, player, continuationFrom);
      if (result === false) return false;
      if (move.capture && soundEnabled) playCaptureSound();
      if (result === "promoted" && soundEnabled) beep(520, 0.16, "sine", 0.07, 0, 880);
      return result;
    }

    async function runComputerMove() {
      computerTimer = null;
      const activeRunId = runId;
      let completedTurn = false;
      try {
        busy = true;
        render();
        let forcedFrom = null;
        while (C.isComputerRunValid(
          activeRunId, runId, mode, currentPlayer, computerColor, gameOver
        )) {
          const moves = C.getLegalMoves(computerColor, game.board, forcedFrom);
          if (!moves.length) {
            finishMatch(humanColor);
            return;
          }

          let move = null;
          try {
            move = C.aiMove(game, level, computerColor, forcedFrom);
          } catch (error) {
            console.error("Checkers AI move failed; using a legal fallback.", error);
          }
          if (!move || !moves.some(candidate =>
            candidate.from[0] === move.from[0] && candidate.from[1] === move.from[1] &&
            candidate.to[0] === move.to[0] && candidate.to[1] === move.to[1])) {
            move = moves[0];
          }

          const result = await animateMove(move, computerColor, activeRunId);
          if (result === false) return;
          if (result === "continue") {
            forcedFrom = [...move.to];
            continuationFrom = forcedFrom;
            selected = forcedFrom;
            render();
            continue;
          }
          completedTurn = true;
          break;
        }
      } finally {
        busy = false;
        render();
      }
      if (completedTurn && C.isComputerRunValid(
        activeRunId, runId, mode, currentPlayer, computerColor, gameOver
      )) {
        endTurn();
      }
    }

    async function performHumanMove(move) {
      if (!isHumanTurn()) return;
      busy = true;
      render();
      let result = false;
      try {
        result = await animateMove(move, currentPlayer);
      } finally {
        busy = false;
      }
      if (result === false) {
        render();
        return;
      }
      if (result === "continue") {
        continuationFrom = [...move.to];
        selected = [...move.to];
        render();
        return;
      }
      endTurn();
    }

    async function handleBoardTap(event) {
      if (!isHumanTurn()) return;
      const square = event.target.closest(".ck-cell");
      if (!square || !boardElement.contains(square)) return;
      const row = Number(square.dataset.row);
      const col = Number(square.dataset.col);
      const piece = game.board[row][col];
      if (continuationFrom) {
        const move = C.getLegalMoves(currentPlayer, game.board, continuationFrom)
          .find(candidate => candidate.to[0] === row && candidate.to[1] === col);
        if (move) await performHumanMove(move);
        return;
      }

      if (selected) {
        const move = C.getLegalMoves(currentPlayer, game.board)
          .find(candidate => candidate.from[0] === selected[0] &&
            candidate.from[1] === selected[1] &&
            candidate.to[0] === row && candidate.to[1] === col);
        if (move) {
          await performHumanMove(move);
          return;
        }
      }

      if (!piece || !C.canSelectPiece(
        mode, humanColor, currentPlayer, piece.color, busy, gameOver
      )) return;
      const legal = C.getLegalMoves(currentPlayer, game.board);
      if (legal.some(move => move.from[0] === row && move.from[1] === col)) {
        selected = [row, col];
        render();
      }
    }

    function resetMatch() {
      clearComputerTimer();
      busy = false;
      currentPlayer = humanColor;
      gameOver = false;
      selected = null;
      continuationFrom = null;
      animationMove = null;
      game = C.createGame(mode);
      document.getElementById("checkersWinner").hidden = true;
      render();
    }

    function prepare() {
      resetMatch();
      document.getElementById("checkersSetup").hidden = false;
      document.getElementById("checkersPlay").hidden = true;
    }

    function startMatch() {
      resetMatch();
      document.getElementById("checkersSetup").hidden = true;
      document.getElementById("checkersPlay").hidden = false;
      render();
    }

    function startFromSetup() {
      mode = document.getElementById("checkersMode").value === "2p" ? "two" : "computer";
      level = document.getElementById("checkersLevel").value;
      startMatch();
    }

    function pause() {
      resetMatch();
      document.getElementById("checkersSetup").hidden = false;
      document.getElementById("checkersPlay").hidden = true;
    }

    boardElement.addEventListener("click", handleBoardTap);
    document.getElementById("checkersStart").addEventListener("click", startFromSetup);
    document.getElementById("checkersRematch").addEventListener("click", startMatch);
    document.getElementById("checkersWinnerRematch").addEventListener("click", startMatch);
    document.querySelectorAll("#checkersScreen [data-games-back], #checkersScreen [data-games-home]")
      .forEach(button => button.addEventListener("click", pause));

    window.CheckersUI = { prepare, pause, resume: () => {} };
  })();
}
