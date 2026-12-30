const UiKit = (() => {
  let confirmResolve = null;
  function confirmDialog(title, text, confirmLabel = "Confirm") {
    const dialog = document.getElementById("confirmDialog");
    if (!dialog) return Promise.resolve(false);
    document.getElementById("confirmTitle").textContent = title;
    document.getElementById("confirmText").textContent = text;
    document.getElementById("confirmOk").textContent = confirmLabel;
    dialog.hidden = false;
    return new Promise(resolve => { confirmResolve = resolve; });
  }
  function closeConfirm(value) {
    const dialog = document.getElementById("confirmDialog");
    if (dialog) dialog.hidden = true;
    if (confirmResolve) { const resolve = confirmResolve; confirmResolve = null; resolve(value); }
  }
  function countUp(element, from, to, duration = 600) {
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.textContent = Number(to).toLocaleString();
      return;
    }
    const start = performance.now();
    const delta = to - from;
    function frame(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = Math.round(from + delta * eased).toLocaleString();
      if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function clickFeedback() {
    if (typeof beep === "function" && typeof soundEnabled !== "undefined" && soundEnabled) {
      beep(380, 0.025, "sine", 0.025);
    }
  }
  document.addEventListener("click", event => {
    if (event.target.closest("button, [role='button']")) clickFeedback();
  });
  document.getElementById("confirmCancel")?.addEventListener("click", () => closeConfirm(false));
  document.getElementById("confirmOk")?.addEventListener("click", () => closeConfirm(true));
  return Object.freeze({ confirmDialog, closeConfirm, countUp, clickFeedback });
})();

if (typeof module !== "undefined" && module.exports) module.exports = UiKit;
