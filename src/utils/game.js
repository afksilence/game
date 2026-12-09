import { CHORDS, chordsForMode } from '../data/chords'
import { NOTES, NOTE_NAMES } from '../data/notes'

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function pickChordQuestion(mode, type = 'chord') {
  const pool = chordsForMode(mode)
  const correct = pool[Math.floor(Math.random() * pool.length)]
  const others = shuffle(CHORDS.filter(c => c.id !== correct.id)).slice(0, 3)
  return { type, correct, options: shuffle([correct, ...others]) }
}

function pickNoteQuestion() {
  const correct = NOTES[Math.floor(Math.random() * NOTES.length)]
  const otherNames = shuffle(NOTE_NAMES.filter(n => n !== correct.name)).slice(0, 3)
  const options = shuffle([correct, ...otherNames.map(n => ({ id: n, name: n, note: n + '3' }))])
  return { type: 'note', correct, options }
}

function pickSequenceQuestion(mode) {
  const pool = chordsForMode(mode)
  const length = 3
  const sequence = Array.from({ length }, () => pool[Math.floor(Math.random() * pool.length)])
  // options include all chords in sequence plus some distractors, unique by id
  const ids = new Set(sequence.map(c => c.id))
  const distractors = shuffle(pool.filter(c => !ids.has(c.id))).slice(0, Math.max(0, 6 - ids.size))
  const optionIds = new Set([...sequence.map(c => c.id), ...distractors.map(c => c.id)])
  const options = shuffle(CHORDS.filter(c => optionIds.has(c.id)))
  return { type: 'sequence', sequence, options }
}

export function pickQuestion(gameMode, chordMode) {
  if (gameMode === 'guess-note') return pickNoteQuestion()
  if (gameMode === 'repeat-sequence') return pickSequenceQuestion(chordMode)
  if (gameMode === 'play-chord') return pickChordQuestion(chordMode, 'play-chord')
  return pickChordQuestion(chordMode)
}