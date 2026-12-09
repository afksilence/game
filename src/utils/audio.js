import * as Tone from 'tone'

let sampler
let loading

const baseUrl = 'https://nbrosowsky.github.io/tonejs-instruments/samples/guitar-acoustic/'

export async function ensureAudio() {
  await Tone.start()
  if (sampler) return
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = new Tone.Sampler({
        urls: {
          A2: 'A2.mp3',
          A3: 'A3.mp3',
          A4: 'A4.mp3',
          C3: 'C3.mp3',
          C4: 'C4.mp3',
          C5: 'C5.mp3',
          'D#2': 'Ds2.mp3',
          'D#3': 'Ds3.mp3',
          'D#4': 'Ds4.mp3',
          'F#2': 'Fs2.mp3',
          'F#3': 'Fs3.mp3',
          'F#4': 'Fs4.mp3',
        },
        baseUrl,
        release: 1.6,
        onload: () => resolve(s),
        onerror: (err) => reject(err),
      }).toDestination()
      s.volume.value = -6
    }).then((s) => {
      sampler = s
      return s
    })
  }
  await loading
}

export async function playChord(notes, strumMs = 38) {
  await ensureAudio()
  const now = Tone.now()
  notes.forEach((note, i) => {
    sampler.triggerAttackRelease(note, 2.2, now + (i * strumMs) / 1000)
  })
}

export async function playNote(note, duration = 1.8) {
  await ensureAudio()
  sampler.triggerAttackRelease(note, duration, Tone.now())
}

export async function playSequence(chords, gapMs = 850) {
  await ensureAudio()
  let t = Tone.now() + 0.05
  chords.forEach((chord) => {
    chord.notes.forEach((note, i) => {
      sampler.triggerAttackRelease(note, 2.0, t + (i * 38) / 1000)
    })
    t += gapMs / 1000
  })
  return (t - Tone.now()) * 1000
}