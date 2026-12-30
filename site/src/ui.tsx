import { useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Bookmark, ChevronRight, CirclePlay, CodeXml, Download,
  FileText, Headphones, ImageIcon, Music2, PanelsTopLeft, RotateCw, Search, Square, Table2, Type, Volume2, X } from 'lucide-react'
import { allThreads, clock, href, itemLink, stamp, threadLink, threadName, useSite, type Item, type Note } from './model'

const icons: Record<string, typeof BookOpen> = {
  Film: CirclePlay, Audio: Headphones, Tool: PanelsTopLeft, Book: BookOpen, Font: Type,
  Notes: FileText, Code: CodeXml, Print: ImageIcon, Score: Music2, Data: Table2,
}

export function KindIcon({kind, size = 21}: {kind: string; size?: number}) {
  const Icon = icons[kind] ?? Download
  return <Icon size={size} aria-hidden />
}

export function Brand() {
  return <a className="brand" href="#home" aria-label="Aru home">
    <img src="site/mark.svg" width="43" height="43" alt=""/>Aru
  </a>
}

export function Glyph({children}: {children: string}) {
  return <span className="glyph" aria-hidden data-glyph={children}/>
}

export function Cover({id}: {id: string}) {
  return <div className={'cover theme-' + id} aria-hidden />
}

export function Save({id, title, label = false}: {id: string; title: string; label?: boolean}) {
  const {saved, save} = useSite()
  const on = saved.includes(id)
  const hint = on ? (label ? 'Saved · remove ' : 'Remove ') + title + ' from saved' : 'Save ' + title
  return <button className={'icon save' + (label ? ' with-text' : '')} onClick={() => save(id)}
    title={hint} aria-label={hint} aria-pressed={on}>
    <Bookmark size={19} fill={on ? 'currentColor' : 'none'} />{label && (on ? 'Saved' : 'Save')}
  </button>
}

export function Listen({path, label, title}: {path: string; label?: string; title: string}) {
  const {playing, play} = useSite()
  const on = playing === path
  const hint = (on ? 'Stop' : label || 'Hear') + ' ' + title
  return <button className={'listen icon' + (label ? ' with-text' : '')} aria-label={hint} title={hint}
    aria-pressed={on} onClick={() => play(path)}>
    {on ? <Square size={15} fill="currentColor" /> : <Volume2 size={19} />}
    {label && (on ? 'Stop' : label)}
  </button>
}

export function SectionHead({title, to, action}: {title: string; to?: string; action?: string}) {
  return <div className="section-head">
    <h2>{title}</h2>
    {to && <a className="text-link" href={to}>{action}<ArrowRight size={17} /></a>}
  </div>
}

export function PageHead({title, desc, back, actions}: {
  title: string; desc?: string; back?: [string, string]; actions?: ReactNode
}) {
  return <header className="page-head">
    {back && <a className="back" href={back[0]}><ArrowLeft size={16} />{back[1]}</a>}
    <div className="spread">
      <div><h1>{title}</h1>{desc && <p>{desc}</p>}</div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  </header>
}

export function ThreadMenu({value, choose}: {value: string; choose: (v: string) => void}) {
  const {data} = useSite()
  return <select value={value} aria-label="Filter by thread" onChange={e => choose(e.target.value)}>
    <option value="">All threads</option>
    {allThreads(data).map(id => <option value={id} key={id}>{threadName(id)}</option>)}
  </select>
}

export function Filter({value, change, hint}: {value: string; change: (v: string) => void; hint: string}) {
  return <div className="filter">
    <Search size={19} aria-hidden/>
    <input type="search" value={value} onChange={e => change(e.target.value)} aria-label={hint}
      placeholder={hint} autoComplete="off" spellCheck="false"/>
    {value && <button className="icon" aria-label="Clear search" onClick={e => {
      e.currentTarget.parentElement?.querySelector('input')?.focus()
      change('')
    }}><X size={16} /></button>}
  </div>
}

export function Choices({value, choices, choose, label}: {
  value: string; choices: [string, string][]; choose: (v: string) => void; label: string
}) {
  return <div className="choices" role="group" aria-label={label}>{choices.map(([v, name]) =>
    <button key={v} onClick={() => choose(v)} aria-pressed={v === value}>{name}</button>)}</div>
}

export function Empty({children, reset}: {children: ReactNode; reset?: () => void}) {
  return <div className="empty">
    <Glyph>a</Glyph><div>{children}</div>
    {reset && <button className="text-link" onClick={reset}>Clear filters <RotateCw size={16} /></button>}
  </div>
}

export function Fold({count, noun = 'items', limit = 12, children}: {
  count: number; noun?: string; limit?: number; children: (size: number) => ReactNode
}) {
  const [cap, setCap] = useState(limit)
  return <>
    {children(cap)}
    {count > cap && <div className="load">
      <button className="button outline" onClick={() => setCap(n => n + limit)}>
        Show {Math.min(limit, count - cap)} more {noun}
      </button>
      <span>{cap} of {count}</span>
    </div>}
  </>
}

export function FilmCard({item}: {item: Item}) {
  return <article className="film-card">
    <a href={itemLink(item.file)}>
      <div className="poster">
        {item.poster ? <img src={item.poster} alt="" loading="lazy" /> : <Cover id={item.thread}/>}
        <CirclePlay size={35} aria-hidden />
        {item.duration && <span>{clock(Math.round(item.duration))}</span>}
      </div>
      <h3>{item.title}</h3>
    </a>
    <Save id={itemLink(item.file)} title={item.title}/>
  </article>
}

export function ItemList({items, showThread = true}: {items: Item[]; showThread?: boolean}) {
  return <div className="item-list">
    {items.map(item => <article className={'resource theme-' + item.thread} key={item.file}>
      <a href={itemLink(item.file)}>
        {item.poster ? <img className="thumbnail" src={item.poster} loading="lazy" alt="" />
          : <span className="thumbnail"><KindIcon kind={item.kind} size={25} /></span>}
        <div className="description">
          <div className="mini">{showThread && <>{threadName(item.thread)} <span>·</span> </>}{item.kind}
            {item.duration && <> <span>·</span> {clock(Math.round(item.duration))}</>}</div>
          <h3>{item.title}</h3>
          <p>{item.note}</p>
        </div>
        <ChevronRight className="end" size={18} />
      </a>
      <Save id={itemLink(item.file)} title={item.title}/>
    </article>)}
  </div>
}

export function News({notes}: {notes: Note[]}) {
  return <div className="news">
    {notes.map(note => <article key={note.thread + note.date + note.file} className={'theme-' + note.thread}>
      <div>
        <a className="thread-tag" href={threadLink(note.thread)}>{threadName(note.thread)}</a>
        <time dateTime={note.date} title={stamp(note.date, true)}>{stamp(note.date)}</time>
      </div>
      <a className="note-link" href={itemLink(note.file)}>
        <div><h3>{note.title}</h3><p>{note.note}</p></div>
        <ArrowRight size={20} />
      </a>
    </article>)}
  </div>
}

export function Missing() {
  return <div className="wrap page">
    <PageHead title="We couldn’t find this page" desc="The link may belong to a different edition."/>
    <a href={href('library')} className="button">Browse the library <ArrowRight size={16}/></a>
  </div>
}
