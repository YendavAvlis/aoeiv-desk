import { recommend } from '../openingCoach'
import React, { useState } from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { useData, useChange, C, Grid, Field, Select, Btn, myCiv } from '../ui'
import { day, names } from '../core'
import { SKILLS } from '../data'
import {
  coach,
  opponents,
  minutesUsed,
  sessionFocus,
  goals,
  slotDone,
  monday,
  shiftDate,
  makeWeek,
  timingReport,
  recent,
} from '../training'
export const launch = (go, f) =>
  go(f.skill === 'Build order' ? 'Build orders' : 'Practice lab', {
    skill: f.skill,
    slotId: f.slotId || f.id,
    enemy: f.enemy,
    minutes: f.minutes,
  })
export function Coach({ go }) {
  const s = useData(),
    plan = coach(s, s.civ),
    focus = sessionFocus(s, day()),
    opening = recommend(s, focus.enemy),
    opp = opponents(s, s.civ)
  const attempt = recent(s.attempts.filter((x) => x.civ === s.civ && x.timings))[0],
    miss = attempt && timingReport(attempt).miss
  const flag = recent(
    s.replayEvents.filter((x) => x.civ === s.civ && x.kind === 'Mistake' && x.skill === focus.skill),
  )[0]
  return (
    <>
      <div className="hero">
        <div>
          <small>
            {s.civ} · {focus.slotId ? 'SCHEDULED DRILL' : 'SUGGESTED DRILL'}
          </small>
          <h1>{focus.title}</h1>
          <p>{focus.reason}</p>
          <p>{focus.exercise}</p>
        </div>
        <Btn onClick={() => (focus.minutes ? launch(go, focus) : go('Weekly plan'))}>
          {focus.minutes ? 'Practise · ' + focus.minutes + ' min' : 'Budget reached · Plan ahead'}{' '}
          <ArrowRight size={15} />
        </Btn>
      </div>
      <C title={'Suggested opening · ' + opening.build.title}>
        <small>
          {s.civ} · {opening.skill} · {opening.map} · {opening.build.age} by {opening.build.feudal}
        </small>
        <p>
          {opening.reason} {opening.note}
        </p>
        <Btn
          secondary
          onClick={() =>
            go('Build orders', {
              buildId: opening.build.id,
              enemy: opening.rival,
              slotId: focus.skill === 'Build order' ? focus.slotId : '',
            })
          }
        >
          Practise opening <ArrowRight size={15} />
        </Btn>
      </C>
      <Grid>
        <C title="How to measure success">
          <p>{focus.goal}</p>
          <p>{myCiv(s).drill}</p>
          {flag && (
            <div className="strategy-tile">
              <small>Replay observation · {flag.date}</small>
              {flag.note}
            </div>
          )}
          {miss && (
            <p>
              Revisit the first missed checkpoint in {attempt.title} — {miss.text} (
              {miss.delta === null
                ? 'skipped'
                : Math.abs(miss.delta) + 's ' + (miss.delta > 0 ? 'late' : 'early')}
              ).
            </p>
          )}
          <div className="toolbar">
            <Btn secondary onClick={() => go('Decision simulator', focus)}>
              Practise decisions
            </Btn>
            <Btn secondary onClick={() => go('Weekly plan')}>
              Build a week
            </Btn>
          </div>
        </C>
        <C
          title="Opponent preparation"
          sub="Last 50 games with this civilization. Small samples are weighted towards 50% for ordering."
        >
          {opp.length ? (
            opp.slice(0, 4).map((o) => (
              <div key={o.enemy} className="listrow">
                <span>
                  <b>{o.enemy}</b>
                  <small className="block">
                    {o.losses} losses in {o.n} games · {o.rate}% loss rate
                  </small>
                </span>
                <Btn secondary onClick={() => go('Matchup coach', o)}>
                  Prepare
                </Btn>
              </div>
            ))
          ) : (
            <p>Record an opponent to start a matchup plan.</p>
          )}
          <div className="toolbar">
            <Btn secondary onClick={() => go('Matchup matrix')}>
              Open matrix
            </Btn>
            <Btn secondary onClick={() => go('Replay studio')}>
              Review replay
            </Btn>
          </div>
        </C>
      </Grid>
      <C
        title="Your seven priorities"
        sub="Each of your last 20 matches counts once per flagged skill, including linked replay mistakes. Low scores raise a priority. Practice coverage helps break ties."
      >
        {plan.map((x, i) => (
          <div className="listrow" key={x.skill}>
            <div>
              <b>
                {i + 1}. {x.skill}
              </b>
              <p>{x.reason}</p>
              <small>
                {x.score == null ? 'Unassessed' : x.score + '%'} · {x.drills} drills · {x.evidence}{' '}
                results
              </small>
            </div>
            <Btn secondary onClick={() => launch(go, x)}>
              Practise {x.skill.toLowerCase()}
            </Btn>
          </div>
        ))}
      </C>
      <small>
        Recommendations use your local records and transparent rules. Replay observations are entered
        manually.
      </small>
    </>
  )
}
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export function Planner({ go }) {
  const s = useData(),
    change = useChange(),
    today = day(),
    [start, S] = useState(monday(today)),
    [active, A] = useState(s.weekDays),
    [duration, D] = useState(Math.min(s.weekMinutes, s.budget)),
    [msg, M] = useState('')
  const slots = s.sessions.filter((x) => x.civ === s.civ && monday(x.date) === start)
  const completed = slots.filter((x) => slotDone(s, x))
  const update = (id, data) =>
    change((x) => ({ ...x, sessions: x.sessions.map((a) => (a.id === id ? { ...a, ...data } : a)) }))
  const describe = (date) =>
    new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { month: 'short', day: 'numeric' })
  return (
    <>
      <C>
        <div className="between">
          <h2>{s.civ} · Weekly programme</h2>
          <div className="toolbar">
            <Btn
              secondary
              aria-label="Previous week"
              onClick={() => {
                S(shiftDate(start, -7))
                M('')
              }}
            >
              <ChevronLeft size={16} />
            </Btn>
            <b>
              {describe(start)} – {describe(shiftDate(start, 6))}
            </b>
            <Btn
              secondary
              aria-label="Next week"
              onClick={() => {
                S(shiftDate(start, 7))
                M('')
              }}
            >
              <ChevronRight size={16} />
            </Btn>
          </div>
        </div>
        <div className="between">
          <p>
            {completed.length} of {slots.length} completed · {slots.reduce((a, x) => a + x.minutes, 0)}{' '}
            min planned
          </p>
          <button className="link" onClick={() => S(monday(today))}>
            This week
          </button>
        </div>
        <progress value={completed.length} max={slots.length || 1} />
        {start >= monday(today) && (
          <>
            <div className="toolbar">
              {days.map((d, i) => (
                <button
                  className={active.includes(i) ? '' : 'secondary'}
                  key={d}
                  aria-pressed={active.includes(i)}
                  onClick={() => A((a) => (a.includes(i) ? a.filter((j) => i !== j) : [...a, i]))}
                >
                  {d}
                </button>
              ))}
            </div>
            <div className="toolbar">
              <Field label="Minutes per day">
                <input
                  type="number"
                  min="1"
                  max={s.budget}
                  value={duration}
                  onChange={(e) => D(e.target.value)}
                />
              </Field>
              <Btn
                disabled={
                  !active.length || !Number.isInteger(+duration) || duration < 1 || +duration > s.budget
                }
                onClick={() => {
                  if (
                    slots.some((x) => !slotDone(s, x) && x.date >= today) &&
                    !confirm('Replace unfinished sessions from today onwards in this week?')
                  )
                    return
                  change((x) => ({
                    ...x,
                    weekDays: active,
                    weekMinutes: +duration,
                    sessions: makeWeek(x, start, active, +duration, today),
                  }))
                  M('Plan updated. Completed sessions and past dates are preserved.')
                }}
              >
                {slots.length ? 'Rebuild remaining days' : 'Generate my plan'}
              </Btn>
            </div>
            <small>
              Uses your current skill priorities and remaining daily budget of up to {s.budget} minutes.
              Full days are skipped. You can edit each session below.
            </small>
            <p role="status">{msg}</p>
          </>
        )}
      </C>
      {days.map((d, i) => {
        const date = shiftDate(start, i),
          a = slots.find((x) => x.date === date),
          done = a && slotDone(s, a),
          room = Math.floor(
            s.budget -
              minutesUsed(s, date) -
              s.sessions
                .filter((x) => x.civ !== s.civ && x.date === date && !slotDone(s, x))
                .reduce((sum, x) => sum + x.minutes, 0),
          )
        return (
          <C key={date} className={today === date ? 'selected' : ''}>
            <div className="between">
              <h2>
                {d} · {describe(date)} {today === date ? ' · Today' : ''}
              </h2>
              {done ? (
                <span className="good toolbar">
                  <Check size={16} /> Completed
                </span>
              ) : a ? (
                <span>
                  {a.minutes} min · {a.skill}
                </span>
              ) : (
                <small>{room <= 0 ? 'Daily limit reached' : 'Rest day'}</small>
              )}
            </div>
            {a && (
              <>
                <p>{goals[a.skill]}</p>
                {!done && room < a.minutes && (
                  <small className="bad">
                    This drill exceeds the remaining budget. Shorten it or skip today.
                  </small>
                )}
                {!done && (
                  <>
                    <div className="toolbar">
                      <Field label="Focus">
                        <Select
                          items={SKILLS}
                          value={a.skill}
                          onChange={(e) => update(a.id, { skill: e.target.value })}
                        />
                      </Field>
                      <Field label="Minutes">
                        <select
                          value={a.minutes}
                          onChange={(e) => update(a.id, { minutes: +e.target.value })}
                        >
                          {Array.from({ length: Math.max(a.minutes, room) }, (_, k) => (
                            <option key={k}>{k + 1}</option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Opponent">
                        <Select
                          items={['', ...names]}
                          value={a.enemy}
                          onChange={(e) => update(a.id, { enemy: e.target.value })}
                        />
                      </Field>
                    </div>
                    <div className="toolbar">
                      <Btn
                        disabled={minutesUsed(s, today) >= s.budget || a.minutes > room}
                        onClick={() =>
                          launch(go, {
                            ...a,
                            minutes: Math.min(a.minutes, s.budget - minutesUsed(s, today)),
                          })
                        }
                      >
                        Start drill
                      </Btn>
                      <Btn
                        secondary
                        onClick={() =>
                          change((x) => ({ ...x, sessions: x.sessions.filter((y) => y.id !== a.id) }))
                        }
                      >
                        Skip day
                      </Btn>
                    </div>
                    <small>
                      Saving a timed rehearsal or logging this practice completes the session. Minutes
                      count on the day you train.
                    </small>
                  </>
                )}
              </>
            )}
          </C>
        )
      })}
    </>
  )
}
