import { Note } from 'tonal'

export function autoCorrelate(buf, sampleRate) {
  // Simple ACF pitch detection; returns frequency in Hz or -1
  const SIZE = buf.length
  let rms = 0
  for (let i = 0; i < SIZE; i++) rms += buf[i] * buf[i]
  rms = Math.sqrt(rms / SIZE)
  if (rms < 0.01) return -1

  let r1 = 0, r2 = SIZE - 1, thres = 0.2
  for (let i = 0; i < SIZE / 2; i++) { if (Math.abs(buf[i]) < thres) { r1 = i; break } }
  for (let i = 1; i < SIZE / 2; i++) { if (Math.abs(buf[SIZE - i]) < thres) { r2 = SIZE - i; break } }
  const trimmed = buf.slice(r1, r2)
  const n = trimmed.length
  if (n < 2) return -1

  const c = new Array(n).fill(0)
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n - i; j++) c[i] += trimmed[j] * trimmed[j + i]
  }
  let d = 0; while (d < c.length - 1 && c[d] > c[d + 1]) d++
  let maxval = -1, maxpos = -1
  for (let i = d; i < n; i++) { if (c[i] > maxval) { maxval = c[i]; maxpos = i } }
  if (maxpos < 1) return -1
  return sampleRate / maxpos
}

export function freqToPc(freq) {
  if (freq <= 0) return null
  const note = Note.fromFreq(freq)
  if (!note) return null
  const pc = Note.pitchClass(note)
  return pc || null
}

export function normalizePc(pc) {
  // Tonal may return Db, Eb etc; normalize to sharps for comparison
  const map = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' }
  return map[pc] || pc
}

export function notePc(noteName) {
  // noteName like 'C3', 'F#4', 'Eb4'
  const pc = Note.pitchClass(noteName)
  return normalizePc(pc)
}

export function chordMatch(detectedPcs, targetNotes) {
  const target = [...new Set(targetNotes.map(notePc))]
  const det = new Set([...detectedPcs].map(normalizePc))
  const hit = target.filter(pc => det.has(pc))
  return { hit, target, ratio: target.length ? hit.length / target.length : 0 }
}