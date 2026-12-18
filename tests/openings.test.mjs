import test from 'node:test'
import assert from 'node:assert/strict'
import { names, defaults, migrate, parseTime } from '../src/core.js'
import { openings, styles, openingVersion, presetFor } from '../src/openings.js'
import { catalog } from '../src/catalog.js'
import { codes } from '../src/advanced.js'
import { blank, formatBuild, parseBuild, attemptFor, template, compareTag } from '../src/rehearsal.js'
import { buildMastery, recommend } from '../src/openingCoach.js'
import { loadGuides, guideId, previewGuide, importGuide, toText } from '../src/community.js'

const all = names.flatMap(openings)
const copy = (x) => JSON.parse(JSON.stringify(x))
const draft = (b) => ({
  ...blank(),
  buildId: b.id,
  marks: b.steps.map((x, i) => (i === 0 ? 0 : null)),
  ms: 13000,
})
test('five independent routes for every civilization, including both Raiders civilizations', () => {
  assert.equal(names.length, 25)
  assert.equal(all.length, 125)
  assert.equal(new Set(all.map((b) => b.id)).size, 125)
  assert.equal(new Set(all.map((b) => formatBuild(b.steps))).size, 125)
  assert.equal(new Set(all.map((b) => b.first)).size, 125)
  assert.equal(new Set(Object.values(codes)).size, 25)
  for (const civ of names) {
    const orders = openings(civ)
    assert.deepEqual(
      orders.map((b) => b.category),
      styles,
    )
    assert.equal(new Set(orders.map((x) => x.title)).size, 5)
    assert.equal(recommend({ ...defaults(), civ }).build.id, orders[0].id)
    assert.ok(codes[civ].length === 3)
  }
  assert.equal(codes.Scots, 'SCO')
  assert.equal(codes.Vikings, 'VIK')
})
test('125 timelines have valid ordered goals and round-trip through the custom editor', () => {
  for (const b of all) {
    assert.equal(b.patch, openingVersion)
    assert.match(b.source, /^https:\/\//)
    assert.equal(b.steps[0].time, '0:00')
    assert.ok(b.steps.length >= 12)
    assert.ok(b.steps.filter((x) => x.allocation).length >= 5)
    assert.ok(b.steps.some((x) => x.time === b.feudal && x.text.includes(b.first)))
    assert.ok(b.steps.some((x) => x.time === b.click && x.text.includes(b.age)))
    assert.ok(
      [b.follow, b.tech, b.adapt, b.scout].every((part) => b.steps.some((x) => x.text.includes(part))),
    )
    assert.deepEqual(parseBuild(formatBuild(b.steps)), b.steps)
    for (const [i, x] of b.steps.entries()) {
      if (i) assert.ok(parseTime(x.time) > parseTime(b.steps[i - 1].time))
      assert.doesNotMatch(x.text, /undefined|\[object|\bnull\b/)
      if (x.allocation) {
        assert.equal(x.allocation.length, 4)
        assert.ok(x.allocation.every((n) => Number.isInteger(n) && n >= 0))
        assert.ok(x.allocation.reduce((a, b) => a + b) > 0)
      }
    }
    const clone = parseBuild(formatBuild(b.steps))
    clone[0].text = 'Test copy only'
    clone[0].allocation[0] = 200
    assert.notDeepEqual(b.steps[0], clone[0])
    assert.equal(presetFor(b.civ, b.id), b)
  }
})
test('Feudal and Castle choices, expansion costs and upgrades match the pinned catalog at the right age', () => {
  for (const b of all) {
    const data = catalog(b.civ)
    const ageChoice = (name, age) =>
      data.some(
        (r) =>
          r.age === age &&
          r.name.split('\n')[0] === name.split(' · ').at(-1) &&
          ['building', 'technology'].includes(r.kind),
      )
    assert.ok(ageChoice(b.age, 1), b.title + ' ' + b.age)
    if (b.category === 'Fast Castle') {
      assert.ok(ageChoice(b.castle, 2), b.title + ' ' + b.castle)
      assert.ok(parseTime(b.castleTime) > parseTime(b.feudal))
      assert.ok(b.steps.find((x) => x.time === b.castleTime).text.includes(b.follow))
    }
    if (b.mix === 'boom')
      assert.deepEqual(data.find((r) => r.name === 'Town Center').cost, [0, 400, 0, 300])
    assert.ok(
      data.some((r) => r.kind === 'technology' && r.name === b.tech && r.age <= (b.castle ? 3 : 2)),
      b.civ + ' ' + b.tech,
    )
  }
})
test('nonstandard economies keep the correct starting workers, age mechanics and stone rules', () => {
  for (const civ of ['Mongols', 'Golden Horde']) {
    for (const b of openings(civ)) {
      assert.ok(b.steps.every((step) => !step.allocation?.[3]))
      assert.doesNotMatch(formatBuild(b.steps), /\bHouse\b|Mining Camp|Lumber Camp/i)
    }
  }
  for (const [civ, where] of [
    ['Knights Templar', 'Town Centre'],
    ['Golden Horde', 'Golden Tent'],
    ['Ayyubids', 'House of Wisdom'],
    ['Abbasid Dynasty', 'House of Wisdom'],
  ]) {
    for (const b of openings(civ))
      assert.ok(b.steps.find((x) => x.time === b.click).text.includes(where))
  }
  for (const b of openings('Vikings')) assert.match(b.steps[0].text, /automatically/)
  assert.deepEqual(openings('Jin Dynasty')[0].steps[0].allocation, [2, 0, 1, 0])
  assert.deepEqual(openings("Zhu Xi's Legacy")[0].steps[0].allocation, [5, 0, 0, 0])
  assert.deepEqual(openings('Sengoku Daimyo')[0].steps[0].allocation, [0, 2, 3, 0])
})
test('all preset drafts and favourites survive v4 backup restoration without adding personal builds', () => {
  for (const b of all) {
    const s = { ...defaults(), civ: b.civ, drafts: { [b.civ]: draft(b) }, favoriteBuilds: [b.id] }
    const fresh = migrate(copy(s))
    assert.deepEqual(fresh, s)
    assert.equal(fresh.builds.length, 0)
  }
})
test('v4.0 fundamentals and custom drafts stay resumable, invalid copies are rejected', () => {
  const saved = defaults()
  delete saved.favoriteBuilds
  delete saved.openingLevel
  const custom = { ...template('French'), id: 'own' }
  saved.builds = [custom]
  saved.drafts = { English: draft(template('English')), French: draft(custom) }
  const s = migrate(copy(saved))
  assert.deepEqual(s.drafts, saved.drafts)
  assert.deepEqual(s.favoriteBuilds, [])
  assert.equal(s.openingLevel, 'Auto')
  const b = openings('Vikings')[0]
  assert.throws(() => migrate({ ...s, builds: [copy(b)] }), /build details/)
  assert.throws(() => migrate({ ...s, drafts: { English: draft(b) } }), /rehearsal/)
  assert.throws(() => migrate({ ...s, drafts: { Vikings: { ...draft(b), marks: [] } } }), /rehearsal/)
  assert.throws(() => migrate({ ...s, favoriteBuilds: ['missing'] }), /preferences/)
  assert.match(compareTag(b.patch, '17.2.1'), /Older patch/)
})
test('recommendations reflect experience, map, opponents, loss history and recurring review flags', () => {
  const s = defaults()
  assert.equal(recommend(s).build.category, 'Beginner')
  s.openingLevel = 'Intermediate'
  assert.equal(recommend(s).build.category, 'Aggressive')
  s.map = 'Mountain Pass'
  assert.equal(recommend(s).build.category, 'Fast Castle')
  assert.equal(recommend(s, 'French').build.category, 'Beginner')
  assert.match(recommend({ ...s, map: 'Four Lakes' }).note, /Land practice/)
  s.matches = [1, 2, 3].map((i) => ({
    date: '2026-12-18',
    id: String(i),
    enemy: 'French',
    civ: 'English',
    result: 'Loss',
    weakness: '',
  }))
  assert.equal(recommend(s).rival, 'French')
  assert.equal(recommend(s).losses, 3)
  assert.equal(recommend({ ...s, civ: 'Scots' }).rival, '')
  s.matches.forEach((x) => (x.weakness = 'Economy'))
  assert.equal(recommend(s).build.category, 'Economic')
  assert.match(recommend(s).reason, /3 recent reviews/)
})
test('mastery counts only the selected strategy, excludes invalid scores and caps recent sample at five', () => {
  const b = openings('English')[1]
  const perfect = attemptFor(
    { ...draft(b), ms: 700000, marks: b.steps.map((x) => parseTime(x.time)) },
    b,
  )
  const early = { ...perfect, timings: perfect.timings.map((t) => ({ ...t, actual: t.target + 18 })) }
  const records = [early, early, ...Array(5).fill(perfect), { ...perfect, seconds: 0 }]
  assert.deepEqual(buildMastery(records, b), { n: 5, runs: 8, average: 100, latest: 100, best: 100 })
  assert.equal(buildMastery(records, openings('English')[0]).n, 0)
  assert.equal(recommend({ ...defaults(), attempts: records }).skill, 'Advanced')
})
const raw = {
  id: 'some-id',
  title: 'Two steps',
  season: 'Season 12',
  civ: 'ENG',
  author: 'Someone',
  steps: [
    {
      steps: [
        { description: 'Go to <img src="/assets/food.webp" title="Sheep">', time: '00:00', food: '6' },
        { description: 'Untimed follow up' },
        {
          description: '<script>alert(1)</script>Make <img src="/test/longbowman-2.webp"> &amp; scout',
          time: '4:00',
          gold: '2-3',
        },
      ],
    },
  ],
}
test('community import is plain text, source linked, aware of skipped rows and explicit about uncertain patch tags', async () => {
  const [item] = await loadGuides('English', JSON.stringify(raw))
  const preview = previewGuide(item, 'English')
  assert.equal(preview.skipped, 1)
  assert.equal(preview.missingSplits, 1)
  assert.deepEqual(preview.steps, [
    { time: '0:00', text: 'Go to Sheep', allocation: [6, 0, 0, 0] },
    { time: '4:00', text: 'Make longbowman & scout' },
  ])
  const result = importGuide(item, 'English')
  assert.equal(result.author, 'Someone')
  assert.equal(result.source, 'https://aoe4guides.com/builds/some-id')
  assert.equal(compareTag(result.patch, openingVersion), 'Patch unverified')
  assert.doesNotThrow(() => migrate({ ...defaults(), builds: [result] }))
  assert.throws(() => importGuide(item, 'French'), /matching civilization/)
  assert.equal(toText('<style>hi</style><img onerror="abc" src="/assets/resource_gold.webp">'), 'gold')
})
test('untimed, non-monotonic, unsupported and misdirected community orders cannot replace a rehearsal', async () => {
  const [item] = await loadGuides('English', JSON.stringify(raw))
  item.raw.steps = [
    { time: '0:00', description: 'A' },
    { time: '', description: 'B' },
  ]
  assert.throws(() => importGuide(item, 'English'), /timed instructions/)
  item.raw.steps = [
    { time: '4:00', description: 'First' },
    { time: '0:00', description: 'Next' },
  ]
  assert.throws(() => importGuide(item, 'English'), /out of order/)
  assert.throws(() => guideId('https://bad.example/builds/ENG'))
  assert.throws(() => guideId('https://aoe4guides.com.evil.example/builds/ENG'))
  assert.equal(guideId('https://aoe4guides.com/builds/ok-1?ignore=1'), 'ok-1')
  await assert.rejects(loadGuides('English', '{not JSON'), /Invalid guide/)
})
test('browsing uses the supported API and honours list and detail caches', async (t) => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls.push(url)
    return new Response(JSON.stringify(url.includes('?') ? [raw] : raw), {
      headers: { 'Cache-Control': 'public, max-age=60' },
    })
  })
  for (let n = 0; n < 2; n++) {
    await loadGuides('Scots')
    await loadGuides('Vikings')
    await loadGuides('English', 'https://aoe4guides.com/builds/some-id')
  }
  assert.deepEqual(
    calls.map((x) => new URL(x).pathname + new URL(x).search),
    ['/builds?civ=SCO', '/builds?civ=VIK', '/builds/some-id'],
  )
})
