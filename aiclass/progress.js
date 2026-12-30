const Progress = (() => {
  const KEY = "ludoRoyaleProgress";
  const oldCoinKey = "ludoRoyaleCoins";
  const subscribers = new Set();
  const achievementDefs = {
    firstWin: { title: "First Win", hint: "Win any game", coins: 50 },
    ludoChampion: { title: "Ludo Champion", hint: "Win Ludo as Red", coins: 50 },
    sharpshooter: { title: "Sharpshooter", hint: "Capture 10 Ludo pawns", coins: 50 },
    safeAndSound: { title: "Safe and Sound", hint: "Bring 10 Ludo pawns home", coins: 50 },
    snakeCharmer: { title: "Snake Charmer", hint: "Reach Snake score 20", coins: 50 },
    edgeRider: { title: "Edge Rider", hint: "Wrap edges 10 times in one Snake run", coins: 50 },
    tileMaster: { title: "Tile Master", hint: "Reach the 512 tile", coins: 50 },
    legend: { title: "Legend", hint: "Make the 2048 tile", coins: 50 },
    fourInARow: { title: "Four in a Row", hint: "Win Connect Four", coins: 50 },
    crowned: { title: "Crowned", hint: "Promote a Checkers king", coins: 50 },
    sharpMemory: { title: "Sharp Memory", hint: "Finish Memory Match in 12 moves", coins: 50 },
    perfectDefense: { title: "Perfect Defense", hint: "Draw Tic-Tac-Toe against Smart", coins: 50 },
    onARoll: { title: "On a Roll", hint: "Claim the daily reward 3 days", coins: 50 },
    risingStar: { title: "Rising Star", hint: "Reach level 5", coins: 50 }
  };
  const statsDefaults = {
    captures: 0,
    homes: 0,
    snakeScore: 0,
    edgeCrossings: 0,
    memoryMoves: 0,
    currentRunEdges: 0
  };

  function safeRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (error) {
      console.error(`Could not read ${key}; resetting only this key.`, error);
      try { localStorage.removeItem(key); } catch (_) {}
      return fallback;
    }
  }

  function defaultState() {
    return {
      coins: 2450,
      xp: 0,
      level: 1,
      wins: 0,
      losses: 0,
      draws: 0,
      statsPerGame: {},
      daily: { lastClaim: "", streak: 0, claimedToday: false },
      achievements: {},
      progressStats: { ...statsDefaults },
      rewardMatchIds: [],
      profile: { name: "Player One", avatar: "🦊" }
    };
  }

  let state = defaultState();
  const saved = safeRead(KEY, null);
  if (saved && typeof saved === "object") {
    state = {
      ...defaultState(),
      ...saved,
      daily: { ...defaultState().daily, ...(saved.daily || {}) },
      achievements: saved.achievements || {},
      progressStats: { ...statsDefaults, ...(saved.progressStats || {}) },
      rewardMatchIds: Array.isArray(saved.rewardMatchIds) ? saved.rewardMatchIds : [],
      profile: { ...defaultState().profile, ...(saved.profile || {}) }
    };
  } else {
    const oldCoins = safeRead(oldCoinKey, 2450);
    const coinValue = Number(oldCoins);
    if (Number.isSafeInteger(coinValue) && coinValue >= 0) state.coins = coinValue;
  }
  persist();

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (error) { console.error("Could not persist progress:", error); }
  }

  function notify() { persist(); subscribers.forEach(fn => fn(get())); }
  function get() { return state; }

  function xpNeeded(level) { return 100 * level; }
  function addCoins(amount, reason = "") {
    const before = state.coins;
    const safeAmount = Math.max(0, Number(amount) || 0);
    state.coins += safeAmount;
    notify();
    return { coins: safeAmount, before, after: state.coins, reason };
  }
  function addXp(amount) {
    let xpAdded = Math.max(0, Number(amount) || 0);
    const oldLevel = state.level;
    state.xp += xpAdded;
    while (state.xp >= xpNeeded(state.level)) {
      state.xp -= xpNeeded(state.level);
      state.level++;
    }
    notify();
    if (state.level > oldLevel) {
      unlock("risingStar");
    }
    return { xp: xpAdded, level: state.level, levelUp: state.level > oldLevel };
  }

  function unlock(id) {
    if (state.achievements[id]) return false;
    const def = achievementDefs[id];
    if (!def) return false;
    state.achievements[id] = new Date().toISOString();
    addCoins(def.coins, `Achievement: ${def.title}`);
    persist();
    notify();
    if (typeof showToast === "function") showToast(`Achievement unlocked: ${def.title}`);
    return true;
  }

  function recordResult(gameId, result, extra = {}) {
    const matchId = extra.matchId || `${gameId}:${Date.now()}`;
    if (state.rewardMatchIds.includes(matchId)) {
      return { coins: 0, xp: 0, levelUp: false, duplicate: true };
    }
    state.rewardMatchIds = state.rewardMatchIds.concat(matchId).slice(-500);
    let coins = 25;
    let xp = 10;
    if (extra.passAndPlay) {
      coins = 25;
      xp = 10;
    } else if (gameId === "2048") {
      const score = Number(extra.score) || 0;
      coins = Math.min(300, Math.floor(score / 100));
      xp = 10 + Math.floor(score / 500);
    } else if (gameId === "Snake") {
      const foods = Number(extra.foods) || 0;
      coins = Math.min(300, foods * 5);
      xp = 10 + foods;
    } else if (result === "win") { coins = 250; xp = 50; }
    else if (result === "draw") { coins = 50; xp = 20; }

    if (result === "win" && achievementDefs) event("game:win", { gameId });
    state.statsPerGame[gameId] = state.statsPerGame[gameId] || { wins: 0, losses: 0, draws: 0 };
    state.statsPerGame[gameId][result === "win" ? "wins" : result === "draw" ? "draws" : "losses"]++;
    state[result === "win" ? "wins" : result === "draw" ? "draws" : "losses"]++;

    addCoins(coins, `${gameId} ${result}`);
    const xpResult = addXp(xp);
    persist();
    notify();
    return { coins, xp, levelUp: xpResult.levelUp, duplicate: false };
  }

  function event(name, data = {}) {
    if (name === "ludo:capture") state.progressStats.captures++;
    if (name === "ludo:home") state.progressStats.homes++;
    if (name === "snake:edge") state.progressStats.edgeCrossings++;
    if (name === "snake:eat") state.progressStats.snakeScore = Math.max(state.progressStats.snakeScore, data.score || 0);
    if (name === "snake:runReset") state.progressStats.currentRunEdges = 0;
    if (name === "game:win") unlock("firstWin");
    if (name === "ludo:redWin") unlock("ludoChampion");
    if (state.progressStats.captures >= 10) unlock("sharpshooter");
    if (state.progressStats.homes >= 10) unlock("safeAndSound");
    if (state.progressStats.snakeScore >= 20) unlock("snakeCharmer");
    if (state.progressStats.edgeCrossings >= 10) unlock("edgeRider");
    if (name === "2048:512") unlock("tileMaster");
    if (name === "2048:2048") unlock("legend");
    if (name === "connect4:win") unlock("fourInARow");
    if (name === "checkers:crowned") unlock("crowned");
    if (name === "memory:win" && (data.moves || 999) <= 12) unlock("sharpMemory");
    if (name === "ttt:perfectDefense") unlock("perfectDefense");
    persist();
    notify();
  }

  function subscribe(fn) {
    subscribers.add(fn);
    fn(get());
    return () => subscribers.delete(fn);
  }

  function localDateString(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function dailyStatus() {
    const today = localDateString();
    if (state.daily.claimedToday && state.daily.lastClaim === today) return { available: false, streak: state.daily.streak, today };
    const last = state.daily.lastClaim ? new Date(`${state.daily.lastClaim}T12:00:00`) : null;
    let streak = state.daily.streak || 0;
    if (last) {
      const diff = (new Date(`${today}T12:00:00`) - last) / 86400000;
      if (diff < 0) return { available: false, streak, today };
      if (diff > 1) streak = 0;
    }
    return { available: true, streak: streak + 1, today };
  }

  function claimDaily() {
    const status = dailyStatus();
    if (!status.available) return { claimed: false };
    const rewards = [50, 75, 100, 125, 150, 200, 300];
    const day = Math.min(7, status.streak);
    const reward = rewards[day - 1];
    state.daily = { lastClaim: status.today, streak: day, claimedToday: true };
    addCoins(reward, "Daily reward");
    if (day >= 3) unlock("onARoll");
    return { claimed: true, coins: reward, streak: day };
  }

  function setProfile(name, avatar) {
    state.profile.name = String(name || "Player One").trim().slice(0, 12) || "Player One";
    state.profile.avatar = avatar || state.profile.avatar;
    notify();
  }

  function reset() {
    try { localStorage.removeItem(KEY); } catch (error) { console.error("Could not reset progress:", error); }
    state = defaultState();
    persist();
    notify();
  }

  function checkProgress() {
    const before = state.coins;
    state.coins += 1;
    persist();
    const saved = safeRead(KEY, null);
    const persisted = !!saved && saved.coins === before + 1;
    state.coins = before;
    persist();
    notify();
    return {
      coinsPersisted: persisted,
      liveCoins: before,
      level: state.level,
      rewardIds: state.rewardMatchIds.length
    };
  }

  return Object.freeze({
    get, addCoins, addXp, recordResult, event, subscribe, unlock,
    dailyStatus, claimDaily, setProfile, reset, checkProgress,
    achievementDefs, xpNeeded
  });
})();

if (typeof module !== "undefined" && module.exports) module.exports = Progress;
