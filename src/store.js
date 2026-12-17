import Dexie from 'dexie'
import { create } from 'zustand'
import { defaults, migrate, uid, day } from './core.js'

const db = new Dexie('aoe4-training-desk-v2')
db.version(1).stores({ workspace: 'id' })
let queue = Promise.resolve(),
  revision,
  pending = 0
const channel =
  typeof BroadcastChannel === 'function' ? new BroadcastChannel('aoe4-desk-versions') : null
const conflict =
  'Another tab saved newer data. Export this copy before reloading. Your newer records are protected.'
function history(row, reason, force = false) {
  const list = row?.history || []
  if (!row || (!force && Date.now() - (list[0]?.at || 0) < 15 * 60 * 1000)) return list
  return [{ at: Date.now(), reason, data: row.data }, ...list].slice(0, 6)
}
const status = (row) => ({ history: row.history || [], savedAt: row.at || Date.now() })
export function exportData(data, title = 'backup') {
  const a = document.createElement('a'),
    u = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  a.href = u
  a.download = 'aoe4-' + title + '-' + day() + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(u), 1500)
}
async function commit(data, reason, force) {
  const row = await db.transaction('rw', db.workspace, async () => {
    const previous = await db.workspace.get('main')
    if (previous?.revision !== revision) throw Error(conflict)
    const updated = {
      id: 'main',
      data,
      at: Date.now(),
      revision: uid(),
      history: history(previous, reason, force),
    }
    await db.workspace.put(updated)
    return updated
  })
  revision = row.revision
  channel?.postMessage(revision)
  return status(row)
}
export const useDesk = create((set, get) => ({
  data: defaults(),
  ready: false,
  error: '',
  history: [],
  saving: false,
  savedAt: null,
  stale: false,
  async init() {
    try {
      const row = await db.transaction('rw', db.workspace, async () => {
        const stored = await db.workspace.get('main')
        revision = stored?.revision
        const old = stored ? null : localStorage.getItem('aoe4-desk-v1')
        const raw = stored?.data ?? (old ? JSON.parse(old) : defaults())
        const data = migrate(raw)
        if (stored?.revision && raw.version === 4) return { ...stored, data }
        const next = {
          id: 'main',
          data,
          at: Date.now(),
          revision: uid(),
          history: stored || old ? history({ data: raw }, 'Before v4 upgrade', true) : [],
        }
        await db.workspace.put(next)
        return next
      })
      revision = row.revision
      if (channel)
        channel.onmessage = async () => {
          const current = await db.workspace.get('main')
          if (current?.revision !== revision && !pending) set({ stale: true, error: conflict })
        }
      set({ data: row.data, ready: true, ...status(row) })
    } catch (e) {
      set({ error: 'Could not load workspace. ' + e.message, ready: false })
    }
  },
  change(fn) {
    if (get().stale) return
    const data = fn(get().data)
    const prev = get().data
    const removed = ['matches', 'drills', 'builds', 'attempts', 'replayEvents'].some(
      (k) => data[k].length < prev[k].length,
    )
    pending++
    set({ data, saving: true })
    queue = queue.then(async () => {
      try {
        if (get().stale) return
        const saved = await commit(data, removed ? 'Before removal' : 'Automatic checkpoint', removed)
        set({ ...saved, error: '' })
      } catch (e) {
        set({
          stale: e.message === conflict,
          error: e.message === conflict ? conflict : 'Save failed. Export a backup. ' + e.message,
        })
      } finally {
        pending--
        set({ saving: pending > 0 })
      }
    })
  },
  async restore(raw, reason = 'Before restore') {
    const data = migrate(raw)
    await queue
    if (get().stale) throw Error(conflict)
    const saved = await commit(data, reason, true)
    set({ ...saved, data, ready: true, error: '' })
  },
  async checkpoint() {
    await queue
    if (get().stale) throw Error(conflict)
    set(await commit(get().data, 'Manual checkpoint', true))
  },
}))
