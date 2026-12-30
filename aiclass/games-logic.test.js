const test = require("node:test");
const assert = require("node:assert/strict");
const SnakesLadders = require("./snakes-ladders.js");
const TicTacToe = require("./tic-tac-toe.js");
const MemoryMatch = require("./memory-match.js");
const Carrom = require("./carrom.js");
const ConnectFour = require("./connect-four.js");
const Checkers = require("./checkers.js");
const Game2048 = require("./game-2048.js");
const SnakeGame = require("./snake.js");

test("Snakes & Ladders maps every square in a unique adjacent zig-zag", () => {
  const cells = Array.from({ length: 100 }, (_, index) => SnakesLadders.squareCoordinate(index + 1));
  assert.equal(new Set(cells.map(([row, col]) => `${row},${col}`)).size, 100);
  for (let index = 1; index < cells.length; index++) {
    const distance = Math.abs(cells[index][0] - cells[index - 1][0]) +
      Math.abs(cells[index][1] - cells[index - 1][1]);
    assert.equal(distance, 1);
  }
});

test("Snakes & Ladders applies ladders, snakes, exact finish, six turns, and forfeits", () => {
  const game = SnakesLadders.createGame(2);
  game.rolled = 1;
  game.players[0].position = 3;
  assert.equal(SnakesLadders.planMove(game).destination, 14);
  game.players[0].position = 16;
  assert.equal(SnakesLadders.planMove(game).destination, 7);
  game.players[0].position = 97;
  game.rolled = 4;
  assert.deepEqual(SnakesLadders.planMove(game).steps, []);
  assert.equal(SnakesLadders.planMove(game).destination, 97);

  game.players[0].position = 0;
  game.rolled = null;
  game.sixStreak = 0;
  assert.equal(SnakesLadders.rollDice(game, 6).type, "roll");
  SnakesLadders.applyMove(game);
  assert.equal(game.current, 0);
  assert.equal(SnakesLadders.rollDice(game, 6).type, "roll");
  SnakesLadders.applyMove(game);
  assert.equal(SnakesLadders.rollDice(game, 6).type, "forfeit");
  assert.equal(game.current, 1);
});

test("Tic-Tac-Toe detects wins, draws, and blocks invalid moves", () => {
  const game = TicTacToe.createGame();
  [0, 3, 1, 4].forEach(square => TicTacToe.play(game, square));
  assert.equal(TicTacToe.play(game, 2).winner.mark, "X");
  assert.equal(TicTacToe.play(game, 2), null);
  const smart = TicTacToe.createGame(true, "smart");
  [0, 3, 1].forEach(square => TicTacToe.play(smart, square));
  assert.equal(TicTacToe.bestMove(smart), 2);
});

test("Memory Match scores pairs and changes turn after a mismatch", () => {
  const game = {
    cards: [
      { pair: 0, symbol: "a" }, { pair: 0, symbol: "a" },
      { pair: 1, symbol: "b" }, { pair: 1, symbol: "b" },
      { pair: 2, symbol: "c" }, { pair: 2, symbol: "c" }
    ],
    matched: [], revealed: [], scores: [0, 0], current: 0, turns: 0,
    gameOver: false, pendingMismatch: false, winner: null
  };
  assert.equal(MemoryMatch.flip(game, 0).type, "first");
  assert.equal(MemoryMatch.flip(game, 1).type, "match");
  assert.equal(game.scores[0], 1);
  MemoryMatch.flip(game, 2);
  assert.equal(MemoryMatch.flip(game, 4).type, "mismatch");
  assert.equal(MemoryMatch.resolveMismatch(game), true);
  assert.equal(game.current, 1);
});

test("Carrom transfers momentum in a head-on striker collision", () => {
  const game = Carrom.createGame();
  game.men.forEach(man => { man.pocketed = true; });
  game.queen.pocketed = true;
  const target = game.men[0];
  target.pocketed = false;
  game.striker.x = 200;
  game.striker.y = 300;
  target.x = game.striker.x + game.striker.radius + target.radius + 1;
  target.y = game.striker.y;
  game.striker.vx = 720;

  Carrom.step(game);

  assert.ok(target.vx > 0);
  assert.ok(game.striker.vx < 720);
});

