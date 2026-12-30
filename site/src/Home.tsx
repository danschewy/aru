import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Headphones, Pause, Play, Volume2, X } from 'lucide-react'
import { allThreads, clock, href, itemLink, threadLink, threadName, threads, useSite, voice, wordLink } from './model'
import { Cover, FilmCard, Glyph, News, SectionHead } from './ui'

const lake = [
  { key: 'wa', en: 'Water', x: 39, y: 68, cue: 17.89 },
  { key: 'he', en: 'Sky', x: 28, y: 20, cue: 22.08 },
  { key: 'he-pe-hi', en: 'Sun', x: 54.5, y: 31, cue: 25.56 },
  { key: 'la-a', en: 'Flower', x: 89, y: 15, cue: 29.91 },
  { key: 'la-ho', en: 'Tree', x: 92, y: 44, cue: 34.06 },
  { key: 'wa-ta', en: 'Shore', x: 57, y: 90, cue: 38.15 },
  { key: 'la-da-mi', en: 'Cat', x: 71.8, y: 74, cue: 42.45 },
  { key: 'la-da-so', en: 'Dog', x: 79.9, y: 65, cue: 46.09 },
]

function Lakeshore() {
  const {data, play, playing, notice} = useSite()
  const [picked, setPicked] = useState('')
  const [narrating, setNarrating] = useState(false)
  const [time, setTime] = useState(0)
  const player = useRef<HTMLAudioElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const cues = data.items.find(i => i.file === 'Lakeshore.mp3')?.cues ?? []
  const active = time >= 49.68 ? null : lake.filter(w => w.cue <= time).at(-1)
  const caption = cues.find(([a,b]) => a <= time && time < b + .2)?.[2]
  const word = lake.find(w => w.key === picked)
  const visible = picked || (narrating && active?.key)

  useEffect(() => {
    const dismiss = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !scene.current?.contains(e.target as Node)) setPicked('')
    }
    document.addEventListener('keydown', dismiss)
    document.addEventListener('pointerdown', dismiss)
    const audio = player.current
    return () => {
      document.removeEventListener('keydown', dismiss)
      document.removeEventListener('pointerdown', dismiss)
      audio?.pause()
    }
  }, [])

  useEffect(() => { if (playing) player.current?.pause() }, [playing])

  function listen() {
    const audio = player.current
    if (!audio) return
    setPicked('')
    play()
    if (!audio.paused) audio.pause()
    else audio.play().catch(() => notice('The recording could not play. Try again or open the transcript.'))
  }

  return <div ref={scene} className="scene" role="group" aria-label="Words by the lake. Pick a point to hear its name in Aru.">
    <img className="landscape" width="1774" height="887" src="site/art/lake.webp"
      alt="A cat and a dog sit beneath a magnolia tree, looking over a mountain lake at sunset." />
    {lake.map(w => <button key={w.key} className="pin"
      style={{left: w.x + '%', top: w.y + '%'}} aria-pressed={visible === w.key}
      title={w.en} aria-label={'Hear ' + w.en.toLowerCase() + ' in Aru'}
      onClick={() => {
        player.current?.pause()
        setPicked(w.key)
        play(voice(w.key))
      }}><span/></button>)}
    {word && <div className={'word-pop' + (word.y > 55 ? ' above' : '')}
      style={{left: 'clamp(max(103px, 100% - 100vw + 103px),' + word.x + '%,100% - 103px)', top: word.y + '%'}}>
      <button className="icon" aria-label={'Replay ' + word.key} onClick={() => play(voice(word.key))}>
        <Volume2 size={19} />
      </button>
      <a href={wordLink(word.key)}><b>{word.key}</b><span>{word.en} <ArrowUpRight size={12}/></span></a>
      <button className="icon" aria-label="Close word" onClick={() => {setPicked(''); play()}}><X size={15}/></button>
    </div>}
    <audio ref={player} src="Lakeshore.mp3" preload="none" onPlay={() => setNarrating(true)}
      onTimeUpdate={e => setTime(e.currentTarget.currentTime)} onPause={() => setNarrating(false)}
      onEnded={() => { setTime(0); setNarrating(false) }}/>
    <div className="scene-control">
      {narrating && caption && <span className="subtitle">{caption}</span>}
      <button className="listen-story" onClick={listen} aria-label={narrating ? 'Pause the story' : 'Listen to the scene'}>
        {narrating ? <Pause size={15} fill="currentColor" /> : <Headphones size={17} />}
        {narrating ? clock(time) + ' / 1:05' : (time > 0 ? 'Resume story' : 'Listen to the scene')}
      </button>
      {(narrating || time > 0) && <a className="story-text" href={itemLink('Lakeshore.mp3', time)}>Transcript</a>}
    </div>
  </div>
}

