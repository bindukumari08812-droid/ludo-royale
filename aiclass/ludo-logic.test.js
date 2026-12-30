const test = require("node:test");
const assert = require("node:assert/strict");
const Ludo = require("./ludo-logic.js");

function stateWithRoll(color, value) {
  const state = Ludo.createGame();
  state.current = Ludo.COLORS.indexOf(color);
  state.rolled = value;
  return state;
}

const adjacent = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) === 1;

test("the exact 52-cell path, starts, safe cells, and home lanes match the board", () => {
  const expectedPath = [
    [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6],
    [0, 6], [0, 7], [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 9], [6, 10],
    [6, 11], [6, 12], [6, 13], [6, 14], [7, 14], [8, 14], [8, 13], [8, 12], [8, 11], [8, 10],
    [8, 9], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7], [14, 6], [13, 6],
    [12, 6], [11, 6], [10, 6], [9, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
    [7, 0], [6, 0]
  ];
  assert.deepEqual(Ludo.MAIN_PATH, expectedPath);
  assert.equal(new Set(Ludo.MAIN_PATH.map(([row, col]) => `${row},${col}`)).size, 52);
  assert.deepEqual(Ludo.START_INDEX, { red: 0, green: 13, yellow: 26, blue: 39 });
  assert.deepEqual(Ludo.HOME_PATHS, {
    red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
    green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
    yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
    blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]]
  });
  assert.deepEqual(Ludo.CENTER, [7, 7]);
  assert.deepEqual(Ludo.SAFE_INDEXES, [0, 13, 26, 39, 8, 21, 34, 47]);
  assert.deepEqual(Ludo.SAFE_SQUARES, [
    [6, 1], [1, 8], [8, 13], [13, 6], [2, 6], [6, 12], [12, 8], [8, 2]
  ]);
});

test("all colours use consecutive route cells and finish at the shared center", () => {
  for (const color of Ludo.COLORS) {
    const positions = Array.from({ length: 57 }, (_, progress) => Ludo.coordinateFor(color, progress));
    for (let progress = 0; progress < 55; progress++) {
      assert.equal(adjacent(positions[progress], positions[progress + 1]), true, `${color} at ${progress}`);
    }
    assert.deepEqual(positions[56], Ludo.CENTER);
    assert.equal(Ludo.HOME_PATHS[color].length, 5);
    assert.deepEqual(Ludo.coordinateFor(color, 50), Ludo.MAIN_PATH[
      (Ludo.START_INDEX[color] + 50) % Ludo.MAIN_PATH.length
    ]);
    assert.equal(adjacent(positions[50], positions[51]), true);
    assert.deepEqual(Ludo.coordinateFor(color, 0), Ludo.MAIN_PATH[Ludo.START_INDEX[color]]);
  }
});

test("dice movement advances exactly the rolled number of sequential cells", () => {
  for (const color of Ludo.COLORS) {
    for (const dice of [1, 3, 6]) {
      const state = stateWithRoll(color, dice);
      state.pawns[color][0].progress = 10;
      const plan = Ludo.planMove(state, color, 0);
      assert.ok(plan);
      assert.equal(plan.to, 10 + dice);
      assert.equal(plan.steps.length, dice);
      assert.deepEqual(plan.steps.map(step => step.progress),
        Array.from({ length: dice }, (_, step) => 11 + step));
      assert.deepEqual(plan.steps.map(step => step.coordinate),
        plan.steps.map(step => Ludo.coordinateFor(color, step.progress)));
    }
  }
});

test("a token leaves the yard only on six and enters on its own start cell", () => {
  for (const color of Ludo.COLORS) {
    const state = stateWithRoll(color, 5);
    assert.equal(Ludo.planMove(state, color, 0), null);
    state.rolled = 6;
    const plan = Ludo.planMove(state, color, 0);
    assert.equal(plan.to, 0);
    assert.equal(plan.steps.length, 1);
    assert.deepEqual(plan.steps[0].coordinate, Ludo.coordinateFor(color, 0));
    assert.deepEqual(Ludo.applyMove(state, color, 0).steps[0].coordinate, Ludo.coordinateFor(color, 0));
  }
});

test("a six permits either a base entry or moving an eligible token", () => {
  const state = stateWithRoll("green", 6);
  state.pawns.green[0].progress = 8;
  assert.equal(Ludo.planMove(state, "green", 0).to, 14);
  assert.equal(Ludo.planMove(state, "green", 1).to, 0);
  assert.deepEqual(Ludo.getLegalMoves(state).map(move => move.pawnIndex), [0, 1, 2, 3]);
});

test("home entry stays in its own lane and requires an exact roll to finish", () => {
  for (const color of Ludo.COLORS) {
    const state = stateWithRoll(color, 1);
    state.pawns[color][0].progress = 50;
    const laneEntry = Ludo.planMove(state, color, 0);
    assert.equal(laneEntry.to, 51);
    assert.deepEqual(laneEntry.steps[0].coordinate, Ludo.HOME_PATHS[color][0]);

    state.pawns[color][0].progress = 55;
    assert.equal(Ludo.planMove(state, color, 0).finishes, true);
    assert.deepEqual(Ludo.planMove(state, color, 0).steps[0].coordinate, Ludo.CENTER);
    state.rolled = 2;
    assert.equal(Ludo.planMove(state, color, 0), null);
  }
});

