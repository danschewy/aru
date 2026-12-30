import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Captions, Download as DownloadIcon, FileText, Maximize, Minimize, Play, RotateCcw } from 'lucide-react'
import MarkdownIt from 'markdown-it'
import { clock, itemLink, readStore, size, threadLink, threadName, useSite, writeStore, type Download, type Item } from './model'
import { Cover, Glyph, ItemList, KindIcon, Missing, Save, SectionHead } from './ui'

function Files({item}: {item: Item}) {
  const links: Download[] = item.kind === 'Tool' ? item.extras : [item, ...item.extras]
  if (!links.length) return null
  return <section className="downloads">
    <h2>Downloads</h2>
    <div>{links.map(link => <a key={link.file} download href={link.file}>
      <DownloadIcon size={18}/><span>{link.file.split('/').pop()}<small>{size(link.size)}</small></span>
    </a>)}</div>
  </section>
}

function Tool({item}: {item: Item}) {
  const { current } = useSite()
  const lesson = current.query.get('lesson') || ''
  const reading = item.file === 'One-circle.html' && current.query.get('read')
  const src = reading ? item.file + '#read=' + encodeURIComponent(reading)
    : item.file + (/^[a-zA-Z0-9_-]+$/.test(lesson) ? '#' + lesson : '')
  const [big, expand] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    if (!big) return
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') expand(false) }
    const root = document.documentElement
    const inner = frame.current?.contentWindow
    root.classList.add('fullscreen')
    window.addEventListener('keydown', escape)
    try { inner?.addEventListener('keydown', escape) } catch { /* local file origins can differ */ }
    return () => {
      root.classList.remove('fullscreen')
      window.removeEventListener('keydown', escape)
      try { inner?.removeEventListener('keydown', escape) } catch { /* separate origin */ }
    }
  }, [big])
  return <div className={'tool-window' + (big ? ' big' : '')}>
    <div className="tool-controls spread">
      <span>{item.title}</span>
      <div className="actions">
        <a className="text-link" href={src} target="_blank" rel="noreferrer">Open separately <ArrowUpRight/></a>
        <button className="icon" aria-label={big ? 'Restore lesson' : 'Expand lesson'} onClick={() => expand(v => !v)}>
          {big ? <Minimize size={18}/> : <Maximize size={18}/>}
        </button>
      </div>
    </div>
    <iframe key={src} src={src} title={item.title} ref={frame} allowFullScreen allow="clipboard-write"/>
  </div>
}

// Match by chapter name so an edit to the timing or order keeps the activity attached.
const cookieLessons: Record<string, [string, string]> = {
  'An order for three': ['run-three', 'Run the cookie loop'],
  'What does a program do?': ['run-once', 'Print your first word'],
  'A loop and its stopping point': ['run-three', 'Change the number of turns'],
  'Variables and text': ['run-letters', 'Step through the word aru'],
  'Try it with the word “loop”': ['run-guess', 'Test your prediction'],
  'Keep a running total': ['run-boxes', 'Count the cookies'],
  'Call a function': ['run-function', 'Call the function'],
  'Hear a list as music': ['run-melody', 'Play the melody'],
  'From words to a question': ['run-offer', 'Answer the cook’s question'],
  'Encoding the reply': ['run-bits', 'Play the bits of fa'],
  'Public keys and private replies': ['Exchange.html', 'Seal the same reply twice'],
  'Choose a path with fu': ['run-offer', 'Try all three replies'],
  'How long are we listening?': ['offer', 'Move the kitchen clock'],
  'What if an answer arrives late?': ['Table.html', 'Try a late reply'],
  'Listening for events': ['Table.html', 'Take both seats at the table'],
  'Last puzzle · Three scans': ['Table.html', 'Scan the same reply again'],
  'Where do you file a cookie?': ['cookie-07', 'Follow the cookie’s links'],
  'Who gets to read my story?': ['recipe', 'Make a copy of the recipe'],
  'Remember the loop': ['run-letters', 'Practice all 13 examples'],
}

