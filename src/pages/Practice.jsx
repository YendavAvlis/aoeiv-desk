import React, { useState } from 'react'
import { SKILLS, DRILLS, QUIZ } from '../data'
import { uid, day, names } from '../core'
import { useData, useChange, C, Grid, Field, Select, Btn, Table, form, add, myCiv } from '../ui'
import { coach, goals, minutesUsed } from '../training'
export default function Practice({ context, go }) {
  const s = useData(),
    change = useChange(),
    [i, I] = useState(0),
    [answer, A] = useState(null)
  const [skill, K] = useState(context.skill || coach(s, s.civ)[0].skill),
    [msg, M] = useState('')
  const q = QUIZ[i],
    drill = DRILLS.find((d) => d[0] === skill),
    logs = s.drills
      .filter((x) => x.civ === s.civ)
      .slice()
      .reverse()
  const recent = logs.filter((x) => x.skill === skill && typeof x.met === 'boolean').slice(0, 5)
  const remaining = Math.max(0, s.budget - minutesUsed(s, day()))
  const slot = s.sessions.find((x) => x.id === context.slotId && x.civ === s.civ && x.skill === skill)
  const done = !!slot && logs.some((x) => x.slotId === slot.id)
  return (
    <>
      <Grid>
        <C title={drill[1]} sub={s.civ + ' · ' + skill + (slot ? ' · ' + slot.date : '')}>
          <p>{drill[2]}</p>
          <div className="strategy-tile">
            <b>Success target</b>
            <p>{goals[skill]}</p>
            <small>
              {recent.length
                ? recent.filter((x) => x.met).length + ' of the last ' + recent.length + ' goals met'
                : 'Record a result to start your trend.'}
            </small>
          </div>
          <p>
            {myCiv(s).drill} {myCiv(s).risk}
          </p>
          <div className="toolbar">
            <Btn onClick={() => go('Decision simulator', { skill, enemy: context.enemy })}>
              Try a scenario
            </Btn>
            {skill === 'Build order' && (
              <Btn onClick={() => go('Build orders', context)}>Start timer</Btn>
            )}
            {skill === 'Economy' && (
              <Btn secondary onClick={() => go('Economy lab')}>
                Plan production
              </Btn>
            )}
          </div>
        </C>
        <C title="Log your drill" sub={remaining + ' minutes left in today’s budget'}>
          <form
            key={skill}
            onSubmit={(e) => {
              const v = form(e)
              add(change, 'drills', {
                skill,
                id: uid(),
                date: day(),
                civ: s.civ,
                minutes: +v.minutes,
                enemy: v.enemy,
                note: v.note,
                met: v.result === 'Unscored' ? null : v.result === 'Met',
                slotId: slot?.id || '',
              })
              e.currentTarget.reset()
              M('Practice recorded. Your coaching priorities have been updated.')
            }}
          >
            <Grid>
              <Field label="Skill">
                <Select
                  items={SKILLS}
                  value={skill}
                  onChange={(e) => {
                    K(e.target.value)
                    M('')
                  }}
                />
              </Field>
              <Field label="Minutes">
                <input
                  name="minutes"
                  type="number"
                  min="1"
                  max="600"
                  required
                  defaultValue={context.minutes || Math.min(remaining || 10, 10)}
                />
              </Field>
            </Grid>
            <Grid>
              <Field label="Goal result">
                <Select name="result" items={['Unscored', 'Met', 'Missed']} />
              </Field>
              <Field label="Opponent (optional)">
                <Select items={['', ...names]} name="enemy" defaultValue={context.enemy || ''} />
              </Field>
            </Grid>
            <Field label="Observation">
              <textarea name="note" placeholder="What would you do differently?" />
            </Field>
            <button disabled={done}>{done ? 'Session completed' : 'Log practice'}</button>
          </form>
          <p role="status">{msg}</p>
          {msg && (
            <button className="link" onClick={() => go('Strategic coach')}>
              Review next priority →
            </button>
          )}
        </C>
      </Grid>
      <Grid>
        <C title="Strategy & counter quiz" sub={i + 1 + ' / ' + QUIZ.length}>
          <h3>{q[0]}</h3>
          {q[1].map((x, j) => (
            <Btn
              secondary
              key={j}
              disabled={answer !== null}
              onClick={() => {
                A(j)
                add(change, 'quiz', { id: uid(), civ: s.civ, date: day(), correct: j === q[2] })
              }}
            >
              {x}
            </Btn>
          ))}
          {answer !== null && (
            <>
              <p className={answer === q[2] ? 'good' : 'bad'}>
                {answer === q[2] ? 'Correct.' : 'Review.'} {q[3]}
              </p>
              <Btn
                onClick={() => {
                  I((i + 1) % QUIZ.length)
                  A(null)
                }}
              >
                Next question
              </Btn>
            </>
          )}
        </C>
        <C title="Drill library">
          {DRILLS.map(([k, t]) => (
            <button
              key={k}
              className="link between"
              onClick={() => {
                K(k)
                M('')
                window.scrollTo(0, 0)
              }}
            >
              {t}
              <small>{k}</small>
            </button>
          ))}
        </C>
      </Grid>
      <C title="Practice history">
        <Table
          headers={['Date', 'Skill', 'Minutes', 'Goal', 'Opponent', 'Observation']}
          rows={logs.map((x) => [
            x.date,
            x.skill,
            x.minutes,
            x.met == null ? '—' : x.met ? 'Met' : 'Missed',
            x.enemy || '—',
            x.note,
          ])}
        />
      </C>
    </>
  )
}
