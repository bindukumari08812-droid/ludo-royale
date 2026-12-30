const ICON_SNAKES = '<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#gl)"><g stroke="#2ee59d" stroke-width="3"><line x1="12" y1="10" x2="12" y2="56"/><line x1="23" y1="10" x2="23" y2="56"/></g><g stroke="#2ee59d" stroke-width="2.4"><line x1="12" y1="18" x2="23" y2="18"/><line x1="12" y1="28" x2="23" y2="28"/><line x1="12" y1="38" x2="23" y2="38"/><line x1="12" y1="48" x2="23" y2="48"/></g><path d="M52 56 C30 56 30 42 42 40 C54 38 52 24 38 20" stroke="#ff2bd6" stroke-width="5"/><circle cx="38" cy="20" r="4.5" fill="#ff2bd6" stroke="none"/><circle cx="36.5" cy="19" r="1" fill="#fff" stroke="none"/><circle cx="39.8" cy="19" r="1" fill="#fff" stroke="none"/></g></svg>';
const ICON_TTT = '<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="rgba(255,255,255,.35)" stroke-width="2.5"><line x1="26" y1="8" x2="26" y2="56"/><line x1="38" y1="8" x2="38" y2="56"/><line x1="8" y1="26" x2="56" y2="26"/><line x1="8" y1="38" x2="56" y2="38"/></g><g filter="url(#gl)"><g stroke="#00e5ff" stroke-width="3.5"><line x1="14" y1="14" x2="22" y2="22"/><line x1="22" y1="14" x2="14" y2="22"/><line x1="26" y1="26" x2="38" y2="38"/><line x1="38" y1="26" x2="26" y2="38"/><line x1="42" y1="42" x2="50" y2="50"/><line x1="50" y1="42" x2="42" y2="50"/></g><g stroke="#ff2bd6" stroke-width="3.5"><circle cx="46" cy="18" r="5"/><circle cx="18" cy="46" r="5"/></g></g></svg>';
const ICON_MEMORY = '<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-12 24 34)"><rect x="10" y="14" width="26" height="36" rx="6" fill="url(#cardBack)" stroke="#a78bfa" stroke-width="1.5"/><path d="M23 26 L28 32 L23 38 L18 32Z" fill="none" stroke="#e9d5ff" stroke-width="1.6"/></g><g transform="rotate(10 42 34)" filter="url(#gl)"><rect x="29" y="14" width="26" height="36" rx="6" fill="#0b1020" stroke="#2ee59d" stroke-width="2"/><path d="M42 44 C35 39 33 35 33 32 C33 29 35.5 27.5 37.5 27.5 C39.5 27.5 41 28.5 42 30 C43 28.5 44.5 27.5 46.5 27.5 C48.5 27.5 51 29 51 32 C51 35 49 39 42 44Z" fill="#2ee59d" stroke="none"/></g></svg>';
const ICON_CARROM = '<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#gl)"><rect x="8" y="8" width="48" height="48" rx="7" stroke="#ff9f1a" stroke-width="2.5"/><g fill="#05070f" stroke="#ff9f1a" stroke-width="1.5"><circle cx="14" cy="14" r="4.5"/><circle cx="50" cy="14" r="4.5"/><circle cx="14" cy="50" r="4.5"/><circle cx="50" cy="50" r="4.5"/></g><circle cx="32" cy="30" r="9" stroke="rgba(255,255,255,.4)" stroke-width="1.5"/><circle cx="28" cy="28" r="3.2" fill="#00e5ff" stroke="none"/><circle cx="36" cy="28" r="3.2" fill="#ff2bd6" stroke="none"/><circle cx="32" cy="35" r="3.2" fill="#00e5ff" stroke="none"/><line x1="32" y1="52" x2="38" y2="42" stroke="#fff" stroke-width="1.4" stroke-dasharray="2.5 2.5"/><circle cx="32" cy="50" r="4.8" fill="#0b1020" stroke="#ff9f1a" stroke-width="2"/></g></svg>';
const ICON_LUDO = '<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#gl)"><rect x="12" y="12" width="40" height="40" rx="10" stroke="#a78bfa" stroke-width="2.5" fill="rgba(124,58,237,.18)"/><g fill="#e9d5ff" stroke="none"><circle cx="23" cy="23" r="3.2"/><circle cx="41" cy="23" r="3.2"/><circle cx="23" cy="41" r="3.2"/><circle cx="41" cy="41" r="3.2"/><circle cx="32" cy="32" r="3.2"/></g></g></svg>';
const ICON_C4 = '<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#gl)"><rect x="8" y="10" width="48" height="44" rx="8" stroke="#3b82ff" stroke-width="2.5"/><circle cx="20" cy="21" r="5" stroke="rgba(255,255,255,.25)" stroke-width="1.5"/><circle cx="32" cy="21" r="5" stroke="rgba(255,255,255,.25)" stroke-width="1.5"/><circle cx="44" cy="21" r="5" fill="#00e5ff" stroke="none"/><circle cx="20" cy="32" r="5" stroke="rgba(255,255,255,.25)" stroke-width="1.5"/><circle cx="32" cy="32" r="5" fill="#00e5ff" stroke="none"/><circle cx="44" cy="32" r="5" fill="#ff2bd6" stroke="none"/><circle cx="20" cy="43" r="5" fill="#00e5ff" stroke="none"/><circle cx="32" cy="43" r="5" fill="#ff2bd6" stroke="none"/><circle cx="44" cy="43" r="5" fill="#ff2bd6" stroke="none"/></g></svg>';
const ICON_CHECKERS = '<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#gl)"><circle cx="24" cy="40" r="12" fill="#0b1020" stroke="#ff4d5e" stroke-width="2.5"/><circle cx="24" cy="40" r="6.5" stroke="#ff4d5e" stroke-width="1.5"/><circle cx="40" cy="26" r="12" fill="#0b1020" stroke="#00e5ff" stroke-width="2.5"/><path d="M33 29 L35 21 L40 26 L45 21 L47 29Z" fill="#00e5ff" stroke="none"/></g></svg>';
const ICON_2048 = '<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#gl)"><rect x="9" y="12" width="46" height="40" rx="10" stroke="#ffc233" stroke-width="2.5" fill="rgba(255,194,51,.12)"/><text x="32" y="38" text-anchor="middle" font-size="16" font-weight="700" fill="#ffc233" stroke="none" font-family="sans-serif">2048</text></g></svg>';
const ICON_SNAKE = '<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#gl)"><path d="M12 50 H36 C46 50 46 38 36 38 H26 C16 38 16 26 26 26 H44" stroke="#a3e635" stroke-width="5"/><circle cx="46" cy="26" r="4.8" fill="#a3e635" stroke="none"/><circle cx="47.5" cy="24.5" r="1.2" fill="#05070f" stroke="none"/><circle cx="53" cy="48" r="4" fill="#ff4d5e" stroke="none"/></g></svg>';

