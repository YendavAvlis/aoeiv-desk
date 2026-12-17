import { coach, validateV4, v4Defaults } from './training.js'
import { extraDefaults, validateExtras } from './advanced.js'
import { CIVS, SKILLS } from './data.js'
export const names = CIVS.map((c) => c.name),
  uid = () =>
    globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2),
  day = () => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  },
  num = (v) => Number(v) || 0,
  pct = (a, b) => (b ? Math.round((a / b) * 100) : 0),
  winrate = (m) => pct(m.filter((x) => x.result === 'Win').length, m.length),
  fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`,
  parseTime = (s) =>
    /^\d{1,3}:[0-5]\d$/.test(s) ? Number(s.split(':')[0]) * 60 + Number(s.split(':')[1]) : null
export const defaults = () => ({
  ...extraDefaults(),
  ...v4Defaults(),
  version: 4,
  civ: 'English',
  matches: [],
  drills: [],
  attempts: [],
  builds: [],
  notes: {},
  quiz: [],
  budget: 60,
  theme: 'dark',
  layout: 'comfortable',
  favorites: [],
  mapNotes: {},
  units: [],
  lessons: {},
  profile: '',
  map: 'Dry Arabia',
  audio: false,
})
const obj = (x) => x && typeof x === 'object' && !Array.isArray(x),
  str = (x) => typeof x === 'string',
  validCiv = (x) => names.includes(x),
  validId = (x) => str(x.id) && x.id.length > 0,
  validDate = (x) => str(x.date) && /^\d{4}-\d{2}-\d{2}$/.test(x.date),
  numeric = (x) => x !== '' && x != null && Number.isFinite(Number(x)) && Number(x) >= 0
export function migrate(x) {
  if (!obj(x) || ![1, 2, 3, 4].includes(x.version) || !validCiv(x.civ))
    throw Error('Invalid backup version or civilization')
  for (const k of ['matches', 'drills', 'attempts', 'builds', 'quiz'])
    if (!Array.isArray(x[k]) || x[k].some((y) => !obj(y) || !validId(y) || !validCiv(y.civ)))
      throw Error('Invalid ' + k)
  if (
    x.matches.some(
      (m) =>
        !validDate(m) ||
        !validCiv(m.enemy) ||
        !['Win', 'Loss', 'Draw'].includes(m.result) ||
        !numeric(m.duration) ||
        ['idle', 'villagers', 'rating'].some((k) => m[k] != null && m[k] !== '' && !numeric(m[k])),
    )
  )
    throw Error('Invalid match')
  if (
    x.drills.some((d) => !validDate(d) || !SKILLS.includes(d.skill) || !numeric(d.minutes)) ||
    x.attempts.some(
      (a) =>
        !validDate(a) ||
        !str(a.title) ||
        !numeric(a.seconds) ||
        !numeric(a.done) ||
        !numeric(a.total) ||
        a.done > a.total,
    ) ||
    x.quiz.some((q) => !validDate(q) || typeof q.correct !== 'boolean')
  )
    throw Error('Invalid training records')
  if (
    x.builds.some(
      (b) =>
        !str(b.title) ||
        !Array.isArray(b.steps) ||
        !b.steps.length ||
        b.steps.some(
          (s, i) =>
            !obj(s) ||
            !str(s.text) ||
            !s.text.trim() ||
            parseTime(s.time) === null ||
            (i && parseTime(s.time) < parseTime(b.steps[i - 1].time)),
        ),
    )
  )
    throw Error('Invalid build')
  if (!obj(x.notes) || Object.values(x.notes).some((v) => !str(v))) throw Error('Invalid notes')
  if (
    !['dark', 'light', 'ocean', 'royal', 'copper'].includes(x.theme) ||
    !numeric(x.budget) ||
    x.budget < 10 ||
    x.budget > 600
  )
    throw Error('Invalid budget')
  for (const k of ['favorites', 'units'])
    if (x[k] !== undefined && !Array.isArray(x[k])) throw Error('Invalid ' + k)
  if (
    x.units?.some(
      (u) =>
        !obj(u) ||
        !str(u.name) ||
        ['hp', 'damage', 'armor', 'interval', 'bonus', 'food', 'wood', 'gold'].some(
          (k) => !numeric(u[k]),
        ) ||
        u.interval <= 0 ||
        u.hp <= 0,
    )
  )
    throw Error('Invalid units')
  for (const k of ['mapNotes', 'lessons'])
    if (x[k] !== undefined && !obj(x[k])) throw Error('Invalid ' + k)
  if (
    x.favorites?.some((v) => !validCiv(v)) ||
    Object.values(x.mapNotes ?? {}).some((v) => !str(v)) ||
    Object.values(x.lessons ?? {}).some((v) => typeof v !== 'boolean')
  )
    throw Error('Invalid preferences')
  if (x.layout !== undefined && !['comfortable', 'compact'].includes(x.layout))
    throw Error('Invalid layout')
  for (const k of ['matches', 'drills', 'attempts', 'builds', 'quiz'])
    if (new Set(x[k].map((v) => v.id)).size !== x[k].length) throw Error('Duplicate ' + k + ' IDs')
  if (
    x.matches.some((m) =>
      ['map', 'mode', 'replay', 'lesson', 'feudal', 'castle', 'weakness'].some(
        (k) => m[k] != null && !str(m[k]),
      ),
    )
  )
    throw Error('Invalid match text')
  if (x.drills.some((d) => d.note != null && !str(d.note))) throw Error('Invalid drill note')
  return validateV4(validateExtras({ ...defaults(), ...x, version: 4 }))
}
export function parseSteps(text) {
  const steps = text
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => {
      const i = l.indexOf('|')
      return { time: l.slice(0, Math.max(i, 0)).trim(), text: i < 0 ? '' : l.slice(i + 1).trim() }
    })
  if (
    !steps.length ||
    steps.some(
      (s, i) =>
        !s.text || parseTime(s.time) === null || (i && parseTime(s.time) < parseTime(steps[i - 1].time)),
    )
  )
    throw Error('Use ordered M:SS | action lines')
  return steps
}
export function economy({ workers, rates, minutes, stock, cost, cycle, buildings }) {
  const income = workers.map((w, i) => num(w) * num(rates[i]))
  const demand = cost.map((c) => ((num(c) * 60) / Math.max(1, num(cycle))) * num(buildings))
  return {
    income,
    demand,
    net: income.map((x, i) => x - demand[i]),
    projected: income.map((x, i) => num(stock[i]) + (x - demand[i]) * num(minutes)),
    required: demand.map((x, i) => (rates[i] > 0 ? Math.ceil(x / rates[i]) : null)),
  }
}
export function combat(a, b, bonus) {
  const damage = Math.max(1, num(a.damage) + (bonus ? num(a.bonus) : 0) - num(b.armor))
  const hits = Math.ceil(num(b.hp) / damage)
  return {
    damage,
    hits,
    seconds: Math.max(0, hits - 1) * num(a.interval),
    dps: damage / Math.max(0.01, num(a.interval)),
  }
}
export const priorities = coach
export function apiCiv(s) {
  const norm = (x) =>
    String(x ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
  const aliases = {
    hre: 'Holy Roman Empire',
    abbasid: 'Abbasid Dynasty',
    delhi: 'Delhi Sultanate',
    ootd: 'Order of the Dragon',
    zhuixislegacy: "Zhu Xi's Legacy",
    zhuxi: "Zhu Xi's Legacy",
  }
  return names.find((n) => norm(n) === norm(s)) || aliases[norm(s)]
}
export function normalizeGames(payload, id) {
  if (!Array.isArray(payload?.games)) throw Error('Unexpected games response')
  return payload.games.flatMap((g) => {
    const teams = g.teams
    if (
      !Array.isArray(teams) ||
      teams.length !== 2 ||
      teams.some((t) => !Array.isArray(t) || t.length !== 1)
    )
      return []
    const players = teams.flat().map((x) => ({ ...x, ...(x.player ?? {}) }))
    const p = players.find((x) => String(x.profile_id) === String(id)),
      o = players.find((x) => String(x.profile_id) !== String(id))
    if (!p || !o) return []
    const civ = apiCiv(p.civilization),
      enemy = apiCiv(o.civilization),
      result = { win: 'Win', loss: 'Loss', draw: 'Draw' }[String(p.result).toLowerCase()]
    if (
      !civ ||
      !enemy ||
      !result ||
      !g.game_id ||
      !g.started_at ||
      !Number.isFinite(Date.parse(g.started_at)) ||
      !Number.isFinite(Number(g.duration)) ||
      Number(g.duration) <= 0
    )
      return []
    return [
      {
        id: `aoe4world-${g.game_id}-${id}`,
        playedAt: new Date(g.started_at).toISOString(),
        patch: String(g.patch ?? g.patch_number ?? ''),
        date: new Date(g.started_at).toISOString().slice(0, 10),
        civ,
        enemy,
        result,
        mode: g.leaderboard === 'rm_solo' || g.leaderboard === 'rm_1v1' ? 'Ranked 1v1' : 'Quick match',
        map: g.map ?? '',
        duration: Math.max(1, Math.round(g.duration / 60)),
        rating: p.rating ?? '',
        feudal: '',
        castle: '',
        idle: '',
        villagers: '',
        weakness: '',
        lesson: '',
        replay: `https://aoe4world.com/players/${id}/games/${g.game_id}`,
        source: 'AoE4 World',
      },
    ]
  })
}
