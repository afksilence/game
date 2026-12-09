import React from 'react'

const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e']

export default function Fretboard({ frets }) {
  // frets: [low E, A, D, G, B, high e], value 0-5 or 'x'
  const rows = [...STRING_NAMES].map((name, i) => ({ name, fret: frets[i] })).reverse()

  return (
    <div className="fretboard">
      <div className="strings">
        {rows.map((row, idx) => (
          <div className="string" key={idx}>
            <div className="muted" style={{ fontSize: 12, textAlign: 'center' }}>{row.name}</div>
            {[0, 1, 2, 3, 4, 5].map(f => {
              const isMuted = row.fret === 'x' && f === 0
              const isDot = row.fret === f && f !== 0
              const label = isMuted ? 'x' : isDot ? '●' : ''
              return (
                <div
                  key={f}
                  className={`fret ${isDot ? 'dot' : ''} ${isMuted ? 'muted' : ''}`}
                >
                  {label}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <div className="legend">Лады 0–5 · ● — зажать, x — не играть, пусто — открытая струна</div>
    </div>
  )
}