import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CHORDS, MODES } from './data/chords'
import { SONGS, songDuration } from './data/songs'
import { ensureAudio, playChord, playNote, playSequence } from './utils/audio'
import Fretboard from './components/Fretboard'
import { pickQuestion } from './utils/game'
import { autoCorrelate, chordMatch, freqToPc, normalizePc } from './utils/pitch'

const GAME_MODES = [
  { id: 'guess-chord', label: 'Угадай аккорд', desc: 'Слушай аккорд и выбери название' },
  { id: 'guess-note', label: 'Угадай ноту', desc: 'Слушай одну ноту и определи её' },
  { id: 'repeat-sequence', label: 'Повтори последовательность', desc: 'Запомни 3 аккорда и повтори порядок' },
  { id: 'play-chord', label: 'Сыграй аккорд', desc: 'Поиграй аккорд на гитаре — мы проверим по микрофону' },
  { id: 'play-song', label: 'Сыграй песню', desc: 'Играешь последовательность аккордов под тайминг' },
]

export default function App() {
  const [gameMode, setGameMode] = useState('guess-chord')
  const [chordMode, setChordMode] = useState('basic')
  const [q, setQ] = useState(() => pickQuestion('guess-chord', 'basic'))
  const [selected, setSelected] = useState(null)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(0)
  const [total, setTotal] = useState(0)
  const [hits, setHits] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [audioReady, setAudioReady] = useState(false)
  const [seqInput, setSeqInput] = useState([])
  const [playing, setPlaying] = useState(false)
  const [listening, setListening] = useState(false)
  const [listenMsg, setListenMsg] = useState('')
  const [songId, setSongId] = useState(SONGS[0].id)
  const [songStep, setSongStep] = useState(-1)
  const [songRunning, setSongRunning] = useState(false)
  const [songResult, setSongResult] = useState(null)
  const songStopRef = useRef(false)

  const accuracy = total ? Math.round((hits / total) * 100) : 0
  const chordModeLabel = useMemo(() => MODES.find(m => m.id === chordMode)?.label ?? chordMode, [chordMode])
  const song = useMemo(() => SONGS.find(s => s.id === songId) || SONGS[0], [songId])
  const songChordObjs = useMemo(() => song.chords.map(id => CHORDS.find(c => c.id === id)).filter(Boolean), [song])
  const songCurrent = songStep >= 0 ? songChordObjs[songStep] : null

  useEffect(() => {
    songStopRef.current = true
    setSongRunning(false)
    setSongStep(-1)
    setSongResult(null)
  }, [songId, gameMode])

  function resetQuestion(nextGame = gameMode, nextChord = chordMode) {
    setQ(pickQuestion(nextGame, nextChord))
    setSelected(null)
    setRevealed(false)
    setSeqInput([])
    setListenMsg('')
    setSongStep(-1)
    setSongRunning(false)
    setSongResult(null)
  }

  function onGameMode(next) {
    songStopRef.current = true
    setGameMode(next)
    resetQuestion(next, chordMode)
  }

  function onChordMode(next) {
    setChordMode(next)
    if (gameMode !== 'guess-note') resetQuestion(gameMode, next)
  }

  async function onPlay() {
    if (playing) return
    try {
      setPlaying(true)
      await ensureAudio()
      setAudioReady(true)
      if (q.type === 'chord' || q.type === 'play-chord') await playChord(q.correct.notes)
      else if (q.type === 'note') await playNote(q.correct.note)
      else {
        const ms = await playSequence(q.sequence)
        await new Promise(r => setTimeout(r, ms + 80))
      }
    } catch (e) { console.error(e) }
    finally { setPlaying(false) }
  }

  async function onAnswer(option) {
    if (selected) return
    setSelected(option.id)
    setRevealed(true)
    setTotal(t => t + 1)
    const ok = option.id === q.correct.id
    if (ok) {
      setHits(h => h + 1)
      setScore(s => s + 10 + Math.min(streak, 5) * 2)
      setStreak(s => { const n = s + 1; setBest(b => Math.max(b, n)); return n })
    } else {
      setStreak(0)
    }
  }

  async function onSeqPick(option) {
    if (revealed || playing) return
    if (seqInput.length >= q.sequence.length) return
    try { await ensureAudio(); setAudioReady(true); await playChord(option.notes, 28) } catch {}
    setSeqInput(s => [...s, option])
  }

  function undoSeq() {
    if (revealed) return
    setSeqInput(s => s.slice(0, -1))
  }

  function submitSeq() {
    if (revealed || q.type !== 'sequence' || seqInput.length !== q.sequence.length) return
    setRevealed(true)
    setTotal(t => t + 1)
    const ok = seqInput.every((c, i) => c.id === q.sequence[i].id)
    if (ok) {
      setHits(h => h + 1)
      setScore(s => s + 20 + Math.min(streak, 5) * 3)
      setStreak(s => { const n = s + 1; setBest(b => Math.max(b, n)); return n })
    } else {
      setStreak(0)
    }
  }

  async function listenChord() {
    if (revealed || listening) return
    setListenMsg('Слушаю 2 секунды... играй аккорд.')
    setListening(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const ctx = new AudioContext()
      const src = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      src.connect(analyser)
      const buf = new Float32Array(analyser.fftSize)
      const detected = []
      const t0 = performance.now()
      while (performance.now() - t0 < 2000) {
        analyser.getFloatTimeDomainData(buf)
        const freq = autoCorrelate(buf, ctx.sampleRate)
        const pc = freqToPc(freq)
        if (pc) detected.push(pc)
        await new Promise(r => setTimeout(r, 90))
      }
      stream.getTracks().forEach(t => t.stop())
      await ctx.close()
      const pcs = [...new Set(detected.map(normalizePc))]
      const result = chordMatch(pcs, q.correct.notes)
      setRevealed(true)
      setTotal(t => t + 1)
      const ok = result.ratio >= 0.6
      if (ok) {
        setHits(h => h + 1)
        setScore(s => s + 25 + Math.min(streak, 5) * 3)
        setStreak(s => { const n = s + 1; setBest(b => Math.max(b, n)); return n })
      } else {
        setStreak(0)
      }
      setListenMsg(ok
        ? `Найдено ноты: ${pcs.join(', ')}. Отлично!`
        : `Найдено ноты: ${pcs.length ? pcs.join(', ') : 'не удалось распознать'}. Нужно больше нот аккорда.`)
    } catch (e) {
      console.error(e)
      setListenMsg('Не удалось получить доступ к микрофону или произошла ошибка.')
    } finally {
      setListening(false)
    }
  }

  async function startSong() {
    if (songRunning) return
    songStopRef.current = false
    setSongResult(null)
    setSongRunning(true)
    setListenMsg('')
    try {
      await ensureAudio()
      setAudioReady(true)
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const ctx = new AudioContext()
      const src = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      src.connect(analyser)
      const buf = new Float32Array(analyser.fftSize)
      const perChordMs = (song.beatsPerChord * 60000) / song.bpm
      const stepResults = []

      for (let i = 0; i < songChordObjs.length; i++) {
        if (songStopRef.current) break
        const chord = songChordObjs[i]
        setSongStep(i)
        await playChord(chord.notes)
        const detected = []
        const t0 = performance.now()
        while (performance.now() - t0 < perChordMs && !songStopRef.current) {
          analyser.getFloatTimeDomainData(buf)
          const freq = autoCorrelate(buf, ctx.sampleRate)
          const pc = freqToPc(freq)
          if (pc) detected.push(pc)
          await new Promise(r => setTimeout(r, 90))
        }
        const pcs = [...new Set(detected.map(normalizePc))]
        const match = chordMatch(pcs, chord.notes)
        stepResults.push({ chord, ok: match.ratio >= 0.5, ratio: match.ratio, pcs })
      }

      stream.getTracks().forEach(t => t.stop())
      await ctx.close()

      if (!songStopRef.current) {
        const passed = stepResults.filter(r => r.ok).length
        const pct = stepResults.length ? Math.round((passed / stepResults.length) * 100) : 0
        setSongResult({ steps: stepResults, passed, pct })
        setTotal(t => t + 1)
        if (pct >= 60) {
          setHits(h => h + 1)
          setScore(s => s + passed * 15)
          setStreak(s => { const n = s + 1; setBest(b => Math.max(b, n)); return n })
        } else {
          setStreak(0)
        }
      }
    } catch (e) {
      console.error(e)
      setListenMsg('Не удалось запустить микрофон или воспроизведение.')
    } finally {
      setSongRunning(false)
      if (songStopRef.current) setSongStep(-1)
    }
  }

  function stopSong() {
    songStopRef.current = true
    setSongRunning(false)
  }

  const seqCorrectCount = q.type === 'sequence' ? seqInput.filter((c, i) => c.id === q.sequence[i]?.id).length : 0
  const feedback = revealed
    ? q.type === 'sequence'
      ? (seqCorrectCount === q.sequence.length
        ? { ok: true, text: `Отлично! Последовательность верная: ${q.sequence.map(c => c.name).join(' → ')}` }
        : seqCorrectCount > 0
          ? { ok: false, text: `Почти. Угадано ${seqCorrectCount} из ${q.sequence.length}. Правильно: ${q.sequence.map(c => c.name).join(' → ')}` }
          : { ok: false, text: `Неправильно. Правильно: ${q.sequence.map(c => c.name).join(' → ')}` })
      : (q.type === 'play-chord'
        ? (listenMsg.startsWith('Найдено ноты') && !listenMsg.includes('не удалось') && listenMsg.includes('Отлично')
          ? { ok: true, text: listenMsg }
          : { ok: false, text: listenMsg || `Покажи аккорд ${q.correct.name}.` })
        : (selected === q.correct.id
          ? { ok: true, text: `Верно! Это ${q.correct.name}.` }
          : { ok: false, text: `Не совсем. Правильный ответ: ${q.correct.name}` }))
    : (q.type === 'play-chord' && listenMsg ? { ok: false, text: listenMsg } : null)

  return (
    <div className="app">
      <div className="hero">
        <h1>Guitar Quest</h1>
        <p>Тренируй слух: аккорды, ноты и последовательности</p>
      </div>

      <div className="layout">
        <aside className="card">
          <h2>Статистика</h2>
          <div className="stats">
            <div className="stat"><b>{score}</b><span>очки</span></div>
            <div className="stat"><b>{streak}</b><span>серия</span></div>
            <div className="stat"><b>{accuracy}%</b><span>точность</span></div>
          </div>
          <p className="muted" style={{ marginTop: 0 }}>Лучшая серия: <b>{best}</b> · Ответов: <b>{total}</b></p>

          <h2 style={{ marginTop: 20 }}>Игра</h2>
          <div className="modes">
            {GAME_MODES.map(m => (
              <button key={m.id} className={`mode-btn ${gameMode === m.id ? 'active' : ''}`} onClick={() => onGameMode(m.id)}>
                <b>{m.label}</b>
                <span>{m.desc}</span>
              </button>
            ))}
          </div>

          {gameMode !== 'guess-note' && gameMode !== 'play-song' && <>
            <h2 style={{ marginTop: 20 }}>Набор аккордов</h2>
            <div className="modes">
              {MODES.map(m => (
                <button key={m.id} className={`mode-btn ${chordMode === m.id ? 'active' : ''}`} onClick={() => onChordMode(m.id)}>
                  <b>{m.label}</b>
                  <span>{m.desc}</span>
                </button>
              ))}
            </div>
          </>}

          {gameMode === 'play-song' && <>
            <h2 style={{ marginTop: 20 }}>Песня</h2>
            <div className="modes">
              {SONGS.map(s => (
                <button key={s.id} className={`mode-btn ${songId === s.id ? 'active' : ''}`} onClick={() => setSongId(s.id)}>
                  <b>{s.name}</b>
                  <span>{s.desc} · {s.bpm} BPM · ~{songDuration(s)}с</span>
                </button>
              ))}
            </div>
          </>}
        </aside>

        <main className="card">
          {gameMode === 'play-song' ? (
            <>
              <div className="topbar">
                <div className="pill">Песня: {song.name}</div>
                <div className="pill">{song.bpm} BPM · {song.beatsPerChord}/4 на аккорд</div>
              </div>

              <div className="chord-card">
                <div className="muted">Текущий аккорд</div>
                <div className="chord-name">{songCurrent ? songCurrent.name : 'Готов?'}</div>
                <div className="muted">{songRunning ? `Шаг ${songStep + 1} из ${songChordObjs.length}` : songResult ? `Результат: ${songResult.pct}%` : 'Нажми «Старт», играй аккорды под тайминг'}</div>
                <div style={{ marginTop: 12, display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                  {songChordObjs.map((c, i) => {
                    const r = songResult?.steps?.[i]
                    const active = i === songStep && songRunning
                    const bg = r ? (r.ok ? 'rgba(75,227,165,.18)' : 'rgba(255,123,154,.16)') : active ? 'rgba(139,123,255,.22)' : undefined
                    const border = r ? (r.ok ? 'rgba(75,227,165,.7)' : 'rgba(255,123,154,.7)') : active ? 'rgba(139,123,255,.7)' : undefined
                    return <span key={`${c.id}-${i}`} className="pill" style={{ minWidth: 56, background: bg, borderColor: border }}>{c.name}</span>
                  })}
                </div>
              </div>

              <div className="actions">
                {!songRunning
                  ? <button className="primary" onClick={startSong}>▶ Старт</button>
                  : <button className="ghost" onClick={stopSong}>Стоп</button>}
                <button className="ghost" onClick={() => { songStopRef.current = true; setSongRunning(false); setSongStep(-1); setSongResult(null); setListenMsg('') }}>Сброс</button>
              </div>
              {!audioReady && <p className="muted" style={{ textAlign: 'center', marginTop: -8 }}>Первый старт загрузит семплы гитары и запросит микрофон.</p>}
              <p className="muted" style={{ textAlign: 'center', marginTop: 4 }}>Играй текущий аккорд, пока он подсвечен. Проверка простая по микрофону.</p>

              {listenMsg && <div className="feedback bad">{listenMsg}</div>}

              {songResult && (
                <div className={`feedback ${songResult.pct >= 60 ? 'ok' : 'bad'}`}>
                  Попаданий: {songResult.passed}/{songResult.steps.length} · Точность: {songResult.pct}%
                </div>
              )}

              {songCurrent && (
                <div style={{ marginTop: 20 }}>
                  <h2>Аппликатура: {songCurrent.name}</h2>
                  <Fretboard frets={songCurrent.frets} />
                </div>
              )}

              {songResult && (
                <div style={{ marginTop: 20 }}>
                  <h2>Разбор по аккордам</h2>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {songResult.steps.map((r, i) => (
                      <div key={i} className="pill" style={{ display: 'flex', justifyContent: 'space-between', background: r.ok ? 'rgba(75,227,165,.1)' : 'rgba(255,123,154,.1)', borderColor: r.ok ? 'rgba(75,227,165,.5)' : 'rgba(255,123,154,.5)' }}>
                        <span>{i + 1}. {r.chord.name}</span>
                        <span>{r.ok ? 'Ок' : 'Мимо'}{r.pcs.length ? ` · ${r.pcs.join(', ')}` : ''}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="topbar">
                <div className="pill">{gameMode === 'guess-note' ? 'Режим: Ноты' : `Аккорды: ${chordModeLabel}`}</div>
                <div className="pill">Вопрос #{total + (revealed ? 0 : 1)}</div>
              </div>

              <div className="chord-card">
                <div className="muted">
                  {q.type === 'chord' && 'Какой это аккорд?'}
                  {q.type === 'note' && 'Какая это нота?'}
                  {q.type === 'sequence' && 'Повтори последовательность аккордов'}
                  {q.type === 'play-chord' && 'Сыграй этот аккорд на гитаре'}
                </div>
                <div className="chord-name">{q.type === 'sequence' ? (revealed ? q.sequence.map(c => c.name).join(' → ') : `${seqInput.length}/${q.sequence.length}`) : q.correct.name}</div>
                <div className="muted">
                  {q.type === 'sequence' ? 'Прослушай последовательность, затем набери её по порядку'
                    : q.type === 'play-chord' ? 'Можно прослушать пример, затем нажми «Слушать микрофон» и сыграй'
                    : 'Нажми «Проиграть», послушай и выбери ответ'}
                </div>
                {q.type === 'sequence' && (
                  <div style={{ marginTop: 12, display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                    {q.sequence.map((_, i) => (
                      <span key={i} className="pill" style={{ minWidth: 64 }}>
                        {seqInput[i]?.name || `#${i + 1}`}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="actions">
                <button className="primary" onClick={onPlay} disabled={playing}>▶ {q.type === 'sequence' ? 'Проиграть последовательность' : 'Проиграть пример'}</button>
                {q.type === 'sequence' && <button className="ghost" onClick={undoSeq} disabled={!seqInput.length || revealed}>← Стереть</button>}
                {q.type === 'sequence' && <button className="primary" onClick={submitSeq} disabled={revealed || seqInput.length !== q.sequence.length}>Ответить</button>}
                {q.type === 'play-chord' && <button className="primary" onClick={listenChord} disabled={listening || revealed}>{listening ? 'Слушаю…' : '🎤 Слушать микрофон'}</button>}
                <button className="ghost" onClick={() => resetQuestion()} disabled={!revealed && q.type !== 'play-chord'}>Следующий →</button>
              </div>
              {!audioReady && <p className="muted" style={{ textAlign: 'center', marginTop: -8 }}>Первый клик загрузит реальные семплы гитары (нужен интернет).</p>}
              {q.type === 'play-chord' && <p className="muted" style={{ textAlign: 'center', marginTop: 4 }}>Проверка по микрофону простая (по нотам). Играйте ясно, без шума, можно по струнам по очереди.</p>}

              {q.type !== 'sequence' && q.type !== 'play-chord' && (
                <div className="answers">
                  {q.options.map(opt => {
                    let cls = 'answer'
                    if (selected) {
                      if (opt.id === q.correct.id) cls += ' correct'
                      else if (opt.id === selected) cls += ' wrong'
                    }
                    return (
                      <button key={opt.id} className={cls} disabled={!!selected} onClick={() => onAnswer(opt)}>
                        {opt.name}
                      </button>
                    )
                  })}
                </div>
              )}

              {feedback && <div className={`feedback ${feedback.ok ? 'ok' : 'bad'}`}>{feedback.text}</div>}

              {(revealed || q.type === 'play-chord') && q.type !== 'sequence' && (
                <div style={{ marginTop: 20 }}>
                  <h2>Аппликатура</h2>
                  <Fretboard frets={q.correct.frets} />
                </div>
              )}
              {revealed && q.type === 'sequence' && (
                <div style={{ marginTop: 20 }}>
                  <h2>Правильная последовательность</h2>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {q.sequence.map((c, i) => <span key={i} className="pill">{i + 1}. {c.name}</span>)}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  )
}