test("exactly finishing the fourth token wins", () => {
  for (const color of Ludo.COLORS) {
    const state = stateWithRoll(color, 1);
    state.pawns[color].slice(0, 3).forEach(pawn => { pawn.progress = Ludo.FINISH_PROGRESS; });
    state.pawns[color][3].progress = Ludo.FINISH_PROGRESS - 1;
    const result = Ludo.applyMove(state, color, 3);
    assert.equal(result.winner, color);
    assert.equal(state.gameOver, true);
    assert.deepEqual(Ludo.coordinateFor(color, Ludo.FINISH_PROGRESS), Ludo.CENTER);
  }
});

test("safe squares protect tokens while an unprotected landing captures", () => {
  const safeState = stateWithRoll("red", 1);
  safeState.pawns.red[0].progress = 7;
  safeState.pawns.green[0].progress = 47;
  assert.equal(Ludo.planMove(safeState, "red", 0).captures.length, 0);
  assert.equal(Ludo.applyMove(safeState, "red", 0).captures.length, 0);
  assert.equal(safeState.pawns.green[0].progress, 47);

  const captureState = stateWithRoll("red", 1);
  captureState.pawns.red[0].progress = 0;
  captureState.pawns.green[0].progress = 40;
  const move = Ludo.applyMove(captureState, "red", 0);
  assert.deepEqual(move.captures, [{ color: "green", index: 0 }]);
  assert.deepEqual(captureState.pawns.green[0], { owner: "green", progress: -1 });
});

test("pawns can pass and share cells, there is no blockade", () => {
  const state = stateWithRoll("red", 3);
  state.pawns.red[0].progress = 0;
  state.pawns.green[0].progress = 41;
  state.pawns.green[1].progress = 41;
  const crossPlan = Ludo.planMove(state, "red", 0);
  assert.notEqual(crossPlan, null);
  assert.equal(crossPlan.steps.length, 3);

  const sharingState = stateWithRoll("red", 2);
  sharingState.pawns.red[0].progress = 0;
  sharingState.pawns.red[1].progress = 2;
  sharingState.pawns.red[2].progress = 2;
  const sharingPlan = Ludo.planMove(sharingState, "red", 0);
  assert.notEqual(sharingPlan, null);
  assert.equal(sharingPlan.to, 2);

  const startBlockade = stateWithRoll("red", 6);
  startBlockade.pawns.red[0].progress = 0;
  startBlockade.pawns.red[1].progress = 0;
  const yardPlan = Ludo.planMove(startBlockade, "red", 2);
  assert.notEqual(yardPlan, null);
  assert.equal(yardPlan.to, 0);

  const safeCellState = stateWithRoll("red", 3);
  safeCellState.pawns.red[0].progress = 10;
  safeCellState.pawns.green[0].progress = 0;
  safeCellState.pawns.green[1].progress = 0;
  const safePlan = Ludo.planMove(safeCellState, "red", 0);
  assert.notEqual(safePlan, null);
  assert.equal(safePlan.steps.length, 3);
});

test("six grants another roll, normal movement passes turn, and a third six forfeits", () => {
  const state = Ludo.createGame();
  assert.equal(Ludo.rollDice(state, 6).type, "moves");
  Ludo.applyMove(state, "red", 0);
  assert.equal(state.current, 0);
  assert.equal(state.pawns.red[0].progress, 0);

  assert.equal(Ludo.rollDice(state, 2).type, "moves");
  Ludo.applyMove(state, "red", 0);
  assert.equal(state.current, 1);
  assert.equal(state.pawns.red[0].progress, 2);

  const sixState = Ludo.createGame();
  Ludo.rollDice(sixState, 6);
  Ludo.applyMove(sixState, "red", 0);
  Ludo.rollDice(sixState, 6);
  Ludo.applyMove(sixState, "red", 0);
  assert.equal(Ludo.rollDice(sixState, 6).type, "forfeit");
  assert.equal(sixState.current, 1);
  assert.equal(sixState.rolled, null);
});

test("invalid and duplicate moves leave state unchanged", () => {
  const state = stateWithRoll("blue", 2);
  state.pawns.blue[0].progress = Ludo.FINISH_PROGRESS;
  const before = JSON.stringify(state);
  assert.equal(Ludo.applyMove(state, "blue", 0), null);
  assert.equal(JSON.stringify(state), before);
  assert.equal(Ludo.isValidState(state), true);

  const extraField = Ludo.createGame();
  extraField.pawns.red[0].finished = false;
  assert.equal(Ludo.isValidState(extraField), false);
  assert.equal(Ludo.isValidState(Ludo.createGame()), true);
});

test("runLudoTests reports the requested pure-logic self-checks", () => {
  const result = Ludo.runLudoTests();
  assert.equal(result.failed, 0);
  assert.equal(result.passed, 13);
});
