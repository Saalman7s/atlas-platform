// src/__checks__/downsample.check.ts — run with `tsx` (repo convention,
// e.g. packages/core/workspace's own `check` script), proves the actual
// `downsampleTo16k` implementation, not a re-typed copy of its math.
//
// Card SMO-M49 card 3's acceptance number: 48 kHz sine, 1 second ⇒ exactly
// 16000 samples; 44.1 kHz sine, 1 second ⇒ 16000 samples ± 1.
import { downsampleTo16k } from '../client/downsample'

function sine(durationSeconds: number, sampleRate: number, freqHz = 440): Float32Array {
  const length = Math.round(durationSeconds * sampleRate)
  const out = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    out[i] = Math.sin((2 * Math.PI * freqHz * i) / sampleRate)
  }
  return out
}

function assert(condition: boolean, message: string): void {
  if (!condition) {
    console.error(`FAIL: ${message}`)
    process.exitCode = 1
  } else {
    console.log(`ok: ${message}`)
  }
}

const at48k = downsampleTo16k(sine(1, 48000), 48000)
assert(at48k.length === 16000, `48kHz 1s -> 16000 samples (got ${at48k.length})`)

const at44k = downsampleTo16k(sine(1, 44100), 44100)
assert(Math.abs(at44k.length - 16000) <= 1, `44.1kHz 1s -> 16000±1 samples (got ${at44k.length})`)

const at16k = downsampleTo16k(sine(1, 16000), 16000)
assert(at16k.length === 16000, `16kHz passthrough -> 16000 samples (got ${at16k.length})`)

let threw = false
try {
  downsampleTo16k(sine(0.1, 8000), 8000)
} catch {
  threw = true
}
assert(threw, '8kHz (below target) throws instead of silently upsampling')

if (process.exitCode) {
  console.error('downsample.check.ts: FAILED')
} else {
  console.log('downsample.check.ts: all checks passed')
}
