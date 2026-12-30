const Settings = (() => {
  const KEY = "ludoRoyaleSettings";
  const subscribers = new Set();
  const defaults = {
    soundEnabled: true,
    musicEnabled: true,
    soundVolume: 80,
    musicVolume: 40,
    vibrationEnabled: true,
    animationSpeed: "normal",
    graphicsQuality: "high",
    theme: "dark",
    language: "en",
    aiDifficulty: "smart"
  };
  let state = { ...defaults };
  let sfxGain = null;
  let musicGain = null;
  let masterGain = null;

  function safeRead() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      console.error("Could not read settings; resetting only ludoRoyaleSettings.", error);
      try { localStorage.removeItem(KEY); } catch (_) {}
      return {};
    }
  }

  function mergeLegacy(saved) {
    const merged = { ...defaults, ...saved };
    if (typeof merged.soundEnabled !== "boolean") merged.soundEnabled = saved.soundEnabled !== false;
    if (typeof merged.musicEnabled !== "boolean") merged.musicEnabled = saved.musicEnabled !== false;
    if (["neon", "dark"].includes(saved.theme)) merged.theme = "dark";
    if (saved.theme === "classic") merged.theme = "dark";
    if (saved.theme === "light") merged.theme = "light";
    if (["high", "balanced", "low"].includes(saved.graphicsQuality)) merged.graphicsQuality = saved.graphicsQuality;
    if (saved.language === "hi" || saved.language === "en") merged.language = saved.language;
    if (["casual", "smart"].includes(saved.aiDifficulty)) merged.aiDifficulty = saved.aiDifficulty;
    if (Number(saved.animationDelay) === 420) merged.animationSpeed = "slow";
    else if (Number(saved.animationDelay) === 200) merged.animationSpeed = "fast";
    else merged.animationSpeed = "normal";
    return merged;
  }

  state = mergeLegacy(safeRead());
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (error) { console.error("Could not persist settings:", error); }
  }
  function notify() {
    persist();
    apply();
    subscribers.forEach(fn => fn(get()));
  }
  function get(key) { return key ? state[key] : { ...state }; }
  function set(key, value) {
    state[key] = value;
    notify();
  }
  function subscribe(fn) { subscribers.add(fn); fn(get()); return () => subscribers.delete(fn); }

  function resolveTheme(theme) {
    if (theme === "auto") {
      return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
    return theme === "light" ? "light" : "dark";
  }
  function stepDelay() {
    return state.animationSpeed === "slow" ? 420 :
      state.animationSpeed === "fast" ? 200 : 320;
  }
  function apply() {
    const theme = resolveTheme(state.theme);
    document.body.dataset.theme = theme;
    document.body.dataset.graphics = state.graphicsQuality;
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.documentElement.lang = state.language;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content", theme === "light" ? "#f3f6ff" : "#070b19"
    );
    window.STEP_DELAY = stepDelay();
    if (sfxGain) sfxGain.gain.value = state.soundEnabled ? state.soundVolume / 100 : 0;
    if (musicGain) musicGain.gain.value = state.musicEnabled ? state.musicVolume / 100 : 0;
  }

  function initAudio(ctx) {
    if (!ctx) return;
    if (!masterGain) {
      masterGain = ctx.createGain();
      sfxGain = ctx.createGain();
      musicGain = ctx.createGain();
      masterGain.gain.value = state.soundEnabled ? 1 : 0;
      sfxGain.connect(masterGain);
      musicGain.connect(masterGain);
      masterGain.connect(ctx.destination);
    }
    sfxGain.gain.value = state.soundEnabled ? state.soundVolume / 100 : 0;
    musicGain.gain.value = state.musicEnabled ? state.musicVolume / 100 : 0;
  }

  function vibrate(pattern = 20) {
    if (!state.vibrationEnabled || !("vibrate" in navigator)) return false;
    navigator.vibrate(pattern);
    return true;
  }

  function reset() {
    try { localStorage.removeItem(KEY); localStorage.removeItem("ludoRoyaleProgress"); } catch (error) { console.error(error); }
    state = { ...defaults };
    persist();
    notify();
  }

  function checkSettings() {
    return {
      stepDelay: stepDelay(),
      graphics: document.body.dataset.graphics,
      theme: resolveTheme(state.theme),
      language: state.language,
      soundVolume: state.soundVolume,
      musicVolume: state.musicVolume,
      vibration: state.vibrationEnabled && ("vibrate" in navigator),
      persisted: safeRead()[ "animationSpeed"] !== undefined
    };
  }

  apply();
  if (window.matchMedia) {
    const media = window.matchMedia("(prefers-color-scheme: light)");
    media.addEventListener?.("change", () => { if (state.theme === "auto") apply(); });
  }

  return Object.freeze({
    get, set, subscribe, apply, initAudio, vibrate,
    getSfxGain: () => sfxGain,
    getMusicGain: () => musicGain,
    getMasterGain: () => masterGain,
    stepDelay, reset, checkSettings
  });
})();

if (typeof module !== "undefined" && module.exports) module.exports = Settings;
