const MemoryMatchLogic = (() => {
  const SYMBOLS = ["🦊", "🐸", "🐤", "🐧", "🐙", "🦄", "🐼", "🦋", "🐬", "🦉", "🦖", "🐝"];

  function createGame(pairCount = 8) {
    if (!Number.isInteger(pairCount) || pairCount < 2 || pairCount > SYMBOLS.length) {
      throw new RangeError("Memory Match supports 2–12 pairs.");
    }
    const cards = SYMBOLS.slice(0, pairCount).flatMap((symbol, pair) => [
      { pair, symbol }, { pair, symbol }
    ]);
    for (let index = cards.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1));
      [cards[index], cards[swap]] = [cards[swap], cards[index]];
    }
    return {
      cards,
      matched: [],
      revealed: [],
      scores: [0, 0],
      current: 0,
      turns: 0,
      gameOver: false,
      pendingMismatch: false,
      winner: null
    };
  }

  function flip(state, index) {
    if (!isValidState(state) || state.gameOver || state.pendingMismatch ||
        !Number.isInteger(index) || index < 0 || index >= state.cards.length ||
        state.matched.includes(index) || state.revealed.includes(index)) return null;
    state.revealed.push(index);
    if (state.revealed.length < 2) return { type: "first", index };
    state.turns++;
    const [first, second] = state.revealed;
    if (state.cards[first].pair === state.cards[second].pair) {
      state.matched.push(first, second);
      state.scores[state.current]++;
      state.revealed = [];
      if (state.matched.length === state.cards.length) {
        state.gameOver = true;
        state.winner = state.scores[0] === state.scores[1] ? null :
          state.scores[0] > state.scores[1] ? 0 : 1;
      }
      return { type: "match", indexes: [first, second], gameOver: state.gameOver, winner: state.winner };
    }
    state.pendingMismatch = true;
    return { type: "mismatch", indexes: [first, second] };
  }

  function resolveMismatch(state) {
    if (!isValidState(state) || !state.pendingMismatch) return false;
    state.revealed = [];
    state.pendingMismatch = false;
    state.current = (state.current + 1) % 2;
    return true;
  }

  function isValidState(state) {
    return Boolean(state && Array.isArray(state.cards) && state.cards.length >= 4 &&
      state.cards.length % 2 === 0 && Array.isArray(state.matched) &&
      Array.isArray(state.revealed) && Array.isArray(state.scores) &&
      state.scores.length === 2 && state.scores.every(Number.isInteger) &&
      [0, 1].includes(state.current) && state.cards.every(card =>
        card && Number.isInteger(card.pair) && typeof card.symbol === "string"));
  }

  function runMemoryMatchTests() {
    const state = {
      cards: [{ pair: 0, symbol: "a" }, { pair: 0, symbol: "a" }, { pair: 1, symbol: "b" }, { pair: 1, symbol: "b" }],
      matched: [], revealed: [], scores: [0, 0], current: 0, turns: 0,
      gameOver: false, pendingMismatch: false, winner: null
    };
    const first = flip(state, 0);
    const match = flip(state, 1);
    const passes = first.type === "first" && match.type === "match" &&
      state.scores[0] === 1 && state.matched.length === 2;
    console.log(`${passes ? "PASS" : "FAIL"} Memory Match: pairs score and remain matched`);
    return { passed: passes ? 1 : 0, failed: passes ? 0 : 1 };
  }

  return Object.freeze({ SYMBOLS, createGame, flip, resolveMismatch, isValidState, runMemoryMatchTests });
})();

if (typeof module !== "undefined" && module.exports) module.exports = MemoryMatchLogic;
if (typeof window !== "undefined") window.MemoryMatchLogic = MemoryMatchLogic;