test("Carrom pockets a piece when its center enters a pocket radius", () => {
  const game = Carrom.createGame();
  game.men.forEach(man => { man.pocketed = true; });
  game.queen.pocketed = true;
  game.striker.pocketed = true;
  const target = game.men[0];
  target.pocketed = false;
  target.x = game.boardSize * 0.045 + 35;
  target.y = game.boardSize * 0.045;
  target.vx = -300;

  for (let frame = 0; frame < 30 && !target.pocketed; frame++) Carrom.step(game);

  assert.equal(target.pocketed, true);
  assert.ok(game.shotPocketed.includes(target.id));
});

test("Carrom friction settles moving pieces at zero", () => {
  const game = Carrom.createGame();
  game.men.forEach(man => { man.pocketed = true; });
  game.queen.pocketed = true;
  game.striker.vx = 500;

  for (let frame = 0; frame < 1000 && Carrom.isMoving(game); frame++) Carrom.step(game);

  assert.equal(Carrom.isMoving(game), false);
  assert.equal(game.striker.vx, 0);
  assert.equal(game.striker.vy, 0);
});

test("Carrom maps pointer coordinates through a scaled high-DPI canvas", () => {
  const point = Carrom.clientToBoardCoordinates(
    200, 125, { left: 50, top: 25, width: 300, height: 200 }, 600, 400, 2
  );
  assert.deepEqual(point, { x: 150, y: 100, scaleX: 1, scaleY: 1 });
});

test("Carrom resize preserves the match and scales its logical coordinates", () => {
  const game = Carrom.createGame(300);
  game.current = 1;
  game.scores[0] = 2;
  game.striker.x = 75;
  game.striker.vx = 40;

  assert.equal(Carrom.resizeGame(game, 600), true);

  assert.equal(game.current, 1);
  assert.equal(game.scores[0], 2);
  assert.equal(game.striker.x, 150);
  assert.equal(game.striker.vx, 80);
  assert.equal(game.boardSize, 600);
});

test("Carrom releases the turn after all moving pieces stop", () => {
  const game = Carrom.createGame();
  game.men.forEach(man => { man.pocketed = true; });
  game.queen.pocketed = true;
  assert.equal(Carrom.shoot(game, 0, -90), true);
  assert.equal(Carrom.shoot(game, 0, -90), false);

  for (let frame = 0; frame < 1000 && Carrom.isMoving(game); frame++) Carrom.step(game);
  assert.equal(Carrom.isMoving(game), false);

  const result = Carrom.completeShot(game);
  assert.equal(result.player, 0);
  assert.equal(game.current, 1);
  assert.equal(Carrom.isValidState(game), true);
});

test("Connect Four detects all wins, rejects full columns, detects draws, and finds AI moves", () => {
  const state = ConnectFour.createGame();
  [[5,0],[5,1],[5,2],[5,3]].forEach(([r,c]) => { state.board[r][c]=1; });
  assert.equal(ConnectFour.getWinner(state).player, 1);
  state.board = [
    [1,1,1,2,2,1,2],[2,1,1,2,2,2,1],[1,2,2,1,1,1,2],
    [2,1,1,2,2,2,1],[1,2,2,2,1,1,2],[1,2,1,1,1,2,2]
  ];
  assert.equal(ConnectFour.isDraw(state), true);
  const full = ConnectFour.createGame();
  for(let r=0;r<6;r++)full.board[r][0]=r%2+1;
  assert.equal(ConnectFour.drop(full,0,1),false);
  state.board = Array.from({length:6},()=>Array(7).fill(0));
  state.board[5][0]=1; state.board[4][0]=1; state.board[3][0]=1; state.board[2][0]=1;
  assert.equal(ConnectFour.getWinner(state).player, 1);
  const ai = ConnectFour.createGame();
  ai.board[5][0]=2; ai.board[5][1]=2; ai.board[5][2]=2;
  assert.equal(ConnectFour.aiMove(ai,"easy"), 3);
  const block = ConnectFour.createGame();
  block.board[5][4]=1; block.board[5][5]=1; block.board[5][6]=1;
  assert.equal(ConnectFour.aiMove(block,"easy"), 3);
});

