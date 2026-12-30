import { useEffect, useRef, useState, type RefObject } from 'react'
import { ArrowRight, AudioLines, ChevronLeft, ChevronRight, RotateCcw, Square } from 'lucide-react'
import { useSite, wordLink } from './model'
import { songLines } from './songLines'
import { Choices, Glyph } from './ui'

const arrangements: [string, string][] = [
  ['Mi-gu-voices.mp3', 'Sampled voices'], ['Mi-gu-vocals.mp3', 'Voices only'],
  ['Mi-gu-sung.mp3', 'Electronic'], ['Mi-gu.mp3', 'Backing'],
]

// Show a line just before its first consonant. During a rest, leave the
// last line readable with no highlighted syllable.
function position(t: number) {
  const next = songLines.findIndex(([, , edges]) => edges[0] - 0.1 > t)
  const row = next === -1 ? songLines.length - 1 : Math.max(0, next - 1)
  const edges = songLines[row][2]
  return {row, unit: edges.findIndex((start, i) => t >= start && t < edges[i + 1])}
}

// Some syllables fit between two native timeupdate events. Read the actual
// media clock while playing and also respond to scrubbing while paused.
export function useClock(ref: RefObject<HTMLAudioElement>, read: (time: number) => void) {
  const latest = useRef(read)
  latest.current = read
  useEffect(() => {
    const audio = ref.current!
    let frame = 0
    function sync() {
      cancelAnimationFrame(frame)
      if (!audio.seeking && audio.readyState >= 1) latest.current(audio.currentTime)
      if (!audio.paused && !audio.ended) frame = requestAnimationFrame(sync)
    }
    const events = ['playing', 'pause', 'timeupdate', 'seeked', 'ended']
    for (const event of events) audio.addEventListener(event, sync)
    sync()
    return () => {
      for (const event of events) audio.removeEventListener(event, sync)
      cancelAnimationFrame(frame)
      audio.pause()
    }
  }, [ref])
}

