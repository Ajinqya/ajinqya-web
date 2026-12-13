export function drawSignal(ctx: CanvasRenderingContext2D, settings: {
  Amplitude: number; Frequency: number; Density: number;
}, brand: string, phase: number) {
  const { width: w, height: h } = ctx.canvas;
  // Project rows of dots through a sine field. Larger dots face the viewer.
  const step = w / (settings.Density * 1.6);
  ctx.fillStyle = brand;
  for (let j = 0; j <= 32; j++) {
    const z = j / 32;
    ctx.globalAlpha = 0.24 + z * 0.76;
    ctx.beginPath();
    for (let i = 0; i * step <= w; i++) {
      const x = i * step;
      const u = x / w;
      const t = u * settings.Frequency * Math.PI * 2 + phase;
      const wave = Math.sin(t + z * 2.8) * (0.65 + 0.35 * Math.cos(u * 9 + z * 4));
      const y = h * (0.32 + z * 0.36 + wave * settings.Amplitude * 0.0027);
      const r = Math.min(step * 0.44, h / 60) * (0.32 + 0.68 * z);
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, 2 * Math.PI);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
