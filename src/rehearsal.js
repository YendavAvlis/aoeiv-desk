import { parseTime, parseSteps, uid, day } from './core.js'
import { DEFAULT_STEPS, CIVS } from './data.js'
export const resources = ['Food', 'Wood', 'Gold', 'Stone']
export const blank = () => ({
  buildId: 'template',
  ms: 0,
  start: null,
  marks: [],
  resources: [0, 0, 0, 0],
  slotId: '',
})
export const elapsed = (d, now = Date.now()) =>
  d.ms + (d.start === null ? 0 : Math.max(0, now - d.start))
export const toggleTimer = (d, now = Date.now()) =>
  d.start === null ? { ...d, start: now } : { ...d, ms: elapsed(d, now), start: null }
export function parseBuild(text) {
  return parseSteps(text).map((x) => {
    const m = x.text.match(/\s*\[([^\]]+)\]\s*$/)
    if (!m) return x
    const values = m[1].split(',').map((s) => s.trim())
    if (
      values.length !== 4 ||
      values.some((s) => !/^\d{1,3}$/.test(s)) ||
      !x.text.slice(0, m.index).trim()
    )
      throw Error('End a step with [food,wood,gold,stone] using four whole numbers.')
    return { ...x, text: x.text.slice(0, m.index).trim(), allocation: values.map(Number) }
  })
}
export const formatBuild = (steps) =>
  steps
    .map((x) => x.time + ' | ' + x.text + (x.allocation ? ' [' + x.allocation.join(',') + ']' : ''))
    .join('\n')
export const template = (civ) => ({
  id: 'template',
  civ,
  title: 'Opening fundamentals',
  patch: 'Practice template',
  steps: DEFAULT_STEPS.map(([time, text], i) => ({
    time,
    text: i === 3 ? text + ' ' + CIVS.find((c) => c.name === civ).drill : text,
  })),
})
export function attemptFor(d, b, now = Date.now()) {
  const seconds = Math.floor(elapsed(d, now) / 1000)
  const timings = b.steps.map((x, i) => ({
    text: x.text,
    target: parseTime(x.time),
    actual: d.marks[i] ?? null,
  }))
  const done = timings.filter((x) => x.actual !== null).length
  if (!seconds || !done) throw Error('Run the timer for at least one second and mark a step.')
  return {
    id: uid(),
    civ: b.civ,
    date: day(),
    buildId: b.id,
    title: b.title,
    patch: b.patch || '',
    seconds,
    done,
    total: b.steps.length,
    timings,
    workers: d.workers || [0, 0, 0, 0],
    resources: d.resources,
    slotId: d.slotId || '',
  }
}
export function compareTag(tag, patch) {
  if (!tag || !/^v?\d+\.\d+\.\d+$/i.test(tag.trim())) return 'Patch unverified'
  const a = tag.trim().replace(/^v/i, '').split('.').map(Number),
    b = patch.replace(/^v/i, '').split('.').map(Number)
  if (b.length !== 3 || b.some((x) => !Number.isFinite(x))) return 'Check patch'
  const n = a.findIndex((x, i) => x !== b[i])
  return n < 0
    ? 'Matching patch'
    : a[n] < b[n]
      ? 'Older patch · review steps'
      : 'Newer than selected patch'
}
