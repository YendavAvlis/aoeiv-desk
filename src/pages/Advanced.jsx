import { recent } from '../training'
import React, { useState, useEffect, useRef } from 'react'
import * as d3 from 'd3'
import { SKILLS } from '../data'
import { names, uid, day, parseTime, parseSteps, fmt, winrate } from '../core'
import {
  mastery,
  matrix,
  armyTotals,
  armyDps,
  scenarios,
  categories,
  codes,
  guideList,
  worldStats,
  hotkeyDefaults,
  decisionTree,
} from '../advanced'
import {
  useData,
  useChange,
  C,
  Grid,
  Field,
  Select,
  Btn,
  Stat,
  Empty,
  Table,
  external,
  form,
  add,
  Bars,
} from '../ui'
const rec = (s) => ({ id: uid(), civ: s.civ, date: day() })
const optional = ['All']
export function Mastery({ go }) {
  const s = useData(),
    change = useChange(),
    m = mastery(s, s.civ),
    [skill, S] = useState(SKILLS[0]),
    [score, N] = useState(50),
    [note, T] = useState('')
  const point = (i, r) => [
    180 + 100 * r * Math.sin((i * 2 * Math.PI) / 7),
    150 - 100 * r * Math.cos((i * 2 * Math.PI) / 7),
  ]
  const closed = d3.line().curve(d3.curveLinearClosed)
  return (
    <>
      <div className="hero">
        <div>
          <small>CIVILIZATION MASTERY</small>
          <h1>{s.civ}</h1>
          <p>
            {m.provisional ? 'Baseline pending' : 'Training index'} · {m.coverage}/7 skills assessed
          </p>
        </div>
        <strong className="stat">{m.score === null ? '—' : m.score + '%'}</strong>
      </div>
      <Grid>
        <C
          title="Competency radar"
          sub="Unknown skills are not scored; missing axes appear as open circles."
        >
          <svg className="chart" viewBox="0 0 360 300" role="img" aria-label="Mastery radar">
            {[0.25, 0.5, 0.75, 1].map((r) => (
              <path
                key={r}
                d={closed(SKILLS.map((_, i) => point(i, r)))}
                fill="none"
                stroke="var(--line)"
              />
            ))}
            {m.rows.map((r, i) => {
              const [x, y] = point(i, 1),
                [lx, ly] = point(i, 1.3),
                [px, py] = point(i, (r.score ?? 0) / 100)
              return (
                <g key={r.skill}>
                  <line x1="180" y1="150" x2={x} y2={y} stroke="var(--line)" />
                  <text x={lx} y={ly + 4} textAnchor="middle" fill="var(--text)" fontSize="10">
                    {r.skill}
                  </text>
                  {r.score === null ? (
                    <circle cx={x} cy={y} r="4" fill="none" stroke="var(--muted)" />
                  ) : (
                    <circle cx={px} cy={py} r="5" fill="var(--accent)">
                      <title>
                        {r.skill}: {r.score}%
                      </title>
                    </circle>
                  )}
                </g>
              )
            })}
            {m.coverage === 7 && (
              <path
                d={closed(m.rows.map((r, i) => point(i, r.score / 100)))}
                fill="var(--accent)"
                fillOpacity=".15"
                stroke="var(--accent)"
              />
            )}
          </svg>
          {m.rows.map((r) => (
            <div key={r.skill}>
              <div className="between">
                <span>{r.skill}</span>
                <b>{r.score === null ? 'Not assessed' : r.score + '%'}</b>
              </div>
              <progress max="100" value={r.score ?? 0} />
              <small>
                {r.evidence} scored observations · {r.drills} drills
              </small>
            </div>
          ))}
        </C>
        <C
          title="Record a competency assessment"
          sub="Self-assessment is subjective. Score only a skill you have actually practised."
        >
          <Field label="Skill">
            <Select items={SKILLS} value={skill} onChange={(e) => S(e.target.value)} />
          </Field>
          <Field label={'Assessment: ' + score + '%'}>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={score}
              onChange={(e) => N(+e.target.value)}
            />
          </Field>
          <Field label="Evidence / observation">
            <textarea value={note} onChange={(e) => T(e.target.value)} />
          </Field>
          <Btn
            disabled={!note.trim()}
            onClick={() => {
              add(change, 'assessments', { ...rec(s), skill, score, note: note.trim() })
              T('')
            }}
          >
            Save assessment
          </Btn>
          <p>
            The index needs five observations across three skills. Each skill averages the latest
            assessment, ten decisions, five logged goals and five scored rehearsals where available. The
            index weights assessed skills equally.
          </p>
          <Btn secondary onClick={() => go('Strategic coach')}>
            See training priorities
          </Btn>
        </C>
      </Grid>
      <C title="Assessment history">
        <Table
          headers={['Date', 'Skill', 'Score', 'Evidence']}
          rows={s.assessments
            .filter((x) => x.civ === s.civ)
            .slice()
            .reverse()
            .map((x) => [x.date, x.skill, x.score + '%', x.note])}
        />
      </C>
    </>
  )
}
function Branching() {
  const [node, N] = useState('start'),
    [path, P] = useState([])
  const n = decisionTree[node]
  return (
    <C
      title="Interactive strategy decision tree"
      sub="Follow scouting evidence through alternative responses."
    >
      <h3>{n.q || n.end}</h3>
      {n.choices?.map(([label, next]) => (
        <Btn
          key={label}
          secondary
          onClick={() => {
            N(next)
            P((p) => [...p, label])
          }}
        >
          {label}
        </Btn>
      ))}
      {path.length > 0 && <small>{path.join(' → ')}</small>}
      <Btn
        secondary
        onClick={() => {
          N('start')
          P([])
        }}
      >
        Restart decision tree
      </Btn>
    </C>
  )
}
export function Decisions({ initial = 'All' }) {
  const s = useData(),
    change = useChange(),
    [idx, I] = useState(0),
    [answer, A] = useState(null),
    [filter, F] = useState(initial),
    [level, L] = useState(0)
  const q = scenarios.filter(
    (x) => (!x.civ || x.civ === s.civ) && (filter === 'All' || x.skill === filter),
  )
  const current = q[idx % Math.max(1, q.length)]
  const attempts = s.decisions.filter((x) => x.civ === s.civ)
  return (
    <Grid>
      <C
        title="Strategic decision simulator"
        sub="Choose a response, review the explanation, then advance."
      >
        <Field label="Skill">
          <Select
            items={['All', ...SKILLS]}
            value={filter}
            onChange={(e) => {
              F(e.target.value)
              I(0)
              A(null)
            }}
          />
        </Field>
        {current ? (
          <>
            <div className="between">
              <span className="tag">{current.skill}</span>
              <small>
                {(idx % q.length) + 1}/{q.length}
              </small>
            </div>
            <h2>{current.q}</h2>
            {current.a.map((_, i) => {
              const j = (i + level + idx) % current.a.length
              return (
                <button
                  key={j}
                  className={
                    'answer ' +
                    (answer !== null && j === current.c
                      ? 'correct'
                      : answer === j
                        ? 'incorrect'
                        : 'secondary')
                  }
                  disabled={answer !== null}
                  onClick={() => {
                    A(j)
                    add(change, 'decisions', {
                      ...rec(s),
                      scenario: current.id,
                      skill: current.skill,
                      correct: j === current.c,
                    })
                  }}
                >
                  {current.a[j]}
                </button>
              )
            })}
            {answer !== null && (
              <>
                <p className={answer === current.c ? 'good' : 'bad'}>
                  {answer === current.c ? 'Correct' : 'Review this decision'}
                </p>
                <p>{current.e}</p>
                <Btn
                  onClick={() => {
                    I(idx + 1)
                    A(null)
                    L(level + 1)
                  }}
                >
                  Next scenario
                </Btn>
              </>
            )}
          </>
        ) : (
          <Empty>No scenarios in this category yet. Try All.</Empty>
        )}
      </C>
      <div className="stack">
        <Branching />
        <C title="Decision practice history">
          <Stat
            label="Accuracy"
            value={
              attempts.length
                ? Math.round((attempts.filter((x) => x.correct).length / attempts.length) * 100) + '%'
                : '—'
            }
            sub={attempts.length + ' answers'}
          />
          <Table
            headers={['Date', 'Skill', 'Result']}
            rows={attempts
              .slice(-12)
              .reverse()
              .map((x) => [x.date, x.skill, x.correct ? 'Correct' : 'Review'])}
          />
        </C>
      </div>
    </Grid>
  )
}
export function Library({ go }) {
  const s = useData(),
    change = useChange(),
    [list, L] = useState([]),
    [status, T] = useState(''),
    [busy, B] = useState(false),
    [cat, K] = useState('All')
  async function fetchGuides() {
    B(true)
    L([])
    try {
      if (!codes[s.civ]) throw Error('API civilization code not verified; use the source website')
      const r = await fetch('https://aoe4guides.com/api/builds?civ=' + codes[s.civ], {
        signal: AbortSignal.timeout(15000),
      })
      if (!r.ok) throw Error('HTTP ' + r.status)
      L(guideList(await r.json()).slice(0, 10))
      T('Community guides · check author and patch before use.')
    } catch (e) {
      T(e.message + ' — use the source link or manual import.')
    } finally {
      B(false)
    }
  }
  return (
    <>
      <Grid>
        <C
          title="Community build order discovery"
          sub={s.civ + ' · source-linked, not automatically certified professional'}
        >
          <Btn disabled={busy} onClick={fetchGuides}>
            {busy ? 'Loading…' : 'Fetch up to 10 community guides'}
          </Btn>
          <p>{external('https://aoe4guides.com/', 'Browse all civilizations on AoE4 Guides')}</p>
          <p>{status}</p>
          {list.map((x) => (
            <div className="strategy-tile" key={x.id}>
              <b>{x.title}</b>
              <p>
                {x.author} · {x.patch}
              </p>
              <p>{external('https://aoe4guides.com/api/builds/' + x.id, 'Original guide JSON')}</p>
            </div>
          ))}
        </C>
        <C
          title="Save a patch-specific opening"
          sub="Copy verified instructions into the timed trainer; retain source attribution."
        >
          <form
            onSubmit={(e) => {
              const f = form(e)
              try {
                const steps = parseSteps(f.steps)
                add(change, 'builds', {
                  ...rec(s),
                  title: f.title.trim(),
                  patch: f.patch.trim(),
                  source: f.source,
                  category: f.category,
                  steps,
                })
                T('Saved to trainer')
                e.currentTarget.reset()
              } catch (err) {
                T(err.message)
              }
            }}
          >
            <Field label="Title">
              <input name="title" required />
            </Field>
            <Field label="Category">
              <Select name="category" items={categories} />
            </Field>
            <Field label="Patch / season">
              <input name="patch" required />
            </Field>
            <Field label="Original guide URL">
              <input name="source" type="url" pattern="https?://.*" required />
            </Field>
            <Field label="Timed steps (M:SS | action)">
              <textarea name="steps" required rows="6" placeholder="0:00 | Your verified opening step" />
            </Field>
            <button>Save guide</button>
          </form>
          <Btn secondary onClick={() => go('Build orders')}>
            Open timed trainer
          </Btn>
        </C>
      </Grid>
      <C title="Your offline guide library">
        <Select items={['All', ...categories]} value={cat} onChange={(e) => K(e.target.value)} />
        <Table
          headers={['Title', 'Category', 'Patch', 'Source', 'Train']}
          rows={s.builds
            .filter((x) => x.civ === s.civ && (cat === 'All' || x.category === cat))
            .map((x) => [
              x.title,
              x.category || 'Uncategorized',
              x.patch,
              external(x.source, 'Guide') || '—',
              <Btn secondary onClick={() => go('Build orders', { buildId: x.id })}>
                Rehearse
              </Btn>,
            ])}
        />
      </C>
    </>
  )
}
export function Matrix() {
  const s = useData(),
    [map, M] = useState('All'),
    [mode, D] = useState('All'),
    [from, F] = useState(''),
    [to, T] = useState(''),
    [min, N] = useState(3),
    [selected, S] = useState(null)
  const a = matrix(s.matches, {
    map: map === 'All' ? '' : map,
    mode: mode === 'All' ? '' : mode,
    from,
    to,
    min,
  })
  const cell = selected ? a[selected[0]][selected[1]] : null
  return (
    <>
      <C
        title="Matchup intelligence"
        sub="25 × 25 ordered matchups · personal results only. Small samples are hidden."
      >
        <Grid n={3}>
          <Field label="Map">
            <Select
              items={['All', ...new Set(s.matches.map((x) => x.map).filter(Boolean))]}
              value={map}
              onChange={(e) => M(e.target.value)}
            />
          </Field>
          <Field label="Mode">
            <Select
              items={['All', ...new Set(s.matches.map((x) => x.mode).filter(Boolean))]}
              value={mode}
              onChange={(e) => D(e.target.value)}
            />
          </Field>
          <Field label="Minimum sample">
            <input
              type="number"
              min="1"
              max="1000"
              value={min}
              onChange={(e) => N(Math.max(1, +e.target.value))}
            />
          </Field>
          <Field label="From">
            <input type="date" value={from} onChange={(e) => F(e.target.value)} />
          </Field>
          <Field label="To">
            <input type="date" value={to} onChange={(e) => T(e.target.value)} />
          </Field>
        </Grid>
        <div className="tablewrap matrix">
          <table>
            <thead>
              <tr>
                <th>Your civ ↓</th>
                {names.map((n) => (
                  <th key={n} title={n}>
                    {n
                      .split(' ')
                      .map((x) => x[0])
                      .join('').length > 1
                      ? n
                          .split(' ')
                          .map((x) => x[0])
                          .join('')
                      : n.slice(0, 3)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {a.map((r, i) => (
                <tr key={names[i]}>
                  <th>{names[i]}</th>
                  {r.map((v, j) => (
                    <td key={v.enemy}>
                      <button
                        className="matrixcell"
                        style={{
                          background:
                            v.rate === null
                              ? 'var(--bg)'
                              : d3.interpolateRgb('#904d45', '#31775d')(v.rate / 100),
                          color: v.rate === null ? 'var(--muted)' : 'white',
                        }}
                        title={`${v.civ} vs ${v.enemy}: ${v.n} games`}
                        onClick={() => S([i, j])}
                      >
                        {v.rate === null ? '—' : v.rate + '%'}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {cell && (
          <p>
            <b>
              {cell.civ} vs {cell.enemy}
            </b>{' '}
            · {cell.n} matches · {cell.rate === null ? 'Insufficient sample' : cell.rate + '% wins'}
          </p>
        )}
      </C>
    </>
  )
}
const example = [
  {
    name: 'Example spear',
    hp: 80,
    damage: 7,
    armor: 0,
    interval: 1.5,
    bonus: 20,
    food: 60,
    wood: 20,
    gold: 0,
  },
  {
    name: 'Example cavalry',
    hp: 150,
    damage: 12,
    armor: 2,
    interval: 1.5,
    bonus: 0,
    food: 100,
    wood: 0,
    gold: 100,
  },
]
export function Army() {
  const s = useData(),
    units = [...example, ...s.units],
    [a, A] = useState([{ name: example[0].name, count: 10, bonus: true }]),
    [b, B] = useState([{ name: example[1].name, count: 5, bonus: false }])
  const resolve = (rows) =>
    rows.flatMap((r) => {
      const unit = units.find((u) => u.name === r.name)
      return unit ? [{ ...r, unit }] : []
    })
  const x = resolve(a),
    y = resolve(b),
    ta = armyTotals(x),
    tb = armyTotals(y)
  function editor(rows, set) {
    return (
      <>
        {rows.map((r, i) => (
          <div className="strategy-tile" key={i}>
            <Select
              items={units.map((u) => u.name)}
              value={r.name}
              onChange={(e) => set(rows.map((q, j) => (j === i ? { ...q, name: e.target.value } : q)))}
            />
            <Field label="Count">
              <input
                type="number"
                min="0"
                max="200"
                value={r.count}
                onChange={(e) =>
                  set(
                    rows.map((q, j) =>
                      j === i
                        ? { ...q, count: Math.min(200, Math.max(0, Math.floor(+e.target.value))) }
                        : q,
                    ),
                  )
                }
              />
            </Field>
            <label className="check">
              <input
                type="checkbox"
                checked={r.bonus}
                onChange={(e) =>
                  set(rows.map((q, j) => (j === i ? { ...q, bonus: e.target.checked } : q)))
                }
              />{' '}
              Apply bonus to all targets
            </label>
            <Btn secondary onClick={() => set(rows.filter((_, j) => j !== i))}>
              Remove
            </Btn>
          </div>
        ))}
        <Btn secondary onClick={() => set([...rows, { name: units[0].name, count: 1, bonus: false }])}>
          Add unit group
        </Btn>
      </>
    )
  }
  return (
    <>
      <Grid>
        <C title="Your army">{editor(a, A)}</C>
        <C title="Opponent army">{editor(b, B)}</C>
      </Grid>
      <C
        title="Army comparison"
        sub="Theoretical initial DPS against count-weighted armor; no predicted winner. Sample units are illustrative. Add verified unit stats in Combat lab."
      >
        <Table
          headers={['Metric', 'Your army', 'Opponent']}
          rows={[
            ...Object.keys(ta).map((k) => [k, ta[k], tb[k]]),
            ['Estimated DPS', armyDps(x, y).toFixed(1), armyDps(y, x).toFixed(1)],
            [
              'Total resources',
              ta.food + ta.wood + ta.gold + ta.stone,
              tb.food + tb.wood + tb.gold + tb.stone,
            ],
          ]}
        />
        <p>
          Bonus applicability is manually selected. Formation, ranged/melee distinctions, targeting,
          movement, charges, siege splash and casualties are not simulated.
        </p>
      </C>
    </>
  )
}
export function Replay() {
  const s = useData(),
    change = useChange(),
    matches = recent(s.matches.filter((x) => x.civ === s.civ)),
    [id, I] = useState(''),
    [msg, M] = useState('')
  const match = matches.find((x) => x.id === id) || matches[0],
    events = s.replayEvents.filter((x) => x.matchId === match?.id).sort((a, b) => a.second - b.second)
  return (
    <>
      {!match ? (
        <C title="Replay studio">
          <Empty>Log or import a match first.</Empty>
        </C>
      ) : (
        <>
          <C
            title="Replay review"
            sub="Manual observations linked to a match; this is not a binary replay parser."
          >
            <select value={match.id} onChange={(e) => I(e.target.value)}>
              {matches.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.date} · {x.enemy} · {x.result}
                </option>
              ))}
            </select>
            <p>{external(match.replay, 'Open match / replay source')}</p>
            <p>
              {match.map} · {match.duration} min · Feudal {match.feudal || '—'} · Castle{' '}
              {match.castle || '—'}
            </p>
            <svg viewBox="0 0 640 100" className="chart" role="img" aria-label="Replay events timeline">
              <line x1="30" x2="610" y1="50" y2="50" stroke="var(--line)" strokeWidth="3" />
              {events.map((x, i) => {
                const px = 30 + 580 * Math.min(1, x.second / (Math.max(1, match.duration) * 60))
                return (
                  <g key={x.id}>
                    <circle
                      cx={px}
                      cy={50}
                      r="6"
                      fill={x.kind === 'Mistake' ? 'var(--bad)' : 'var(--accent)'}
                    >
                      <title>
                        {fmt(x.second)} {x.note}
                      </title>
                    </circle>
                    <text
                      x={px}
                      y={i % 2 ? 75 : 30}
                      textAnchor="middle"
                      fill="var(--text)"
                      fontSize="10"
                    >
                      {fmt(x.second)}
                    </text>
                  </g>
                )
              })}
              <text x="30" y="94" fill="var(--muted)" fontSize="10">
                0:00
              </text>
              <text x="610" y="94" textAnchor="end" fill="var(--muted)" fontSize="10">
                {match.duration}m
              </text>
            </svg>
          </C>
          <Grid>
            <C title="Add turning point">
              <form
                onSubmit={(e) => {
                  const f = form(e),
                    second = parseTime(f.time)
                  if (second === null || second > match.duration * 60 + 59) {
                    M('Enter a valid time within the match (duration rounded to minutes).')
                    return
                  }
                  add(change, 'replayEvents', {
                    ...rec(s),
                    matchId: match.id,
                    second,
                    skill: f.skill,
                    kind: f.kind,
                    note: f.note.trim(),
                  })
                  M('Observation saved')
                  e.currentTarget.reset()
                }}
              >
                <Field label="Timestamp M:SS">
                  <input name="time" required placeholder="5:30" />
                </Field>
                <Field label="Type">
                  <Select
                    name="kind"
                    items={['Mistake', 'Turning point', 'Good decision', 'Economic disruption']}
                  />
                </Field>
                <Field label="Skill">
                  <Select name="skill" items={SKILLS} />
                </Field>
                <Field label="Observation and alternative">
                  <textarea name="note" required rows="4" />
                </Field>
                <button>Save observation</button>
              </form>
              <p role="status">{msg}</p>
            </C>
            <C title="Timeline observations">
              {events.length ? (
                events.map((x) => (
                  <div className="strategy-tile" key={x.id}>
                    <b>
                      {fmt(x.second)} · {x.kind}
                    </b>
                    <small>{x.skill}</small>
                    <p>{x.note}</p>
                    <Btn
                      secondary
                      onClick={() => {
                        if (confirm('Delete this observation?'))
                          change((d) => ({
                            ...d,
                            replayEvents: d.replayEvents.filter((y) => y.id !== x.id),
                          }))
                      }}
                    >
                      Remove
                    </Btn>
                  </div>
                ))
              ) : (
                <Empty>No replay observations recorded.</Empty>
              )}
            </C>
          </Grid>
        </>
      )}
    </>
  )
}
export function Hotkeys() {
  const s = useData(),
    change = useChange(),
    bindings = { ...hotkeyDefaults, ...s.bindings },
    actions = Object.keys(hotkeyDefaults),
    [target, T] = useState(''),
    [start, S] = useState(0),
    [feedback, F] = useState(''),
    [edit, E] = useState(false),
    [count, N] = useState(0)
  const active = useRef(false)
  useEffect(() => {
    if (!target) return
    function listener(e) {
      if (
        e.repeat ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        !active.current ||
        /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target?.tagName || '')
      )
        return
      e.preventDefault()
      active.current = false
      const correct = e.key.toLowerCase() === bindings[target].toLowerCase()
      const ms = Math.max(0, Math.round(performance.now() - start))
      add(change, 'hotkeys', { ...rec(s), action: target, correct, ms })
      F(`${correct ? 'Correct' : 'Incorrect — expected ' + bindings[target]} · ${ms} ms`)
      T('')
      N((c) => c + 1)
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [target, start, s.civ, s.bindings])
  const rows = s.hotkeys.filter((x) => x.civ === s.civ),
    correct = rows.filter((x) => x.correct)
  return (
    <Grid>
      <C
        title="Keyboard reaction drill"
        sub="Example bindings are not verified game defaults. Customize to match your game settings. Physical keyboard required."
      >
        <div
          className="hotkeystage"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              active.current = false
              T('')
              F('Canceled')
            }
          }}
        >
          <small>{target ? 'PRESS THE ASSIGNED KEY' : 'READY'}</small>
          <h1>{target || 'Control group practice'}</h1>
          <p>{feedback}</p>
        </div>
        <Btn
          disabled={!!target}
          onClick={() => {
            T(actions[count % actions.length])
            S(performance.now())
            active.current = true
            F('')
            document.querySelector('.hotkeystage')?.focus()
          }}
        >
          Start next prompt
        </Btn>
        <Btn
          secondary
          onClick={() => {
            active.current = false
            T('')
            F('Canceled')
          }}
        >
          Cancel
        </Btn>
        <p>
          Accuracy: {rows.length ? Math.round((correct.length / rows.length) * 100) + '%' : '—'} · Mean
          correct response:{' '}
          {correct.length
            ? Math.round(correct.reduce((a, x) => a + x.ms, 0) / correct.length) + ' ms'
            : '—'}
        </p>
      </C>
      <C title="Custom key bindings">
        <Btn
          secondary
          onClick={() => {
            active.current = false
            T('')
            E(!edit)
          }}
        >
          {edit ? 'Close editor' : 'Edit keys'}
        </Btn>
        {actions.map((a) => (
          <Field key={a} label={a}>
            {edit ? (
              <input
                maxLength="32"
                value={bindings[a]}
                onChange={(e) => {
                  const v = e.target.value
                  if (v.trim())
                    change((x) => ({ ...x, bindings: { ...x.bindings, [a]: v.toLowerCase() } }))
                }}
              />
            ) : (
              <b>{bindings[a]}</b>
            )}
          </Field>
        ))}
        <Btn
          secondary
          onClick={() => {
            if (confirm('Restore example bindings?')) change((x) => ({ ...x, bindings: {} }))
          }}
        >
          Reset bindings
        </Btn>
      </C>
      <C title="Reaction history">
        <Bars
          data={correct.slice(-15).map((x, i) => ({ label: String(i + 1), value: x.ms }))}
          label="Response time in milliseconds"
        />
      </C>
    </Grid>
  )
}
const metrics = [
  'Feudal age (seconds)',
  'Castle age (seconds)',
  'TC idle (seconds)',
  'Villagers at minute 10',
]
export function Benchmarks() {
  const s = useData(),
    change = useChange(),
    [patch, P] = useState(''),
    [rank, R] = useState('All'),
    [data, D] = useState(null),
    [status, T] = useState(''),
    [busy, B] = useState(false)
  async function load() {
    B(true)
    D(null)
    try {
      const params = new URLSearchParams()
      if (patch.trim()) params.set('patch', patch.trim())
      if (rank !== 'All') params.set('rank_level', rank.toLowerCase())
      const r = await fetch('https://aoe4world.com/api/v0/stats/rm_solo/civilizations?' + params, {
        signal: AbortSignal.timeout(15000),
      })
      if (!r.ok) throw Error('HTTP ' + r.status)
      const raw = await r.json(),
        rows = worldStats(raw)
      if (!rows.length) throw Error('No supported stats')
      D({ rows, patch: raw.patch, rank: raw.rank_level || 'All', date: new Date().toISOString() })
      T('Retrieved public population statistics. Not a like-for-like personal ranking.')
    } catch (e) {
      T('Fetch unavailable: ' + e.message)
    } finally {
      B(false)
    }
  }
  const matches = s.matches.filter((x) => x.civ === s.civ && x.mode === 'Ranked 1v1'),
    current = data?.rows.find((x) => x.civ === s.civ)
  function mean(metric) {
    const a = matches
      .map((m) =>
        metric === metrics[0]
          ? parseTime(m.feudal || '')
          : metric === metrics[1]
            ? parseTime(m.castle || '')
            : metric === metrics[2]
              ? m.idle
              : m.villagers,
      )
      .filter((x) => x !== null && x !== '' && x != null && Number.isFinite(+x))
    return a.length
      ? { value: (a.reduce((t, x) => t + Number(x), 0) / a.length).toFixed(1), n: a.length }
      : null
  }
  return (
    <>
      <Grid>
        <C title="Competitive context · AoE4 World" sub="Public ranked 1v1 sample; internet required.">
          <Field label="Patch ID (blank = API default)">
            <input value={patch} onChange={(e) => P(e.target.value)} />
          </Field>
          <Field label="Rank bracket">
            <Select
              items={['All', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Conqueror']}
              value={rank}
              onChange={(e) => R(e.target.value)}
            />
          </Field>
          <Btn disabled={busy} onClick={load}>
            {busy ? 'Fetching…' : 'Fetch competitive statistics'}
          </Btn>
          <p>{status}</p>
          {data && (
            <>
              <small>
                Patch {data.patch} · {data.rank} · fetched {data.date}
              </small>
              <Table
                headers={['Scope', 'Win rate', 'Games']}
                rows={[
                  [
                    s.civ + ' personal (all patches)',
                    matches.length ? winrate(matches) + '%' : '—',
                    matches.length,
                  ],
                  [s.civ + ' public', current ? current.rate.toFixed(1) + '%' : '—', current?.n ?? '—'],
                ]}
              />
              <Bars
                data={data.rows.map((x) => ({ label: x.civ, value: Math.round(x.rate) }))}
                label="Public civilization win rates"
              />
            </>
          )}
          <p>
            {external('https://aoe4world.com/stats/rm_solo', 'Public statistics')} ·{' '}
            {external('https://aoe4world.com/stats/analytics/ageups', 'Age-up statistics')}
          </p>
        </C>
        <C
          title="Source-linked timing benchmark"
          sub="Record a published or measured comparison. No fabricated professional targets."
        >
          <form
            onSubmit={(e) => {
              const f = form(e)
              add(change, 'benchmarks', {
                ...rec(s),
                metric: f.metric,
                value: +f.value,
                sample: +f.sample,
                patch: f.patch,
                rank: f.rank,
                source: f.source,
              })
              e.currentTarget.reset()
            }}
          >
            <Field label="Metric">
              <Select name="metric" items={metrics} />
            </Field>
            <Field label="Benchmark value (seconds or villagers)">
              <input type="number" name="value" min="0" step="any" required />
            </Field>
            <Field label="Sample size">
              <input type="number" name="sample" min="1" required />
            </Field>
            <Field label="Patch">
              <input name="patch" required />
            </Field>
            <Field label="Rank / population">
              <input name="rank" required />
            </Field>
            <Field label="Source URL">
              <input name="source" type="url" pattern="https?://.*" required />
            </Field>
            <button>Save benchmark</button>
          </form>
        </C>
      </Grid>
      <C
        title="Personal comparison"
        sub="Personal means across logged ranked matches; patch and rank may differ from benchmarks."
      >
        <Table
          headers={['Metric', 'Personal mean (n)', 'Reference (n)', 'Patch / scope', 'Source', 'Action']}
          rows={s.benchmarks
            .filter((x) => x.civ === s.civ)
            .map((x) => {
              const m = mean(x.metric)
              return [
                x.metric,
                m ? `${m.value} (${m.n})` : '—',
                `${x.value} (${x.sample})`,
                x.patch + ' · ' + x.rank,
                external(x.source, 'Source'),
                <Btn
                  secondary
                  onClick={() => {
                    if (confirm('Delete benchmark?'))
                      change((d) => ({ ...d, benchmarks: d.benchmarks.filter((b) => b.id !== x.id) }))
                  }}
                >
                  Remove
                </Btn>,
              ]
            })}
        />
      </C>
    </>
  )
}
