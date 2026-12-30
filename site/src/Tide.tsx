import { useRef, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'
import { itemLink, useSite } from './model'
import { useClock } from './Song'
import { tideLines, type TideLine } from './tideLines'
import { Choices, Glyph } from './ui'

const arrangements: [string, string][] = [
  ['Ro-wa.mp3', 'Lead and choir'], ['Ro-wa-instrumental.mp3', 'Instrumental'],
]
const entrance = (row: TideLine) => row[3][0]
const release = (row: TideLine) => row[3][row[3].length - 1]
const call = tideLines.find(row => row[1] === 'u bo i?' && entrance(row) > 125)!
const onsets = Array.from(new Set(tideLines.map(entrance)))

function spot(t: number) {
  // Early on there is only one part. Keep a second line for overlapping replies.
  const next = onsets.findIndex(a => a > t + 0.075)
  const index = next === -1 ? onsets.length - 1 : Math.max(0, next - 1)
  const displayed = tideLines.filter(row =>
    entrance(row) === onsets[index] || (entrance(row) <= t && release(row) > t))
  const parts: [TideLine, number][] = []
  for (const role of ['solo','choir']) {
    const row = displayed.filter(q => q[0] === role).at(-1)
    if (row) parts.push([row,row[3].findIndex((a,k,times) => a <= t && t < times[k+1])])
  }
  return {index, parts, id: parts.map(([row,k]) => row[0] + entrance(row) + '/' + k).join(',')}
}

function Line({row, active, jump}: {row: TideLine; active: number; jump: (at: number) => void}) {
  const [role,text,gloss,times] = row
  const label = role === 'solo' ? 'Lead' : 'Choir'
  return <div className={'tide-line ' + role}>
    <span className="mini">{label}</span>
    <div className="tide-words" role="group" aria-label={label + ' · ' + text}>
      {text.split(/([a-z]+)/).map((part,i) => {
        if (!part) return null
        if (part === ' ') return <span key={i} className="gap"> </span>
        const label = <><Glyph>{part}</Glyph><b>{part}</b></>
        if (i % 2 === 0) return <span className="punct" key={i} aria-hidden>{label}</span>
        const unit = (i - 1) / 2
        return <button key={i} aria-current={active === unit || undefined} aria-label={'Play from ' + part}
          onClick={() => jump(times[unit])}>{label}</button>
      })}
    </div>
    <p>{gloss}</p>
  </div>
}

export function Tide() {
  const {notice} = useSite()
  const ref = useRef<HTMLAudioElement>(null)
  const pending = useRef<number | null>(null)
  const [choice, setChoice] = useState(arrangements[0][0])
  const [now, show] = useState(() => spot(0))
  const [slow, setSlow] = useState(false)
  const [playing, setPlaying] = useState(false)
  const {index, parts} = now

  useClock(ref, t => {
    if (pending.current !== null) return
    const next = spot(t)
    if (next.id !== now.id) show(next)
  })
  function play() {
    ref.current!.play().catch(error => {
      if (error.name !== 'AbortError') notice('The recording couldn’t play. Try pressing play again.')
    })
  }
  function jump(at: number) {
    const audio = ref.current!
    const time = Math.max(0, at - 0.065)
    if (audio.readyState) {
      audio.currentTime = time
      pending.current = null
    } else pending.current = time
    show(spot(time))
    play()
  }
  function change(file: string) {
    const audio = ref.current!
    if (file === choice) return
    const playing = !audio.paused
    pending.current ??= audio.currentTime
    setChoice(file)
    audio.src = file
    audio.load()
    if (playing) play()
  }
  function speed() {
    const audio = ref.current!
    audio.defaultPlaybackRate = audio.playbackRate = slow ? 1 : 0.75
    setSlow(!slow)
  }
  return <>
    <button className="tide-sleeve" aria-label={playing ? 'Pause Ro-wa' : 'Play Ro-wa'}
      onClick={() => ref.current!.paused ? play() : ref.current!.pause()}>
      <img src="site/art/ro-wa.webp" alt="" width="900" height="900"/>
      <span>{playing ? <Pause fill="currentColor"/> : <Play fill="currentColor"/>}</span>
    </button>
    <div className="lab song tide">
      <h2>Ro-wa <em>· Tide</em></h2>
      <p>Tap a syllable to sing from there, or switch to the band at the same moment.</p>
      <Choices label="Arrangement" value={choice} choose={change} choices={arrangements}/>
      <div className="lyric">
        <button className="icon" aria-label="Previous line" disabled={index === 0}
          onClick={() => jump(onsets[index-1])}><ChevronLeft/></button>
        <div className={'tide-lines' + (parts.length === 2 ? ' pair' : '')}>
          {parts.map(([row,k]) => <Line key={row[0]} row={row} active={k} jump={jump}/>)}
        </div>
        <button className="icon" aria-label="Next line" disabled={index === onsets.length - 1}
          onClick={() => jump(onsets[index+1])}><ChevronRight/></button>
      </div>
      <div className="practice">
        <button onClick={() => jump(entrance(call) - 0.22)}><Play/>Call and answer</button>
        <button onClick={() => jump(onsets[index])}><RotateCcw/>Replay line</button>
        <button onClick={speed} aria-pressed={slow} aria-label="0.75× speed" title="Slow playback">0.75×</button>
      </div>
      <audio controls ref={ref} src={arrangements[0][0]} aria-label="Ro-wa" preload="metadata"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onLoadedMetadata={e => {
          const a = e.currentTarget
          a.playbackRate = slow ? 0.75 : 1
          if (pending.current !== null) {
            a.currentTime = Math.min(pending.current, a.duration)
            pending.current = null
          }
        }}/>
      <div className="actions">
        <a className="text-link" href={itemLink('Ro-wa.mp4')}>Watch the film <ArrowUpRight size={16}/></a>
        <a className="text-link" href={itemLink('Ro-wa.pdf')}>Score <ArrowUpRight size={16}/></a>
        <a className="text-link" href={itemLink('Ro-wa.md')}>Words and credits <ArrowUpRight size={16}/></a>
      </div>
    </div>
  </>
}
