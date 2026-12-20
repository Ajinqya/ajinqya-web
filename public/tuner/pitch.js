// Same source in the phone browser and the Mac's local tuner window.
(function () {
  const strings = [40, 45, 50, 55, 59, 64].map((midi, i) => ({
    label: ["E", "A", "D", "G", "B", "E"][i],
    octave: Math.floor(midi / 12) - 1,
    hz: 440 * 2 ** ((midi - 69) / 12),
  }));

  // Normalised square difference. Use the first strong periodic peak and
  // interpolate between samples. Reject noise, DC and incomplete windows.
  function frequency(input, rate) {
    if (!Number.isFinite(rate) || rate < 4000 || input.length < rate * 0.06) return null;
    const stride = Math.max(1, Math.floor(rate / 8000));
    const sampleRate = rate / stride;
    const n = Math.floor(Math.min(input.length, rate * 0.1) / stride);
    const offset = input.length - n * stride;
    const x = new Float32Array(n);
    let mean = 0;
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let k = 0; k < stride; k++) sum += input[offset + i * stride + k];
      mean += x[i] = sum / stride;
    }
    mean /= n;
    let energy = 0;
    for (let i = 0; i < n; i++) {
      x[i] -= mean;
      energy += x[i] ** 2;
    }
    if (!(energy / n > 0.000002)) return null;
    const min = Math.floor(sampleRate / 520);
    const max = Math.ceil(sampleRate / 55);
    const scores = new Float32Array(max + 2);
    let best = 0;
    for (let lag = min - 1; lag <= max + 1; lag++) {
      let dot = 0, power = 0;
      for (let i = lag; i < n; i++) {
        const a = x[i], b = x[i - lag];
        dot += a * b;
        power += a * a + b * b;
      }
      scores[lag] = power ? 2 * dot / power : 0;
      best = Math.max(best, scores[lag]);
    }
    const threshold = Math.max(0.8, best * 0.94);
    for (let i = min; i <= max; i++) {
      const l = scores[i - 1], m = scores[i], r = scores[i + 1];
      if (m < threshold || m <= l || m < r) continue;
      const hz = sampleRate / (i + 0.5 * (l - r) / (l - 2 * m + r));
      return hz >= 55 && hz <= 520 ? hz : null;
    }
    return null;
  }

  function reading(hz, selected) {
    if (!Number.isFinite(hz) || hz <= 0) return null;
    const offsets = strings.map(s => 1200 * Math.log2(hz / s.hz));
    const index = selected ?? offsets.reduce((a, v, i) => Math.abs(v) < Math.abs(offsets[a]) ? i : a, 0);
    const cents = offsets[index];
    // Do not recommend adding tension when the target could be wrong.
    const status = Math.abs(cents) > 100 ? "check" :
      Math.abs(cents) <= 3 ? "tuned" : cents < 0 ? "flat" : "sharp";
    return { index, hz, cents, status };
  }

  function tracker() {
    let recent = [];
    return function (hz) {
      if (!hz || Math.abs(1200 * Math.log2(hz / recent.at(-1))) > 30) recent = [];
      if (!hz) return null;
      recent.push(hz);
      if (recent.length > 5) recent.shift();
      if (recent.length < 3) return null;
      return recent.slice().sort((a, b) => a - b)[Math.floor(recent.length / 2)];
    };
  }

  globalThis.GuitarPitch = { strings, frequency, reading, tracker };
})();
