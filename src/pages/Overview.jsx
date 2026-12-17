import React, { useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Swords,
  Trophy,
  Clock3,
  ChartNoAxesCombined,
  Check,
  Target,
  Star,
  SlidersHorizontal,
  Flag,
} from 'lucide-react'
import Landscape from '../Landscape'
import { day, pct, winrate } from '../core'

import { useData, useChange, C, Btn, MatchTable } from '../ui'
import {
  mastery,
  minutesUsed,
  recent,
  coach,
  sessionFocus,
  monday,
  shiftDate,
  slotDone,
} from '../training'
import { launch } from './Coach'
export default function Overview({ go }) {
  const s = useData(),
    change = useChange(),
    today = day(),
    m = recent(s.matches.filter((x) => x.civ === s.civ)),
    q = s.quiz.filter((x) => x.civ === s.civ),
    drills = s.drills.filter((x) => x.civ === s.civ)
  const focus = sessionFocus(s, today),
    minute = minutesUsed(s, today),
    index = mastery(s, s.civ),
    plan = coach(s, s.civ),
    start = monday(today)
  const [picked, D] = useState(today),
    [mode, Mode] = useState('Practice')
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDate(start, i),
      slot = s.sessions.find((x) => x.date === date && x.civ === s.civ)
    return { date, slot, done: slot && slotDone(s, slot), used: minutesUsed(s, date) }
  })
  const selected = week.find((x) => x.date === picked) || week[0],
    target = selected.slot
  const fresh = !(
    drills.length +
    m.length +
    s.attempts.filter((x) => x.civ === s.civ).length +
    index.evidence
  )
  const draft = s.drafts[s.civ]
  const stats = [
    [
      Swords,
      'Matches',
      m.length,
      m.length ? m.filter((x) => x.result === 'Win').length + ' wins' : 'No games logged',
      'Match journal',
    ],
    [Trophy, 'Win rate', m.length ? winrate(m) + '%' : '—', 'All recorded games', 'Analytics'],
    [
      Target,
      'Drills',
      drills.length,
      drills.filter((x) => x.date >= start && x.date <= today).length + ' this week',
      'Practice lab',
    ],
    [
      ChartNoAxesCombined,
      'Quiz accuracy',
      q.length ? pct(q.filter((x) => x.correct).length, q.length) + '%' : '—',
      q.length + ' answers',
      'Practice lab',
    ],
  ]
  return (
    <>
      <section className="panorama">
        <Landscape />
        <div className="campaign">
          <div className="overline">
            <span className="rule" />{' '}
            {draft
              ? 'Rehearsal in progress'
              : !focus.minutes
                ? 'Daily budget reached'
                : 'Today’s training'}{' '}
          </div>
          <h2>{draft ? 'Resume your opening' : !focus.minutes ? 'Review your session' : focus.title}</h2>
          <div className="missionMeta">
            <span>
              <Flag size={14} />
              {s.civ}
            </span>
            <i />{' '}
            {focus.enemy && !draft && (
              <>
                vs {focus.enemy}
                <i />
              </>
            )}
            <span>
              <Clock3 size={14} />
              {draft ? 'Saved timer' : !focus.minutes ? minute + ' min logged' : focus.minutes + ' min'}
            </span>
            {!draft && !!focus.minutes && (
              <>
                <i />
                {focus.skill}
              </>
            )}
          </div>
          <p>
            {draft
              ? 'Your timer, resource counts and completed steps are saved on this device.'
              : !focus.minutes
                ? 'Take a moment to note what worked and what to try next.'
                : focus.exercise}
          </p>
          <div className="toolbar">
            <Btn
              onClick={() =>
                draft ? go('Build orders') : !focus.minutes ? go('Analytics') : launch(go, focus)
              }
            >
              {draft
                ? 'Resume rehearsal'
                : !focus.minutes
                  ? 'See progress'
                  : fresh
                    ? 'Start first drill'
                    : 'Start training'}
              <ArrowRight size={16} />
            </Btn>
            <button className="ghost" onClick={() => go('Strategic coach')}>
              View coach <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </section>
      <div className="metrics">
        {stats.map(([Icon, label, n, sub, page]) => (
          <button key={label} className="metric" onClick={() => go(page)}>
            <span className="metricicon">
              <Icon size={19} />
            </span>
            <span className="metriclabel">{label}</span>
            <strong>{n}</strong>
            <small>{sub}</small>
          </button>
        ))}
      </div>
      <div className="board">
        <C className="weekly">
          <div className="between">
            <h2>This week</h2>
            <button className="link" onClick={() => go('Weekly plan')}>
              Weekly plan <ChevronRight size={15} />
            </button>
          </div>
          <div className="weekstrip">
            {week.map((x, i) => (
              <button
                key={x.date}
                onClick={() => D(x.date)}
                aria-label={x.date}
                aria-pressed={x.date === picked}
                className={x.date === today ? 'today' : ''}
              >
                <small>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}</small>
                <b>{+x.date.slice(-2)}</b>
                {x.done ? <Check size={13} /> : <span className={x.slot ? 'dot' : 'dot dim'} />}
              </button>
            ))}
          </div>
          <div className="between">
            <div>
              <b>
                {target
                  ? target.skill + (selected.done ? ' · Complete' : '')
                  : picked === today
                    ? 'Daily practice'
                    : 'Practice budget'}
              </b>
              <small className="block">
                {selected.used} / {s.budget} min · all civilizations
              </small>
            </div>
            {target && !selected.done ? (
              <Btn secondary onClick={() => launch(go, target)}>
                Open drill
              </Btn>
            ) : (
              <button className="link" onClick={() => go('Weekly plan')}>
                {target ? 'See details' : 'Plan a drill'} <ArrowRight size={15} />
              </button>
            )}
          </div>
          <progress value={selected.used} max={s.budget} />
        </C>
        {s.dashboard.includes('mastery') ? (
          <C className="summary">
            <div className="between">
              <h2>Skill progress</h2>
              <button className="link" onClick={() => go('Mastery')}>
                Mastery <ChevronRight size={15} />
              </button>
            </div>
            <div className="radialrow">
              <div className="ring" style={{ '--fill': (index.coverage / 7) * 360 + 'deg' }}>
                <div>
                  <strong>
                    {index.coverage}
                    <span>/7</span>
                  </strong>
                  <small>assessed</small>
                </div>
              </div>
              <div>
                <h3>{index.provisional ? 'Build your baseline' : index.score + '% mastery'}</h3>
                <p className="muted">
                  {index.provisional
                    ? 'Record five results across three skills for your first mastery score.'
                    : index.evidence + ' observations across your assessed skills.'}
                </p>
                <button className="link" onClick={() => go('Mastery')}>
                  Assess a skill <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </C>
        ) : (
          <C title="Your tools">
            <p>Use the star beside any page title to add it to favourites.</p>
            <Btn onClick={() => go('Civilizations')}>Explore civilizations</Btn>
          </C>
        )}
      </div>
      {s.pinned.length > 0 && (
        <div className="toolbar pins">
          <Star size={15} /> Favourites{' '}
          {s.pinned.map((name) => (
            <Btn key={name} secondary onClick={() => go(name)}>
              {name}
            </Btn>
          ))}
        </div>
      )}
      {s.dashboard.includes('coach') && (
        <C>
          <div className="between">
            <h2>Training priorities</h2>
            <select aria-label="Progress measure" value={mode} onChange={(e) => Mode(e.target.value)}>
              <option>Practice</option>
              <option>Skill score</option>
              <option>Match flags</option>
            </select>
          </div>
          {plan.map((r) => {
            const n = mode === 'Practice' ? r.drills : mode === 'Skill score' ? r.score : r.mistakes
            return (
              <button key={r.skill} className="measure" title={r.reason} onClick={() => launch(go, r)}>
                <span>{r.skill}</span>
                <progress
                  max={
                    mode === 'Skill score'
                      ? 100
                      : Math.max(1, ...plan.map((x) => (mode === 'Practice' ? x.drills : x.mistakes)))
                  }
                  value={n ?? 0}
                />
                <b>{n == null ? '—' : n + (mode === 'Skill score' ? '%' : '')}</b>
                <ChevronRight size={14} />
              </button>
            )
          })}
        </C>
      )}
      <C>
        <div className="between">
          <h2>Recent matches</h2>
          <div className="toolbar">
            {s.dashboard.includes('matrix') && (
              <button className="link" onClick={() => go('Matchup matrix')}>
                Matchup matrix
              </button>
            )}
            <Btn secondary onClick={() => go('Match journal')}>
              Log match
            </Btn>
          </div>
        </div>
        {m.length ? (
          <MatchTable matches={m.slice(0, 5)} />
        ) : (
          <div className="between">
            <p className="muted">Import your games or record a match to personalise your coaching.</p>
            <button className="link" onClick={() => go('AoE4 World')}>
              Import from AoE4 World <ArrowRight size={14} />
            </button>
          </div>
        )}
      </C>
      <details>
        <summary>
          <SlidersHorizontal size={15} /> Customise dashboard
        </summary>
        <div className="toolbar">
          {[
            ['mastery', 'Skill progress'],
            ['coach', 'Priorities'],
            ['matrix', 'Matchup shortcut'],
          ].map(([id, label]) => (
            <label className="check" key={id}>
              <input
                type="checkbox"
                checked={s.dashboard.includes(id)}
                onChange={(e) =>
                  change((x) => ({
                    ...x,
                    dashboard: e.target.checked
                      ? [...x.dashboard, id]
                      : x.dashboard.filter((k) => k !== id),
                  }))
                }
              />
              {label}
            </label>
          ))}
        </div>
      </details>
    </>
  )
}
