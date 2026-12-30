(function (root, factory) {
  const logic = factory();
  if (typeof module === "object" && module.exports) module.exports = logic;
  if (root) root.LudoLogic = logic;
})(typeof globalThis === "undefined" ? this : globalThis, function () {
  "use strict";

  const COLORS = Object.freeze(["red", "green", "yellow", "blue"]);
  const START_INDEX = Object.freeze({ red: 0, green: 13, yellow: 26, blue: 39 });
  const OUTER_TRACK_LAST = 50;
  const HOME_START = OUTER_TRACK_LAST + 1;
  const FINISH_PROGRESS = HOME_START + 5;
  const CENTER = Object.freeze([7, 7]);
  const MAIN_PATH = Object.freeze([
    [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7], [0, 8],
    [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], [7, 14], [8, 14],
    [8, 13], [8, 12], [8, 11], [8, 10], [8, 9], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7], [14, 6],
    [13, 6], [12, 6], [11, 6], [10, 6], [9, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], [7, 0], [6, 0]
  ].map(point => Object.freeze(point)));
  const OUTER_TRACK = MAIN_PATH;
  const HOME_PATHS = Object.freeze({
    red: Object.freeze([[7,1],[7,2],[7,3],[7,4],[7,5]].map(point => Object.freeze(point))),
    green: Object.freeze([[1,7],[2,7],[3,7],[4,7],[5,7]].map(point => Object.freeze(point))),
    yellow: Object.freeze([[7,13],[7,12],[7,11],[7,10],[7,9]].map(point => Object.freeze(point))),
    blue: Object.freeze([[13,7],[12,7],[11,7],[10,7],[9,7]].map(point => Object.freeze(point)))
  });
  const SAFE_INDEXES = Object.freeze([0, 13, 26, 39, 8, 21, 34, 47]);
  const SAFE_SQUARES = Object.freeze(SAFE_INDEXES.map(index => MAIN_PATH[index]));

  function isColor(color) {
    return COLORS.includes(color);
  }

  function createGame() {
    const pawns = {};
    COLORS.forEach(color => {
      pawns[color] = Array.from({ length: 4 }, () => ({ owner: color, progress: -1 }));
    });
    return { pawns, current: 0, rolled: null, sixStreak: 0, gameOver: false };
  }

  function trackIndexFor(color, progress) {
    if (!isColor(color) || !Number.isInteger(progress) || progress < 0 || progress > OUTER_TRACK_LAST) return null;
    return (START_INDEX[color] + progress) % OUTER_TRACK.length;
  }

  function coordinateFor(color, progress) {
    if (!isColor(color) || !Number.isInteger(progress) || progress < 0 || progress > FINISH_PROGRESS) return null;
    if (progress <= OUTER_TRACK_LAST) {
      return OUTER_TRACK[trackIndexFor(color, progress)];
    }
    if (progress === FINISH_PROGRESS) return CENTER;
    return HOME_PATHS[color][progress - HOME_START];
  }

  function isSafeProgress(color, progress) {
    const trackIndex = trackIndexFor(color, progress);
    return trackIndex !== null && SAFE_INDEXES.includes(trackIndex);
  }

  function getCaptureTargets(state, color, progress) {
    if (progress < 0 || progress > OUTER_TRACK_LAST || isSafeProgress(color, progress)) return [];
    const targetIndex = trackIndexFor(color, progress);
    const captures = [];
    COLORS.forEach(otherColor => {
      if (otherColor === color) return;
      state.pawns[otherColor].forEach((pawn, index) => {
        if (pawn.progress >= 0 && pawn.progress <= OUTER_TRACK_LAST &&
            trackIndexFor(otherColor, pawn.progress) === targetIndex) {
          captures.push({ color: otherColor, index });
        }
      });
    });
    return captures;
  }

  function planMove(state, color, pawnIndex) {
    if (!state || !state.pawns || !state.pawns[color] || state.gameOver ||
        !isColor(color) || color !== COLORS[state.current] ||
        !Number.isInteger(pawnIndex) || pawnIndex < 0 || pawnIndex > 3 ||
        !Number.isInteger(state.rolled) || state.rolled < 1 || state.rolled > 6) return null;

    const pawn = state.pawns[color][pawnIndex];
    if (!pawn || pawn.owner !== color || pawn.progress === FINISH_PROGRESS) return null;
    let destination;
    let progressSteps;

    if (pawn.progress === -1) {
      if (state.rolled !== 6) return null;
      destination = 0;
      progressSteps = [0];
    } else {
      if (!Number.isInteger(pawn.progress) || pawn.progress < 0 || pawn.progress > FINISH_PROGRESS) return null;
      destination = pawn.progress + state.rolled;
      if (destination > FINISH_PROGRESS) return null;
      progressSteps = Array.from(
        { length: state.rolled },
        (_, step) => pawn.progress + step + 1
      );
    }

    return {
      color,
      pawnIndex,
      dice: state.rolled,
      from: pawn.progress,
      to: destination,
      steps: progressSteps.map(progress => ({
        progress,
        coordinate: coordinateFor(color, progress)
      })),
      captures: getCaptureTargets(state, color, destination),
      finishes: destination === FINISH_PROGRESS
    };
  }

  function getLegalMoves(state, color) {
    if (!state || state.gameOver) return [];
    const playerColor = color || COLORS[state.current];
    if (playerColor !== COLORS[state.current]) return [];
    return state.pawns[playerColor]
      .map((_, index) => planMove(state, playerColor, index))
      .filter(Boolean);
  }

  function advanceTurn(state) {
    state.current = (state.current + 1) % COLORS.length;
    state.sixStreak = 0;
  }

  function rollDice(state, value) {
    if (!isValidState(state) || state.gameOver || state.rolled !== null ||
        !Number.isInteger(value) || value < 1 || value > 6) {
      return { type: "invalid" };
    }
    const color = COLORS[state.current];
    state.sixStreak = value === 6 ? state.sixStreak + 1 : 0;

    if (state.sixStreak === 3) {
      state.rolled = null;
      state.sixStreak = 0;
      advanceTurn(state);
      return { type: "forfeit", color };
    }

    state.rolled = value;
    const moves = getLegalMoves(state);
    if (moves.length) return { type: "moves", color, moves };

    state.rolled = null;
    if (value === 6) return { type: "extra-roll", color };
    advanceTurn(state);
    return { type: "pass", color };
  }

  function applyMove(state, color, pawnIndex) {
    const plan = planMove(state, color, pawnIndex);
    if (!plan) return null;

    const pawn = state.pawns[color][pawnIndex];
    pawn.progress = plan.to;
    plan.captures.forEach(({ color: enemyColor, index }) => {
      state.pawns[enemyColor][index] = { owner: enemyColor, progress: -1 };
    });
    state.rolled = null;

    const winner = state.pawns[color].every(piece => piece.progress === FINISH_PROGRESS) ? color : null;
    if (winner) state.gameOver = true;
    else if (plan.dice !== 6) advanceTurn(state);

    return { ...plan, winner, nextPlayer: COLORS[state.current] };
  }

  function isValidState(state) {
    if (!state || !state.pawns || typeof state.pawns !== "object" || Array.isArray(state.pawns) ||
        !Number.isInteger(state.current) || state.current < 0 || state.current >= COLORS.length ||
        !(state.rolled === null || (Number.isInteger(state.rolled) && state.rolled >= 1 && state.rolled <= 6)) ||
        !Number.isInteger(state.sixStreak) || state.sixStreak < 0 || state.sixStreak > 2 ||
        typeof state.gameOver !== "boolean") return false;
    return COLORS.every(color => Array.isArray(state.pawns[color]) && state.pawns[color].length === 4 &&
      state.pawns[color].every(pawn => pawn &&
        pawn.owner === color &&
          Object.keys(pawn).length === 2 &&
        Number.isInteger(pawn.progress) && pawn.progress >= -1 && pawn.progress <= FINISH_PROGRESS));
  }

  function runLudoTests() {
    let passed = 0;
    let failed = 0;
    const verify = (name, condition) => {
        if (condition) {
          passed += 1;
          console.log(`PASS ${name}`);
        } else {
          failed += 1;
          console.error(`FAIL ${name}`);
        }
    };
    const adjacent = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) === 1;

    verify("all 52 main-path coordinates are unique", new Set(
        MAIN_PATH.map(([row, col]) => `${row},${col}`)
    ).size === 52);

    COLORS.forEach(color => {
        const positions = Array.from({ length: FINISH_PROGRESS + 1 }, (_, progress) =>
          coordinateFor(color, progress));
        const routeIsAdjacent = positions.slice(0, FINISH_PROGRESS - 1)
          .every((position, index) => adjacent(position, positions[index + 1]));
        const finish = positions[FINISH_PROGRESS];
        verify(`${color}: progress 0-55 follows adjacent cells and progress 56 reaches center`,
          routeIsAdjacent && finish[0] === CENTER[0] && finish[1] === CENTER[1]);

        const beforeLane = coordinateFor(color, 50);
        const laneEntrance = coordinateFor(color, 51);
        verify(`${color}: progress 50 is adjacent to its home-lane entrance`,
          adjacent(beforeLane, laneEntrance));

        const state = createGame();
        state.current = COLORS.indexOf(color);
        state.rolled = 6;
        state.pawns[color][0].progress = 10;
        const move = planMove(state, color, 0);
        verify(`${color}: roll 6 from progress 10 visits six cells and ends at 16`,
          Boolean(move) && move.to === 16 && move.steps.length === 6 &&
            move.steps.map(step => step.progress).join(",") === "11,12,13,14,15,16");
    });

    console.log(`Ludo self-test: ${passed} passed, ${failed} failed.`);
    return { passed, failed };
  }

  return Object.freeze({
    COLORS,
    START_INDEX,
    MAIN_PATH,
    OUTER_TRACK,
    OUTER_TRACK_LAST,
    HOME_START,
    FINISH_PROGRESS,
    CENTER,
    HOME_PATHS,
    SAFE_INDEXES,
    SAFE_SQUARES,
    createGame,
    trackIndexFor,
    coordinateFor,
    isSafeProgress,
    planMove,
    getLegalMoves,
    rollDice,
    applyMove,
    isValidState,
    runLudoTests
  });
});