function CookieActivity({file, chapter, time}: {file: string; chapter?: string; time: number}) {
  if (file !== 'The-Cookie-Loop.mp4' && file !== 'The-Cookie-Loop-Phone.mp4') return null
  const [target, label] = cookieLessons[chapter ?? ''] ?? cookieLessons['An order for three']
  const link = target.endsWith('.html') ? itemLink(target) : itemLink('Aru-Files.html') + '?lesson=' + target
  const phone = file.endsWith('-Phone.mp4')
  return <div className="actions">
    <a className="button" href={link}>{label} <ArrowUpRight size={17}/></a>
    <a className="text-link" href={itemLink(phone ? 'The-Cookie-Loop.mp4' : 'The-Cookie-Loop-Phone.mp4', time)}>
      {phone ? 'Watch in widescreen' : 'Watch the phone cut'} <ArrowUpRight/></a>
  </div>
}

const mathActivities: Record<string, [string,string]> = {
  'Two ways to reach minus one': ['solve','Find both roots'],
  'Squaring two plus i': ['calculate','Square 2 + i'],
  'A distance of five': ['calculate','Explore 3 + 4i'],
  'Twelve doublings': ['double','Try the twelve steps'],
  'Three full circles': ['double','Try the twelve steps'],
  'The area so far': ['gather','Measure the area'],
  'A thin strip of light': ['gather','Measure the area'],
  'The slope of area': ['gather','Measure the area'],
  'Ba-wu, the integral': ['gather','Measure the area'],
}

function MathActivity({file, chapter, time}: {file: string; chapter?: string; time: number}) {
  const match = /^(Math|Curve|Trillion)(-Phone)?\.mp4$/.exec(file)
  if (!match) return null
  const [,stem,phone] = match
  const [lesson,label] = mathActivities[chapter ?? ''] ?? (stem === 'Curve'
    ? ['change','Find the slope'] : ['turn','Turn the star'])
  const counting = stem === 'Trillion' && lesson !== 'double'
  const other = stem + (phone ? '.mp4' : '-Phone.mp4')
  return <div className="actions">
    <a className="button" href={counting ? itemLink('Numbers.html') : itemLink('Math.html') + '?lesson=' + lesson}>
      {counting ? 'Try the counter' : label} <ArrowUpRight size={17}/></a>
    <a className="text-link" href={itemLink(other, time)}>
      {phone ? 'Watch in widescreen' : 'Watch the phone cut'} <ArrowUpRight/></a>
  </div>
}

