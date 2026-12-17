import table from './catalog/tree.json' with { type: 'json' }
import { codes, titleCase } from './reference.js'
import { resources } from './rehearsal.js'
const cache = new Map()
export function catalog(name) {
  if (!cache.has(name)) {
    const rows = table
      .filter((r) => r[0].split(' ').includes(codes[name]))
      .map(([, kind, id, name, age, unique, cost, cycle, via, role, extra, stats, variants, fx]) => ({
        kind,
        id,
        name,
        age,
        unique: !!unique,
        cost,
        cycle,
        via,
        role,
        extra,
        stats,
        variants,
        fx,
        key: kind + '/' + id,
      }))
    cache.set(
      name,
      rows.sort((a, b) => a.age - b.age || b.unique - a.unique || a.name.localeCompare(b.name)),
    )
  }
  return cache.get(name)
}
export const costLabel = (cost, extra = '') =>
  [...cost.map((v, i) => (v ? v + ' ' + resources[i].toLowerCase() : '')), extra]
    .filter(Boolean)
    .join(' · ') || 'No listed cost'
export function suggested(civ, goal) {
  const tree = catalog(civ).filter((r) => r.kind === 'technology' && r.age > 0)
  const rank =
    goal === 'Economy'
      ? [
          /wheelbarrow|carrying|survival-techniques/,
          /horticulture|double-broadax|fertilization|lumber|gather|farm|agriculture/,
          /mining|mill|forestry/,
        ]
      : goal === 'Defence'
        ? [/armor|armour|textiles|fortification/, /wall|tower|outpost|emplacement/, /keep|town-center/]
        : [
            /rangedAttack|meleeAttack|attackSpeed|bloomery|steeled-arrow/,
            /siege|infantry|archery-range|barracks|stable/,
            /military|blacksmith/,
          ]
  const items = tree
    .map((r) => ({
      ...r,
      fit: rank.findIndex((re) => re.test([r.id, ...r.via, ...r.fx.map((x) => x[0])].join(' '))),
    }))
    .filter((r) => r.fit >= 0)
  return items.sort((a, b) => a.fit + a.age - (b.fit + b.age) || a.age - b.age).slice(0, 3)
}
export function describeEffect([property, mode, n, scope]) {
  if (property === 'unknown') return ''
  return (
    titleCase(property) +
    ' ' +
    (mode === 'multiply' ? '× ' + n : (n >= 0 ? '+' : '') + n) +
    (scope ? ' · ' + titleCase(scope) : '')
  )
}
export function presets(civ) {
  const rows = catalog(civ),
    units = rows.filter((x) => x.kind === 'unit')
  const list = []
  for (const u of units) {
    for (const [venue, cost, cycle, extra] of [['', u.cost, u.cycle, u.extra], ...u.variants]) {
      if (!cycle || extra || !cost.some(Boolean)) continue
      const id = u.id + (venue ? '/' + venue : '')
      if (list.some((x) => x.id === id)) continue
      const batch =
        civ === 'Golden Horde' &&
        /^(villager|archer|horseman|spearman|crossbowman|man-at-arms|handcannoneer|keshik|kipchak-archer)-/.test(
          u.id,
        )
          ? 2
          : 1
      list.push({
        id,
        name:
          u.name + ' · ' + ['', 'I', 'II', 'III', 'IV'][u.age] + (venue ? ' · ' + titleCase(venue) : ''),
        cost,
        cycle,
        count: 1,
        batch,
        discount: 0,
        speed: 0,
      })
    }
  }
  return list
}
export function baseEconomy(civ) {
  const options = presets(civ),
    vil = options.find((q) => /^(gilded-)?villager-1$/.test(q.id))
  const army =
    options.find((q) => q.id === 'longbowman-2' || q.id === 'royal-knight-2') ||
    options.find((q) => /spearman|archer|horseman/.test(q.id)) ||
    options.find((q) => q.id !== vil?.id)
  return {
    workers: [8, 4, 3, 0],
    rates: [38, 38, 38, ['Mongols', 'Golden Horde'].includes(civ) ? 0 : 38],
    bonus: [0, 0, 0, 0],
    stock: [100, 50, 0, 0],
    passive: [0, 0, 0, 0],
    minutes: 5,
    queues: [vil, army].filter(Boolean),
  }
}
export function simulate(p) {
  const effective = p.rates.map((rate, i) => rate * (1 + p.bonus[i] / 100))
  const income = p.workers.map((n, i) => n * effective[i] + p.passive[i])
  const demand = income.map((_, i) =>
    p.queues.reduce(
      (sum, q) =>
        sum +
        (q.cost[i] * q.batch * q.count * (1 - q.discount / 100) * 60 * (1 + q.speed / 100)) / q.cycle,
      0,
    ),
  )
  const net = income.map((v, i) => v - demand[i])
  const required = demand.map((v, i) =>
    v <= p.passive[i] ? 0 : effective[i] ? Math.ceil((v - p.passive[i]) / effective[i] - 1e-9) : null,
  )
  return {
    effective,
    income,
    demand,
    net,
    required,
    projected: net.map((v, i) => p.stock[i] + v * p.minutes),
    out: net.map((v, i) => (v < 0 ? p.stock[i] / -v : null)),
  }
}
