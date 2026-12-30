const TicTacToeLogic = (() => {
  const WINS = Object.freeze([
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ]);

  function createGame(vsComputer = false, difficulty = "casual") {
    return {
      board: Array(9).fill(null),
      current: "X",
      vsComputer,
      difficulty,
      winner: null,
      gameOver: false,
      moves: 0
    };
  }

  function play(state, square) {
    if (!isValidState(state) || state.gameOver || !Number.isInteger(square) ||
        square < 0 || square > 8 || state.board[square] !== null) return null;
    state.board[square] = state.current;
    state.moves++;
    const winner = getWinner(state.board);
    if (winner) {
      state.winner = winner;
      state.gameOver = true;
    } else if (state.moves === 9) {
      state.gameOver = true;
    } else {
      state.current = state.current === "X" ? "O" : "X";
    }
    return { square, winner: state.winner, draw: state.gameOver && !state.winner, next: state.current };
  }

  function getWinner(board) {
    const line = WINS.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]);
    return line ? { mark: board[line[0]], line } : null;
  }

  function bestMove(state) {
    const available = state.board.map((value, index) => value === null ? index : -1).filter(index => index >= 0);
    if (!available.length) return null;
    if (state.difficulty === "casual") return available[Math.floor(Math.random() * available.length)];
    let bestScore = -Infinity;
    let best = available[0];
    available.forEach(square => {
      state.board[square] = "O";
      const score = minimax(state.board, false, 0);
      state.board[square] = null;
      if (score > bestScore) {
        bestScore = score;
        best = square;
      }
    });
    return best;
  }

  function minimax(board, maximizing, depth) {
    const winner = getWinner(board);
    if (winner) return winner.mark === "O" ? 10 - depth : depth - 10;
    const available = board.map((value, index) => value === null ? index : -1).filter(index => index >= 0);
    if (!available.length) return 0;
    const scores = available.map(square => {
      board[square] = maximizing ? "O" : "X";
      const score = minimax(board, !maximizing, depth + 1);
      board[square] = null;
      return score;
    });
    return maximizing ? Math.max(...scores) : Math.min(...scores);
  }

  function isValidState(state) {
    return Boolean(state && Array.isArray(state.board) && state.board.length === 9 &&
      state.board.every(cell => cell === null || cell === "X" || cell === "O") &&
      ["X", "O"].includes(state.current) && Number.isInteger(state.moves) &&
      state.moves >= 0 && state.moves <= 9);
  }

  function runTicTacToeTests() {
    const state = createGame();
    [0, 3, 1, 4].forEach(square => play(state, square));
    const result = play(state, 2);
    const passes = result && result.winner && result.winner.mark === "X" &&
      result.winner.line.join(",") === "0,1,2";
    console.log(`${passes ? "PASS" : "FAIL"} Tic-Tac-Toe: legal moves and winner detection`);
    return { passed: passes ? 1 : 0, failed: passes ? 0 : 1 };
  }

  return Object.freeze({ WINS, createGame, play, getWinner, bestMove, isValidState, runTicTacToeTests });
})();

if (typeof module !== "undefined" && module.exports) module.exports = TicTacToeLogic;
if (typeof window !== "undefined") window.TicTacToeLogic = TicTacToeLogic;

if (typeof document !== "undefined") {
  (() => {
    const board = document.getElementById("tttBoard");
    const setup = document.getElementById("tttSetup");
    const playPanel = document.getElementById("tttPlay");
    const winnerPanel = document.getElementById("tttWinnerPanel");
    let game = null;
    let aiTimer = null;

    function render() {
      board.replaceChildren();
      game.board.forEach((mark, index) => {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = `ttt-cell${mark ? ` mark-${mark.toLowerCase()}` : ""}`;
        cell.dataset.square = String(index);
        cell.textContent = mark || "";
        cell.disabled = Boolean(mark) || game.gameOver || (game.vsComputer && game.current === "O");
        cell.setAttribute("aria-label", `Square ${index + 1}${mark ? `, ${mark}` : ""}`);
        board.appendChild(cell);
      });
      document.getElementById("tttStatus").textContent = game.gameOver
        ? game.winner ? `${game.winner.mark} wins!` : "It’s a draw."
        : `${game.current === "X" ? "Player 1" : game.vsComputer ? "Computer" : "Player 2"} · ${game.current}`;
    }

    function start() {
      const mode = document.getElementById("tttMode").value;
      game = TicTacToeLogic.createGame(mode === "cpu", document.getElementById("tttDifficulty").value);
      shownToasts.clear();
      clearTimeout(aiTimer);
      setup.hidden = true;
      playPanel.hidden = false;
      winnerPanel.hidden = true;
      render();
    }

    function finish() {
      let winnerName = "Draw";
      if (game.winner) {
        winnerName = game.winner.mark === "X" ? "Player 1" : game.vsComputer ? "Computer" : "Player 2";
        const rewardType = game.vsComputer
          ? (game.winner.mark === "X" ? "win" : "loss")
          : "win";
        const reward = Progress.recordResult("Tic-Tac-Toe", rewardType, { matchId:`ttt:${Date.now()}` });
        const rewardNode = document.createElement("p");
        rewardNode.textContent = `+${reward.coins} coins   +${reward.xp} XP${reward.levelUp ? " · Level up!" : ""}`;
        winnerPanel.appendChild(rewardNode);
        playHomeSound();
        document.getElementById("tttWinnerTitle").textContent = `${winnerName} wins!`;
        document.getElementById("tttWinnerSummary").textContent = `${game.winner.mark} made three in a row.`;
      } else {
        document.getElementById("tttWinnerTitle").textContent = "It’s a draw!";
        document.getElementById("tttWinnerSummary").textContent = "A perfect match. Play again?";
      }
      winnerPanel.hidden = false;
    }

    function makeMove(square) {
      if (!game || game.gameOver) return;
      const result = TicTacToeLogic.play(game, square);
      if (!result) return;
      render();
      if (result.draw || result.winner) {
        finish();
      } else if (game.vsComputer && game.current === "O") {
        aiTimer = setTimeout(() => {
          const choice = TicTacToeLogic.bestMove(game);
          if (choice !== null) makeMove(choice);
        }, game.difficulty === "smart" ? 450 : 650);
      }
    }

    board.addEventListener("click", event => {
      const cell = event.target.closest("[data-square]");
      if (cell) makeMove(Number(cell.dataset.square));
    });
    document.getElementById("tttStart").addEventListener("click", start);
    document.getElementById("tttAgain").addEventListener("click", start);
    document.getElementById("tttSetupAgain").addEventListener("click", () => {
      winnerPanel.hidden = true;
      playPanel.hidden = true;
      setup.hidden = false;
    });
    window.TicTacToeUI = {
      start,
      prepare() {
        clearTimeout(aiTimer);
        setup.hidden = false;
        playPanel.hidden = true;
        winnerPanel.hidden = true;
      },
      pause() { clearTimeout(aiTimer); }
    };
  })();
}