function Player({item}: {item: Item}) {
  const {current, notice} = useSite()
  const media = useRef<HTMLMediaElement | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const [t, track] = useState(0)
  const [captions, show] = useState(false)
  const [error, fail] = useState(false)
  const [rate, setRate] = useState('1')
  const film = item.kind === 'Film'
  const captionedPicture = item.file === 'The-Cookie-Loop-Phone.mp4' || item.file === 'Ro-wa.mp4'
  const savedKey = 'resume:' + item.file
  const [resume] = useState(() => readStore<number>(savedKey, 0))
  const cues = item.cues ?? []
  const active = cues.findIndex(([a,b]) => a <= t && t < b)
  const chapter = (item.chapters ?? []).filter(v => v[0] <= t).at(-1)

  function seek(to: number, start = true) {
    const m = media.current!
    m.currentTime = Math.min(Math.max(0,to), m.duration || item.duration || to)
    track(m.currentTime)
    if (start) m.play().catch(() => { if (m.isConnected) notice('Press play to continue.') })
  }

  useEffect(() => {
    const m = media.current!
    let previous = -1
    const persist = () => {
      if (!Number.isFinite(m.duration)) return
      const sec = Math.floor(m.currentTime)
      if (sec !== previous) {
        previous = sec
        writeStore(savedKey, sec >= 3 && sec < m.duration - 1 ? sec : 0)
      }
    }
    const update = () => {
      track(m.currentTime)
      if (Math.floor(m.currentTime) % 4 === 0) persist()
    }
    const start = () => {
      if (current.time !== undefined) seek(current.time)
      else if (resume && resume < m.duration - 1) seek(resume, false)
    }
    if (m.readyState > 0) start()
    else m.addEventListener('loadedmetadata', start, {once:true})
    if (film && !captionedPicture && cues.length && typeof VTTCue !== 'undefined') {
      const cc = m.addTextTrack('captions', 'English transcript', 'en')
      for (const [a,b,text] of cues) cc.addCue(new VTTCue(a,b,text))
      cc.mode = 'hidden'
    }
    window.addEventListener('pagehide', persist)
    m.addEventListener('pause', persist)
    m.addEventListener('timeupdate', update)
    return () => {
      window.removeEventListener('pagehide', persist)
      m.removeEventListener('loadedmetadata', start)
      m.removeEventListener('timeupdate', update)
      m.removeEventListener('pause', persist)
      persist()
      m.pause()
    }
    // Keep an active media session intact when the catalog receives an update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const box = list.current
    const row = box?.querySelector<HTMLElement>('[aria-current=true]')
    if (!box || !row || box.matches(':hover, :focus-within')) return
    const top = row.offsetTop, end = top + row.offsetHeight
    if (top < box.scrollTop || end > box.scrollTop + box.clientHeight) box.scrollTop = Math.max(0, top - 48)
  }, [active])

  const capture = useCallback((node: HTMLMediaElement | null) => { media.current = node }, [])
  const attrs = { controls:true, src:item.file, 'aria-label':item.title, preload:'metadata',
    onError: () => fail(true), onRateChange: () => setRate(String(media.current?.playbackRate ?? 1)) }

  return <div className={'player' + (cues.length ? ' transcript' : '')}>
    <div className={captionedPicture ? 'picture-captions' : undefined}>
      {film ? <video {...attrs} className={item.file.endsWith('-Phone.mp4') ? 'portrait' : ''} playsInline ref={capture} poster={item.poster}/> :
        <div className="audio-stage"><Cover id={item.thread}/><h2>{item.title}</h2><audio {...attrs} ref={capture}/></div>}
      {error && <p role="alert">This player couldn’t load the recording. <a href={item.file}>Open the file directly</a>.</p>}
      <div className="media-controls">
        <button className="text-link" onClick={() => seek(0)}><RotateCcw/> Restart</button>
        {item.file.startsWith('Ro-wa') &&
          <button className="text-link" onClick={() => seek(126.56)}><Play/> Call and answer</button>}
        {captionedPicture && <span className="caption-note"><Captions size={17}/> Captions in picture</span>}
        {film && !captionedPicture && !!cues.length && <button className="text-link" aria-pressed={captions} onClick={() => {
          const tracks = Array.from(media.current!.textTracks)
          const caption = tracks.find(v => v.label === 'English transcript')
          if (caption) {
            tracks.filter(c => c.kind === 'subtitles' || c.kind === 'captions').forEach(c => c.mode = 'disabled')
            caption.mode = captions ? 'hidden' : 'showing'
            show(!captions)
          }
        }}><Captions/> Captions {captions ? 'on' : 'off'}</button>}
        <select aria-label="Playback speed" value={rate} onChange={e => { media.current!.playbackRate = Number(e.target.value) }}>
          {['0.5','0.75','1','1.25','1.5','2'].map(v => <option value={v} key={v}>{v}×</option>)}
        </select>
        {!!item.chapters?.length && <select aria-label="Chapters" value={chapter?.[0] ?? 0}
          onChange={e => seek(Number(e.target.value))}>
          {item.chapters.map(([a,title]) => <option key={a} value={a}>{clock(a)} · {title}</option>)}
        </select>}
      </div>
      <CookieActivity file={item.file} chapter={chapter?.[1]} time={Math.round(t * 1000) / 1000}/>
      <MathActivity file={item.file} chapter={chapter?.[1]} time={Math.round(t * 1000) / 1000}/>
    </div>
    {!!cues.length && <aside>
      <h3><FileText size={17}/> Transcript</h3>
      <div className="cue-list" ref={list}>{cues.map(([a,,text],i) =>
        <button key={i} onClick={() => seek(a)} aria-current={i === active}>
          <span>{i === active ? <Play size={11} fill="currentColor"/> : clock(a)}</span><span>{text}</span>
        </button>)}</div>
    </aside>}
  </div>
}

function Notes({item}: {item: Item}) {
  const {data} = useSite()
  const markup = useMemo(() => {
    const md = new MarkdownIt({html:false, linkify:false})
    md.disable('image')
    const open = md.renderer.rules.link_open ?? ((t,i,o,_env,r) => r.renderToken(t,i,o))
    md.renderer.rules.link_open = (tokens,i,options,env,self) => {
      const token = tokens[i]
      const raw = String(token.attrGet('href') || '')
      const path = new URL(raw, 'https://aru.invalid/' + item.file)
      if (path.origin === 'https://aru.invalid') {
        const file = decodeURIComponent(path.pathname.slice(1))
        const section = path.hash && file.endsWith('.html') ? '?lesson=' + encodeURIComponent(path.hash.slice(1)) : ''
        if (data.items.some(it => it.file === file)) token.attrSet('href', itemLink(file) + section)
        else { token.attrSet('href', file); token.attrSet('download', '') }
      } else {
        token.attrSet('target','_blank')
        token.attrSet('rel','noopener noreferrer')
      }
      return open(tokens,i,options,env,self)
    }
    return md.render(item.text || '')
  }, [item, data])
  return <article className="prose" dangerouslySetInnerHTML={{__html:markup}}/>
}

