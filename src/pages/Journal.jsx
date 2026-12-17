import { recent } from '../training'
import React, { useState } from 'react'
import { SKILLS } from '../data'
import { names, uid, day, num, parseTime } from '../core'
import { useData, useChange, C, Grid, Field, Select, Btn, form, MatchTable } from '../ui'
function Journal() {
  const s = useData(),
    change = useChange(),
    [editing, E] = useState(null),
    [filter, F] = useState('All'),
    [error, X] = useState('')
  const m = editing || {}
  const field = (n, l, t = 'text', extra = {}) => (
    <Field label={l}>
      <input name={n} type={t} defaultValue={m[n] ?? (n === 'date' ? day() : '')} {...extra} />
    </Field>
  )
  return (
    <>
      <C title={editing ? 'Edit match and replay review' : 'Record match and replay review'}>
        <form
          key={editing?.id || 'new'}
          onSubmit={(e) => {
            const v = form(e)
            if (['feudal', 'castle'].some((k) => v[k] && parseTime(v[k]) === null))
              return X('Use M:SS age-up timing')
            const record = {
              ...m,
              ...v,
              playedAt:
                m.playedAt && m.date === v.date
                  ? m.playedAt
                  : v.date + new Date().toTimeString().slice(0, 8).replace(/^/, 'T'),
              id: m.id || uid(),
              duration: num(v.duration),
              ...Object.fromEntries(
                ['idle', 'villagers', 'rating'].map((k) => [k, v[k] === '' ? '' : num(v[k])]),
              ),
            }
            change((x) => ({
              ...x,
              matches: [...x.matches.filter((y) => y.id !== record.id), record],
              replayEvents: x.replayEvents.map((y) =>
                y.matchId === record.id ? { ...y, civ: record.civ } : y,
              ),
            }))
            E(null)
            X('Match saved')
            e.currentTarget.reset()
          }}
        >
          <Grid n={3}>
            {field('date', 'Date', 'date', { required: true })}
            <Field label="Your civilization">
              <Select name="civ" items={names} defaultValue={m.civ || s.civ} />
            </Field>
            <Field label="Opponent">
              <Select name="enemy" items={names} defaultValue={m.enemy || 'French'} />
            </Field>
            <Field label="Result">
              <Select name="result" items={['Win', 'Loss', 'Draw']} defaultValue={m.result || 'Win'} />
            </Field>
            <Field label="Mode">
              <Select
                name="mode"
                items={['Ranked 1v1', 'Quick match', 'Team game', 'AI / skirmish', 'Custom']}
                defaultValue={m.mode || 'Ranked 1v1'}
              />
            </Field>
            {field('map', 'Map')}
            {field('patch', 'Game patch', 'text', { defaultValue: m.patch ?? s.patch })}
            {field('duration', 'Duration (minutes)', 'number', { required: true, min: 1, max: 600 })}
            {field('feudal', 'Feudal time (M:SS)')}
            {field('castle', 'Castle time (M:SS)')}
            {field('idle', 'TC idle seconds', 'number', { min: 0, max: 36000 })}
            {field('villagers', 'Villagers at minute 10', 'number', { min: 0, max: 300 })}
            {field('rating', 'Post-match rating', 'number', { min: 0, max: 10000 })}
            <Field label="Primary weakness">
              <Select name="weakness" items={['', ...SKILLS]} defaultValue={m.weakness || ''} />
            </Field>
            {field('replay', 'Replay / match URL', 'url')}
            {field('turningPoint', 'Turning point (M:SS)')}
          </Grid>
          <Field label="Replay observations and next action">
            <textarea name="lesson" rows="4" defaultValue={m.lesson || ''} />
          </Field>
          <div className="toolbar">
            <button>{editing ? 'Update match' : 'Save match'}</button>
            {editing && (
              <Btn secondary onClick={() => E(null)}>
                Cancel
              </Btn>
            )}
          </div>
          <p role="status">{error}</p>
        </form>
      </C>
      <C title="Match history">
        <Select items={['All', ...names]} value={filter} onChange={(e) => F(e.target.value)} />
        <MatchTable
          matches={recent(s.matches.filter((x) => filter === 'All' || x.civ === filter))}
          edit={(m) => {
            E(m)
            window.scrollTo(0, 0)
          }}
          remove={(m) => {
            if (confirm('Delete match and its linked replay observations?')) {
              change((x) => ({
                ...x,
                matches: x.matches.filter((y) => y.id !== m.id),
                replayEvents: x.replayEvents.filter((y) => y.matchId !== m.id),
              }))
              if (editing?.id === m.id) E(null)
            }
          }}
        />
      </C>
    </>
  )
}
export default Journal
