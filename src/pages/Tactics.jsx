import React, { useState } from 'react'
import { C, Grid, Field, Btn, Select, useData, useChange, Table, add } from '../ui'
import { battles, civCase } from '../tactics'
import { SKILLS, CIVS } from '../data'
import { day, names, uid } from '../core'
import { coach } from '../training'
export default function Tactics({ context, go, quiz: Quiz }) {
  const s = useData(),
    change = useChange(),
    [mode, Mode] = useState('Field decisions'),
    [filter, F] = useState(context.skill || 'All'),
    [enemy, E] = useState(context.enemy || (s.civ === 'French' ? 'English' : 'French')),
    [index, I] = useState(0),
    [first, A] = useState(null),
    [second, B] = useState(null)
  const list = [...battles, civCase(s.civ)].filter((r) => filter === 'All' || r.skill === filter)
  const scene = list[index % list.length],
    branch = scene.branches[first],
    history = s.decisions.filter((r) => r.civ === s.civ && r.scenario === scene.id)
  const seed = scene.title.length + history.length + enemy.length
  function reset(n) {
    A(null)
    B(null)
    I(n)
  }
  function answer(i) {
    B(i)
    const score = (first === 0 ? 1 : 0) + (i === 0 ? 1 : 0)
    add(change, 'decisions', {
      id: uid(),
      scenario: scene.id,
      civ: s.civ,
      skill: scene.skill,
      date: day(),
      enemy,
      correct: score === 2,
      score: score * 50,
      path: [first, i],
      title: scene.title,
    })
  }
  const choices = (labels, fn, r) =>
    [r % 2, 1 - (r % 2)].map((j) => (
      <button className="answer secondary" key={j} onClick={() => fn(j)}>
        {labels[j]}
      </button>
    ))
  return (
    <>
      <div className="toolbar">
        {['Field decisions', 'Quick scenarios'].map((x) => (
          <Btn key={x} secondary={x !== mode} onClick={() => Mode(x)}>
            {x}
          </Btn>
        ))}
      </div>
      {mode === 'Quick scenarios' ? (
        <Quiz initial={filter} />
      ) : (
        <>
          <C>
            <Grid n={3}>
              <Field label="Skill">
                <Select
                  items={['All', ...SKILLS]}
                  value={filter}
                  onChange={(e) => {
                    F(e.target.value)
                    reset(0)
                  }}
                />
              </Field>
              <Field label="Opponent">
                <Select
                  items={names}
                  value={enemy}
                  onChange={(e) => {
                    E(e.target.value)
                    reset(0)
                  }}
                />
              </Field>
              <Field label="Scenario">
                <select value={index % list.length} onChange={(e) => reset(+e.target.value)}>
                  {list.map((r, i) => (
                    <option value={i} key={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </Field>
            </Grid>
          </C>
          <Grid>
            <C
              title={scene.title}
              sub={
                s.civ +
                ' vs ' +
                enemy +
                ' · ' +
                scene.skill +
                ' · ' +
                ((index % list.length) + 1) +
                ' of ' +
                list.length
              }
            >
              <progress value={second !== null ? 2 : first !== null ? 1 : 0} max={2} />
              <h3>First decision</h3>
              <p>{scene.prompt}</p>
              {first === null ? (
                choices(
                  scene.branches.map((b) => b[0]),
                  A,
                  seed,
                )
              ) : (
                <>
                  <div className="strategy-tile">
                    <b>{branch[0]}</b>
                    <p>{branch[1]}</p>
                  </div>
                  <h3>Follow-up</h3>
                  <p>{branch[2]}</p>
                  {second === null ? (
                    choices(branch.slice(3, 5), answer, seed + first + 1)
                  ) : (
                    <>
                      <div className="strategy-tile">
                        <b>{branch[3 + second]}</b>
                        <p>{branch[5]}</p>
                        <strong className={first + second === 0 ? 'good' : 'bad'}>
                          {2 - first - second}/2 decisions on target
                        </strong>
                        {first !== 0 && (
                          <p>
                            Try first — {scene.branches[0][0]}. {scene.branches[0][1]}
                          </p>
                        )}
                        {second !== 0 && <p>Follow-up to try — {branch[3]}.</p>}
                      </div>
                      <div className="toolbar">
                        <Btn onClick={() => reset(index + 1)}>Next scenario</Btn>
                        <Btn secondary onClick={() => reset(index)}>
                          Replay choice
                        </Btn>
                      </div>
                    </>
                  )}
                </>
              )}
            </C>
            <div className="stack">
              <C title="Matchup briefing">
                <b>
                  {enemy} · {CIVS.find((x) => x.name === enemy).style}
                </b>
                <p>{CIVS.find((x) => x.name === enemy).mechanic}</p>
                <p>
                  {s.notes[s.civ + '|' + enemy] ||
                    'Use your scout to confirm production. The scenario assumes the units described are available.'}
                </p>
                <small>
                  Illustrative situations. Each choice changes what happens next. The score reflects the
                  stated objective.
                </small>
                <Btn secondary onClick={() => go('Matchup coach', { enemy })}>
                  Prepare matchup
                </Btn>
              </C>
              <C title="Next drill">
                <p>{coach(s, s.civ).find((x) => x.skill === scene.skill).goal}</p>
                <Btn onClick={() => go('Practice lab', { skill: scene.skill, enemy })}>
                  Practise {scene.skill.toLowerCase()}
                </Btn>
              </C>
            </div>
          </Grid>
          <C title="Field results">
            <Table
              headers={['Date', 'Opponent', 'Scenario', 'Focus', 'Score']}
              rows={s.decisions
                .filter((x) => x.civ === s.civ && x.path)
                .slice(-15)
                .reverse()
                .map((x) => [x.date, x.enemy, x.title, x.skill, x.score + '%'])}
            />
          </C>
        </>
      )}
    </>
  )
}
