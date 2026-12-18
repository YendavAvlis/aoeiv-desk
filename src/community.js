import { codes, guideList } from './advanced.js'
import { parseTime, fmt, uid, day } from './core.js'
import { formatBuild, parseBuild } from './rehearsal.js'
const base = 'https://aoe4-guides-api-7h2vti5ckq-ey.a.run.app/builds'
const cache = new Map()
export function guideId(input) {
  const value = input.trim()
  if (/^[\w-]{1,100}$/.test(value)) return value
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && ['aoe4guides.com', 'www.aoe4guides.com'].includes(url.hostname)) {
      const hit = url.pathname.match(/^\/(?:api\/)?builds\/([\w-]{1,100})\/?$/)
      if (hit) return hit[1]
    }
  } catch {}
  throw Error('Use an AoE4 Guides build URL or ID.')
}
export const guideLink = (id) => 'https://aoe4guides.com/builds/' + guideId(id)
export async function loadGuides(civ, input = '') {
  const raw = input.trim()
  let data
  if (raw.startsWith('{') || raw.startsWith('[')) {
    if (raw.length > 1000000) throw Error('Choose a smaller guide file.')
    try {
      data = JSON.parse(raw)
    } catch {
      throw Error('Invalid guide JSON. Paste the full build.')
    }
  } else {
    const id = raw ? guideId(raw) : ''
    if (!codes[civ]) throw Error('Unknown civilization.')
    const url = id ? base + '/' + id : base + '?civ=' + codes[civ]
    const cached = cache.get(url)
    if (cached?.until > Date.now()) data = cached.data
    else {
      const r = await fetch(url, {
        signal: AbortSignal.timeout(15000),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      })
      if (!r.ok)
        throw Error(
          r.status === 429
            ? 'Too many guide requests. Try again later.'
            : 'Guide service returned ' + r.status + '.',
        )
      data = await r.json()
      const ttl = Number(r.headers.get('cache-control')?.match(/max-age=(\d+)/i)?.[1]) || (id ? 300 : 60)
      for (const [key, item] of cache) if (item.until < Date.now()) cache.delete(key)
      cache.set(url, { data, until: Date.now() + 1000 * ttl })
    }
  }
  const rows = data?.steps ? [data] : Array.isArray(data) ? data : (data?.builds ?? data?.data)
  if (!Array.isArray(rows)) throw Error('Choose an AoE4 Guides build or guide list.')
  const list = guideList(rows.slice(0, 10).filter((x) => x && typeof x === 'object')).filter(
    (x) => x.id.length <= 100,
  )
  if (!list.length) throw Error('No guides found for this request.')
  return list
}
// Convert icon-rich descriptions to plain text. Never render, load or speak markup.
export function toText(raw) {
  if (typeof raw !== 'string' || raw.length > 16000) return ''
  const entities = {
    amp: '&',
    apos: "'",
    nbsp: ' ',
    quot: '"',
    lt: '<',
    gt: '>',
    '#39': "'",
    '#x27': "'",
  }
  return raw
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<img\b[^>]*>/gi, (tag) => {
      const label = tag.match(/\b(?:title|alt)\s*=\s*["']([^"']+)["']/i)?.[1]
      const file = tag.match(/\/([\w-]+)\.(?:webp|png|svg|jpg)/i)?.[1]
      return (
        ' ' +
        (label ||
          file
            ?.replace(/^resource_/, '')
            .replace(/-\d+$/, '')
            .replace(/[-_]/g, ' ') ||
          'icon') +
        ' '
      )
    })
    .replace(/<br\s*\/?>/gi, '. ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&([\w#]+);/g, (whole, k) => (Object.hasOwn(entities, k) ? entities[k] : whole))
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
export function previewGuide(guide, civ) {
  const { raw } = guide
  if (raw.civ !== codes[civ]) throw Error('Choose the matching civilization to import this guide.')
  if (!Array.isArray(raw.steps)) throw Error('This guide has no step list.')
  const rows = raw.steps.flatMap((group) => (Array.isArray(group?.steps) ? group.steps : [group]))
  if (rows.length > 250) throw Error('This guide has too many rows.')
  const steps = []
  let skipped = 0,
    missingSplits = 0
  for (const x of rows) {
    const text = toText(x?.description)
    const t = parseTime(String(x?.time ?? '').trim())
    if (!text || t === null) {
      skipped++
      continue
    }
    const step = { time: fmt(t), text }
    const counts = ['food', 'wood', 'gold', 'stone'].map((k) => String(x[k] ?? '').trim())
    if (counts.some(Boolean)) {
      if (counts.every((v) => /^\d{0,3}$/.test(v))) step.allocation = counts.map(Number)
      else missingSplits++
    }
    steps.push(step)
  }
  if (steps.length < 2 || !steps.some((step) => parseTime(step.time) > 0))
    throw Error('Needs at least two timed instructions. Open the original to add your own timings.')
  if (steps.some((step, i) => i > 0 && parseTime(step.time) < parseTime(steps[i - 1].time)))
    throw Error('Timestamps are out of order. Review the original first.')
  const checked = parseBuild(formatBuild(steps))
  if (checked.some((x, i) => x.text !== steps[i].text))
    throw Error('Review the villager counts in the original before saving.')
  return { steps: checked, skipped, missingSplits }
}
export function importGuide(guide, civ) {
  const { steps } = previewGuide(guide, civ)
  return {
    id: uid(),
    date: day(),
    civ,
    title: toText(guide.title) || 'Community build',
    author: toText(guide.author) || 'Unknown',
    guideId: guide.id,
    category: 'Community',
    source: guideLink(guide.id),
    patch: toText(guide.patch),
    steps,
  }
}
