import test from "node:test";
import assert from "node:assert/strict";
import "../public/tuner/pitch.js";

const { strings, frequency, reading, tracker } = globalThis.GuitarPitch;
function pluck(rate, hz) {
  return Float32Array.from({length: Math.floor(rate / 10)}, (_,i) => {
    const a = 2 * Math.PI * hz * i / rate;
    return (0.28*Math.sin(a) + 0.4*Math.sin(2*a) + 0.1*Math.sin(3*a)) * Math.exp(-i/rate*3) + 0.02;
  });
}
test("Tuner detects all six strings, including both E octaves, with overtones", () => {
  for (const rate of [8000, 16000, 44100, 48000, 96000]) {
    for (const [i, target] of strings.entries()) {
      for (const cents of [-37, 0, 29]) {
        const actual = reading(frequency(pluck(rate, target.hz * 2 ** (cents / 1200)), rate));
        assert.equal(actual?.index, i);
        assert.ok(Math.abs(actual.cents - cents) < 2, JSON.stringify(actual));
        assert.equal(actual.status, cents < 0 ? "flat" : cents > 0 ? "sharp" : "tuned");
      }
    }
  }
});
test("Tuner suppresses noise and large or unstable discrepancies", () => {
  for (const x of [new Float32Array(4800), new Float32Array(4800).fill(0.3),
    Float32Array.from({length:4800}, (_,i) => Math.sin(i*i*0.157617))]) {
    assert.equal(frequency(x, 48000), null);
  }
  assert.equal(reading(110, 5).status,"check");
  assert.equal(reading(60).status,"check");
  const next = tracker();
  assert.deepEqual([110,220,110,110,110,null,110].map(next),[null,null,null,null,110,null,null]);
});
