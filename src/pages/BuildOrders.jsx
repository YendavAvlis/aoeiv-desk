import { openings, presetFor } from '../openings'
import { recommend } from '../openingCoach'
import { OpeningLibrary, OpeningBrief, Favorite, splitText } from './OpeningLibrary'
import React, { useEffect, useRef, useState, useMemo } from 'react'
import { Maximize2, Minimize2, Play, Pause, Check, RotateCcw, ChevronRight } from 'lucide-react'
import { uid, fmt, parseTime } from '../core'
import {
  resources,
  blank,
  elapsed,
  toggleTimer,
  parseBuild,
  formatBuild,
  template,
  attemptFor,
  compareTag,
} from '../rehearsal'
import { timingReport, recent } from '../training'
import { useData, useChange, C, Grid, Field, Btn, Table, external, form } from '../ui'
function Report({ record }) {
  const { rows, hit, score, miss } = timingReport(record)
  return (
    <C
      className="report-card"
      title="Timing report"
      sub={record.title + ' · ' + record.date + ' · ' + fmt(record.seconds)}
    >
      {rows.length ? (
        <>
          <div className="between">
            <b>
              {hit} of {rows.length} within 10s
            </b>
            <span className="tag">{score == null ? 'Unscored' : score + '% on target'}</span>
          </div>
          <progress max={rows.length} value={hit} />
          <p>
            {miss
              ? 'First checkpoint to repeat — ' + miss.text
              : 'All steps within target. Repeat the opening to check consistency.'}
          </p>
          <Table
            headers={['Step', 'Target', 'Actual', 'Difference']}
            rows={rows.map((x) => [
              x.text,
              fmt(x.target),
              x.actual == null ? '—' : fmt(x.actual),
              <span className={x.delta == null || Math.abs(x.delta) > 10 ? 'bad' : 'good'}>
                {x.delta == null
                  ? 'Missed'
                  : x.delta === 0
                    ? 'On time'
                    : Math.abs(x.delta) + 's ' + (x.delta > 0 ? 'late' : 'early')}
              </span>,
            ])}
          />
        </>
      ) : (
        <p>
          Earlier record · {record.done}/{record.total} complete. No individual timings saved.
        </p>
      )}
      {record.workers && (
        <small>
          Villagers at finish · {resources.map((r, i) => r + ' ' + record.workers[i]).join(' · ')}
        </small>
      )}
      {record.resources && (
        <small>Final stock · {resources.map((r, i) => r + ' ' + record.resources[i]).join(' · ')}</small>
      )}
    </C>
  )
}
function Counts({ values, onChange, label }) {
  return (
    <div>
      <small>{label}</small>
      <div className="counts">
        {resources.map((name, i) => (
          <label className={'resource r' + i} key={name}>
            {name}
            {onChange ? (
              <input
                type="number"
                min="0"
                aria-label={label + ' ' + name}
                value={values[i]}
                onFocus={(e) => e.target.select()}
                onChange={(e) =>
                  onChange(
                    values.map((x, j) => (i === j ? Math.max(0, Math.floor(+e.target.value || 0)) : x)),
                  )
                }
              />
            ) : (
              <b>{values[i]}</b>
            )}
          </label>
        ))}
      </div>
    </div>
  )
}
export default function BuildOrders({ go, context }) {
  const s = useData(),
    change = useChange(),
    saved = s.drafts[s.civ],
    presets = openings(s.civ),
    customs = s.builds.filter((b) => b.civ === s.civ),
    builds = [...presets, ...customs, template(s.civ)]
  const [enemy, setEnemy] = useState(context.enemy || '')
  const rec = useMemo(() => recommend(s, enemy), [s, enemy])
  const favorite = s.favoriteBuilds.find((id) => builds.some((x) => x.id === id))
  const [id, I] = useState(saved?.buildId || context.buildId || favorite || rec.build.id),
    [now, N] = useState(Date.now),
    [full, F] = useState(false),
    [edit, X] = useState(null),
    [msg, M] = useState(''),
    [report, R] = useState(''),
    [editMsg, T] = useState('')
  const [assigned, Assign] = useState(context.slotId || '')
  const b = builds.find((z) => z.id === (saved?.buildId || id)) || builds[0]
  const original = presetFor(s.civ, b.id)
  const protectedBuild = !!original || b.id === 'template'
  const editor = useRef(null)
  function startEdit(value) {
    X(value)
    T('')
    requestAnimationFrame(() => {
      editor.current?.scrollIntoView({ block: 'center' })
      editor.current?.querySelector('input')?.focus({ preventScroll: true })
    })
  }
  const d = saved || {
    ...blank(),
    buildId: b.id,
    slotId: assigned,
    marks: b.steps.map(() => null),
    workers: [0, 0, 0, 0],
  }
  const running = d.start !== null,
    sec = Math.floor(elapsed(d, now) / 1000),
    done = d.marks.filter((x) => x != null).length
  const idx = b.steps.findIndex((_, i) => d.marks[i] == null),
    step = b.steps[idx],
    next = b.steps.find((_, i) => i > idx && d.marks[i] == null)
  const diff = step ? sec - parseTime(step.time) : 0
  const history = recent(s.attempts.filter((x) => x.civ === s.civ)),
    record = history.find((x) => x.id === report) || history.find((x) => x.buildId === b.id)
  const root = useRef(null),
    sound = useRef(null),
    spoken = useRef(-1),
    wasNative = useRef(false)
  function update(patch) {
    change((x) => ({ ...x, drafts: { ...x.drafts, [s.civ]: { ...d, ...patch } } }))
  }
  function clear(x) {
    const drafts = { ...x.drafts }
    delete drafts[s.civ]
    return { ...x, drafts }
  }
  function reset() {
    if (saved) change(clear)
    spoken.current = -1
    window.speechSynthesis?.cancel()
    M('')
  }
  function choose(buildId) {
    if (buildId === b.id) return
    if (saved && !confirm('Discard the current rehearsal and switch builds?')) return
    reset()
    I(buildId)
    X(null)
    T('')
    R('')
    if (window.matchMedia('(max-width:1050px)').matches) window.scrollTo(0, 0)
  }
  function mark(i) {
    if (!running) return
    const marks = d.marks.slice()
    marks[i] = marks[i] == null ? Math.floor(elapsed(d) / 1000) : null
    update({ marks })
  }
  function toggle() {
    if (!running && s.audio)
      try {
        sound.current ??= new AudioContext()
        sound.current.resume()
      } catch {}
    if (running) window.speechSynthesis?.cancel()
    const time = Date.now()
    N(time)
    update(toggleTimer(d, time))
    M('')
  }
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => N(Date.now()), 200)
    return () => clearInterval(t)
  }, [running])
  useEffect(() => {
    if (!running) return
    const i = b.steps.findLastIndex((x) => parseTime(x.time) <= sec)
    if (i <= spoken.current) return
    spoken.current = i
    if (i < 0) return
    if (s.audio && sound.current)
      try {
        const a = sound.current,
          o = a.createOscillator(),
          g = a.createGain()
        o.frequency.value = 680
        g.gain.setValueAtTime(0.09, a.currentTime)
        g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.25)
        o.connect(g).connect(a.destination)
        o.start()
        o.stop(a.currentTime + 0.26)
      } catch {}
    if (s.voice && window.speechSynthesis) {
      const due = b.steps.filter((x, j) => x.time === b.steps[i].time && d.marks[j] == null)
      if (due.length) {
        window.speechSynthesis.cancel()
        const u = new SpeechSynthesisUtterance(due.map((x) => x.text).join('. '))
        u.lang = 'en-US'
        window.speechSynthesis.speak(u)
      }
    }
  }, [sec, running, s.voice, s.audio, b.id])
  useEffect(() => {
    if (!full) return
    let lock,
      active = true
    const wake = async () => {
      try {
        if (!lock && document.visibilityState === 'visible') {
          const l = await navigator.wakeLock?.request('screen')
          if (!active) l?.release()
          else lock = l
        }
      } catch {}
    }
    const visible = () => {
      if (lock?.released) lock = null
      wake()
    }
    const native = () => {
      if (document.fullscreenElement) wasNative.current = true
      else if (wasNative.current) F(false)
    }
    const esc = (e) => {
      if (e.key === 'Escape') F(false)
    }
    wake()
    document.addEventListener('visibilitychange', visible)
    document.addEventListener('fullscreenchange', native)
    window.addEventListener('keydown', esc)
    return () => {
      active = false
      lock?.release()
      document.removeEventListener('visibilitychange', visible)
      document.removeEventListener('fullscreenchange', native)
      window.removeEventListener('keydown', esc)
    }
  }, [full])
  useEffect(
    () => () => {
      sound.current?.close().catch(() => {})
      window.speechSynthesis?.cancel()
    },
    [],
  )
  function fullscreen(on) {
    F(on)
    if (on) {
      root.current
        ?.requestFullscreen?.()
        .then(() => (wasNative.current = true))
        .catch(() => {})
    } else if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }
  function save() {
    try {
      const a = attemptFor(d, b)
      if (a.done < a.total && !confirm('Finish now? Unmarked steps will count as missed.')) return
      change((x) => ({ ...clear(x), attempts: [...x.attempts, a] }))
      spoken.current = -1
      window.speechSynthesis?.cancel()
      R(a.id)
      Assign('')
      M('Rehearsal saved. See your timing report.')
      fullscreen(false)
    } catch (e) {
      M(e.message)
    }
  }
  const audioControls = (
    <div className="toolbar">
      <label className="check">
        <input
          type="checkbox"
          checked={s.audio}
          onChange={(e) => {
            if (e.target.checked)
              try {
                sound.current ??= new AudioContext()
                sound.current.resume()
              } catch {}
            change((x) => ({ ...x, audio: e.target.checked }))
          }}
        />{' '}
        Chime
      </label>
      <label className="check">
        <input
          type="checkbox"
          disabled={!window.speechSynthesis}
          checked={s.voice}
          onChange={(e) => {
            if (!e.target.checked) window.speechSynthesis?.cancel()
            change((x) => ({ ...x, voice: e.target.checked }))
          }}
        />{' '}
        Spoken steps
      </label>
    </div>
  )
  return (
    <>
      <div className="buildgrid">
        <div className="stack build-main">
          <div className={'trainer ' + (full ? 'immersive' : '')} ref={root}>
            <div className="training-inner">
              <div className="between">
                {full ? (
                  <b>
                    {s.civ} · {b.title}
                  </b>
                ) : (
                  <div>
                    <small className="opening-kicker">
                      {s.civ} · {original?.category || (protectedBuild ? 'Template' : 'My builds')}
                    </small>
                    <h2>Build order trainer</h2>
                  </div>
                )}
                <button
                  className="iconbtn"
                  aria-label={full ? 'Exit full screen' : 'Full screen'}
                  onClick={() => fullscreen(!full)}
                >
                  {full ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
                </button>
              </div>
              {!full && (
                <>
                  <div className="build-label">
                    <div className="build-picker">
                      <select aria-label="Build" value={b.id} onChange={(e) => choose(e.target.value)}>
                        <optgroup label="Built in">
                          {presets.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.category} · {x.title}
                            </option>
                          ))}
                        </optgroup>
                        {customs.length > 0 && (
                          <optgroup label="My builds">
                            {customs.map((x) => (
                              <option key={x.id} value={x.id}>
                                {x.title}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        <option value="template">Opening fundamentals · template</option>
                      </select>
                      <Favorite b={b} trainer />
                    </div>
                    <small className="build-status">
                      {b.patch || 'Unversioned'}
                      {b.id !== 'template' && (
                        <span
                          className={compareTag(b.patch, s.patch) === 'Matching patch' ? '' : 'caution'}
                        >
                          {compareTag(b.patch, s.patch)}
                        </span>
                      )}
                      {external(b.source, original && !b.credit ? 'Game data' : b.author || 'Guide')}
                    </small>
                    {original && (
                      <small>
                        {original.credit ? 'Guide-inspired' : 'Original'} land drill · Adjust targets for
                        your spawn and opponent.
                      </small>
                    )}
                  </div>
                  {saved &&
                    context.buildId &&
                    context.buildId !== b.id &&
                    builds.some((x) => x.id === context.buildId) && (
                      <Btn secondary onClick={() => choose(context.buildId)}>
                        Switch to requested build
                      </Btn>
                    )}
                  {saved && context.slotId && context.slotId !== d.slotId && (
                    <Btn secondary onClick={() => update({ slotId: context.slotId })}>
                      Link this attempt to the selected session
                    </Btn>
                  )}
                </>
              )}
              {d.slotId && (
                <small>
                  Weekly plan · {s.sessions.find((x) => x.id === d.slotId)?.date}{' '}
                  {s.sessions.find((x) => x.id === d.slotId)?.enemy || ''}
                </small>
              )}
              <div className="bigclock">{fmt(sec)}</div>
              <div className="between">
                <small>
                  {done} of {b.steps.length} marked
                </small>
                <span className="tag">{running ? 'Running' : saved?.ms ? 'Paused' : 'Ready'}</span>
              </div>
              <progress max={b.steps.length} value={done} />
              <div className="targetbox">
                <div className="between">
                  <small>{step ? 'STEP ' + (idx + 1) + ' · ' + step.time : 'ALL STEPS MARKED'}</small>
                  {step && (
                    <b className={diff > 10 ? 'bad' : Math.abs(diff) <= 10 ? 'good' : ''}>
                      {diff === 0 ? 'Due now' : diff > 0 ? diff + 's late' : 'In ' + fmt(-diff)}
                    </b>
                  )}
                </div>
                <h2>{step?.text || 'Finish to see your timing report.'}</h2>
                {step?.allocation && (
                  <Counts
                    label={original ? 'Gathering target · excludes builders' : 'Target villagers'}
                    values={step.allocation}
                  />
                )}
                {next && (
                  <p className="muted">
                    Next · {next.time} · {next.text}
                  </p>
                )}
              </div>
              <div className="toolbar timerbuttons">
                <Btn onClick={toggle}>
                  {running ? <Pause size={17} /> : <Play size={17} />}
                  {running ? 'Pause' : d.ms ? 'Resume' : 'Start'}
                </Btn>
                {step && (
                  <Btn disabled={!running} onClick={() => mark(idx)}>
                    <Check size={18} />
                    Mark step
                  </Btn>
                )}
                <Btn secondary disabled={!sec || !done} onClick={save}>
                  Finish & save
                </Btn>
                <button
                  className="iconbtn"
                  aria-label="Reset rehearsal"
                  disabled={!saved}
                  onClick={() => {
                    if (confirm('Reset this timer and clear its marks?')) reset()
                  }}
                >
                  <RotateCcw size={16} />
                </button>
              </div>
              <Counts
                label="Villagers now"
                values={d.workers || [0, 0, 0, 0]}
                onChange={(workers) => update({ workers })}
              />
              {audioControls}
              {!window.speechSynthesis && <small>Speech is unavailable in this browser.</small>}
              <small>
                Keep this screen visible for audio. The timer continues when you leave. Pause it before a
                break.
              </small>
              {msg && <p role="status">{msg}</p>}
            </div>
          </div>
          <C
            className="checklist-card"
            title="Step checklist"
            sub="Mark actions as you perform them. Each timestamp is recorded while the clock runs."
          >
            {b.steps.some((x) => x.allocation) && (
              <small>F food · W wood · G gold · S stone. Use the nearest available workers.</small>
            )}
            {b.steps.map((x, i) => (
              <label
                key={i}
                className={'step ' + (d.marks[i] != null ? 'complete' : i === idx ? 'due' : '')}
              >
                <input
                  type="checkbox"
                  disabled={!running}
                  checked={d.marks[i] != null}
                  onChange={() => mark(i)}
                />
                <b>{x.time}</b>
                <span>
                  {x.text} {d.marks[i] != null && ' · ' + fmt(d.marks[i])}
                  {x.allocation && <small className="step-allocation">{splitText(x.allocation)}</small>}
                </span>
              </label>
            ))}
            <Counts
              label="Resource stock"
              values={d.resources}
              onChange={(resources) => update({ resources })}
            />
          </C>
        </div>
        <div className="stack build-aside">
          {record && report && <Report record={record} />}
          <OpeningLibrary b={b} choose={choose} rec={rec} enemy={enemy} setEnemy={setEnemy} go={go} />
          <OpeningBrief b={b} choose={choose} />
          {record && !report && <Report record={record} />}
          <C title="My builds">
            <div className="toolbar">
              <Btn
                secondary
                onClick={() => {
                  startEdit(null)
                }}
              >
                New build
              </Btn>
              <Btn secondary onClick={() => startEdit(b)}>
                {original ? 'Customise a copy' : b.id === 'template' ? 'Copy template' : 'Edit selected'}
              </Btn>
              {!protectedBuild && (
                <Btn
                  secondary
                  onClick={() => {
                    if (confirm('Remove this build and its active rehearsal? Timed results are kept.')) {
                      change((x) => ({
                        ...clear(x),
                        favoriteBuilds: x.favoriteBuilds.filter((id) => id !== b.id),
                        builds: x.builds.filter((y) => y.id !== b.id),
                      }))
                      window.speechSynthesis?.cancel()
                      I(rec.build.id)
                      M('')
                      R('')
                      T('Build removed')
                      X(null)
                      spoken.current = -1
                    }
                  }}
                >
                  Delete
                </Btn>
              )}
            </div>
            {edit && protectedBuild && (
              <small>Editing a new copy. The original stays available for every rehearsal.</small>
            )}
            <form
              ref={editor}
              key={edit?.id || 'new'}
              onSubmit={(e) => {
                try {
                  const v = form(e)
                  if (!v.title.trim()) throw Error('Enter a title')
                  const a = {
                    ...(edit && !protectedBuild ? edit : {}),
                    ...(edit && protectedBuild && original
                      ? { category: original.category, author: original.author }
                      : {}),
                    id: edit && !protectedBuild ? edit.id : uid(),
                    civ: s.civ,
                    title: v.title.trim(),
                    patch: v.patch.trim(),
                    source: v.source,
                    steps: parseBuild(v.steps),
                  }
                  if (saved && !confirm('Switch builds and discard the current rehearsal?')) return
                  change((x) => ({ ...clear(x), builds: [...x.builds.filter((y) => y.id !== a.id), a] }))
                  X(null)
                  I(a.id)
                  R('')
                  spoken.current = -1
                  e.currentTarget.reset()
                  window.speechSynthesis?.cancel()
                  T('Build saved')
                  M('Build saved')
                  window.scrollTo(0, 0)
                } catch (e) {
                  T(e.message)
                }
              }}
            >
              <Field label="Title">
                <input
                  name="title"
                  required
                  defaultValue={edit && protectedBuild ? edit.title + ' (copy)' : edit?.title}
                />
              </Field>
              <Grid>
                <Field label="Patch">
                  <input
                    name="patch"
                    placeholder={s.patch}
                    defaultValue={edit?.id === 'template' ? '' : edit?.patch}
                  />
                </Field>
                <Field label="Guide URL">
                  <input name="source" type="url" pattern="https?://.*" defaultValue={edit?.source} />
                </Field>
              </Grid>
              <Field label="Steps · M:SS | action">
                <textarea
                  name="steps"
                  rows={6}
                  required
                  defaultValue={
                    edit
                      ? formatBuild(edit.steps)
                      : '0:00 | Queue a villager and scout\n1:00 | Check resources'
                  }
                />
              </Field>
              <small>
                Optional villager targets go at the end of a step. Use [6,2,1,0] for six on food, two on
                wood, one on gold and none on stone.
              </small>
              <button>Save build</button>
              {editMsg && editMsg !== 'Build saved' && <p role="status">{editMsg}</p>}
            </form>
            <div className="toolbar">
              <button className="link" onClick={() => go('Guide library')}>
                Find guides <ChevronRight size={15} />
              </button>
              <button className="link" onClick={() => go('Patch intelligence')}>
                Compare patches <ChevronRight size={15} />
              </button>
            </div>
          </C>
          <C title="Attempt history">
            <Table
              headers={['Date', 'Opening', 'Time', 'Steps', 'Report']}
              rows={history.map((x) => [
                x.date,
                x.title,
                fmt(x.seconds),
                x.done + '/' + x.total,
                <Btn
                  secondary
                  onClick={() => {
                    R(x.id)
                    window.scrollTo(0, 0)
                  }}
                >
                  View
                </Btn>,
              ])}
            />
          </C>
        </div>
      </div>
    </>
  )
}
