import { CIVS, SKILLS, QUIZ } from './data.js'
import { names, apiCiv, winrate } from './core.js'
export const categories = ['Aggression', 'Economic expansion', 'Fast Castle', 'Defense']
export const extraDefaults = () => ({
  assessments: [],
  decisions: [],
  hotkeys: [],
  replayEvents: [],
  benchmarks: [],
  bindings: {},
  dashboard: ['mastery', 'coach', 'matrix'],
})
const finite = (v, min = 0, max = Infinity) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
const text = (v) => typeof v === 'string'
const record = (r) =>
  r &&
  typeof r === 'object' &&
  text(r.id) &&
  r.id &&
  names.includes(r.civ) &&
  text(r.date) &&
  /^\d{4}-\d{2}-\d{2}$/.test(r.date)
export function validateExtras(s) {
  const checks = {
    assessments: (r) => record(r) && SKILLS.includes(r.skill) && finite(r.score, 0, 100) && text(r.note),
    decisions: (r) =>
      record(r) && text(r.scenario) && SKILLS.includes(r.skill) && typeof r.correct === 'boolean',
    hotkeys: (r) => record(r) && finite(r.ms, 0) && typeof r.correct === 'boolean' && text(r.action),
    replayEvents: (r) =>
      record(r) &&
      text(r.matchId) &&
      finite(r.second, 0) &&
      SKILLS.includes(r.skill) &&
      text(r.note) &&
      text(r.kind),
    benchmarks: (r) =>
      record(r) &&
      text(r.patch) &&
      text(r.rank) &&
      text(r.metric) &&
      finite(r.value) &&
      finite(r.sample, 1) &&
      text(r.source) &&
      /^https?:\/\//i.test(r.source),
  }
  for (const [k, valid] of Object.entries(checks)) {
    if (
      !Array.isArray(s[k]) ||
      s[k].some((r) => !valid(r)) ||
      new Set(s[k].map((r) => r.id)).size !== s[k].length
    )
      throw Error('Invalid ' + k)
  }
  if (
    !s.bindings ||
    typeof s.bindings !== 'object' ||
    Array.isArray(s.bindings) ||
    Object.values(s.bindings).some((x) => !text(x) || !x.trim() || x.length > 32)
  )
    throw Error('Invalid hotkey bindings')
  if (
    !Array.isArray(s.dashboard) ||
    s.dashboard.some((x) => !['mastery', 'coach', 'matrix'].includes(x))
  )
    throw Error('Invalid dashboard')
  return s
}
export { mastery, coach } from './training.js'
export function matrix(matches, { map = '', mode = '', from = '', to = '', min = 1 } = {}) {
  const buckets = new Map()
  for (const m of matches) {
    if (
      (map && m.map !== map) ||
      (mode && m.mode !== mode) ||
      (from && m.date < from) ||
      (to && m.date > to)
    )
      continue
    const k = m.civ + '|' + m.enemy
    const a = buckets.get(k) || []
    a.push(m)
    buckets.set(k, a)
  }
  return names.map((civ) =>
    names.map((enemy) => {
      const m = buckets.get(civ + '|' + enemy) || []
      return { civ, enemy, n: m.length, rate: m.length >= min ? winrate(m) : null }
    }),
  )
}
export function armyTotals(rows) {
  return rows.reduce(
    (a, { unit, count }) => {
      for (const k of ['hp', 'food', 'wood', 'gold', 'stone']) a[k] += (Number(unit[k]) || 0) * count
      a.count += count
      return a
    },
    { count: 0, hp: 0, food: 0, wood: 0, gold: 0, stone: 0 },
  )
}
export function armyDps(attack, defense) {
  const n = defense.reduce((a, r) => a + r.count, 0)
  if (!n) return 0
  return attack.reduce(
    (total, { unit, count, bonus }) =>
      total +
      count *
        defense.reduce(
          (a, r) =>
            a +
            ((r.count / n) * Math.max(1, unit.damage + (bonus ? unit.bonus : 0) - r.unit.armor)) /
              Math.max(0.01, unit.interval),
          0,
        ),
    0,
  )
}
export const scenarios = [
  {
    id: 'micro-volley',
    q: 'Your damaged front units can escape. Which order preserves pressure?',
    a: ['Withdraw the whole army', 'Rotate fresh units forward', 'Pursue a distant target'],
    c: 1,
    e: 'A short rotation keeps your front intact and saves wounded units.',
    skill: 'Micro',
  },
  ...QUIZ.map(([q, a, c, e], i) => ({
    id: 'general-' + i,
    q,
    a,
    c,
    e,
    skill: i === 3 ? 'Economy' : i === 4 ? 'Scouting' : i === 6 ? 'Decision-making' : 'Unit counters',
  })),
  ...CIVS.map((c) => ({
    id: 'civ-' + c.name,
    civ: c.name,
    q: `You are preparing ${c.name}. Which practice priority best fits its mechanics?`,
    a: [
      c.drill,
      'Ignore scouting and copy an unrelated opening',
      'Stop economic production to focus only on combat',
    ],
    c: 0,
    e: c.mechanic + '. ' + c.risk,
    skill: 'Build order',
  })),
  {
    id: 'expand',
    q: 'Your opponent invests in a second Town Centre and has few troops. What should you evaluate?',
    a: [
      'A timing attack or matching expansion, based on scouting',
      'Stop villager production',
      'Attack blindly',
    ],
    c: 0,
    e: 'Scout military production and decide if pressure can pay off.',
    skill: 'Decision-making',
  },
  {
    id: 'raid',
    q: 'Your raid is going well but your Town Centre is idle. What next?',
    a: [
      'Keep watching the raid',
      'Queue villagers and use control groups to resume the raid',
      'Cancel the economy',
    ],
    c: 1,
    e: 'Maintain macro while applying pressure.',
    skill: 'Multitasking',
  },
]
export const codes = Object.fromEntries(
  CIVS.map(({ name: c }, i) => [
    c,
    [
      'ENG',
      'FRE',
      'HRE',
      'RUS',
      'ABB',
      'CHI',
      'DEL',
      'MON',
      'OTT',
      'MAL',
      'BYZ',
      'JAP',
      'AYY',
      'JDA',
      'DRA',
      'ZXL',
      'HOL',
      'KTE',
      'GOH',
      'MAC',
      'SEN',
      'TUG',
      'JIN',
      'SCO',
      'VIK',
    ][i],
  ]),
)
export function guideList(raw) {
  const a = Array.isArray(raw) ? raw : (raw?.builds ?? raw?.data)
  if (!Array.isArray(a)) throw Error('Unsupported guide response')
  return a
    .map((x) => ({
      id: String(x.id ?? x.buildId ?? ''),
      title: String(x.title ?? x.name ?? 'Untitled guide'),
      patch: String(x.patch ?? x.season ?? 'Not specified'),
      author: typeof x.author === 'string' ? x.author : String(x.author?.name ?? 'Unknown'),
      raw: x,
    }))
    .filter((x) => x.id && /^[\w-]+$/.test(x.id))
}
export function worldStats(raw) {
  if (!Array.isArray(raw?.data) || !raw.patch) throw Error('Unexpected AoE4 World statistics')
  return raw.data.flatMap((x) => {
    const civ = apiCiv(x.civilization)
    return civ && finite(x.win_rate, 0, 100) && finite(x.games_count, 1)
      ? [{ civ, rate: x.win_rate, n: x.games_count }]
      : []
  })
}
export const hotkeyDefaults = {
  'Select Town Centre': 'h',
  'Select all idle villagers': '.',
  'Control group 1': '1',
  'Control group 2': '2',
  'Select scout': '2',
  'Queue villager': 'q',
  'Select military production': 'f1',
}
export const decisionTree = {
  start: {
    q: 'Your scout reaches the enemy base in early Feudal. What do you see?',
    choices: [
      ['Cavalry production', 'cavalry'],
      ['Second Town Centre investment', 'boom'],
      ['Large ranged army', 'ranged'],
      ['Little information', 'scout'],
    ],
  },
  cavalry: {
    q: 'Enemy cavalry threatens exposed villagers. What is your next action?',
    choices: [
      ['Protect villagers and prepare spearmen', 'protect'],
      ['Send unsupported archers into the open', 'review'],
    ],
  },
  boom: {
    q: 'The opponent has few military units but a growing economy.',
    choices: [
      ['Scout defenses and assess a timing attack', 'pressure'],
      ['Attack without information', 'review'],
      ['Match expansion if safe', 'expand'],
    ],
  },
  ranged: {
    q: 'Enemy ranged units threaten your infantry.',
    choices: [
      ['Scout spear support, then consider cavalry or siege', 'pressure'],
      ['Commit unsupported spearmen', 'review'],
    ],
  },
  scout: {
    q: 'Information is incomplete.',
    choices: [
      ['Rescout production and resources', 'start'],
      ['Assume they have no army', 'review'],
    ],
  },
  protect: {
    end: 'Defensive response: protect your economy, produce counters and scout the follow-up.',
  },
  pressure: {
    end: 'Timing response: adapt composition and pressure only when the engagement is favorable.',
  },
  expand: { end: 'Economic response: expand safely while preserving enough military production.' },
  review: {
    end: 'Reconsider: gather information and avoid committing into an unknown or unfavorable situation.',
  },
}