const GAMES = [
  { id:"snakes", title:"Snakes & Ladders", cat:"Race to 100", desc:"Roll the dice, climb the ladders and dodge the snakes.", meta:["2-4 players","5 min"], accent:"#ff2bd6", screenId:"slScreen", icon:ICON_SNAKES },
  { id:"tictactoe", title:"Tic-Tac-Toe", cat:"Quick duel", desc:"Beat the computer or challenge a friend in three rounds.", meta:["1-2 players","2 min"], accent:"#00e5ff", screenId:"tttScreen", icon:ICON_TTT },
  { id:"memory", title:"Memory Match", cat:"Train your memory", desc:"Flip the cards and find every matching pair.", meta:["1-2 players","3 min"], accent:"#2ee59d", screenId:"memScreen", icon:ICON_MEMORY },
  { id:"carrom", title:"Carrom", cat:"Aim and flick", desc:"Slide the striker, aim your shot and pocket the coins.", meta:["1-2 players","8 min"], accent:"#ff9f1a", screenId:"carromScreen", icon:ICON_CARROM },
  { id:"ludo", title:"Ludo Royale", cat:"Classic board", desc:"Roll, race your four pawns home and capture rivals.", meta:["2-4 players","15 min"], accent:"#7c3aed", screenId:"newGameScreen", icon:ICON_LUDO },
  { id:"connect4", title:"Connect Four", cat:"Line them up", desc:"Drop discs and connect four in a row before your rival.", meta:["1-2 players","5 min"], accent:"#3b82ff", screenId:"c4Screen", icon:ICON_C4 },
  { id:"checkers", title:"Checkers", cat:"Jump and capture", desc:"Hop over rival pieces, crown your kings and clear the board.", meta:["1-2 players","10 min"], accent:"#ff4d5e", screenId:"checkersScreen", icon:ICON_CHECKERS },
  { id:"g2048", title:"2048", cat:"Number puzzle", desc:"Slide and merge the tiles to reach 2048.", meta:["1 player","5 min"], accent:"#ffc233", screenId:"g2048Screen", icon:ICON_2048 },
  { id:"snake", title:"Snake", cat:"Arcade classic", desc:"Eat, grow and never touch the wall or your own tail.", meta:["1 player","3 min"], accent:"#a3e635", screenId:"snakeScreen", icon:ICON_SNAKE }
];

let current = 0;
let locked = false;
let touchStartX = null;

function hexToRgba(hex, alpha) {
  const value = hex.replace("#", "");
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return `rgba(${red},${green},${blue},${alpha})`;
}

