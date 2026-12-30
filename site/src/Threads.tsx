import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Minus, Plus, RotateCcw, Volume2 } from 'lucide-react'
import { run } from '../../code/runtime.mjs'
import program from '../../code/examples/contact.aru'
import { spellInteger } from '../../studio/count/arithmetic.mjs'
import { allThreads, href, inThread, itemLink, threadLink, threadName, threads, useSite, voice, wordLink } from './model'
import { Choices, Cover, Fold, Glyph, ItemList, Missing, News, PageHead, SectionHead } from './ui'

const greeting = [
  ['a.', 'Peace.', 'a', 'Let your jaw open. The point rests low inside a bowl.'],
  ['i ti.', 'I’ll stay here.', 'i-ti', 'The high point on the left means “I”. Ti means to stay here.'],
  ['u ya.', 'You choose.', 'u-ya', 'The high point on the right means “you”. The fork in ya leaves two paths open.'],
]

function Greet() {
  const [picked, set] = useState(0)
  const {play, playing} = useSite()
  return <div className="lab greeting">
    <h2>A first conversation</h2>
    <p>Pick a line to hear it. Try saying it back.</p>
    <div className="greeting-lines">{greeting.map(([key,en,clip],i) =>
      <button key={key} aria-pressed={i === picked} onClick={() => {set(i); play(voice(clip))}}>
        <Glyph>{key}</Glyph>
        <b>{key} <Volume2 className={voice(clip) === playing ? 'sounding' : ''} size={16}/></b>
        <span>{en}</span>
      </button>)}</div>
    <p aria-live="polite">{greeting[picked][3]}</p>
    <div className="actions">
      <a className="text-link" href={href('alphabet',greeting[picked][0][0])}>Trace the first letter <ArrowRight/></a>
      <a className="text-link" href={itemLink('Lakeshore.mp3')}>Hear the story <ArrowRight/></a>
    </div>
  </div>
}

function Count() {
  const [input, set] = useState('7')
  const valid = /^\d{1,8}$/.test(input)
  const n = valid ? Number(input) : 0
  const digits = n.toString(5).split('')
  const aru = spellInteger(n)
  return <div className="lab count-lab">
    <h2>One hand and two more</h2>
    <p>Change the number. Five ones become one group of five.</p>
    <div className="number-entry">
      <button className="icon" aria-label="Subtract one" disabled={!n} onClick={() => set(String(n-1))}><Minus/></button>
      <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={8} value={input} aria-label="Decimal number"
        onChange={e => set(e.target.value.trim())} onFocus={e => e.currentTarget.select()}/>
      <button className="icon" aria-label="Add one" disabled={n >= 99999999} onClick={() => set(String(n+1))}><Plus/></button>
    </div>
    <div className="number-output" aria-live="polite">{valid ? <>
      <div className="places">{digits.map((digit,i) => <div key={i}>
        <span className="count-glyph" aria-hidden>{aru.split('-')[i]}</span>
        <b>{aru.split('-')[i]}</b><span>{digit} × {(5 ** (digits.length-i-1)).toLocaleString('en')}</span>
      </div>)}</div>
      <p>{n.toLocaleString('en')} = <b>{aru}</b></p>
    </> : <p>Enter a whole number from 0 to 99,999,999.</p>}</div>
    <div className="actions">
      <span className="mini">Try</span>{[0,4,5,9,25,1010].map(v =>
        <button key={v} className="tag" aria-pressed={String(v)===input} onClick={() => set(String(v))}>{v}</button>)}
    </div>
  </div>
}

const arrangements = [
  ['Mi-gu-voices.mp3','Sampled voices'], ['Mi-gu-sung.mp3','Electronic'], ['Mi-gu.mp3','Backing'],
] satisfies [string, string][]

function Sing() {
  const player = useRef<HTMLAudioElement>(null)
  const {data, notice} = useSite()
  const [choice, set] = useState(arrangements[0][0])
  const transition = useRef<{time:number; active:boolean} | null>(null)
  const [t, track] = useState(0)
  const cues = (data.items.find(i => i.file === 'Mi-gu.mp4')?.cues ?? []).filter(c => c[2].includes('\n'))
  const at = Math.max(0, cues.filter(c => c[0] <= t).length - 1)
  const [key, en] = cues[at]?.[2].split('\n') ?? ['mi-gu', 'Belonging']
  function resume(audio: HTMLAudioElement) {
    audio.play().catch(() => notice('Press play to hear this part.'))
  }
  function change(file: string) {
    const audio = player.current
    if (!audio || file === choice) return
    transition.current ??= {time: audio.currentTime, active: !audio.paused}
    set(file)
  }
  function restore(audio: HTMLAudioElement) {
    const next = transition.current
    if (!next) return
    transition.current = null
    audio.currentTime = Math.min(next.time, audio.duration)
    if (next.active) resume(audio)
  }
  function jump(index: number) {
    const audio = player.current!
    audio.currentTime = cues[index][0]
    resume(audio)
  }
  return <div className="lab song">
    <h2>Mi-gu <em>· Belonging</em></h2>
    <p>Switch voices at the same moment in the song, or sing with just the backing.</p>
    <Choices label="Arrangement" value={choice} choose={change} choices={arrangements}/>
    <div className="lyric">
      <button className="icon" aria-label="Previous line" disabled={at <= 0} onClick={() => jump(at-1)}><ChevronLeft/></button>
      <div><Glyph>{key}</Glyph><b>{key}</b><p>{en}</p></div>
      <button className="icon" aria-label="Next line" disabled={at+1 >= cues.length} onClick={() => jump(at+1)}><ChevronRight/></button>
    </div>
    <audio controls ref={player} src={choice} aria-label="Mi-gu" preload="metadata"
      onLoadedMetadata={e => restore(e.currentTarget)}
      onTimeUpdate={e => { if (!transition.current) track(e.currentTarget.currentTime) }}/>
    <div className="actions">
      <a href={wordLink('mi-ki')} className="text-link">mi-ki · loneliness</a>
      <ArrowRight size={15}/>
      <a href={wordLink('mi-gu')} className="text-link">mi-gu · belonging</a>
    </div>
  </div>
}

