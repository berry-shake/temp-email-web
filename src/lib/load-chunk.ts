import { lazy, type ComponentType } from 'react'
import { readJson, writeJson } from '@/store/storage'

const KEY = 'tm-chunk-reload'
const WINDOW_MS = 60_000
const DELAYS = [1000, 3000, 8000]

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Runs a dynamic import. After a deploy, a page that is still open asks for files that no longer exist: reload to get the
 * new version (at most three times a minute, waiting longer each time) while the caller keeps showing its loading state.
 * The error goes through when that cannot help: offline, still failing, or the user has moved to another page meanwhile.
 */
export async function loadChunk<T>(loader: () => Promise<T>): Promise<T> {
  try {
    return await loader()
  } catch (error) {
    const saved = readJson(sessionStorage, KEY, { start: 0, attempt: 0 })
    const { start, attempt } = Date.now() - saved.start < WINDOW_MS ? saved : { start: Date.now(), attempt: 0 }
    if (attempt >= DELAYS.length) throw error
    const { pathname } = window.location
    await sleep(DELAYS[attempt])
    // Reloading while offline would replace the app with the browser's error page
    const online = await fetch('/', { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok, () => false)
    if (!online || window.location.pathname !== pathname) throw error
    writeJson(sessionStorage, KEY, { start, attempt: attempt + 1 })
    // Without the counter this could reload forever
    if (readJson(sessionStorage, KEY, { attempt: 0 }).attempt !== attempt + 1) throw error
    window.location.reload()
    return new Promise<never>(() => {})
  }
}

/** `React.lazy` that survives a deploy, see {@link loadChunk}. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- same constraint as React.lazy
export const lazyChunk = <C extends ComponentType<any>>(loader: () => Promise<{ default: C }>) => lazy(() => loadChunk(loader))
