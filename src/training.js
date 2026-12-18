import { presetFor, isPreset } from './openings.js'
import { CIVS, SKILLS, DRILLS, DEFAULT_STEPS } from './data.js'

const value = (x) => Number(x) || 0
export const goals = {
  Economy:
    'Review the first ten minutes. Did your Town Centre stay active while you could afford villagers?',
  'Build order': 'Mark the steps as you play. Were at least four in five within 10 seconds of target?',
  Scouting:
    'Identify the first military building and predict a unit before the first raid. Check the replay.',
  'Unit counters':
    'Name a counter before adding production. Did it arrive in time to protect the threatened resource?',
  'Decision-making': 'At one turning point, name the scouting clue, two options and why you chose one.',
  Multitasking: 'Keep villager production active through a raid and return your raiders safely.',
  Micro: 'Withdraw two wounded units before losing them and regroup behind your frontline.',
}
export function recent(records) {
  return [...records]
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date) || (b.playedAt || '').localeCompare(a.playedAt || ''))
}
export function minutesUsed(s, date) {
  const sum = (rows, fn) => rows.filter((x) => x.date === date).reduce((n, x) => n + fn(x), 0)
  return (
    sum(s.drills, (x) => value(x.minutes)) +
    sum(
      s.matches.filter((x) => !x.source),
      (x) => value(x.duration),
    ) +
    sum(s.attempts, (x) => Math.ceil(x.seconds / 60))
  )
}
export function timingReport(attempt) {
  const rows = (attempt.timings || []).map((x) => ({
    ...x,
    delta: x.actual == null ? null : x.actual - x.target,
  }))
  const hit = rows.filter((x) => x.delta != null && Math.abs(x.delta) <= 10).length
  const valid =
    attempt.seconds > 0 &&
    rows.length === attempt.total &&
    rows.some((x) => x.target > 0) &&
    rows.some((x) => x.actual > 0)
  return {
    rows,
    hit,
    score: valid ? Math.round((100 * hit) / rows.length) : null,
    miss: rows.find((x) => x.delta == null || Math.abs(x.delta) > 10),
  }
}
export function mastery(s, civ) {
  const only = (rows) => rows.filter((x) => x.civ === civ)
  const rows = SKILLS.map((skill) => {
    const same = (rows) => only(rows).filter((x) => x.skill === skill)
    const a = recent(same(s.assessments))[0]
    const d = recent(same(s.decisions)).slice(0, 10)
    const drills = same(s.drills)
    const timed =
      skill === 'Build order'
        ? recent(only(s.attempts))
            .map((x) => timingReport(x).score)
            .filter((x) => x != null)
            .slice(0, 5)
        : []
    const results = recent(drills)
      .filter((x) => typeof x.met === 'boolean')
      .slice(0, 5)
    const samples = [
      ...(a ? [a.score] : []),
      ...d.map((x) => x.score ?? (x.correct ? 100 : 0)),
      ...timed,
      ...results.map((x) => (x.met ? 100 : 0)),
    ]
    const score = samples.length ? Math.round(samples.reduce((a, b) => a + b, 0) / samples.length) : null
    return {
      skill,
      score,
      evidence: samples.length,
      drills: drills.length,
      timed: timed.length,
      decisions: d.length,
      goals: results.length,
    }
  })
  const measured = rows.filter((r) => r.score !== null)
  const evidence = rows.reduce((n, r) => n + r.evidence, 0)
  const provisional = measured.length < 3 || evidence < 5
  return {
    rows,
    coverage: measured.length,
    evidence,
    provisional,
    score: provisional ? null : Math.round(measured.reduce((a, r) => a + r.score, 0) / measured.length),
  }
}
export function coach(s, civ) {
  const all = s.matches.filter((x) => x.civ === civ)
  const matches = recent(all).slice(0, 20)
  const ids = new Set(matches.map((x) => x.id))
  const events = s.replayEvents.filter(
    (x) => x.civ === civ && x.kind === 'Mistake' && (ids.has(x.matchId) || !x.matchId),
  )
  return mastery(s, civ)
    .rows.map((r) => {
      const flags = new Set(matches.filter((x) => x.weakness === r.skill).map((x) => x.id))
      for (const e of events) if (e.skill === r.skill) flags.add(e.matchId || e.id)
      const enemy = matches.find((x) => flags.has(x.id))?.enemy
      const [, title, exercise] = DRILLS.find((x) => x[0] === r.skill)
      const mistakes = flags.size
      const reason = mistakes
        ? mistakes +
          ' of your last ' +
          matches.length +
          ' matches flagged ' +
          r.skill.toLowerCase() +
          (enemy ? ' · most recently against ' + enemy : '')
        : r.score == null
          ? 'No score yet. Establish a baseline for ' + civ + '.'
          : r.score + '% across ' + r.evidence + ' recent observations.'
      const priority =
        mistakes * 25 + (r.score == null ? 40 : 100 - r.score) * 0.6 - Math.min(4, r.drills) * 2
      return { ...r, mistakes, exercise, title, goal: goals[r.skill], enemy, reason, priority }
    })
    .sort((a, b) => b.priority - a.priority || b.mistakes - a.mistakes || a.drills - b.drills)
}
export function opponents(s, civ) {
  const matches = recent(s.matches.filter((x) => x.civ === civ)).slice(0, 50)
  return [...new Set(matches.map((x) => x.enemy))]
    .map((enemy) => {
      const games = matches.filter((x) => x.enemy === enemy),
        losses = games.filter((x) => x.result === 'Loss').length
      return {
        enemy,
        n: games.length,
        losses,
        rate: Math.round((100 * losses) / games.length),
        weight: (losses + 1) / (games.length + 2),
      }
    })
    .sort((a, b) => b.weight - a.weight || b.n - a.n)
}
export const dateKey = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
export function shiftDate(date, n) {
  const d = new Date(date + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return dateKey(d)
}
export const monday = (date) => shiftDate(date, -((new Date(date + 'T12:00:00').getDay() + 6) % 7))
export const slotDone = (s, slot) =>
  [...s.drills, ...s.attempts].some((x) => x.civ === slot.civ && x.slotId === slot.id)
export function makeWeek(s, date, days, minutes, from = date) {
  const plan = coach(s, s.civ),
    start = monday(date),
    old = s.sessions.filter((x) => x.civ === s.civ && monday(x.date) === start)
  const keep = old.filter((x) => slotDone(s, x) || x.date < from)
  const available = [0, 1, 2, 3, 4, 5, 6]
    .filter((i) => days.includes(i))
    .map((i) => shiftDate(start, i))
    .filter((d) => d >= from && !keep.some((x) => x.date === d))
  let seq = 0
  for (const d of available) {
    const reserved = s.sessions
      .filter((x) => x.civ !== s.civ && x.date === d && !slotDone(s, x))
      .reduce((sum, x) => sum + x.minutes, 0)
    const remaining = Math.floor(Math.min(minutes, s.budget - minutesUsed(s, d) - reserved))
    if (remaining <= 0) continue
    const focus = plan[[0, 1, 2, 0, 3, 1, 4][seq++]]
    keep.push({
      id: s.civ + '|' + d,
      civ: s.civ,
      date: d,
      skill: focus.skill,
      minutes: remaining,
      enemy: focus.enemy || '',
    })
  }
  return [...s.sessions.filter((x) => x.civ !== s.civ || monday(x.date) !== start), ...keep]
}
export function sessionFocus(s, date) {
  const plan = coach(s, s.civ)
  const slot = s.sessions.find((x) => x.civ === s.civ && x.date === date && !slotDone(s, x))
  const focus = slot ? plan.find((x) => x.skill === slot.skill) : plan[0]
  return {
    ...focus,
    slotId: slot?.id,
    minutes: Math.min(slot?.minutes || 10, Math.max(0, s.budget - minutesUsed(s, date))),
    enemy: slot?.enemy || focus.enemy,
  }
}
export const v4Defaults = () => ({
  sessions: [],
  pinned: ['Build orders', 'Match journal'],
  collapsed: ['Reference', 'Analysis'],
  voice: false,
  drafts: {},
  favoriteBuilds: [],
  openingLevel: 'Auto',
  weekDays: [0, 1, 2, 3, 4, 5, 6],
  weekMinutes: 15,
  patch: '17.1.12388',
  patchNotes: [],
  scenarios: {},
})
export function validateV4(s) {
  const array = Array.isArray,
    obj = (v) => v && typeof v === 'object' && !array(v),
    text = (v) => typeof v === 'string'
  const civ = (v) => CIVS.some((x) => x.name === v)
  const time = (n) => Number.isFinite(n) && n >= 0
  const arr = (a, fn) => array(a) && a.every(fn)
  const strings = (a) => arr(a, text)
  const check = (cond, name) => {
    if (!cond) throw Error('Invalid ' + name)
  }
  const vec = (a) => arr(a, time) && a.length === 4
  const validTiming = (t) =>
    obj(t) && text(t.text) && time(t.target) && (t.actual === null || time(t.actual))
  check(
    strings(s.pinned) &&
      strings(s.collapsed) &&
      typeof s.voice === 'boolean' &&
      typeof s.audio === 'boolean' &&
      text(s.patch) &&
      s.patch.trim(),
    'preferences',
  )
  check(
    arr(s.weekDays, (n) => Number.isInteger(n) && n >= 0 && n < 7) &&
      Number.isInteger(s.weekMinutes) &&
      s.weekMinutes > 0 &&
      s.weekMinutes <= 600,
    'week',
  )
  check(
    arr(
      s.sessions,
      (x) =>
        obj(x) &&
        text(x.id) &&
        civ(x.civ) &&
        text(x.date) &&
        /^\d{4}-\d\d-\d\d$/.test(x.date) &&
        shiftDate(x.date, 0) === x.date &&
        SKILLS.includes(x.skill) &&
        Number.isInteger(x.minutes) &&
        x.minutes > 0 &&
        x.minutes <= 600 &&
        (!x.enemy || civ(x.enemy)),
    ) && new Set(s.sessions.map((x) => x.id)).size === s.sessions.length,
    'sessions',
  )
  check(
    arr(
      s.patchNotes,
      (x) =>
        obj(x) &&
        text(x.patch) &&
        x.patch.trim() &&
        civ(x.civ) &&
        text(x.note) &&
        text(x.source) &&
        /^https?:\/\//i.test(x.source),
    ),
    'patch notes',
  )
  check(
    s.decisions.every(
      (d) =>
        (d.score == null || (time(d.score) && d.score <= 100)) &&
        (d.path == null ||
          (arr(d.path, (v) => v === 0 || v === 1) &&
            d.path.length === 2 &&
            text(d.title) &&
            civ(d.enemy) &&
            time(d.score))),
    ),
    'decision result',
  )
  check(
    s.matches.every(
      (m) => (m.playedAt == null || text(m.playedAt)) && (m.patch == null || text(m.patch)),
    ),
    'match metadata',
  )
  check(
    s.drills.every((d) => (d.met == null || typeof d.met === 'boolean') && (!d.enemy || civ(d.enemy))),
    'drill result',
  )
  check(
    s.attempts.every(
      (a) =>
        (a.timings == null ||
          (arr(a.timings, (t) => validTiming(t) && t.actual <= a.seconds) &&
            a.timings.length === a.total &&
            a.timings.filter((t) => t.actual !== null).length === a.done)) &&
        (a.resources == null || vec(a.resources)) &&
        (a.workers == null || vec(a.workers)),
    ),
    'timings',
  )
  check(
    ['Auto', 'Beginner', 'Intermediate', 'Advanced'].includes(s.openingLevel) &&
      strings(s.favoriteBuilds) &&
      new Set(s.favoriteBuilds).size === s.favoriteBuilds.length &&
      s.favoriteBuilds.every(
        (id) => s.builds.some((b) => b.id === id) || CIVS.some((c) => presetFor(c.name, id)),
      ),
    'opening preferences',
  )
  check(
    s.builds.every(
      (b) =>
        !isPreset(b.id) &&
        b.id !== 'template' &&
        ['patch', 'category', 'source', 'author', 'guideId'].every((k) => b[k] == null || text(b[k])) &&
        b.steps.every((t) => t.allocation == null || vec(t.allocation)),
    ),
    'build details',
  )
  check(
    obj(s.drafts) &&
      Object.entries(s.drafts).every(
        ([name, d]) =>
          civ(name) &&
          obj(d) &&
          text(d.buildId) &&
          time(d.ms) &&
          (d.start === null || time(d.start)) &&
          vec(d.resources) &&
          (d.workers == null || vec(d.workers)) &&
          arr(d.marks, (t) => t === null || time(t)) &&
          d.marks.length ===
            (d.buildId === 'template'
              ? DEFAULT_STEPS.length
              : (
                  presetFor(name, d.buildId) ||
                  s.builds.find((b) => b.id === d.buildId && b.civ === name)
                )?.steps.length) &&
          (!d.slotId || text(d.slotId)),
      ),
    'rehearsal',
  )
  check(
    obj(s.scenarios) &&
      Object.entries(s.scenarios).every(
        ([name, v]) =>
          civ(name) &&
          obj(v) &&
          vec(v.workers) &&
          vec(v.rates) &&
          vec(v.stock) &&
          vec(v.bonus) &&
          vec(v.passive) &&
          time(v.minutes) &&
          arr(
            v.queues,
            (q) =>
              obj(q) &&
              text(q.id) &&
              text(q.name) &&
              vec(q.cost) &&
              time(q.cycle) &&
              q.cycle > 0 &&
              time(q.count) &&
              time(q.batch) &&
              q.batch >= 1 &&
              time(q.speed) &&
              time(q.discount) &&
              q.discount <= 100,
          ),
      ),
    'economy plan',
  )
  return s
}
