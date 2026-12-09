export const SONGS = [
  {
    id: 'campfire',
    name: 'Костревая классика',
    desc: 'Простая прогрессия: Am → F → C → G',
    bpm: 72,
    beatsPerChord: 4,
    chords: ['Am', 'F', 'C', 'G'],
  },
  {
    id: 'four-chord-pop',
    name: 'Поп-хит',
    desc: 'Знаменитая последовательность C → G → Am → F',
    bpm: 84,
    beatsPerChord: 4,
    chords: ['C', 'G', 'Am', 'F'],
  },
  {
    id: 'blues-e',
    name: 'Блюз в E',
    desc: '12-тактный блюз (упрощённо)',
    bpm: 76,
    beatsPerChord: 4,
    chords: ['E', 'E', 'A', 'A', 'E', 'E', 'B7', 'A', 'E', 'E', 'B7', 'A'],
  },
]

export function songDuration(song) {
  return Math.round((song.chords.length * song.beatsPerChord * 60) / song.bpm)
}