function renderSlide() {
  const game = GAMES[current];
  const hub = document.querySelector("#gamesHubScreen .games-hub");
  hub.style.setProperty("--a", game.accent);
  hub.style.setProperty("--g", hexToRgba(game.accent, 0.35));
  document.querySelector("#gamesHubScreen .hub-glow").style.background =
    `radial-gradient(circle at 80% 20%, ${hexToRgba(game.accent, 0.22)}, transparent 55%), radial-gradient(circle at 10% 100%, ${hexToRgba(game.accent, 0.12)}, transparent 50%)`;
  document.getElementById("hubCategory").textContent = game.cat;
  document.getElementById("hubTitle").textContent = game.title;
  document.getElementById("hubDescription").textContent = game.desc;
  document.getElementById("hubMeta").innerHTML = game.meta.map(item => `<span>${item}</span>`).join("");
  document.getElementById("hubHeroIcon").innerHTML = game.icon;
  document.getElementById("hubHeroName").textContent = game.title;
  document.getElementById("hubCoinBalance").textContent = `◆ ${Number(Progress.get().coins).toLocaleString("en-US")}`;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const text = document.getElementById("hubText");
  const hero = document.getElementById("hubHero");
  text.classList.remove("hub-text-enter");
  hero.classList.remove("hub-hero-enter");
  if (!reduceMotion) {
    void text.offsetWidth;
    text.classList.add("hub-text-enter");
    hero.classList.add("hub-hero-enter");
  }
  window.setTimeout(() => {
    text.classList.remove("hub-text-enter");
    hero.classList.remove("hub-hero-enter");
  }, 500);

  Array.from(document.querySelectorAll(".hub-tab")).forEach((tab, index) => {
    tab.classList.toggle("active", index === current);
    tab.setAttribute("aria-current", index === current ? "true" : "false");
  });
  let counter = document.getElementById("hubCounter");
  if (!counter) {
    counter = document.createElement("span");
    counter.id = "hubCounter";
    counter.className = "hub-counter";
    document.querySelector(".hub-bottom").insertBefore(counter, document.querySelector(".hub-tabs"));
  }
  counter.textContent = `${current + 1} / ${GAMES.length}`;
}

function goTo(index) {
  if (locked) return;
  locked = true;
  current = (index + GAMES.length) % GAMES.length;
  if (typeof soundEnabled !== "undefined" && soundEnabled) beep(620, 0.045, "sine", 0.035);
  renderSlide();
  window.setTimeout(() => { locked = false; }, 500);
}

function resetHub() {
  current = 0;
  locked = false;
  renderSlide();
}
window.resetFeaturedHub = resetHub;

GAMES.forEach((game, index) => {
  const tab = document.createElement("button");
  tab.type = "button";
  tab.className = "hub-tab";
  tab.title = game.title;
  tab.setAttribute("aria-label", game.title);
  tab.innerHTML = `<span class="hub-tab-icon">${game.icon}</span><strong>${game.title}</strong>`;
  tab.addEventListener("click", () => goTo(index));
  document.getElementById("hubTabs").appendChild(tab);
});

document.getElementById("hubPrev").addEventListener("click", () => goTo(current - 1));
document.getElementById("hubNext").addEventListener("click", () => goTo(current + 1));
document.getElementById("hubPlay").addEventListener("click", () => {
  if (typeof soundEnabled !== "undefined" && soundEnabled) beep(520, 0.08, "sine", 0.045, 0, 760);
  const game = GAMES[current];
  if (game.id === "snakes") SnakesLaddersUI.prepare();
  if (game.id === "tictactoe") TicTacToeUI.prepare();
  if (game.id === "memory") MemoryMatchUI.prepare();
  if (game.id === "carrom") CarromUI.prepare();
  if (game.id === "connect4") ConnectFourUI.prepare();
  if (game.id === "checkers") CheckersUI.prepare();
  if (game.id === "g2048") Game2048UI.prepare();
  if (game.id === "snake") SnakeUI.prepare();
  showScreen(game.screenId);
});

document.addEventListener("keydown", event => {
  if (document.getElementById("gamesHubScreen").hidden) return;
  if (event.key === "ArrowLeft") goTo(current - 1);
  if (event.key === "ArrowRight") goTo(current + 1);
});

const hub = document.querySelector("#gamesHubScreen .games-hub");
hub.addEventListener("touchstart", event => {
  touchStartX = event.changedTouches[0].clientX;
}, { passive: true });
hub.addEventListener("touchend", event => {
  if (touchStartX === null) return;
  const distance = event.changedTouches[0].clientX - touchStartX;
  touchStartX = null;
  if (Math.abs(distance) >= 40) goTo(current + (distance < 0 ? 1 : -1));
}, { passive: true });

document.getElementById("menuMoreGames").addEventListener("click", () => {
  resetHub();
  showScreen("gamesHubScreen");
});

document.getElementById("gamesHubHome").addEventListener("click", () => showScreen("startScreen"));

document.querySelectorAll("[data-games-back]").forEach(button => {
  button.addEventListener("click", async () => {
    const leave = await UiKit.confirmDialog("Leave this match?", "Your unfinished match progress will not be saved.", "Leave");
    if (!leave) return;
    pauseExtraGames();
    resetHub();
    showScreen("gamesHubScreen");
  });
});

document.querySelectorAll("[data-games-home]").forEach(button => {
  button.addEventListener("click", async () => {
    const leave = await UiKit.confirmDialog("Leave this match?", "Your unfinished match progress will not be saved.", "Leave");
    if (!leave) return;
    pauseExtraGames();
    showScreen("startScreen");
  });
});

function pauseExtraGames() {
  SnakesLaddersUI.pause();
  TicTacToeUI.pause();
  MemoryMatchUI.pause();
  CarromUI.pause();
}

renderSlide();
