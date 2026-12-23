(() => {
  const $ = id => document.getElementById(id);
  const { strings, frequency, reading, tracker } = globalThis.GuitarPitch;
  const stable = tracker();
  const bridge = window.webkit?.messageHandlers?.tuner;
  const directions = { flat: "Tighten slightly", sharp: "Loosen slightly", tuned: "In tune", check: "Check the string" };
  let selected = null, active = false, generation = 0, stream, context, frame, lastSignal = 0;
  const buttons = [];

  // The standalone tuner runs outside the web app's focus handler.
  document.addEventListener("pointerdown", () => document.body.setAttribute("data-pointer-focus", ""));
  document.addEventListener("keydown", () => document.body.removeAttribute("data-pointer-focus"));
  function draw(type, attributes, text = "") {
    const item = document.createElementNS("http://www.w3.org/2000/svg", type);
    for (const [key, value] of Object.entries(attributes)) item.setAttribute(key, value);
    item.textContent = text;
    $("scale").appendChild(item);
  }
  for (let i = -50; i <= 50; i += 2) {
    draw("line", { x1: 180, x2: 180, y1: 44, y2: i % 10 === 0 ? 64 : 53,
      transform: "rotate(" + i * 1.12 + " 180 222)", "stroke-width": i === 0 ? 2 : 1 });
  }
  for (const i of [-50, -25, 0, 25, 50]) {
    const a = i * 1.12 * Math.PI / 180;
    draw("text", { x: 180 + 147 * Math.sin(a), y: 226 - 147 * Math.cos(a) }, (i > 0 ? "+" : "") + i);
  }

  function render(value, error = "") {
    const target = value?.index ?? selected;
    const string = strings[target];
    const state = value?.status ?? "idle";
    document.body.dataset.status = state;
    $("note").textContent = string?.label ?? "–";
    if (string) {
      const sub = document.createElement("sub");
      sub.textContent = string.octave;
      $("note").appendChild(sub);
    }
    $("frequency").textContent = value ? value.hz.toFixed(2) + " Hz"
      : string ? string.hz.toFixed(2) + " Hz target" : "Auto detect";
    const direction = error ? "Mic unavailable" : directions[state] ?? (active ? "Listening…" : "Tune your guitar");
    if ($("direction").textContent !== direction) $("direction").textContent = direction;
    const cents = value ? Math.round(value.cents) : 0;
    $("needle").style.transform = "rotate(" + Math.min(50, Math.max(-50, value?.cents ?? 0)) * 1.12 + "deg)";
    $("needle").style.visibility = value && state !== "check" ? "visible" : "hidden";
    $("hint").textContent = error || (!value ? (string ? "Play string " + (6 - target) : "Play one open string at a time")
      : state === "check" ? "Check the selected string and pluck again"
      : (cents > 0 ? "+" : "") + cents + " cents · String " + (6 - target) + " · " + string.hz.toFixed(2) + " Hz target");
    $("listen").textContent = active ? "Stop tuning" : "Start tuning";
    $("auto").setAttribute("aria-pressed", String(selected === null));
    buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(selected === i));
      button.classList.toggle("detected", selected === null && i === target);
    });
  }

  function select(index) {
    stable(null);
    selected = index;
    lastSignal = 0;
    render(null);
  }
  strings.forEach((s, i) => {
    const button = document.createElement("button");
    button.setAttribute("aria-label", "String " + (6 - i) + ", " + s.label + s.octave);
    const number = document.createElement("small");
    number.textContent = 6 - i;
    button.append(number, s.label);
    button.onclick = () => select(i);
    buttons.push(button);
    $("strings").appendChild(button);
  });
  $("auto").onclick = () => select(null);

  function analyse(pcm, rate) {
    if (!active) return;
    const hz = stable(frequency(pcm, rate));
    if (hz) {
      lastSignal = performance.now();
      render(reading(hz, selected));
    }
  }
  setInterval(() => {
    if (active && lastSignal && performance.now() - lastSignal > 400) {
      lastSignal = 0;
      render(null);
    }
  }, 100);

  function stop(reason = "") {
    generation++;
    active = false;
    stable(null);
    lastSignal = 0;
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach(t => t.stop());
    stream = undefined;
    context?.close().catch(() => {});
    context = undefined;
    bridge?.postMessage("stop");
    render(null, reason);
  }

  async function start() {
    const attempt = ++generation;
    active = true;
    render(null);
    if (bridge) { bridge.postMessage("start"); return; }
    if (!navigator.mediaDevices?.getUserMedia) { stop("Open the tuner over HTTPS to use the microphone"); return; }
    try {
      const audio = new AudioContext();
      context = audio;
      await audio.resume();
      if (attempt !== generation) return;
      const source = await navigator.mediaDevices.getUserMedia({audio: {
        echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1
      }});
      if (attempt !== generation) { source.getTracks().forEach(t => t.stop()); return; }
      stream = source;
      stream.getAudioTracks()[0].onended = () => {
        if (attempt === generation) stop("Microphone disconnected. Try again");
      };
      const meter = audio.createAnalyser();
      meter.fftSize = Math.min(32768, 2 ** Math.ceil(Math.log2(audio.sampleRate * 0.1)));
      audio.createMediaStreamSource(stream).connect(meter);
      const buffer = new Float32Array(meter.fftSize);
      let last = 0;
      function update(time) {
        if (!active || generation !== attempt) return;
        if (time - last >= 50) {
          meter.getFloatTimeDomainData(buffer);
          analyse(buffer, audio.sampleRate);
          last = time;
        }
        frame = requestAnimationFrame(update);
      }
      frame = requestAnimationFrame(update);
    } catch (error) {
      if (attempt === generation) stop(error.name === "NotAllowedError"
        ? "Allow microphone access, then try again" : "Check your microphone and try again");
    }
  }

  if (bridge) {
    window.tunerInput = analyse;
    window.tunerStop = reason => stop(reason);
  } else if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  $("listen").onclick = () => active ? stop() : start();
  document.addEventListener("visibilitychange", () => { if (document.hidden && active) stop(); });
  window.addEventListener("pagehide", () => { if (active) stop(); });
  render(null);
})();
