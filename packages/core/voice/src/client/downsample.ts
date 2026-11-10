// src/client/downsample.ts — pure PCM helpers for streaming-mode dictation.
// No DOM/React dependency, no side effects: this is what the AudioWorklet
// bridge in use-mic-recorder.ts calls, and what the package's own node
// check (src/__checks__/downsample.check.ts) proves directly.

/** Resamples `input` (mono Float32, each sample in [-1, 1]) from
 * `inputSampleRate` down to a fixed 16 kHz target using block averaging —
 * cheap enough to run per audio-worklet frame and accurate enough for
 * speech transcription (this is not a general-purpose resampler: it only
 * ever downsamples, never up).
 *
 * Returns a NEW Float32Array; `input` is never mutated. Throws if asked to
 * upsample (`inputSampleRate < 16000`) — every real microphone this app
 * will see runs at 16 kHz or above (44.1k/48k), so an upsample request
 * means the caller passed the wrong rate, not a case worth silently
 * "handling". */
export const VOICE_TARGET_SAMPLE_RATE = 16000

export function downsampleTo16k(input: Float32Array, inputSampleRate: number): Float32Array {
  const targetRate = VOICE_TARGET_SAMPLE_RATE
  if (!Number.isFinite(inputSampleRate) || inputSampleRate <= 0) {
    throw new Error(`downsampleTo16k: invalid input sample rate ${inputSampleRate}`)
  }
  if (inputSampleRate === targetRate) {
    return input.slice()
  }
  if (inputSampleRate < targetRate) {
    throw new Error(`downsampleTo16k: input rate ${inputSampleRate} is below the ${targetRate} Hz target`)
  }

  const ratio = inputSampleRate / targetRate
  const newLength = Math.round(input.length / ratio)
  const result = new Float32Array(newLength)
  let offsetResult = 0
  let offsetInput = 0
  while (offsetResult < newLength) {
    const nextOffsetInput = Math.round((offsetResult + 1) * ratio)
    let accum = 0
    let count = 0
    for (let i = offsetInput; i < nextOffsetInput && i < input.length; i++) {
      accum += input[i]
      count++
    }
    result[offsetResult] = count > 0 ? accum / count : 0
    offsetResult++
    offsetInput = nextOffsetInput
  }
  return result
}

/** Float32 [-1, 1] → Int16 PCM samples, clamped (not wrapped) on overflow. */
export function floatTo16BitPCM(input: Float32Array): Int16Array {
  const output = new Int16Array(input.length)
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]))
    output[i] = s < 0 ? s * 0x8000 : s * 0x7fff
  }
  return output
}

/** Int16 PCM samples → little-endian bytes (s16le) — explicit byte-order
 * serialization via `DataView`, not a raw `Int16Array` view, so the output
 * is s16le on every platform regardless of host endianness. */
export function pcmToLittleEndianBytes(samples: Int16Array): Uint8Array {
  const bytes = new Uint8Array(samples.length * 2)
  const view = new DataView(bytes.buffer)
  for (let i = 0; i < samples.length; i++) {
    view.setInt16(i * 2, samples[i], true)
  }
  return bytes
}

/** The full chain a streaming-mode chunk goes through: resample to 16 kHz,
 * encode as s16le. What `useMicRecorder`'s streaming mode calls per chunk. */
export function floatToS16lePcm16k(input: Float32Array, inputSampleRate: number): Uint8Array {
  const resampled = downsampleTo16k(input, inputSampleRate)
  return pcmToLittleEndianBytes(floatTo16BitPCM(resampled))
}
