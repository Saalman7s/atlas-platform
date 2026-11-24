// scripts/erpnext/lab-seed/rng.mjs
//
// Deterministic PRNG (mulberry32) and small helpers built on it. Every
// section's build() must only use randomness through an `rng` created here —
// never Math.random/Date.now — so the whole plan is a pure function of
// --seed and is byte-identical across runs (SMO-M68 selftest check (a)).

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Integer in [min, max] inclusive.
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick(rng, arr) {
  return arr[randInt(rng, 0, arr.length - 1)];
}

// Deterministic Fisher-Yates shuffle — does not mutate the input.
export function shuffle(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randInt(rng, 0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Round an amount to the nearest `step` rial so every generated line amount
// is an exact integer and sums stay exact (no float drift to mask with
// epsilon comparisons in the balance selftest).
export function roundRial(amount, step = 1000) {
  return Math.round(amount / step) * step;
}
