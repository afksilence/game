export const CHORDS = [
  // Open / basic
  { id: 'C', name: 'C', notes: ['C3', 'E3', 'G3', 'C4', 'E4'], frets: ['x', 3, 2, 0, 1, 0], level: 'basic' },
  { id: 'G', name: 'G', notes: ['G2', 'B2', 'D3', 'G3', 'B3', 'G4'], frets: [3, 2, 0, 0, 0, 3], level: 'basic' },
  { id: 'D', name: 'D', notes: ['D3', 'A3', 'D4', 'F#4'], frets: ['x', 'x', 0, 2, 3, 2], level: 'basic' },
  { id: 'A', name: 'A', notes: ['A2', 'E3', 'A3', 'C#4', 'E4'], frets: ['x', 0, 2, 2, 2, 0], level: 'basic' },
  { id: 'E', name: 'E', notes: ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4'], frets: [0, 2, 2, 1, 0, 0], level: 'basic' },
  { id: 'Am', name: 'Am', notes: ['A2', 'E3', 'A3', 'C4', 'E4'], frets: ['x', 0, 2, 2, 1, 0], level: 'basic' },
  { id: 'Em', name: 'Em', notes: ['E2', 'B2', 'E3', 'G3', 'B3', 'E4'], frets: [0, 2, 2, 0, 0, 0], level: 'basic' },
  { id: 'Dm', name: 'Dm', notes: ['D3', 'A3', 'D4', 'F4'], frets: ['x', 'x', 0, 2, 3, 1], level: 'basic' },
  // Barre / color
  { id: 'F', name: 'F', notes: ['F2', 'C3', 'F3', 'A3', 'C4', 'F4'], frets: [1, 3, 3, 2, 1, 1], level: 'barre' },
  { id: 'Bm', name: 'Bm', notes: ['B2', 'F#3', 'B3', 'D4', 'F#4'], frets: ['x', 2, 4, 4, 3, 2], level: 'barre' },
  { id: 'Cm', name: 'Cm', notes: ['C3', 'G3', 'C4', 'Eb4', 'G4'], frets: ['x', 3, 5, 5, 4, 3], level: 'barre' },
  { id: 'F#m', name: 'F#m', notes: ['F#2', 'C#3', 'F#3', 'A3', 'C#4', 'F#4'], frets: [2, 4, 4, 2, 2, 2], level: 'barre' },
  // Sevenths
  { id: 'A7', name: 'A7', notes: ['A2', 'E3', 'G3', 'C#4', 'E4'], frets: ['x', 0, 2, 0, 2, 0], level: 'seven' },
  { id: 'E7', name: 'E7', notes: ['E2', 'B2', 'D3', 'G#3', 'B3', 'E4'], frets: [0, 2, 0, 1, 0, 0], level: 'seven' },
  { id: 'D7', name: 'D7', notes: ['D3', 'A3', 'C4', 'F#4'], frets: ['x', 'x', 0, 2, 1, 2], level: 'seven' },
  { id: 'G7', name: 'G7', notes: ['G2', 'B2', 'D3', 'F3', 'B3', 'G4'], frets: [3, 2, 0, 0, 0, 1], level: 'seven' },
  { id: 'B7', name: 'B7', notes: ['B2', 'D#3', 'A3', 'B3', 'F#4'], frets: ['x', 2, 1, 2, 0, 2], level: 'seven' },
]

export const MODES = [
  { id: 'basic', label: 'Базовые', desc: 'Открытые аккорды: C G D A E Am Em Dm' },
  { id: 'barre', label: 'Баррэ', desc: 'F, Bm, Cm, F#m — посложнее' },
  { id: 'seven', label: 'Септаккорды', desc: 'A7, E7, D7, G7 — цвет и блюз' },
  { id: 'all', label: 'Все подряд', desc: 'Микс всех аккордов' },
]

export function chordsForMode(mode) {
  if (mode === 'all') return CHORDS
  return CHORDS.filter(c => c.level === mode)
}