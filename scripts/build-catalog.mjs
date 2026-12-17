// Regenerate the compact offline tables from pinned, public AoE4 World releases.
// Accept an optional local directory with <version>/{units,technologies,upgrades,buildings}.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
const versions = [
  ['16.2', 'ce8f375004d62ac23946dcc377199f9aa50eb37d'],
  ['17.0', 'e89f01e598998bf76bdddfbf2afce1659fee00cf'],
  ['17.1', '4152ba70724e8561c919032e6f0d3c5fbbd26c59'],
]
const resources = ['food', 'wood', 'gold', 'stone']
const costs = (c) => resources.map((k) => c[k] || 0)
const extras = (c) =>
  Object.entries(c)
    .filter(([k, v]) => v && !resources.includes(k) && !['total', 'time', 'popcap'].includes(k))
    .map(([k, v]) => v + ' ' + k.replace('_', ' '))
    .join(', ')
const group = {}
const dir = new URL('../src/catalog/', import.meta.url)
await mkdir(dir, { recursive: true })
for (const [ver, sha] of versions) {
  const summary = new Map(),
    compact = new Map()
  for (const type of ['units', 'buildings', 'technologies', 'upgrades']) {
    const raw = process.argv[2]
      ? await readFile(process.argv[2] + '/' + ver + '/' + type)
      : execFileSync(
          'curl',
          [
            '-fsSL',
            '--retry',
            '2',
            'https://raw.githubusercontent.com/aoe4world/data/' + sha + '/' + type + '/all.json',
          ],
          { maxBuffer: 15e6 },
        )
    const { data } = JSON.parse(raw)
    for (const r of data) {
      const { name, id, age, unique, civs, producedBy, costs: c } = r
      const nameText =
        type === 'upgrades'
          ? id
              .replace(/-\d$/, '')
              .replaceAll('-', ' ')
              .replace(/^./, (a) => a.toUpperCase())
          : name
      const variations = (r.productionVariations || [])
        .filter((x) => x.costs)
        .map((x) => [x.venue, costs(x.costs), x.costs.time ?? c.time ?? 0, extras(x.costs)])
      const stats = [
        r.hitpoints,
        r.weapons?.[0]?.damage,
        ...['melee', 'ranged'].map((t) => r.armor?.find((a) => a.type === t)?.value),
        r.movement?.speed,
      ]
      const fx = (r.effects || [])
        .filter(
          (x) => ['multiply', 'change'].includes(x.effect) && Number.isFinite(x.value) && x.property,
        )
        .slice(0, 4)
        .map((x) => [x.property, x.effect, x.value, (x.select?.id || x.select?.class || []).toString()])
      const payload = [
        type === 'technologies' ? 'technology' : type.slice(0, -1),
        id,
        nameText,
        age,
        +unique,
        costs(c),
        c.time || 0,
        producedBy || [],
        r.displayClasses?.[0] || '',
        extras(c),
        stats.some((x) => x != null) ? stats : null,
        variations,
        fx,
      ]
      const key = JSON.stringify(payload)
      if (!compact.has(key)) compact.set(key, [])
      for (const code of civs) {
        compact.get(key).push(code)
        summary.set([code, type, id].join('|'), [nameText, age, ...costs(c), c.time, ...stats])
      }
    }
  }
  group[ver] = summary
  if (ver === '17.1') {
    const table = [...compact].map(([k, v]) => [v.join(' '), ...JSON.parse(k)])
    console.log('Reference', summary.size, 'rows in', table.length, 'groups')
    await writeFile(
      new URL('tree.json', dir),
      '[\n' + table.map((a) => JSON.stringify(a)).join(',\n') + '\n]\n',
    )
  }
}
const changes = []
for (let i = 1; i < versions.length; i++) {
  const from = versions[i - 1][0],
    to = versions[i][0]
  const before = group[from],
    after = group[to],
    shared = new Set([...before.keys()].map((k) => k.split('|')[0]))
  for (const [key, end] of after) {
    const [code, type, id] = key.split('|')
    if (!shared.has(code)) continue
    const start = before.get(key)
    if (!start) continue
    for (let j = 1; j < end.length; j++) {
      if (start[j] != null && end[j] != null && start[j] !== end[j]) {
        changes.push([
          to,
          code,
          end[0],
          type === 'technologies' ? 'technology' : type.slice(0, -1),
          [
            '',
            'Age',
            'Food',
            'Wood',
            'Gold',
            'Stone',
            'Seconds',
            'HP',
            'Base damage',
            'Melee armour',
            'Ranged armour',
            'Speed',
          ][j],
          start[j],
          end[j],
          id,
        ])
      }
    }
  }
}
console.log('Comparisons', changes.length)
await writeFile(new URL('changes.json', dir), JSON.stringify(changes) + '\n')