export function ThreadGrid() {
  const {data} = useSite()
  const extra = allThreads(data).filter(id => !threads.some(t => t.id === id))
  return <div className="threads">
    {threads.map(t => <a className={'thread theme-' + t.id} key={t.id} href={threadLink(t.id)}>
      <Cover id={t.id}/>
      <div className="thread-title"><h3>{t.title}</h3><ArrowUpRight size={20}/></div>
      <p>{t.short}</p>
    </a>)}
    {extra.map(id => <a className="thread" key={id} href={threadLink(id)}>
      <div className="thread-title"><h3>{threadName(id)}</h3><ArrowUpRight size={20}/></div>
      <p>{data.updates.find(n => n.thread === id)?.title}</p>
    </a>)}
  </div>
}

function LetterStrip() {
  const {data, play, playing} = useSite()
  const [key, choose] = useState('a')
  const letter = data.letters.find(v => v.key === key) ?? data.letters[0]
  return <section className="sampler">
    <div>
      <div className="mini">The alphabet</div>
      <h2>Hear the letters</h2>
      <p>Pick a letter to hear its sound and see how to say it.</p>
      <a className="text-link" href={href('alphabet', letter.key)}>Practice writing <ArrowRight size={17}/></a>
    </div>
    <div className="sample-keyboard">
      <div className="letter-keys">
        {data.letters.map(l => <button key={l.key} aria-label={'Hear letter ' + l.key}
          aria-pressed={key === l.key} onClick={() => { choose(l.key); play(l.sound) }}>
          <Glyph>{l.key}</Glyph><span>{l.key}</span>
        </button>)}
        <a aria-label="Open alphabet" href={href('alphabet',letter.key)}><ArrowUpRight size={23}/></a>
      </div>
      <p aria-live="polite"><Volume2 size={18} className={playing === letter.sound ? 'sounding' : ''}/>
        <strong>{letter.key} · {letter.meaning}</strong> {letter.feel}</p>
    </div>
  </section>
}

export function Home() {
  const {data} = useSite()
  const newest = (thread: string, fallback: string) => data.updates.find(n =>
    n.thread === thread && n.file.endsWith('.mp4') && !n.file.endsWith('-Phone.mp4'))?.file ?? fallback
  const films = [newest('language','Two-wows.mp4'), newest('numbers','Numbers.mp4'),
    newest('music','Mi-gu.mp4'), newest('code','The-No-Button.mp4')]
  const notes = data.updates.filter((n,i,arr) => arr.findIndex(v => v.thread === n.thread) === i)
  return <>
    <section className="hero">
      <Lakeshore/>
      <div className="wrap">
        <div className="hero-copy">
          <div className="eyebrow"><Glyph>aru</Glyph><i/> A living language</div>
          <h1>The world<br/> of <em>Aru</em></h1>
          <p>Explore an invented language through its letters, numbers, music, and code.</p>
          <div className="hero-actions">
            <a className="button primary" href="#learn/language">Start learning <ArrowRight size={18}/></a>
            <a className="watch" href={itemLink('Aru.mp4', 0)}>
              <span><Play size={13} fill="currentColor"/></span> Watch intro <small>1:40</small>
            </a>
          </div>
        </div>
      </div>
    </section>
    <div className="wrap home">
      <section>
        <SectionHead title="Explore the threads" to="#library" action="Full library"/>
        <ThreadGrid/>
      </section>
      <LetterStrip/>
      <section>
        <SectionHead title="Short films" to="#library?kind=Film" action="All films"/>
        <div className="film-grid">{films.map(file => {
          const item = data.items.find(i => i.file === file)
          return item && <FilmCard key={file} item={item}/>
        })}</div>
      </section>
      {notes.length > 0 && <section>
        <SectionHead title="Latest from the threads" to="#updates" action="All updates"/>
        <News notes={notes} />
      </section>}
    </div>
  </>
}
