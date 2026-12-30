import { useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, Check, ChevronRight, RefreshCw, Search, X } from 'lucide-react'
import { useFilter } from './hooks'
import { allThreads, clock, fold, href, inThread, itemLink, matches, threadLink, threadName, useSite, wordLink, type Catalog, type Entry } from './model'
import { Choices, Empty, Filter, Fold, Glyph, ItemList, KindIcon, News, PageHead, Save, SectionHead, ThreadMenu } from './ui'

export function Library() {
  const {data} = useSite()
  const [kind, type] = useFilter('kind')
  const [thread, branch] = useFilter('thread')
  const [query, change] = useFilter('q')
  const [sort, order] = useFilter('sort', 'guide')
  const list = data.items.filter(item => (!thread || inThread(item, thread, data)) && (!kind || item.kind === kind)
    && matches(query, item.title, item.note, item.file, item.thread, item.kind, ...item.extras.map(e => e.file)))
  const dates = new Map([...data.updates].reverse().map(n => [n.file, n.date]))
  if (sort === 'new') list.sort((a,b) => (dates.get(b.file) || '').localeCompare(dates.get(a.file) || ''))
  if (sort === 'name') list.sort((a,b) => a.title.localeCompare(b.title))
  const kinds = [...new Set(data.items.map(item => item.kind))]
  return <div className="wrap page">
    <PageHead title="Library" desc="Open a lesson, play a recording, or take a book or score with you."/>
    <div className="controls">
      <Filter value={query} change={change} hint="Search the library"/>
      <ThreadMenu value={thread} choose={branch}/>
      <select aria-label="Filter by format" value={kind} onChange={e => type(e.target.value)}>
        <option value="">All formats</option>
        {kinds.map(k => <option key={k}>{k}</option>)}
      </select>
      <select aria-label="Sort library" value={sort} onChange={e => order(e.target.value)}>
        <option value="guide">Suggested order</option>
        <option value="new">Latest updates</option>
        <option value="name">Title A–Z</option>
      </select>
    </div>
    <p className="count" aria-live="polite">{list.length} {list.length === 1 ? 'resource' : 'resources'}</p>
    {list.length ? <Fold key={[kind, thread, query, sort].join('|')} count={list.length} limit={16}>
      {cap => <ItemList items={list.slice(0, cap)}/>}
    </Fold> : <Empty reset={() => {change(''); type(''); branch('')}}>No resources match those filters.</Empty>}
  </div>
}

export function Updates() {
  const {data, check, checked, sync} = useSite()
  const [thread, choose] = useFilter('thread')
  const notes = data.updates.filter(n => !thread || n.thread === thread)
  return <div className="wrap page">
    <PageHead title="Updates" desc="New work from the Aru threads, most recent first."
      actions={<button className="button outline" onClick={() => check()} disabled={sync === 'busy'}>
        <RefreshCw size={17} className={sync === 'busy' ? 'spin' : ''}/>{sync === 'busy' ? 'Checking…' : 'Check for updates'}
      </button>}/>
    <div className="sync-state" role="status">{sync === 'error'
      ? <>The last check failed. Showing the most recent copy.</>
      : <><Check size={16}/> Checked at {checked.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}. Checks every minute while this page is visible.</>}
      {location.protocol === 'file:' && <span>Reading this folder’s edition.</span>}
    </div>
    <Choices label="Show updates from" choices={[[ '', 'All threads' ], ...allThreads(data).map(id => [id, threadName(id)] as [string,string])]}
      value={thread} choose={choose}/>
    {notes.length ? <Fold count={notes.length} key={thread} noun="updates">
      {cap => <News notes={notes.slice(0, cap)}/>}
    </Fold> : <Empty>No updates here yet.</Empty>}
  </div>
}

export function Saved() {
  const {saved, data, words} = useSite()
  const items = saved.flatMap(v => data.items.filter(i => v === itemLink(i.file)))
  const entries = saved.flatMap(v => words.filter(w => v === wordLink(w.key)))
  const unknown = saved.filter(v => !entries.some(w => v === wordLink(w.key)) && !items.some(i => v === itemLink(i.file)))
  return <div className="wrap page">
    <PageHead title="Saved" desc="Your collection of words and resources lives in this browser." />
    {!saved.length && <Empty>
      <h2>Start your collection</h2>
      <p>Use the bookmark beside any word, film or lesson.</p>
      <div className="actions"><a href="#dictionary" className="text-link">Look up a word <ArrowRight/></a>
        <a href="#library" className="text-link">Visit the library <ArrowRight/></a></div>
    </Empty>}
    {entries.length > 0 && <section>
      <SectionHead title="Words" to="#dictionary" action="Dictionary"/>
      <div className="word-list">{entries.map(w => <div key={w.key}>
        <a href={wordLink(w.key)}><Glyph>{w.key}</Glyph><b>{w.key}</b><span>{w.en}</span></a>
        <Save id={wordLink(w.key)} title={w.key}/>
      </div>)}</div>
    </section>}
    {items.length > 0 && <section><SectionHead title="Resources" to="#library" action="Full library"/><ItemList items={items}/></section>}
    {unknown.map(v => <p key={v}>Unavailable in this edition <Save id={v} title={v} label/></p>)}
  </div>
}

