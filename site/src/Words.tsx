import { useRef, useState, type PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Eraser, Pencil, Play, Undo2 } from 'lucide-react'
import { useFilter } from './hooks'
import { fold, href, itemLink, inCircle, matches, tokens, useSite, voice, wordLink, type Entry, type Letter, type Reading } from './model'
import { Choices, Empty, Filter, Fold, Glyph, Listen, Missing, PageHead, Save, SectionHead } from './ui'

function Pad({letter}: {letter: Letter}) {
  const [ink, setInk] = useState<string[]>([])
  const [demo, setDemo] = useState(0)
  const pointer = useRef<number | null>(null)
  function point(e: PointerEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM()!
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
    return Math.round(p.x) + ' ' + Math.round(p.y)
  }
  return <div className="pad">
    <svg className="paper" viewBox="0 0 1000 1000" role="img" aria-label={'Practice drawing the letter ' + letter.key}
      onPointerDown={e => {
        if (pointer.current !== null || e.button !== 0) return
        pointer.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        setDemo(0)
        const xy = point(e)
        setInk(list => [...list, 'M' + xy + ' L' + xy])
      }}
      onPointerMove={e => {
        if (pointer.current !== e.pointerId) return
        const xy = point(e)
        setInk(list => list.length ? [...list.slice(0,-1), list.at(-1) + ' L' + xy] : list)
      }}
      onLostPointerCapture={e => { if (pointer.current === e.pointerId) pointer.current = null }}>
      <path d="M500 0V1000M0 500H1000M0 175H1000M0 825H1000" stroke="var(--line)" strokeWidth="4" strokeDasharray="12 15"/>
      <g transform={'translate(' + (1000-letter.width)/2 + ' 45)'} strokeWidth="65" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {letter.strokes.map((d,i) => <path d={d} key={i} stroke="#dad8ca" />)}
        {letter.dot && <circle cx={letter.dot[0]} cy={letter.dot[1]} r="46" fill="#dad8ca"/>}
        {demo > 0 && <g key={demo} stroke="var(--sea)">
          {letter.strokes.map((d,i) => <path d={d} key={i} pathLength={1} className="draw" style={{animationDelay:i * .75 + 's'}}/>)}
          {letter.dot && <circle className="tap" cx={letter.dot[0]} cy={letter.dot[1]} r="46" fill="var(--red)" stroke="none"
            style={{animationDelay:letter.strokes.length * .75 + 's'}}/>}
        </g>}
      </g>
      <g stroke="var(--red)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="55" fill="none">
        {ink.map((d,i) => <path d={d} key={i}/>)}
      </g>
    </svg>
    <div className="pad-controls">
      <button className="text-link" onClick={() => {setDemo(n => n+1); setInk([])}}>
        <Play size={14} fill="currentColor"/>{demo ? 'Replay strokes' : 'Watch strokes'}
      </button>
      <button className="icon" aria-label="Undo last stroke" disabled={!ink.length} onClick={() => setInk(lines => lines.slice(0,-1))}>
        <Undo2 size={17}/>
      </button>
      <button className="icon" aria-label="Clear drawing" disabled={!ink.length && !demo}
        onClick={() => {setInk([]); setDemo(0)}}><Eraser size={17}/></button>
    </div>
  </div>
}

