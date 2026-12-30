import { useCallback, useEffect, useRef, useState } from 'react'
import { readStore, route, writeStore, useSite, type Catalog } from './model'

export function useRoute() {
  const [current, set] = useState(route)
  useEffect(() => {
    const changed = () => set(route())
    addEventListener('hashchange', changed)
    return () => removeEventListener('hashchange', changed)
  }, [])
  return current
}

// Persist filters in the current history entry. Keystrokes should not add Back steps.
export function useFilter(key: string, initial = '') {
  const {current} = useSite()
  const [value, set] = useState(() => current.query.get(key) ?? initial)
  useEffect(() => set(current.query.get(key) ?? initial), [current, initial, key])
  function change(next: string) {
    set(next)
    const {path, query} = route()
    if (!next || next === initial) query.delete(key)
    else query.set(key, next)
    try { history.replaceState(history.state, '', '#' + path + (query.size ? '?' + query : '')) }
    catch { /* Some offline readers restrict the history API. */ }
  }
  return [value, change] as const
}

export function usePreviewAudio(notice: (message: string) => void) {
  const player = useRef<HTMLAudioElement>()
  const [playing, set] = useState('')
  const play = useCallback((path?: string) => {
    const same = player.current?.getAttribute('src') === path
    player.current?.pause()
    player.current = undefined
    set('')
    if (!path || same) return
    const clip = new Audio(path)
    player.current = clip
    const release = () => {
      if (player.current === clip) {
        player.current = undefined
        set('')
      }
    }
    clip.onended = release
    set(path)
    clip.play().catch(() => {
      if (player.current === clip) {
        release()
        notice('The recording could not play. Check your connection and try again.')
      }
    })
  }, [notice])
  useEffect(() => () => { player.current?.pause() }, [])
  return {playing, play}
}

export function useCatalog(seed: Catalog, notice: (message: string) => void) {
  const [data, set] = useState(seed)
  const [checked, setChecked] = useState(() => new Date())
  const [sync, setSync] = useState<'ok' | 'busy' | 'error'>('ok')
  const [seen, setSeen] = useState(() => readStore('seen', ''))
  const pending = useRef(false)
  const last = data.updates[0]?.date || ''
  const markRead = useCallback(() => {
    setSeen(last)
    writeStore('seen', last)
  }, [last])

  // The web edition checks a tiny revision file first. A local file cannot fetch
  // JSON, so the offline folder can also update via a regular script tag.
  const check = useCallback(async (manual = true) => {
    if (pending.current || (!manual && document.hidden)) return
    pending.current = true
    if (manual) setSync('busy')
    const controller = new AbortController()
    const {signal} = controller
    const timer = setTimeout(() => controller.abort(), 15000)
    const script = document.createElement('script')
    try {
      const file = location.protocol === 'file:'
      let revision: string | undefined
      if (!file) {
        const response = await fetch('site/version.json', {cache:'no-cache', signal})
        if (!response.ok) throw new Error('Edition unavailable')
        revision = (await response.json()).revision
        if (!revision || typeof revision !== 'string') throw new Error('Invalid revision')
      }
      if (revision !== data.revision) {
        const old = window.aruCatalog
        await new Promise<void>((resolve, reject) => {
          script.onload = () => resolve()
          script.onerror = reject
          signal.addEventListener('abort', reject, {once:true})
          script.src = 'site/catalog.js?v=' + encodeURIComponent(revision || Date.now().toString())
          document.head.appendChild(script)
        })
        const next = window.aruCatalog
        if (!next || next === old || !next.revision ||
            ![next.items, next.words, next.updates, next.letters, next.readings].every(Array.isArray) ||
            !next.letters.length || !next.words.length) throw new Error('Incomplete catalog')
        if (next.revision !== data.revision) {
          set(next)
          notice('The library has been updated.')
        } else if (manual) notice('You’re up to date.')
      } else if (manual) notice('You’re up to date.')
      setChecked(new Date())
      setSync('ok')
    } catch {
      setSync('error')
      if (manual) notice('Couldn’t check for updates. Your current edition is still here.')
    } finally {
      clearTimeout(timer)
      script.remove()
      pending.current = false
    }
  }, [data.revision, notice])

  useEffect(() => {
    const poll = () => check(false)
    const interval = setInterval(poll, 60000)
    document.addEventListener('visibilitychange', poll)
    window.addEventListener('online', poll)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', poll)
      window.removeEventListener('online', poll)
    }
  }, [check])
  return {data, check, sync, checked, markRead, hasNew: last > seen}
}
