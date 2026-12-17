import React, { useState } from 'react'
import { recent, timingReport } from '../training'
import { SKILLS } from '../data'
import { names, winrate, pct, parseTime, fmt } from '../core'
import { useData, C, Grid, Select, Stat, Table, avg, Bars, Empty } from '../ui'
const metrics = {
  Rating: (m) => m.rating,
  'TC idle (s)': (m) => m.idle,
  'Villagers at 10m': (m) => m.villagers,
  'Feudal time': (m) => parseTime(m.feudal),
  'Castle time': (m) => parseTime(m.castle),
}
function Trend({ matches }) {
  const [metric, choose] = useState('Rating'),
    [index, pick] = useState(null)
  const data = recent(matches)
    .map((x) => ({ ...x, value: metrics[metric](x) }))
    .filter((x) => x.value !== null && x.value !== '' && Number.isFinite(+x.value))
    .slice(0, 20)
    .reverse()
  const values = data.map((x) => +x.value),
    min = Math.min(...values),
    max = Math.max(...values),
    latest = data[index] || data.at(-1)
  const show = (v) => (metric.endsWith('time') ? fmt(+v) : v)
  const pts = data.map(({ value }, i) => [
    data.length === 1 ? 300 : 30 + (i * 540) / (data.length - 1),
    max === min ? 92 : 160 - (135 * (value - min)) / (max - min),
  ])
  return (
    <C>
      <div className="between">
        <h2>Match trend</h2>
        <Select
          aria-label="Trend metric"
          items={Object.keys(metrics)}
          value={metric}
          onChange={(e) => {
            choose(e.target.value)
            pick(null)
          }}
        />
      </div>
      {!latest ? (
        <Empty>No {metric.toLowerCase()} entries in this selection.</Empty>
      ) : (
        <>
          <div className="between">
            <span>
              {latest.date} · {latest.civ} vs {latest.enemy}
            </span>
            <b className="good">{show(latest.value)}</b>
          </div>
          <svg viewBox="0 0 600 204" className="chart" aria-label={metric + ' by game'}>
            {[25, 70, 115, 160].map((y) => (
              <path key={y} d={'M30 ' + y + 'H570'} stroke="var(--line)" strokeDasharray="5 4" />
            ))}
            <polyline
              fill="none"
              stroke="var(--accent)"
              strokeWidth={3}
              points={pts.map((p) => p.join(',')).join(' ')}
            />
            {pts.map(([x, y], i) => (
              <g
                key={data[i].id}
                role="button"
                aria-label={data[i].date + ' · ' + show(data[i].value)}
                tabIndex={0}
                onPointerEnter={() => pick(i)}
                onClick={() => pick(i)}
                onFocus={() => pick(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') pick(i)
                }}
              >
                <circle cx={x} cy={y} r={14} fill="transparent" />
                <circle
                  cx={x}
                  cy={y}
                  r={latest === data[i] ? 8 : 5}
                  fill={latest === data[i] ? 'var(--good)' : 'var(--accent)'}
                />
              </g>
            ))}
            <text x={20} y={194} fill="currentColor" fontSize={14}>
              {data[0].date}
            </text>
            <text x={580} y={194} textAnchor="end" fill="currentColor" fontSize={14}>
              {data.at(-1).date}
            </text>
          </svg>
          <small>
            Tap or focus a point · {data.length} games · range {show(min)} – {show(max)}
          </small>
        </>
      )}
    </C>
  )
}
export default function Analytics() {
  const s = useData(),
    [scope, S] = useState('Current civilization'),
    [mode, M] = useState('All'),
    [patch, P] = useState('All patches')
  const included = (x) => scope === 'All civilizations' || x.civ === s.civ
  const m = s.matches.filter(
    (x) =>
      included(x) &&
      (mode === 'All' || x.mode === mode) &&
      (patch === 'All patches' || x.patch === patch),
  )
  const events = new Set(
    s.replayEvents.filter((x) => x.kind === 'Mistake').map((x) => x.matchId + '|' + x.skill),
  )
  const weakness = SKILLS.map((k) => ({
    label: k,
    value: m.filter((x) => x.weakness === k || events.has(x.id + '|' + k)).length,
  }))
  const attempts = s.attempts.filter(included)
  return (
    <>
      <div className="toolbar">
        <Select
          aria-label="Civilization filter"
          items={['Current civilization', 'All civilizations']}
          value={scope}
          onChange={(e) => S(e.target.value)}
        />
        <Select
          aria-label="Game mode"
          items={['All', 'Ranked 1v1', 'Quick match', 'Team game', 'AI / skirmish', 'Custom']}
          value={mode}
          onChange={(e) => M(e.target.value)}
        />
        <Select
          aria-label="Game patch"
          items={['All patches', ...new Set(s.matches.map((x) => x.patch).filter(Boolean))]}
          value={patch}
          onChange={(e) => P(e.target.value)}
        />
      </div>
      <Grid n={4}>
        <Stat label="Matches" value={m.length} />
        <Stat label="Win rate" value={m.length ? winrate(m) + '%' : '—'} />
        <Stat label="Avg TC idle (s)" value={avg(m, 'idle')} />
        <Stat label="Villagers at 10m" value={avg(m, 'villagers')} />
      </Grid>
      <Grid>
        <Trend key={scope + mode + patch} matches={m} />
        <C
          title="Recurring weaknesses"
          sub="Journal and replay mistakes counted once per match and skill."
        >
          <Bars data={weakness} />
        </C>
      </Grid>
      {['Civilization', 'Opponent'].map((label, i) => (
        <C key={label} title={label + ' performance'}>
          <Table
            headers={[label, 'Matches', 'Wins', 'Win rate']}
            rows={names
              .map((c) => [c, m.filter((x) => x[i ? 'enemy' : 'civ'] === c)])
              .filter(([, a]) => a.length)
              .map(([c, a]) => [
                c,
                a.length,
                a.filter((x) => x.result === 'Win').length,
                winrate(a) + '%',
              ])}
          />
        </C>
      ))}
      <C
        title="Opening consistency"
        sub="Training records for the selected civilization scope. Match filters apply to games only."
      >
        <Table
          headers={['Build', 'Attempts', 'Completion', 'Scored', 'Mean on target']}
          rows={[...new Set(attempts.map((a) => a.title))].map((t) => {
            const a = attempts.filter((x) => x.title === t),
              scores = a.map((x) => timingReport(x).score).filter((n) => n !== null)
            return [
              t,
              a.length,
              Math.round(a.reduce((z, x) => z + pct(x.done, x.total), 0) / a.length) + '%',
              scores.length,
              scores.length ? Math.round(scores.reduce((n, v) => n + v, 0) / scores.length) + '%' : '—',
            ]
          })}
        />
      </C>
    </>
  )
}