test("Checkers supports moves, captures, continuation, promotion, kings and no-moves loss", () => {
  const game = Checkers.createGame();
  game.board = Array.from({length:8},()=>Array(8).fill(null));
  game.board[5][0]={color:"pink",king:false};
  assert.ok(Checkers.legalMoves(game,5,0).length > 0);
  game.board[4][1]={color:"cyan",king:false};
  game.board[2][3]={color:"cyan",king:false};
  assert.equal(Checkers.captures(game,5,0).length, 1);
  const capture = Checkers.captures(game,5,0)[0];
  assert.equal(Checkers.applyMove(game,capture),"continue");
  const king = Checkers.createGame();
  king.board=Array.from({length:8},()=>Array(8).fill(null));
  king.board[2][3]={color:"pink",king:true};
  assert.ok(Checkers.legalMoves(king,2,3).some(m=>m.to[0]>2));
  const promotion = Checkers.createGame();
  promotion.board=Array.from({length:8},()=>Array(8).fill(null));
  promotion.board[1][0]={color:"pink",king:false};
  assert.equal(Checkers.applyMove(promotion,{from:[1,0],to:[0,1]}),"promoted");
  assert.equal(promotion.board[0][1].king,true);
  const lost=Checkers.createGame();lost.board=Array.from({length:8},()=>Array(8).fill(null));
  assert.equal(Checkers.hasNoMoves(lost,"pink"),true);
});

test("2048 merge rules, empty spawning, game over and undo", () => {
  assert.deepEqual(Game2048.mergeLine([2,2,2,2]),[4,4,0,0]);
  assert.deepEqual(Game2048.mergeLine([4,4,8,8]),[8,16,0,0]);
  assert.deepEqual(Game2048.mergeLine([2,2,4,0]),[4,4,0,0]);
  const state=Game2048.createGame();assert.equal(Game2048.spawn(state,()=>0),true);
  let empties=0;for(const r of state.grid)for(const v of r)if(v===0)empties++;assert.equal(empties,15);
  const full=Game2048.createGame();full.grid=[[2,4,2,4],[4,2,4,2],[2,4,2,4],[4,2,4,2]];
  assert.equal(Game2048.isGameOver(full),true);
  const undo=Game2048.createGame();undo.grid[0][0]=2;undo.score=10;
  const snapshot={grid:Array.from({length:4},()=>Array(4).fill(0)),score:0,over:false,won:false};
  assert.equal(Game2048.undo(undo,snapshot),true);assert.equal(undo.score,0);
});

test("Snake movement, growth, deaths, reverse prevention, food and speed", () => {
  const state=SnakeGame.createGame();
  assert.equal(SnakeGame.step(state),"move");assert.equal(state.snake[0].x,11);
  state.food={x:state.snake[0].x+1,y:state.snake[0].y};assert.equal(SnakeGame.step(state),"ate");assert.equal(state.score,1);
  state.dir={x:1,y:0};assert.equal(SnakeGame.queueDirection(state,{x:-1,y:0}),false);
  const wrapRight=SnakeGame.createGame();wrapRight.snake=[{x:19,y:10},{x:18,y:10},{x:17,y:10}];wrapRight.dir={x:1,y:0};assert.equal(SnakeGame.step(wrapRight),"move");assert.deepEqual(wrapRight.snake[0],{x:0,y:10});
  const wrapLeft=SnakeGame.createGame();wrapLeft.snake=[{x:0,y:10},{x:1,y:10},{x:2,y:10}];wrapLeft.dir={x:-1,y:0};assert.equal(SnakeGame.step(wrapLeft),"move");assert.deepEqual(wrapLeft.snake[0],{x:19,y:10});
  const wrapDown=SnakeGame.createGame();wrapDown.snake=[{x:10,y:19},{x:9,y:19},{x:8,y:19}];wrapDown.dir={x:0,y:1};assert.equal(SnakeGame.step(wrapDown),"move");assert.deepEqual(wrapDown.snake[0],{x:10,y:0});
  const wrapUp=SnakeGame.createGame();wrapUp.snake=[{x:10,y:0},{x:10,y:1},{x:10,y:2}];wrapUp.dir={x:0,y:-1};assert.equal(SnakeGame.step(wrapUp),"move");assert.deepEqual(wrapUp.snake[0],{x:10,y:19});
  const self=SnakeGame.createGame();self.snake=[{x:10,y:10},{x:10,y:11},{x:9,y:11},{x:9,y:10}];self.dir={x:0,y:1};assert.equal(SnakeGame.step(self),false);
  const food=SnakeGame.createGame();SnakeGame.spawnFood(food,()=>0);assert.equal(food.snake.some(p=>p.x===food.food.x&&p.y===food.food.y),false);
  assert.equal(SnakeGame.speedForScore(0),8);  assert.equal(SnakeGame.speedForScore(25),16);
});
