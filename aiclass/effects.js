const Effects = (() => {
  function confettiBurst(count = 60) {
    if (Settings.get("graphicsQuality") === "low") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.createElement("canvas");
    canvas.className = "fx-confetti";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    canvas.style.width = `${innerWidth}px`;
    canvas.style.height = `${innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ["#00e5ff", "#ff2bd6", "#a3e635", "#ffc233", "#7c3aed"];
    const pieces = Array.from({ length: count }, () => ({
      x: innerWidth / 2,
      y: innerHeight * 0.35,
      vx: (Math.random() - 0.5) * 11,
      vy: -4 - Math.random() * 8,
      size: 4 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 80 + Math.random() * 30
    }));
    let running = true;
    const start = performance.now();
    function frame(now) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      pieces.forEach(piece => {
        piece.x += piece.vx;
        piece.y += piece.vy;
        piece.vy += 0.18;
        piece.life--;
        ctx.fillStyle = piece.color;
        ctx.fillRect(piece.x, piece.y, piece.size, piece.size);
      });
      if (now - start < 1500 && pieces.some(piece => piece.life > 0)) {
        requestAnimationFrame(frame);
      } else {
        running = false;
        canvas.remove();
      }
    }
    if (running) requestAnimationFrame(frame);
  }
  return Object.freeze({ confettiBurst });
})();

if (typeof module !== "undefined" && module.exports) module.exports = Effects;
