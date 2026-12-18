import { plans } from './openingPlans.js'
import { codes, link } from './reference.js'

// Keep the reviewed data version independent of future tech tree refreshes.
export const openingVersion = '17.1.12388'
export const styles = ['Beginner', 'Aggressive', 'Economic', 'Fast Castle', 'Advanced']
const keys = ['intro', 'pressure', 'eco', 'castle', 'advanced']
const clock = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
const stages = {
  // Approximate gathering goals on reaching Feudal, after the builders return.
  bows: [[8, 8, 2, 0], 'Gather wood for ranged production and reserve food for the next batch.'],
  rush: [
    [10, 8, 0, 0],
    'At 200 gold send the miners to wood. Start a Barracks and a second House during the age-up.',
  ],
  foot: [[9, 7, 2, 0], 'Cut wood for infantry production. Keep the food queue running.'],
  infantry: [[10, 4, 4, 0], 'Keep four on gold for armoured units. Save wood for a Barracks.'],
  mixed: [[10, 6, 2, 0], 'Use wood for production. Keep food high for the first mounted group.'],
  cavalry: [[10, 4, 4, 0], 'Prioritise food and gold for cavalry. Keep wood for supporting units.'],
  boom: [
    [6, 6, 1, 5],
    'After paying for Feudal, move workers to wood and stone for a second Town Centre.',
  ],
  school: [[7, 6, 1, 4], 'Prepare a stone drop-off. Collect wood and stone for the first investment.'],
  trade: [[8, 7, 3, 0], 'Bank wood for infrastructure. Keep gold coming for your next investment.'],
  bank: [[10, 2, 6, 0], 'Keep wood spending low. Split returning workers between food and gold.'],
  dynasty: [[10, 3, 5, 0], 'Save food and gold for the second Feudal landmark. Keep wood for support.'],
}
const researchAt = {
  ab: 'the House of Wisdom',
  ay: 'the House of Wisdom',
  kt: 'the Town Centre',
  gol: 'the Golden Tent',
}
const ageDuration = { ab: 100, ay: 120, kt: 60, gol: 105, ch: 65, zx: 65 }
const startCount = { gol: 5, od: 5, je: 5, jin: 3, zx: 5 }
const bonusTime = {
  mo: 25,
  gol: 20,
  od: 15,
  ma: 15,
  sen: 40,
  sco: 25,
  by: 10,
  ch: 15,
  tug: 10,
  de: 20,
  ab: 10,
  ay: 10,
  ru: 10,
  vik: 15,
}
function gatherers(code, seconds) {
  const n = startCount[code] ?? 6
  if (code === 'gol') return n + 2 * Math.floor(seconds / 37)
  const lag = code === 'mo' ? 25 : code === 'ch' ? 20 : 0
  return n + Math.max(0, Math.floor((seconds - lag) / ({ od: 23, vik: 22, fr: 19 }[code] || 20)))
}
function split(target, total) {
  const portions = target.map((n) => (n * total) / target.reduce((a, b) => a + b))
  const result = portions.map(Math.floor)
  let left = total - result.reduce((a, b) => a + b)
  const order = portions.map((n, i) => [n - result[i], i]).sort(([a], [b]) => b - a)
  for (let i = 0; i < left; i++) result[order[i][1]]++
  return result
}
function opening(civ, code, setup, p, index) {
  const source = p.credit?.url || link
  const [allocation, transition] = stages[p.mix]
  const click = p.mix === 'rush' ? 135 : [160, 145, 155, 145, 150][index] + (bonusTime[code] || 0)
  const builders = researchAt[code] ? 0 : ['od', 'jin'].includes(code) ? 3 : 4
  const feudal = click + (ageDuration[code] || (p.mix === 'rush' ? 105 : 100))
  const age3 = feudal + ({ ay: 205, ab: 210 }[code] || 240)
  const castle = p.castle
    ? age3 + ({ ch: 55, zx: 55, kt: 60, ab: 100, ay: 96, gol: 105 }[code] || 80)
    : null
  const steps = []
  function add(seconds, text, target, building = 0) {
    const step = { time: clock(seconds), text }
    if (target) step.allocation = Object.freeze(split(target, gatherers(code, seconds) - building))
    steps.push(Object.freeze(step))
  }
  const start =
    setup.start ||
    'Queue villagers without gaps. Gather sheep under the Town Centre and send your Scout for more.'
  const gold = setup.gold || 'Build a House and a Mining Camp. Send the next two villagers to gold.'
  const early = setup.early || [7, 0, 2, 0]
  const utility =
    setup.utility ||
    'Rally new villagers to food. Return the first sheep and keep two villagers on gold.'
  const method = researchAt[code]
  const agePrice = code === 'zx' ? 'the cost shown after the Tang discount' : '400 food and 200 gold'
  const stage = method
    ? 'Choose ' + p.age + ' at ' + method
    : 'Send ' + builders + ' food workers' + (code === 'je' ? ' with Jeanne' : '') + ' to build ' + p.age
  const wood =
    setup.wood ||
    (['mo', 'gol'].includes(code)
      ? 'Use the Ger or nearby trees for wood.'
      : code === 'kt'
        ? 'Send cutters straight to trees.'
        : 'Place a Lumber Camp when needed.')
  const space = setup.housing || 'Check population space. Add a House before the next group fills it.'
  const feudalTarget = Object.freeze(split(allocation, gatherers(code, feudal)))
  add(
    0,
    start,
    setup.initial || [6, 0, 0, 0],
    ['mo', 'vik', 'gol', 'ma', 'sen', 'ch'].includes(code) ? 1 : 0,
  )
  add(code === 'gol' ? 37 : 20, gold)
  add(65, utility, early)
  add(105, setup.scout)
  add(click, stage + ' once you have ' + agePrice + '.', code === 'ma' ? early : [9, 0, 2, 0], builders)
  add(click + 25, transition + ' ' + wood, allocation, builders)
  add(feudal - 15, p.mix === 'rush' ? 'Finish the Barracks and keep gathering wood.' : space)
  add(feudal, 'Reach Feudal. ' + p.first, allocation)
  if (p.mix === 'boom')
    add(
      feudal + 50,
      'Aim for 400 wood and 300 stone before discounts. Scout the site before sending builders.',
      allocation,
    )
  const firstMove =
    feudal + (p.castle ? 65 : p.mix === 'boom' ? 100 : p.mix === 'rush' ? 100 : index === 1 ? 65 : 80)
  if (p.castle) {
    add(
      firstMove,
      'Scout for a push. If safe, bank for ' + p.castle + ' and rally extra villagers to food.',
      [14, 2, 7, 0],
    )
    add(
      age3 - 65,
      'Check food and gold. Adjust the split to finish the age-up cost together.',
      [16, 3, 8, 0],
    )
    const price =
      code === 'ay'
        ? '850 food and 500 gold'
        : code === 'ab'
          ? 'the discounted price after Preservation of Knowledge'
          : '1200 food and 600 gold'
    add(
      age3,
      (method
        ? 'Choose ' + p.castle + ' at ' + method
        : 'Send six food gatherers to build ' + p.castle) +
        ' when you have ' +
        price +
        '.',
    )
    add(castle, 'Reach Castle. ' + p.follow, [14, 8, 8, 0])
  } else {
    add(
      firstMove,
      p.follow,
      p.mix === 'boom' ? [9, 8, 2, 4] : p.mix === 'rush' ? [11, 11, 1, 0] : allocation,
    )
    add(
      firstMove + 45,
      p.mix === 'boom'
        ? 'Move spare stone workers back to food and wood once the centre is funded.'
        : p.mix === 'rush'
          ? 'Keep eleven on wood and bring gold miners back for upgrades.'
          : 'Scout the next food source. Replace exhausted sheep before spending on upgrades.',
      p.mix === 'boom'
        ? [13, 10, 3, 0]
        : p.mix === 'school'
          ? [12, 9, 4, 1]
          : p.mix === 'rush'
            ? [11, 11, 5, 0]
            : allocation,
    )
  }
  const end = castle || firstMove + 45
  add(end + 40, 'Check ' + p.tech + '. Research it when safe without delaying reinforcements.')
  add(end + 85, p.adapt)
  return Object.freeze({
    ...p,
    category: styles[index],
    id: 'preset:' + code + ':' + keys[index],
    civ,
    patch: openingVersion,
    source,
    author: p.credit?.name || 'Training Desk',
    steps: Object.freeze(steps),
    click: clock(click),
    feudal: clock(feudal),
    castleTime: castle ? clock(castle) : '',
    feudalTarget,
    firstMove: clock(firstMove),
    scout: setup.scout,
  })
}
const byCiv = new Map()
export function openings(civ) {
  const code = codes[civ],
    setup = plans[code]
  if (!setup) return []
  if (!byCiv.has(civ))
    byCiv.set(civ, Object.freeze(setup.plans.map((p, i) => opening(civ, code, setup, p, i))))
  return byCiv.get(civ)
}
export const isPreset = (id) => typeof id === 'string' && id.startsWith('preset:')
export const presetFor = (civ, id) => (isPreset(id) ? openings(civ).find((x) => x.id === id) : undefined)