const replies = [['ga', 'Yes'], ['ka', 'No'], ['fa', 'Unsure']]
const outcomes: Record<string,string> = {'i da bu.':'I move toward you.', 'i ti.':'I’ll stay here.', 'i tu.':'I’ll wait.'}

function Reply() {
  const [choice, set] = useState('')
  const runProgram = run as (source: string, options: {replies: string[]}) => ReturnType<typeof run>
  const {events, waiting} = runProgram(program, { replies: choice ? [choice] : [] })
  const line = events.at(-1)
  return <div className="lab program">
    <div>
      <h2>May I move toward you?</h2>
      <p>Choose an answer. Watch the program find its next line.</p>
      <div className="actions">{replies.map(([v,en]) =>
        <button key={v} className="tag" aria-pressed={choice === v} onClick={() => set(v)}>
          <b>{v}</b> {en}
        </button>)}</div>
      <div className="response" aria-live="polite">
        {waiting ? <><b>i da bu?</b>Waiting for a reply…</> : <><b>{line.text}</b>{outcomes[line.text]}</>}
      </div>
      <button className="text-link" onClick={() => set('')} disabled={!choice}><RotateCcw size={15}/> Try silence</button>
    </div>
    <pre aria-label="Aru Code">{program.trim().split('\n').map((code,i) =>
      <span key={i} className={line.line === i + 1 ? 'highlight' : ''}><small>{i+1}</small>{code}</span>)}</pre>
  </div>
}

const labs: Record<string, () => JSX.Element> = {language:Greet,numbers:Count,music:Sing,code:Reply}

export function Thread() {
  const {current, data} = useSite()
  const guided = current.page === 'learn'
  const id = current.key || 'language'
  const items = data.items.filter(i => inThread(i, id, data))
  const updates = data.updates.filter(i => i.thread === id)
  const idx = threads.findIndex(t => t.id === id)
  const thread = threads[idx]
  const Lab = labs[id]
  if (!items.length || (guided && !thread)) return <Missing/>
  return <div className={'wrap page branch theme-' + id}>
    <PageHead title={threadName(id)} desc={thread?.intro} back={['#home', 'Explore']}
      actions={thread && <a className="button primary" href={itemLink(thread.first)}>{thread.action}<ArrowUpRight size={17}/></a>}/>
    {guided && <nav className="steps" aria-label="First steps">{threads.map((t,i) =>
      <a key={t.id} href={href('learn', t.id)} aria-current={t.id === id ? 'step' : undefined}><span>{i+1}</span>{t.title}</a>)}</nav>}
    {Lab && <div className="activity">
      <Cover id={id}/><Lab/>
    </div>}
    {guided && <div className="spread next-step">
      {idx > 0 ? <a href={href('learn',threads[idx-1].id)} className="text-link"><ArrowLeft/> Previous</a>
        : <span className="muted">First steps · 1 of 4</span>}
      {idx === threads.length - 1
        ? <a className="button" href="#library">Explore the library <ArrowRight/></a>
        : <a className="button" href={href('learn',threads[idx+1].id)}>Next · {threads[idx+1].title} <ArrowRight/></a>}
    </div>}
    <section>
      <SectionHead title={'From the ' + threadName(id).toLowerCase() + ' thread'} to={'#library?thread=' + id} action="Filter library"/>
      <Fold count={items.length} limit={8}>{cap => <ItemList items={items.slice(0,cap)} showThread={false}/>}</Fold>
    </section>
    {!!updates.length && <section>
      <SectionHead title="Recent updates" to={'#updates?thread=' + id} action="All updates"/>
      <News notes={updates.slice(0,3)}/>
    </section>}
    <section>
      <h2>Other threads</h2>
      <div className="actions">{allThreads(data).filter(t => t !== id).map(t =>
        <a key={t} className="text-link" href={threadLink(t)}>{threadName(t)}<ArrowUpRight/></a>)}</div>
    </section>
  </div>
}