export function Alphabet() {
  const {data, current, play} = useSite()
  const at = Math.max(0, data.letters.findIndex(l => l.key === current.key))
  const letter = data.letters[at]
  const n = data.letters.length
  const nearby = (step: number) => data.letters[(at + step + n) % n]
  const selectLetter = (l: Letter) => ({
    href: href('alphabet', l.key),
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) play(l.sound)
    },
  })
  const samples = data.words.filter(w => w.key.startsWith(letter.key)).sort((a,b) => a.key.length - b.key.length).slice(0,4)
  return <div className="wrap page">
    <PageHead title="Alphabet" desc="Choose a letter, watch the pen, then trace the guide with your finger or pointer."
      actions={<a className="button outline" href={itemLink('Write.html')}><Pencil size={16}/> Writing desk</a>}/>
    <div className="alphabet">
      <div className="letter-card" aria-live="polite">
        <div className="letter-nav">
          <a aria-label="Previous letter" className="icon" {...selectLetter(nearby(-1))}><ArrowLeft size={18}/></a>
          <span className="mini">Letter {at+1} of {n}</span>
          <a aria-label="Next letter" className="icon" {...selectLetter(nearby(1))}><ArrowRight size={18}/></a>
        </div>
        <Pad key={letter.key} letter={letter}/>
        <div className="letter-summary">
          <div className="spread">
            <h2>{letter.key} <i>/{letter.ipa}/</i></h2>
            <Listen path={letter.sound} title={letter.key} label="Listen"/>
          </div>
          <p>{letter.name}</p>
          <h3>Say it</h3><p>{letter.feel}</p>
          <h3>Write it</h3><p>{letter.draw}</p>
          <h3>{letter.meaning}</h3><p>{letter.reminder}</p>
          <a className="muted small" href={itemLink('CREDITS.md')}>Voice · {letter.author}</a>
        </div>
      </div>
      <div className="letter-picker">
        <div className="letter-keys">
          {data.letters.map(l => <a key={l.key} {...selectLetter(l)} aria-label={'Letter ' + l.key}
            aria-current={letter.key === l.key ? 'true' : undefined}>
            <Glyph>{l.key}</Glyph><span>{l.key}</span>
          </a>)}
        </div>
        <div className="actions">
          <a className="text-link" href={itemLink('All-letters.mp3')}>Hear all {n} <ArrowRight/></a>
          <a className="text-link" href={itemLink('Listen.html')}>More sounds <ArrowRight/></a>
        </div>
      </div>
    </div>
    {!!samples.length && <section>
      <SectionHead title={'Words beginning with ' + letter.key} to={'#dictionary?q=' + letter.key} action="Dictionary"/>
      <WordList words={samples}/>
    </section>}
  </div>
}

function WordList({words}: {words: Entry[]}) {
  return <div className="word-list">
    {words.map(w => <div key={w.key}>
      <a href={wordLink(w.key)}>
        <Glyph>{w.key}</Glyph>
        <b>{w.key}{w.form === 'proposal' && <small>Proposed</small>}</b>
        <span>{w.en}</span>
      </a>
      {w.recorded && <Listen path={voice(w.key)} title={w.key}/>}
      <Save id={wordLink(w.key)} title={w.key}/>
    </div>)}
  </div>
}

function Examples({readings}: {readings: Reading[]}) {
  const {words} = useSite()
  return <div className="readings">{readings.map((row,i) => <article key={i}>
    <div className="mini">{row.lesson}</div>
    <Glyph>{row.key}</Glyph>
    <p>{row.key.split(/([a-zà-ž]+(?:-[a-zà-ž]+)*)/gi).map((token, index) =>
      index % 2 && words.some(w => w.key === fold(token)) ? <a href={wordLink(fold(token))} key={index}>{token}</a> : token
    )}</p>
    <p>{row.en}</p>
    <a className="small" href={inCircle(row.key)} aria-label={'Read in a circle · ' + row.key}>Read in a circle</a>
  </article>)}</div>
}

export function Dictionary() {
  const {data, words} = useSite()
  const [mode, show] = useFilter('mode','words')
  const [query, change] = useFilter('q')
  const [form, choose] = useFilter('form')
  const [lesson, group] = useFilter('lesson')
  const examples = mode === 'readings'
  const entries = words.filter(w => (!form || w.form === form) && matches(query,w.key,w.ipa,w.en))
  const q = fold(query)
  if (q) {
    const rank = (w: Entry) => w.key === q || fold(w.en).split(' · ').includes(q) ? 0
      : w.key.startsWith(q) || fold(w.en).startsWith(q) ? 1 : 2
    entries.sort((a,b) => rank(a) - rank(b))
  }
  const readings = data.readings.filter(r => (!lesson || r.lesson === lesson) && matches(query,r.key,r.en,r.lesson))
  const count = examples ? readings.length : entries.length
  return <div className="wrap page">
    <PageHead title="Dictionary" desc={data.words.length + ' words, ' + (words.length - data.words.length) + ' proposals and ' + data.readings.length + ' readings.'}
      actions={<a className="button outline" href={itemLink('Write.html')}><Pencil size={16}/> Writing desk</a>}/>
    <div className="controls">
      <Filter value={query} change={change} hint="Search Aru or English"/>
      {examples ? <select aria-label="Choose lesson" value={lesson} onChange={e => group(e.target.value)}>
        <option value="">All lessons</option>
        {[...new Set(data.readings.map(r => r.lesson))].map(l => <option key={l}>{l}</option>)}
      </select> : <select aria-label="Word form" value={form} onChange={e => choose(e.target.value)}>
        <option value="">All forms</option>
        {[...new Set(words.map(w => w.form))].map(f => <option key={f} value={f}>{f[0].toUpperCase()+f.slice(1)}s</option>)}
      </select>}
      <Choices label="Show" value={mode} choose={show} choices={[['words','Words'], ['readings','Readings']]}/>
    </div>
    <div className="spread count">
      <span aria-live="polite">{count} {examples ? (count === 1 ? 'reading' : 'readings') : (count === 1 ? 'word' : 'words')}</span>
      <div className="actions">
        <a href={examples ? 'Readings.tsv' : 'Words.tsv'} download>{examples ? 'Readings' : 'Word list'} · TSV</a>
        <a href={examples ? 'Aru-practice.tsv' : 'Aru-drafts.tsv'} download>{examples ? 'Practice' : 'Proposals'} · TSV</a>
      </div>
    </div>
    {count ? <Fold key={[mode,query,form,lesson].join('|')} count={count} limit={examples ? 12 : 32} noun={examples ? 'readings' : 'words'}>
      {cap => examples ? <Examples readings={readings.slice(0,cap)}/> : <WordList words={entries.slice(0,cap)}/>}
    </Fold> : <Empty reset={() => {change(''); choose(''); group('')}}>
      No {examples ? 'readings' : 'words'} match. Try a shorter spelling or another meaning.
    </Empty>}
  </div>
}