if (typeof document !== "undefined") {
  (() => {
    const board = document.getElementById("memBoard");
    let game = null;
    let startedAt = 0;
    let timerId = null;
    let mismatchTimer = null;

    function render() {
      board.replaceChildren();
      game.cards.forEach((card, index) => {
        const button = document.createElement("button");
        const isMatched = game.matched.includes(index);
        const isRevealed = game.revealed.includes(index) || isMatched;
        button.type = "button";
        button.className = `mem-card${isRevealed ? " revealed" : ""}${isMatched ? " matched" : ""}`;
        button.textContent = isRevealed ? card.symbol : "✦";
        button.disabled = isMatched || game.pendingMismatch || game.gameOver;
        button.dataset.card = String(index);
        button.setAttribute("aria-label", isRevealed ? `Card ${index + 1}: ${card.symbol}` : `Hidden card ${index + 1}`);
        board.appendChild(button);
      });
      document.getElementById("memTurn").textContent = `Player ${game.current + 1}'s turn`;
      document.getElementById("memScore").textContent = `P1 ${game.scores[0]} · P2 ${game.scores[1]}`;
      document.getElementById("memMoves").textContent = `${game.turns} turns`;
    }

    function start() {
      clearInterval(timerId);
      clearTimeout(mismatchTimer);
      game = MemoryMatchLogic.createGame(Number(document.getElementById("memPairCount").value));
      shownToasts.clear();
      board.classList.toggle("columns-6", game.cards.length === 24);
      startedAt = Date.now();
      timerId = setInterval(() => {
        document.getElementById("memTimer").textContent = `${Math.floor((Date.now() - startedAt) / 1000)}s`;
      }, 1000);
      document.getElementById("memSetup").hidden = true;
      document.getElementById("memPlay").hidden = false;
      document.getElementById("memWinnerPanel").hidden = true;
      render();
    }

    function finish() {
      clearInterval(timerId);
      timerId = null;
      const winner = game.winner;
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      document.getElementById("memWinnerTitle").textContent =
        winner === null ? "It’s a tie!" : `Player ${winner + 1} wins!`;
      document.getElementById("memWinnerSummary").textContent =
        `${game.turns} turns · ${elapsed} seconds`;
      if (winner !== null) {
        const reward = Progress.recordResult("Memory Match", winner === 0 ? "win" : "loss", { matchId:`mem:${Date.now()}`, moves: game.turns });
        const rewardNode = document.createElement("p");
        rewardNode.textContent = `+${reward.coins} coins   +${reward.xp} XP${reward.levelUp ? " · Level up!" : ""}`;
        document.getElementById("memWinnerPanel").appendChild(rewardNode);
        playHomeSound();
      }
      document.getElementById("memWinnerPanel").hidden = false;
    }

    function onFlip(index) {
      const result = MemoryMatchLogic.flip(game, index);
      if (!result) return;
      render();
      if (result.type === "mismatch") {
        mismatchTimer = setTimeout(() => {
          MemoryMatchLogic.resolveMismatch(game);
          render();
        }, 750);
      } else if (result.gameOver) finish();
    }

    board.addEventListener("click", event => {
      const card = event.target.closest("[data-card]");
      if (card) onFlip(Number(card.dataset.card));
    });
    document.getElementById("memStart").addEventListener("click", start);
    document.getElementById("memAgain").addEventListener("click", start);
    document.getElementById("memSetupAgain").addEventListener("click", () => {
      clearInterval(timerId);
      document.getElementById("memWinnerPanel").hidden = true;
      document.getElementById("memPlay").hidden = true;
      document.getElementById("memSetup").hidden = false;
    });
    window.MemoryMatchUI = {
      start,
      prepare() {
        clearInterval(timerId);
        clearTimeout(mismatchTimer);
        document.getElementById("memSetup").hidden = false;
        document.getElementById("memPlay").hidden = true;
        document.getElementById("memWinnerPanel").hidden = true;
      },
      pause() {
        clearInterval(timerId);
        clearTimeout(mismatchTimer);
        timerId = null;
        mismatchTimer = null;
      }
    };
  })();
}
