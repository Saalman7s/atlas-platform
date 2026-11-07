// lib/voice/sniff.ts — card ۱۹'s own magic-byte check: "before any storage
// or service call" the uploaded bytes must look like one of the audio
// containers a browser mic recorder or a voice-message export actually
// produces. A file EXTENSION is never trusted (trivially spoofable); only
// the first bytes are. Deliberately a small, named allow-list (card's own
// list), not a generic "is this audio" heuristic — anything not on the
// list is `415 not_audio`, including a real but unlisted container.

export interface SniffedAudio {
  ext: string
  mime: string
}

function bytesEqual(buf: Buffer, offset: number, expected: number[]): boolean {
  if (buf.length < offset + expected.length) return false
  for (let i = 0; i < expected.length; i++) {
    if (buf[offset + i] !== expected[i]) return false
  }
  return true
}

function asciiAt(buf: Buffer, offset: number, text: string): boolean {
  if (buf.length < offset + text.length) return false
  return buf.toString('ascii', offset, offset + text.length) === text
}

/** Returns the matched container's extension/mime, or `null` if the first
 * bytes match none of card ۱۹'s allow-list. Only reads the head of the
 * buffer — callers never need to hand this more than ~16 bytes, though
 * passing the whole buffer is harmless. */
export function sniffAudio(buf: Buffer): SniffedAudio | null {
  // EBML (Matroska/WebM — what every browser MediaRecorder produces today).
  if (bytesEqual(buf, 0, [0x1a, 0x45, 0xdf, 0xa3])) {
    return { ext: 'webm', mime: 'audio/webm' }
  }
  // Ogg (Opus/Vorbis voice messages — Eitaa/Rubika/Telegram .ogg/.oga).
  if (asciiAt(buf, 0, 'OggS')) {
    return { ext: 'ogg', mime: 'audio/ogg' }
  }
  // RIFF....WAVE
  if (asciiAt(buf, 0, 'RIFF') && asciiAt(buf, 8, 'WAVE')) {
    return { ext: 'wav', mime: 'audio/wav' }
  }
  // MP4/M4A family: ftyp box at offset 4.
  if (asciiAt(buf, 4, 'ftyp')) {
    return { ext: 'm4a', mime: 'audio/mp4' }
  }
  // FLAC
  if (asciiAt(buf, 0, 'fLaC')) {
    return { ext: 'flac', mime: 'audio/flac' }
  }
  // MP3: an ID3 tag, or a bare MPEG frame sync (0xFFE_ — 11 sync bits).
  if (asciiAt(buf, 0, 'ID3')) {
    return { ext: 'mp3', mime: 'audio/mpeg' }
  }
  if (buf.length >= 2 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) {
    return { ext: 'mp3', mime: 'audio/mpeg' }
  }
  return null
}