type Hit = { url: string; title: string; hint: string; kind: string; glyph?: string }
function resultsFor(query: string, data: Catalog, words: Entry[]): Hit[] {
  const q = fold(query)
  const hits: Hit[] = []
  if (!q) {
    for (const id of allThreads(data)) {
      hits.push({url: threadLink(id), title: threadName(id), hint: 'Explore thread', kind: 'Tool'})
    }
    hits.push(...['mi-mu', 'wa', 'mi-gu'].flatMap(key => words.filter(w => w.key === key)
      .map(w => ({url: wordLink(key), title: w.en, hint: key, glyph: key, kind: 'Word'}))))
    return hits
  }

  for (const l of data.letters.filter(v => [v.key, v.ipa].includes(q))) {
    hits.push({url: href('alphabet',l.key), title: l.key + ' · ' + l.meaning, hint: l.name, kind:'Letter', glyph:l.key})
  }
  const dict = words.filter(w => matches(q, w.en, w.key, w.ipa)).map(w => ({
    url: wordLink(w.key), title: w.key, hint: w.en, glyph: w.key, kind: 'Word',
    exact: w.key === q || fold(w.en).split(' · ').includes(q),
  }))
  hits.push(...dict.filter(h => h.exact))
  for (const item of data.items.filter(i => matches(q, i.title, i.note, i.thread, i.file, i.kind)).slice(0,10)) {
    hits.push({url: itemLink(item.file), title: item.title, hint: threadName(item.thread) + ' · ' + item.kind, kind: item.kind})
  }
  hits.push(...dict.filter(h => !h.exact).slice(0,5))
  if (dict.length > 5) hits.push({url: '#dictionary?q=' + encodeURIComponent(query), title: 'All matching words',
    hint: dict.length + ' entries', kind:'Book'})
  const rows = data.readings.filter(r => matches(q,r.en,r.key,r.lesson))
  if (rows.length) hits.push({url: '#dictionary?mode=readings&q=' + encodeURIComponent(query),
    title: rows[0].key, hint: rows[0].en + (rows.length > 1 ? ' · ' + rows.length + ' examples' : ''), kind:'Book'})
  for (const item of data.items) {
    const cue = item.cues?.find(c => matches(q, c[2]))
    if (cue) hits.push({url:itemLink(item.file, cue[0]), title:cue[2],
      hint: item.title + ' · ' + clock(cue[0]), kind:item.kind})
  }
  return hits
}

export function SearchDialog({close}: {close: () => void}) {
  const {data, words} = useSite()
  const [query, set] = useState('')
  const [selected, highlight] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const hits = resultsFor(query, data, words)
  useEffect(() => {
    const d = dialog.current!
    d.showModal()
    input.current?.focus()
    return () => d.close()
  }, [])
  useEffect(() => {
    dialog.current?.querySelector('#hit-' + selected)?.scrollIntoView({block:'nearest'})
  }, [selected])
  return <dialog className="search" aria-label="Search Aru" ref={dialog} onCancel={close} onClick={e => {
    if (e.target === e.currentTarget) close()
  }}><div>
    <div className="filter">
      <Search size={22} />
      <input type="search" ref={input} aria-label="Search everywhere" placeholder="Search words, lessons, films…"
        autoComplete="off" spellCheck="false" value={query} onChange={e => { set(e.target.value); highlight(0) }}
        onKeyDown={e => {
          if (!hits.length) return
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            highlight((selected + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length)
          }
          if (e.key === 'Enter' && hits[selected]) {
            e.preventDefault()
            location.hash = hits[selected].url
            close()
          }
        }}/>
      <button className="icon" aria-label="Close search" onClick={close}><X size={20}/></button>
    </div>
    <div className="hit-list">
      <div className="mini" aria-live="polite">{query ? 'Search results' : 'Explore Aru'}</div>
      {hits.map((h,i) => <a id={'hit-' + i} href={h.url} key={h.url + i} onClick={close}
        onMouseEnter={() => highlight(i)} className={selected === i ? 'selected' : ''}>
        {h.glyph ? <Glyph>{h.glyph}</Glyph> : <KindIcon kind={h.kind}/>}
        <div><b>{h.title}</b><small>{h.hint}</small></div>
        <ChevronRight size={16}/>
      </a>)}
      {!hits.length && <Empty><BookOpen/> No matches yet. Try “love”, “count” or “song”.</Empty>}
    </div>
    <div className="key-hints"><span>↑ ↓ Navigate</span><span>Enter to open</span><span>Esc to close</span></div>
  </div></dialog>
}
