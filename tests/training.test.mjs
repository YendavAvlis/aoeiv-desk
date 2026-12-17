import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaults, migrate, priorities, names, normalizeGames } from '../src/core.js'
import {
  mastery,
  coach,
  makeWeek,
  slotDone,
  sessionFocus,
  minutesUsed,
  monday,
  shiftDate,
  recent,
  opponents,
  timingReport,
  v4Defaults,
} from '../src/training.js'
import {
  blank,
  toggleTimer,
  elapsed,
  attemptFor,
  parseBuild,
  formatBuild,
  compareTag,
} from '../src/rehearsal.js'
import { catalog, baseEconomy, presets, simulate, suggested } from '../src/catalog.js'
import { battles, civCase } from '../src/tactics.js'
import { SKILLS } from '../src/data.js'
import changes from '../src/catalog/changes.json' with { type: 'json' }
const date = '2026-12-17',
  civ = 'English',
  base = { id: 'test', civ, date }
const match = { ...base, enemy: 'French', duration: 23, result: 'Loss' }
const mistake = {
  ...base,
  kind: 'Mistake',
  matchId: 'test',
  skill: 'Scouting',
  second: 35,
  note: 'Missed the stable',
}
const build = {
  id: 'first',
  title: 'Opening',
  civ,
  steps: parseBuild('0:00 | Scout [6,0,0,0]\n1:00 | Scout a second time'),
}
test('v3 migration keeps old records and adds v4 keys without mutating input', () => {
  const s = {
    ...defaults(),
    version: 3,
    matches: [match],
    replayEvents: [mistake],
    attempts: [{ ...base, title: 'Old', total: 3, done: 3, seconds: 0 }],
  }
  for (const key of Object.keys(v4Defaults())) delete s[key]
  const next = migrate(s)
  assert.equal(next.version, 4)
  assert.equal(s.version, 3)
  assert.deepEqual(next.matches, s.matches)
  assert.deepEqual(next.replayEvents, s.replayEvents)
  assert.deepEqual(next.attempts, s.attempts)
  assert.deepEqual(next.drafts, {})
  assert.equal(mastery(next, civ).coverage, 0)
})
test('one replay mistake changes all entry points and retains opponent', () => {
  const s = { ...defaults(), matches: [match], replayEvents: [mistake] }
  assert.equal(priorities(s, civ)[0].skill, 'Scouting')
  assert.equal(sessionFocus(s, date).skill, 'Scouting')
  assert.equal(sessionFocus(s, date).enemy, 'French')
  assert.equal(coach(s, 'French')[0].mistakes, 0)
})
test('one game counts once per skill and stale flags age out', () => {
  const s = {
    ...defaults(),
    matches: [{ ...match, weakness: 'Scouting' }],
    replayEvents: [mistake, { ...mistake, id: 'x' }],
  }
  assert.equal(coach(s, civ)[0].mistakes, 1)
  for (let i = 0; i < 20; i++) s.matches.push({ ...match, id: String(i), date: '2026-12-18' })
  assert.equal(coach(s, civ)[0].mistakes, 0)
})
test('individual decisions stay visible while overall baseline is pending', () => {
  const s = defaults()
  s.decisions = [{ ...base, scenario: 'a', skill: 'Micro', correct: true }]
  assert.equal(mastery(s, civ).score, null)
  assert.equal(mastery(s, civ).rows.at(-1).score, 100)
  s.decisions = Array.from({ length: 5 }, (_, i) => ({
    ...base,
    id: String(i),
    scenario: 'a',
    skill: SKILLS[i % 3],
    correct: false,
    score: 50,
  }))
  assert.equal(mastery(s, civ).score, 50)
})
test('time targets distinguish early, late and missing steps', () => {
  const a = attemptFor({ ...blank(), ms: 80000, marks: [0, 71] }, build)
  const r = timingReport(a)
  assert.equal(r.score, 50)
  assert.equal(r.miss.delta, 11)
  assert.equal(
    timingReport(attemptFor({ ...blank(), ms: 60000, marks: [0, 49] }, build)).miss.delta,
    -11,
  )
  assert.equal(timingReport(attemptFor({ ...blank(), ms: 60000, marks: [0, 50] }, build)).score, 100)
  assert.equal(timingReport(attemptFor({ ...blank(), ms: 60000, marks: [null, 60] }, build)).score, 50)
})
test('untimed or empty rehearsals cannot raise mastery', () => {
  assert.throws(() => attemptFor({ ...blank(), marks: [0, 0] }, build))
  assert.throws(() => attemptFor({ ...blank(), ms: 2000 }, build))
  assert.equal(timingReport(attemptFor({ ...blank(), ms: 1000, marks: [0, 0] }, build)).score, null)
})
test('pause, serialisation and resume exclude paused wall time', () => {
  let d = toggleTimer(blank(), 100)
  d = toggleTimer(d, 2150)
  assert.equal(elapsed(d, 123000), 2050)
  d = toggleTimer(JSON.parse(JSON.stringify(d)), 123000)
  assert.equal(elapsed(d, 124000), 3050)
})
test('villager targets round trip and invalid targets are rejected', () => {
  assert.deepEqual(parseBuild(formatBuild(build.steps)), build.steps)
  assert.throws(() => parseBuild('0:00 | Mine [9,1,-1,4]'))
  assert.throws(() => parseBuild('0:00 | Mine [7,3]'))
})
test('editing an old match cannot move it above a newer one', () => {
  const a = { date: '2026-10-01' },
    b = { date, playedAt: date + 'T09:30Z' },
    c = { date, playedAt: date + 'T15:30Z' }
  assert.deepEqual(recent([c, b, a]), [c, b, a])
})
test('opponent risk accounts for unequal samples', () => {
  const s = defaults()
  for (const [enemy, total, loss] of [
    ['French', 30, 6],
    ['Rus', 6, 5],
  ])
    for (let i = 0; i < total; i++)
      s.matches.push({ ...match, enemy, result: i < loss ? 'Loss' : 'Win' })
  assert.equal(opponents(s, civ)[0].enemy, 'Rus')
})
test('week generation respects dates, budget, available days and logs', () => {
  const s = {
    ...defaults(),
    budget: 15,
    drills: [{ ...base, skill: 'Micro', minutes: 9 }],
    matches: [{ ...match, source: 'AoE4 World', weakness: 'Scouting' }],
  }
  assert.equal(minutesUsed(s, date), 9)
  s.sessions = makeWeek(s, date, [0, 3, 5], 20)
  assert.deepEqual(
    s.sessions.map((x) => x.minutes),
    [6, 15],
  )
  assert.equal(s.sessions[0].skill, 'Scouting')
  s.drills.push({ ...base, id: 'z', skill: 'Scouting', slotId: s.sessions[0].id, minutes: 6, met: true })
  assert.equal(slotDone(s, s.sessions[0]), true)
  assert.equal(makeWeek(s, date, [3], 10).length, 1)
  assert.equal(sessionFocus(s, date).minutes, 0)
  assert.equal(monday('2027-01-01'), '2026-12-28')
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01')
})
test('the offline tree covers all civilizations and all four kinds', () => {
  let count = 0
  for (const name of names) {
    const rows = catalog(name)
    count += rows.length
    assert.equal(new Set(rows.map((o) => o.key)).size, rows.length)
    for (const kind of ['unit', 'technology', 'upgrade', 'building'])
      assert.ok(rows.some((o) => o.kind === kind))
    assert.ok(rows.some((x) => x.unique))
    for (const goal of ['Economy', 'Defence', 'Offence']) assert.equal(suggested(name, goal).length, 3)
    const p = baseEconomy(name)
    assert.match(p.queues[0].name, /Villager/)
    assert.equal(p.queues.length, 2)
    assert.ok(simulate(p).net.every(Number.isFinite))
  }
  assert.equal(count, 4071)
})
test('multiple queues, discounts, training speed and passive income affect staffing', () => {
  const p = baseEconomy(civ)
  p.rates.fill(40)
  const o = simulate(p)
  assert.deepEqual(o.demand, [310, 200, 0, 0])
  assert.deepEqual(o.required, [8, 5, 0, 0])
  p.queues[1].count = 2
  p.queues[1].speed = 50
  p.queues[1].discount = 50
  p.passive[1] = 100
  p.bonus[1] = 25
  assert.equal(simulate(p).demand[1], 300)
  assert.equal(simulate(p).required[1], 4)
  p.rates[1] = 0
  assert.equal(simulate(p).required[1], null)
  assert.equal(simulate(p).out[1], 0.25)
})
test('English venue has a distinct cost and patch tags are compared numerically', () => {
  const q = presets(civ).find((x) => x.id === 'longbowman-2/council-hall')
  assert.deepEqual(q.cost, [36, 45, 0, 0])
  assert.match(compareTag('17.1.999', '17.1.1000'), /Older/)
  assert.match(compareTag('v17.1.999', '17.1.999'), /Matching/)
  assert.match(compareTag('season only', '17.1.999'), /unverified/)
  assert.deepEqual(new Set(changes.map((x) => x[0])), new Set(['17.0', '17.1']))
})
test('two-stage decisions cover every skill with meaningful distinct branches', () => {
  for (const skill of SKILLS) assert.ok(battles.filter((x) => x.skill === skill).length >= 2)
  for (const r of [...battles, ...names.map(civCase)]) {
    assert.equal(r.branches.length, 2)
    assert.notEqual(r.branches[0][2], r.branches[1][2])
    assert.ok(r.branches.every((a) => a.length === 6 && a.every(Boolean)))
  }
})
test('v4 export round trips sessions, draft times, allocations and queue models', () => {
  const s = defaults()
  s.builds.push(build)
  s.drafts[civ] = { ...blank(), buildId: build.id, start: 123, marks: [0, null], workers: [1, 2, 3, 4] }
  s.scenarios[civ] = baseEconomy(civ)
  s.sessions = makeWeek(s, date, [3, 4], 10)
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))), s)
  assert.throws(() => migrate({ ...s, sessions: [...s.sessions, s.sessions[0]] }))
  for (const key of ['scenarios', 'drafts', 'weekDays', 'patchNotes', 'pinned', 'collapsed'])
    assert.throws(() => migrate({ ...s, [key]: null }))
  s.scenarios[civ].queues[0].cycle = 0
  assert.throws(() => migrate(s))
})
test('planned time is shared when switching civilizations', () => {
  const s = { ...defaults(), budget: 20 }
  s.sessions = makeWeek(s, date, [3], 15)
  s.civ = 'Scots'
  const week = makeWeek(s, date, [3], 15)
  assert.deepEqual(
    week.map((x) => x.minutes),
    [15, 5],
  )
})
test('training records with malformed draft or branching data are rejected', () => {
  const s = defaults()
  assert.throws(() => migrate({ ...s, drafts: { English: { ...blank(), marks: [1] } } }))
  assert.throws(() =>
    migrate({
      ...s,
      decisions: [{ ...base, scenario: 'x', correct: true, skill: 'Micro', score: 150 }],
    }),
  )
})
test('imported game timestamps preserve ordering within a day', () => {
  const sample = {
    game_id: 3,
    started_at: date + 'T15:00:00Z',
    duration: 1100,
    teams: [
      [{ profile_id: 13, civilization: 'english', result: 'loss' }],
      [{ profile_id: 2, civilization: 'french', result: 'win' }],
    ],
  }
  const rows = normalizeGames(
    { games: [sample, { ...sample, game_id: 4, started_at: date + 'T09:30:00Z' }] },
    13,
  )
  assert.equal(recent(rows)[0].id, 'aoe4world-3-13')
  assert.match(rows[0].playedAt, /15:00/)
})
