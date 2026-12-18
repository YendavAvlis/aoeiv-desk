import { openings } from './openings.js'
import { timingReport, recent, opponents, coach } from './training.js'
import { codes } from './reference.js'

export function buildMastery(attempts, b) {
  const all = recent(attempts.filter((a) => a.civ === b.civ && a.buildId === b.id))
  const scored = all.map((a) => timingReport(a).score).filter((v) => v != null)
  const sample = scored.slice(0, 5)
  return {
    runs: all.length,
    n: sample.length,
    average: sample.length ? Math.round(sample.reduce((n, x) => n + x, 0) / sample.length) : null,
    best: scored.length ? Math.max(...scored) : null,
    latest: scored[0] ?? null,
  }
}
export function recommend(s, enemy = '', level = s.openingLevel, map = s.map) {
  const civ = s.civ
  const options = openings(civ)
  const candidate = opponents(s, civ).find((o) => o.losses >= 2)
  const rival = enemy || candidate?.enemy || ''
  const losses = recent(s.matches.filter((m) => m.civ === civ))
    .slice(0, 50)
    .filter((m) => m.enemy === rival && m.result === 'Loss').length
  const history = s.attempts.filter((a) => a.civ === civ)
  const experienced = history.filter((a) => timingReport(a).score >= 80).length
  const skill =
    level === 'Auto'
      ? experienced >= 5
        ? 'Advanced'
        : experienced >= 2 || s.matches.filter((x) => x.civ === civ).length >= 5
          ? 'Intermediate'
          : 'Beginner'
      : level
  const weakness = coach(s, civ).find((x) => x.mistakes >= 2)
  const weights =
    skill === 'Beginner' ? [3, 0, 0, 0, 0] : skill === 'Intermediate' ? [2, 2, 2, 2, 0] : [0, 2, 2, 3, 5]
  const why = weights.map(() => [])
  function add(index, n, reason) {
    weights[index] += n
    why[index].push(reason)
  }
  const water = ['Four Lakes', 'Boulder Bay', 'Archipelago'].includes(map)
  if (['Mountain Pass', 'Hill and Dale', 'French Pass'].includes(map)) {
    add(3, 4, 'Defensible approaches on ' + map + ' give you time to save for Castle.')
    add(2, 2, 'Use the safer approaches on ' + map + ' to expand.')
  } else if (['Dry Arabia', 'Lipany', 'High View'].includes(map)) {
    add(1, 2, 'Use the flanks on ' + map + ' to put early pressure on exposed resources.')
  }
  const code = codes[rival]
  if (code) {
    const extra = Math.min(3, losses)
    if (['fr', 'je', 'mo', 'gol', 'ru', 'jin', 'de', 'ot', 'vik', 'by', 'tug'].includes(code))
      add(
        0,
        5 + extra,
        'Against ' + rival + ', rehearse protecting your food and gold from early raids.',
      )
    else if (['ab', 'ch', 'ay', 'hr', 'ma', 'ja', 'zx', 'hl', 'sen'].includes(code))
      add(
        1,
        4 + extra,
        'Scout ' + rival + ' for an economic investment and pressure it before it pays off.',
      )
    else add(2, 3 + extra, 'Against ' + rival + ', practise expanding only after checking for a push.')
  }
  if (weakness) {
    const i = {
      Economy: 2,
      'Build order': 0,
      Scouting: 1,
      'Unit counters': 0,
      Micro: 1,
      'Decision-making': 3,
      Multitasking: 4,
    }[weakness.skill]
    add(i, 7, weakness.skill + ' came up in ' + weakness.mistakes + ' recent reviews.')
  }
  if (skill === 'Beginner') add(0, 2, 'Rehearse one production cycle and keep your first group alive.')
  if (skill === 'Advanced')
    add(4, 1, 'Practise coordinating a second threat while keeping the economy active.')
  const index = weights.indexOf(Math.max(...weights))
  const reason =
    why[index].join(' ') || 'Use this opening to practise your first military and economy transition.'
  const note = water ? 'Land practice only. Plan fishing and naval defence separately.' : ''
  return { build: options[index], skill, rival, losses, reason, note, map }
}