export function Sing() {
  const {current, notice} = useSite()
  const start = Math.min(94, current.time || 0)
  const player = useRef<HTMLAudioElement>(null)
  const study = useRef<HTMLAudioElement>(null)
  const pending = useRef<number | null>(start)
  const replay = useRef<number | null>(null)
  const [preview, setPreview] = useState<number | 'line' | null>(null)
  const [choice, setChoice] = useState(arrangements[0][0])
  const [spot, setSpot] = useState(() => position(start))
  const [listening, setListening] = useState(-1)
  const [slow, setSlow] = useState(false)
  const [text, meaning, edges, notes] = songLines[spot.row]
  const lit = preview === 'line' ? listening : preview ?? spot.unit

  function stopStudy() {
    study.current?.pause()
    setPreview(null)
    setListening(-1)
  }

  useClock(player, t => {
    if (pending.current !== null) return
    if (replay.current !== null && t >= replay.current) {
      const audio = player.current!
      audio.pause()
      // Avoid flushing the tail of the vowel with another seek. Only
      // correct the cursor if a throttled tab ran past this line.
      if (t - replay.current > 0.06) {
        t = replay.current
        audio.currentTime = t
      }
      replay.current = null
    }
    const next = position(t)
    if (next.row !== spot.row || next.unit !== spot.unit) setSpot(next)
  })
  useClock(study, t => {
    if (preview !== 'line') return
    const time = t + notes[0][0]
    const active = notes.findIndex(([a,b]) => a <= time && time < b)
    if (active !== listening) setListening(active)
  })

  function play(audio: HTMLAudioElement) {
    audio.play().catch(error => {
      if (error.name === 'AbortError') return
      if (audio === study.current) stopStudy()
      notice('The recording couldn’t play. Try again or check your connection.')
    })
  }
  function seek(t: number) {
    const audio = player.current!
    pending.current = audio.readyState ? null : t
    if (audio.readyState) audio.currentTime = t
    setSpot(position(t))
  }
  function change(file: string) {
    const audio = player.current!
    if (file === choice) return
    stopStudy()
    const time = pending.current ?? audio.currentTime
    const playing = !audio.paused
    // Keep this on the user's gesture, including on mobile Safari. Restore
    // the position as soon as the new track is seekable.
    pending.current = time
    setChoice(file)
    audio.src = file
    audio.load()
    if (playing) play(audio)
  }
  function jump(row: number, once = false) {
    stopStudy()
    const times = songLines[row][2]
    replay.current = once ? times[times.length - 1] + 0.03 : null
    seek(times[0] - 0.08)
    play(player.current!)
  }
  function soundOut(unit?: number) {
    const audio = study.current!
    if (unit === undefined && preview === 'line') return stopStudy()
    player.current!.pause()
    replay.current = null
    // At 230 ms a whole syllable can be shorter than a media seek. Use
    // self-contained clips so the decoder always plays the consonant first.
    const line = String(spot.row + 1).padStart(2, '0')
    const suffix = unit === undefined ? '' : '-' + (unit + 1)
    audio.src = 'site/syllables/' + line + suffix + '.wav'
    audio.playbackRate = slow ? 0.75 : 1
    setPreview(unit ?? 'line')
    setListening(-1)
    play(audio)
  }
  function speed() {
    const rate = slow ? 1 : 0.75
    for (const audio of [player.current!, study.current!]) {
      audio.defaultPlaybackRate = audio.playbackRate = rate
    }
    setSlow(!slow)
  }

  return <div className="lab song">
    <h2>Mi-gu <em>· Belonging</em></h2>
    <p>Switch voices at the same spot in the song. Tap a syllable to hear it by itself.</p>
    <Choices label="Arrangement" value={choice} choose={change} choices={arrangements}/>
    <div className="lyric">
      <button className="icon" aria-label="Previous line" disabled={spot.row === 0} onClick={() => jump(spot.row-1)}><ChevronLeft/></button>
      <div className="verse">
        <span className="mini">Line {spot.row + 1} of {songLines.length}</span>
        <div className="sounds" role="group" aria-label={text}>
          {text.split(/([a-z]+)/).map((part,i) => {
            if (!part) return null
            if (part === ' ') return <span key={i} className="break"> </span>
            const label = <><Glyph>{part}</Glyph><b>{part}</b></>
            if (i % 2 === 0) return <span key={i} className="mark" aria-hidden>{label}</span>
            const unit = (i-1)/2
            return <button key={i} aria-label={'Hear ' + part} aria-current={lit === unit || undefined}
              onClick={() => soundOut(unit)}>{label}</button>
          })}
        </div>
        <p>{meaning}</p>
      </div>
      <button className="icon" aria-label="Next line" disabled={spot.row+1 === songLines.length} onClick={() => jump(spot.row+1)}><ChevronRight/></button>
    </div>
    <div className="practice">
      <button onClick={() => jump(spot.row, true)}><RotateCcw/>Replay line</button>
      <button onClick={() => soundOut()} aria-pressed={preview === 'line'}>
        {preview === 'line' ? <Square/> : <AudioLines/>}One by one
      </button>
      <button onClick={speed} aria-pressed={slow} aria-label="0.75× speed" title="Slow playback">0.75×</button>
    </div>
    <audio controls ref={player} src={arrangements[0][0]} aria-label="Mi-gu" preload="metadata"
      onLoadedMetadata={e => {
        if (pending.current !== null) seek(Math.min(pending.current, e.currentTarget.duration))
      }}
      onPlay={e => {
        stopStudy()
        if (choice === 'Mi-gu-vocals.mp3' && (pending.current ?? e.currentTarget.currentTime) < 0.05) {
          seek(songLines[0][2][0] - 0.2)
        }
      }}
      onSeeking={e => {
        if (preview !== null) stopStudy()
        const t = e.currentTarget.currentTime
        if (replay.current !== null && (t > replay.current || t < edges[0] - 0.1)) replay.current = null
      }}/>
    <audio hidden ref={study} preload="none" onEnded={stopStudy}/>
    <div className="actions">
      <a href={wordLink('mi-ki')} className="text-link">mi-ki · loneliness</a>
      <ArrowRight size={15}/>
      <a href={wordLink('mi-gu')} className="text-link">mi-gu · belonging</a>
    </div>
  </div>
}