function Specimen({item}: {item: Item}) {
  const name = item.file.split('.')[0].replace('Aru-','')
  const [value, set] = useState(name === 'Count' ? 'zi-zo ba zi ge zu-za' : name === 'Field' ? 'a i u e o ɭ ɾ' : 'i mi-mu u.')
  return <div className="specimen">
    <label>Try the {name} hand
      <input value={value} onChange={e => set(e.target.value)} maxLength={80} spellCheck="false"/>
    </label>
    <div style={{fontFamily:'Aru' + name}}>{value}</div>
  </div>
}

export function Viewer() {
  const {data, current} = useSite()
  const [item] = useState(() => data.items.find(i => i.file === current.key))
  if (!item) return <Missing/>
  const related = data.items.filter(i => i.thread === item.thread && i.file !== item.file)
    .sort((a,b) => Number(a.kind === item.kind) - Number(b.kind === item.kind)).slice(0,4)
  const media = ['Audio','Film'].includes(item.kind)
  const isOffer = item.file.startsWith('Aru-Can-I-Talk-to-It')
  const sources = item.file.startsWith('Ro-wa') ? 'Ro-wa.md' : item.thread === 'music' ? 'Voices.md'
    : item.file === 'Lakeshore.mp3' ? 'site/Guide.md' : 'CREDITS.md'
  return <div className={'wrap page viewer theme-' + item.thread}>
    <header>
      <div className="spread">
        <a href={threadLink(item.thread)} className="back"><ArrowLeft size={16}/> {threadName(item.thread)}</a>
        <Save id={itemLink(item.file)} title={item.title} label/>
      </div>
      <h1>{item.title}</h1>
      <p>{item.note}</p>
    </header>
    {item.kind === 'Tool' ? <Tool item={item}/>
      : media ? <Player item={item}/>
      : item.kind === 'Notes' ? <Notes item={item}/>
      : item.kind === 'Book' ? <div className="pdf">
          <a className="button" href={item.file} target="_blank" rel="noreferrer">Read the PDF <ArrowUpRight size={17}/></a>
          <object type="application/pdf" data={item.file} aria-label={item.title}>
            <KindIcon kind="Book" size={56}/> Open the PDF above to read it in a separate tab.
          </object>
        </div>
      : item.kind === 'Font' ? <Specimen item={item}/>
      : item.kind === 'Print' ? <img className="print" src={item.file} alt={item.title}/>
      : item.kind === 'Data' ? <a href={item.file === 'Readings.tsv' ? '#dictionary?mode=readings' : '#dictionary'}
        className="button"><Glyph>a</Glyph> Open the dictionary</a>
      : null}
    {isOffer && <div className="actions">
      <a className="button" href={itemLink('Program.html') + '?lesson=offer'}>Run the film’s program <ArrowUpRight size={17}/></a>
      <a className="text-link" href={itemLink(item.file.endsWith('-Phone.mp4') ? 'Aru-Can-I-Talk-to-It.mp4' : 'Aru-Can-I-Talk-to-It-Phone.mp4')}>
        {item.file.endsWith('-Phone.mp4') ? 'Watch in widescreen' : 'Watch the phone cut'} <ArrowUpRight/></a>
    </div>}
    {item.file === 'Aru-Files.html' && <div className="actions">
      <a className="text-link" href={itemLink('The-Cookie-Loop.mp4')}>Watch The Cookie Loop <ArrowUpRight/></a>
    </div>}
    <Files item={item}/>
    {media && <div className="actions">
      <a className="text-link" href={itemLink(sources)}>Voices and sources <ArrowUpRight/></a>
    </div>}
    {!!related.length && <section>
      <SectionHead title="Keep exploring" to={threadLink(item.thread)} action="Full thread"/>
      <ItemList items={related} showThread={false}/>
    </section>}
  </div>
}
