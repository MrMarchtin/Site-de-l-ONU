// Particules violettes flottantes en arrière-plan (carrés façon Minecraft)
export function initParticles() {
  if (document.getElementById("bg-particles")) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  canvas.id = "bg-particles";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  const COLORS = ["#a855f7", "#c084fc", "#7c3aed", "#d8b4fe", "#8b5cf6"];
  let w = 0, h = 0, raf = 0;
  const parts = [];

  function spawn(anywhere) {
    const s = [2, 3, 3, 4, 5][Math.floor(Math.random() * 5)];
    return {
      x: Math.random() * w, y: anywhere ? Math.random() * h : h + 10, s,
      vy: -(0.12 + Math.random() * 0.45) * (s / 3 + 0.4),
      vx: (Math.random() - 0.5) * 0.2,
      a: Math.random() * Math.PI * 2, tw: 0.008 + Math.random() * 0.02,
      col: COLORS[Math.floor(Math.random() * COLORS.length)],
      base: 0.25 + Math.random() * 0.55
    };
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, Math.max(30, (w * h) / 22000)));
    while (parts.length < n) parts.push(spawn(true));
    parts.length = n;
    if (reduce) draw();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (const p of parts) {
      const alpha = p.base * (0.55 + 0.45 * Math.sin(p.a * 3));
      ctx.fillStyle = p.col;
      ctx.globalAlpha = alpha * 0.14;
      ctx.fillRect(Math.round(p.x) - p.s, Math.round(p.y) - p.s, p.s * 3, p.s * 3);
      ctx.globalAlpha = alpha;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
    }
    ctx.globalAlpha = 1;
  }

  function step() {
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      p.x += p.vx + Math.sin(p.a) * 0.12;
      p.y += p.vy;
      p.a += p.tw;
      if (p.y < -10 || p.x < -10 || p.x > w + 10) parts[i] = spawn(false);
    }
    draw();
    raf = requestAnimationFrame(step);
  }

  window.addEventListener("resize", resize);
  resize();
  if (reduce) return;
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(step);
  });
  raf = requestAnimationFrame(step);
}
