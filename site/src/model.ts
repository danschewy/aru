import { createContext, useContext } from 'react'

export type Download = { file: string; size: number; fingerprint: string }
export type Cue = [number, number, string]
export type Item = Download & {
  title: string
  thread: string
  kind: string
  note: string
  extras: Download[]
  duration?: number
  poster?: string
  cues?: Cue[]
  chapters?: [number, string][]
  text?: string
}
export type Note = { file: string; thread: string; title: string; note: string; date: string }
export type Entry = { key: string; en: string; form: string; ipa: string }
export type Reading = { key: string; lesson: string; en: string }
export type Letter = {
  key: string
  name: string
  width: number
  strokes: string[]
  dot: [number, number] | null
  author: string
  ipa: string
  meaning: string
  sound: string
  feel: string
  draw: string
  reminder: string
}
export type Catalog = {
  items: Item[]
  updates: Note[]
  words: Entry[]
  readings: Reading[]
  letters: Letter[]
  revision: string
}
declare global {
  interface Window { aruCatalog?: Catalog }
}

export const threads = [
  { id: 'language', title: 'Language', short: 'Letters, sounds & writing', first: 'Write.html', action: 'Open the writing desk',
    intro: 'Say a greeting in three short breaths, then follow a sound from your mouth to the page.' },
  { id: 'numbers', title: 'Numbers', short: 'Counting & mathematics', first: 'Numbers.html', action: 'Try the calculator',
    intro: 'Count in groups of five. Each place has a name, a sound and a mark you can draw.' },
  { id: 'music', title: 'Music', short: 'Songs, voices & notation', first: 'Se-ro.html', action: 'Draw a melody',
    intro: 'Listen to two voices sing Mi-gu. A line on the score follows the voice from one syllable to the next.' },
  { id: 'code', title: 'Code', short: 'Programming & communication', first: 'Program.html', action: 'Open the code editor',
    intro: 'A program asks a question. Your answer determines which line runs next.' },
]

export function threadName(id: string) {
  return threads.find(t => t.id === id)?.title ?? id.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase())
}

export function allThreads(data: Catalog) {
  return [...new Set([...threads.map(t => t.id), ...data.items.map(i => i.thread), ...data.updates.map(u => u.thread)])]
}

export function inThread(item: Item, id: string, data: Catalog) {
  return item.thread === id || data.updates.some(u => u.thread === id && u.file === item.file)
}

// Proposals stay separate until the word list adopts them. Link each back to its source.
const proposals: (Entry & {source: string})[] = [
  {key: 'la-a', en: 'flower', ipa: 'la.a', form: 'proposal', source: 'Flower-wows.html'},
  {key: 'le-de', en: 'dawn', ipa: 'le.de', form: 'proposal', source: 'Light-and-time.html'},
  {key: 'le-do', en: 'dusk', ipa: 'le.do', form: 'proposal', source: 'Light-and-time.html'},
  {key: 'la-da-da', en: 'horse', ipa: 'la.da.da', form: 'proposal', source: 'Horse.html'},
  {key: 'me-wi', en: 'cup', ipa: 'me.wi', form: 'proposal', source: 'Objects.html'},
  {key: 'me-a', en: 'door', ipa: 'me.a', form: 'proposal', source: 'Objects.html'},
  {key: 'me-la-ti', en: 'bed', ipa: 'me.la.ti', form: 'proposal', source: 'Objects.html'},
]
export function proposalSource(key: string) { return proposals.find(p => p.key === key)?.source }
export function lexicon(words: Entry[]) {
  return [...words, ...proposals.filter(p => !words.some(w => w.key === p.key))].sort((a,b) => a.key.localeCompare(b.key))
}

export const spoken = new Set('a-ru a i-ti u-ya wa he he-pe-hi la-a la-ho wa-ta la-da-mi la-da-so mi-ki mi-gu mi-mu'.split(' '))
export function voice(name: string) {
  return 'site/words/' + name + '.mp3'
}

export function fold(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘]/g, "'").replace(/[–‑−]/g, '-').trim()
}

export function tokens(value: string): string[] {
  return fold(value).match(/[a-z]+(?:-[a-z]+)*/g) ?? []
}

export function matches(needle: string, ...haystack: string[]) {
  if (!needle.trim()) return true
  const text = fold(haystack.join(' '))
  return fold(needle).split(/\s+/).every(word => text.includes(word))
}

export function clock(time: number) {
  const secs = Math.max(0, Math.floor(time || 0))
  return Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')
}

export function stamp(date: string, time = false) {
  return new Date(date).toLocaleDateString('en-GB', time
    ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: 'numeric', month: 'short', year: 'numeric' })
}

export function size(bytes: number) {
  return bytes >= 1000000 ? (bytes / 1000000).toFixed(1) + ' MB' : Math.ceil(bytes / 1000) + ' KB'
}

export function href(page: string, key = '', start?: number) {
  return '#' + page + (key ? '/' + encodeURIComponent(key) : '') + (start !== undefined ? '/' + start : '')
}
export const itemLink = (file: string, start?: number) => href('item', file, start)
export const wordLink = (word: string) => href('word', word)
export const threadLink = (thread: string) => href('thread', thread)

export function route() {
  const [path, query] = location.hash.slice(1).split('?')
  const [page, slug = '', t] = path.split('/')
  let key = ''
  try { key = decodeURIComponent(slug) } catch { /* malformed link */ }
  return { page: page || 'home', key, time: t && /^\d+(\.\d+)?$/.test(t) ? Number(t) : undefined,
    query: new URLSearchParams(query), path }
}

export type Route = ReturnType<typeof route>

export function readStore<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem('aru:' + key) || 'null') ?? fallback }
  catch { return fallback }
}

export function writeStore<T>(key: string, value: T) {
  try { localStorage.setItem('aru:' + key, JSON.stringify(value)); return true }
  catch { return false }
}

type AppState = {
  data: Catalog
  words: Entry[]
  current: Route
  saved: string[]
  save: (url: string) => void
  notice: (message: string) => void
  playing: string
  play: (path?: string) => void
  check: () => void
  sync: 'ok' | 'busy' | 'error'
  checked: Date
  hasNew: boolean
  find: () => void
}
export const Site = createContext<AppState | null>(null)
export function useSite() {
  const value = useContext(Site)
  if (!value) throw new Error('Missing Aru website context.')
  return value
}
