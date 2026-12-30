import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight, Bookmark, Menu, Search, X } from 'lucide-react'
import { Site, href, itemLink, lexicon, readStore, threadName, useSite, writeStore, type Catalog, type Route } from './model'
import { useCatalog, usePreviewAudio, useRoute } from './hooks'
import { Brand, Missing } from './ui'
import { Home } from './Home'
import { Library, Saved, SearchDialog, Updates } from './Browse'
import { Alphabet, Dictionary, Word } from './Words'
import { Thread } from './Threads'
import { Viewer } from './Viewer'

const links = [
  ['home', 'Explore'], ['alphabet', 'Alphabet'], ['dictionary', 'Dictionary'],
  ['library', 'Library'], ['updates', 'Updates'],
]
const names: Record<string,string> = Object.fromEntries([...links, ['saved', 'Saved'], ['learn', 'First steps']])

function Header() {
  const {current, find, saved, hasNew} = useSite()
  const [menu, open] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => open(false), [current])
  useEffect(() => {
    if (!menu) return
    const dismiss = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { open(false); toggle.current?.focus() }
    }
    const outside = (e: Event) => { if (!(e.target as Element).closest('.header')) open(false) }
    document.addEventListener('keydown', dismiss)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('keydown', dismiss)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [menu])
  const active = ({word:'dictionary', item:'library', thread:'home', learn:'home'} as Record<string,string>)[current.page] ?? current.page
  return <header className="header">
    <div className="wrap">
      <Brand/>
      <nav className={menu ? 'menu open' : 'menu'} id="main-nav" aria-label="Main">
        {links.map(([page, label]) => <a key={page} href={href(page)} aria-current={page === active ? 'page' : undefined}
          onClick={() => open(false)}>
          {label}{page === 'updates' && hasNew && <i className="dot" aria-label="New updates"/>}
        </a>)}
      </nav>
      <div className="utilities">
        <button className="search-button" onClick={() => { open(false); find() }} aria-label="Search Aru">
          <Search size={18}/><span>Search Aru</span><kbd>/</kbd>
        </button>
        <a className="icon bookmark" href="#saved" aria-label={'Saved items (' + saved.length + ')'} title="Saved items">
          <Bookmark size={21} fill={current.page === 'saved' ? 'currentColor' : 'none'} />
          {!!saved.length && <i className="dot"/>}
        </a>
        <button className="icon menu-toggle" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu}
          ref={toggle} aria-controls="main-nav" onClick={() => open(!menu)}>{menu ? <X/> : <Menu/>}</button>
      </div>
    </div>
  </header>
}

function Footer() {
  return <footer className="footer">
    <div className="wrap">
      <Brand/>
      <nav aria-label="About Aru">
        <a href={itemLink('site/Guide.md')}>About Aru</a>
        <a href={itemLink('INVENTORY.md')}>Language notes</a>
        <a href={itemLink('CREDITS.md')}>Voice credits</a>
        <a href={itemLink('Voices.md')}>Music credits</a>
        <a href="site/notices.txt" target="_blank" rel="noreferrer">Software</a>
        <a href="https://github.com/danschewy/aru" target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={13}/></a>
      </nav>
      <p>Aru is a language in development. Its associations are invitations to explore. Your saved items stay in this browser.</p>
    </div>
  </footer>
}

function showPage({page}: Route) {
  switch (page) {
    case 'home': return <Home/>
    case 'alphabet': return <Alphabet/>
    case 'dictionary': return <Dictionary/>
    case 'word': return <Word/>
    case 'library': return <Library/>
    case 'updates': return <Updates/>
    case 'thread': case 'learn': return <Thread/>
    case 'item': return <Viewer/>
    case 'saved': return <Saved/>
    default: return <Missing/>
  }
}

function App({seed}: {seed: Catalog}) {
  const current = useRoute()
  const [message, setMessage] = useState('')
  const timeout = useRef<ReturnType<typeof setTimeout>>()
  const notice = useCallback((text: string) => {
    clearTimeout(timeout.current)
    setMessage(text)
    timeout.current = setTimeout(() => setMessage(''), 3200)
  }, [])
  const {data, check, sync, checked, markRead, hasNew} = useCatalog(seed, notice)
  const {playing, play} = usePreviewAudio(notice)
  const words = useMemo(() => lexicon(data.words, data.proposals), [data.words, data.proposals])
  const [saved, setSaved] = useState(() => {
    const ids = readStore<string[]>('saved', [])
    return Array.isArray(ids) ? ids.filter(n => typeof n === 'string') : []
  })
  const save = (id: string) => {
    const on = saved.includes(id)
    const next = on ? saved.filter(v => v !== id) : [id, ...saved]
    setSaved(next)
    const persistent = writeStore('saved', next)
    notice(on ? 'Removed from saved items.' : persistent ? 'Saved in this browser.' : 'Saved for this visit only.')
  }
  const [search, open] = useState(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing || e.defaultPrevented || e.altKey || search) return
      const typing = (e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]')
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
        e.preventDefault()
        open(true)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [search])
  useEffect(() => {
    if (current.page === 'updates') markRead()
  }, [current.page, markRead])

  const {page, key, path} = current
  const screen = page === 'alphabet' ? 'alphabet' : path
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)
  useLayoutEffect(() => {
    play()
    open(false)
    if (!first.current) {
      main.current?.focus({preventScroll: true})
      window.scrollTo({top: history.state?.scroll ?? 0, behavior:'instant'})
    }
    first.current = false
  }, [screen, play])
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    let raf = 0
    const track = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        try { history.replaceState({scroll: window.scrollY}, '') } catch { /* local file */ }
      })
    }
    window.addEventListener('scroll', track, {passive:true})
    return () => { window.removeEventListener('scroll', track); cancelAnimationFrame(raf) }
  }, [])
  useEffect(() => {
    const title = page === 'item' ? data.items.find(i => i.file === key)?.title
      : page === 'thread' ? threadName(key) : page === 'word' ? key : names[page]
    document.title = page === 'home' ? 'Aru · A living language' : (title || 'Explore') + ' · Aru'
  }, [page, key, data])
  return <Site.Provider value={{data, words, current, save, saved, notice, playing, play, check, sync, checked, hasNew, find: () => open(true)}}>
    <a className="skip" href="#main" onClick={e => { e.preventDefault(); main.current?.focus() }}>Skip to content</a>
    <Header/>
    <main id="main" ref={main} tabIndex={-1}><div key={screen}>{showPage(current)}</div></main>
    <Footer/>
    {search && <SearchDialog close={() => open(false)} />}
    <div className="notice" role="status">{message}</div>
  </Site.Provider>
}

if (window.aruCatalog) {
  createRoot(document.getElementById('root')!).render(<App seed={window.aruCatalog}/>)
}
