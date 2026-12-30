const Splash = (() => {
  const splash = document.getElementById("splashScreen");
  const bar = document.getElementById("splashLoadingBar");
  let startedAt = performance.now();
  let finished = false;
  let tapLocked = false;

  function enterHome() {
    if (finished) return;
    finished = true;
    splash.classList.add("splash-leaving");
    setTimeout(() => {
      splash.hidden = true;
      if (typeof showScreen === "function") showScreen("startScreen");
      if (typeof syncResumeButton === "function") syncResumeButton();
      if (Progress.dailyStatus().available) {
        setTimeout(() => UiKit.confirmDialog(
          "Daily reward",
          `Your ${Progress.dailyStatus().streak}-day reward is ready.`,
          "Claim"
        ).then(claimed => {
          if (claimed) {
            const result = Progress.claimDaily();
            if (result.claimed) Effects.confettiBurst(30);
          }
        }), 350);
      }
    }, 400);
  }

  function skipEligible() {
    if (performance.now() - startedAt >= 800) enterHome();
  }

  splash.addEventListener("pointerdown", () => {
    if (!tapLocked) tapLocked = true;
    skipEligible();
  });
  document.addEventListener("keydown", skipEligible);

  Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise(resolve => setTimeout(resolve, 2600))
  ]).finally(() => {
    if (bar) bar.style.width = "100%";
    const elapsed = performance.now() - startedAt;
    setTimeout(() => {
      if (elapsed >= 1600) enterHome();
      else setTimeout(enterHome, 1600 - elapsed);
    }, Math.max(0, 1600 - elapsed));
  });

  return Object.freeze({ enterHome });
})();