export function Word() {
  const {data, current, words} = useSite()
  const word = words.find(w => w.key === current.key)
  if (!word) return <Missing/>
  const source = word.source && data.items.find(i => i.file === word.source)
  const roots = word.key.split('-')
  const parts = word.parts?.split(' · ') ?? roots
  const readings = data.readings.filter(r => tokens(r.key).includes(word.key))
  const others = words.filter(w => w.key !== word.key && w.key.split('-').some(k => roots.includes(k))).slice(0,6)
  const letters = word.key.split('').filter(k => k !== '-').map(k => data.letters.find(l => l.key === k))
  return <div className="wrap page word-page">
    <header className="spread">
      <a href="#dictionary" className="back"><ArrowLeft size={16}/> Dictionary</a>
      <Save id={wordLink(word.key)} title={word.key} label/>
    </header>
    <section className="word-focus">
      <div><Glyph>{word.key}</Glyph></div>
      <div>
        <div className="mini">{word.form === 'proposal' ? 'Proposed word' : word.form}</div>
        <h1>{word.key}</h1>
        <h2>{word.en}</h2>
        <div className="actions"><span className="ipa">/{word.ipa}/</span>
          {word.recorded && <Listen path={voice(word.key)} title={word.key} label="Hear the word"/>}
        </div>
        {word.reminder && <p className="small muted">{word.reminder}</p>}
        {source && <a className="text-link" href={itemLink(source.file)}>{source.title} <ArrowRight/></a>}
        {parts.length > 1 && <div className="parts">{parts.map((r,i) => {
          const root = words.find(v => v.key === r)
          return root && <a key={i} href={wordLink(r)}><b>{r}</b> {root.en}</a>
        })}</div>}
      </div>
    </section>
    <section>
      <SectionHead title="Letter by letter" to="#alphabet" action="Alphabet"/>
      <div className="spell">
        {letters.map((l,i) => l && <div key={i}>
          <a href={href('alphabet', l.key)}><Glyph>{l.key}</Glyph><b>{l.key}</b><span>{l.meaning}</span></a>
          <Listen path={l.sound} title={'letter ' + l.key}/>
        </div>)}
      </div>
      <p className="small muted">These are individual reference sounds. The complete word has its own rhythm.</p>
    </section>
    {!!readings.length && <section>
      <SectionHead title="In context" to={'#dictionary?mode=readings&q=' + encodeURIComponent(word.key)} action="All readings"/>
      <Examples readings={readings.slice(0,4)}/>
    </section>}
    {!!others.length && <section><SectionHead title="Shared roots"/><WordList words={others}/></section>}
    <div className="actions">
      <a className="button" href={itemLink('Write.html')}><Pencil size={17}/> Try writing</a>
      <a className="text-link" href={inCircle(word.key)}>Read in a circle <ArrowRight/></a>
      <a className="text-link" href="#dictionary"><BookOpen size={16}/> Browse words</a>
    </div>
  </div>
}
