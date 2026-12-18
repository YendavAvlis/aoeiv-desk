import { openingVersion } from '../openings'
import React, { useState } from 'react'
import changes from '../catalog/changes.json'
import { codes, versions, dataVersion, notes, previous, tips, link } from '../reference'
import { compareTag } from '../rehearsal'
import { useChange, useData, C, Grid, Field, Btn, Select, Table, external, form } from '../ui'
import { names } from '../core'
const nameFor = (code) => names.find((n) => codes[n] === code)
export default function Patches({ go }) {
  const s = useData(),
    change = useChange(),
    [version, V] = useState('17.1'),
    [scope, S] = useState(s.civ),
    [search, Q] = useState(''),
    [msg, M] = useState('')
  const data = changes.filter(
    ([v, c, n, type, k]) =>
      v === version &&
      (scope === 'All' || codes[scope] === c) &&
      [n, type, k].join(' ').toLowerCase().includes(search.toLowerCase()),
  )
  const actionable = tips.filter(
    ([v, c]) => v === version && (c === '*' || scope === 'All' || codes[scope] === c),
  )
  const builds = s.builds.filter((x) => scope === 'All' || x.civ === scope)
  return (
    <>
      <C
        title="Patch intelligence"
        sub="Compare adjacent releases and check your saved openings. Data is bundled for offline use."
      >
        <div className="toolbar">
          <Btn secondary={version !== '17.0'} onClick={() => V('17.0')}>
            16.2 → 17.0
          </Btn>
          <Btn secondary={version !== '17.1'} onClick={() => V('17.1')}>
            17.0 → 17.1
          </Btn>
          <Select
            aria-label="Scope"
            items={['All', ...names]}
            value={scope}
            onChange={(e) => S(e.target.value)}
          />
        </div>
        <p>
          {external(version === '17.1' ? notes : previous, 'Official balance notes')} ·{' '}
          {external(link, 'AoE4 World data')} ·{' '}
          {external('https://www.ageofempires.com/news/', 'Check for newer updates')}
        </p>
        <small>
          Season 17.0 uses the October data snapshot. The balance reference is {dataVersion}. Hotfix
          17.1.12465 covers a civilization picker crash. These comparisons cover matching records and
          selected stats only.
        </small>
      </C>
      <Grid>
        {actionable.map(([, c, topic, tip]) => (
          <C key={c + topic} title={topic} sub={nameFor(c) || 'All civilizations'}>
            <p>{tip}</p>
            {c === codes[s.civ] && (
              <button className="link" onClick={() => go('Economy lab')}>
                Check production →
              </button>
            )}
          </C>
        ))}
      </Grid>
      <C title="Stat changes">
        <input
          aria-label="Filter changes"
          placeholder="Search unit, building or stat"
          value={search}
          onChange={(e) => Q(e.target.value)}
        />
        {data.length ? (
          <Table
            headers={['Civilization', 'Item', 'Type', 'Stat', 'Before', 'After']}
            rows={data.map(([, c, n, type, k, a, b]) => [nameFor(c), n, type, k, a, b])}
          />
        ) : (
          <small>
            No matching stat changes. Check the official notes for mechanics and new content.
          </small>
        )}
      </C>
      <Grid>
        <C title="Build compatibility">
          <form
            onSubmit={(e) => {
              const patch = form(e).patch.trim()
              change((x) => ({ ...x, patch }))
              M('Comparison patch saved')
            }}
          >
            <Field label="Your balance patch">
              <input
                name="patch"
                required
                pattern="[0-9]+[.][0-9]+[.][0-9]+"
                defaultValue={s.patch}
                list="patches"
              />
              <datalist id="patches">
                {versions.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </datalist>
            </Field>
            <button>Set comparison patch</button>
          </form>
          <small>Tags are compared by version. Confirm each opening against your game.</small>
          <div className="strategy-tile">
            <b>
              {scope === 'All' ? names.length * 5 : 5} built-in openings ·{' '}
              {scope === 'All' ? 'all civilizations' : scope}
            </b>
            <small>
              Reference data {openingVersion} · {compareTag(openingVersion, s.patch)}
            </small>
            <small>Drill timings are estimates. Check balance changes before practising.</small>
            <button
              className="link"
              onClick={() => {
                if (scope !== 'All' && scope !== s.civ) change((x) => ({ ...x, civ: scope }))
                go('Build orders')
              }}
            >
              Open {scope === 'All' ? s.civ : scope} builds →
            </button>
          </div>
          {builds.map((b) => (
            <div className="strategy-tile" key={b.id}>
              <b>
                {b.civ} · {b.title}
              </b>
              <small>
                {b.patch || 'Unknown'} · {compareTag(b.patch, s.patch)}
              </small>
              {b.civ === s.civ && (
                <button className="link" onClick={() => go('Build orders', { buildId: b.id })}>
                  Rehearse opening →
                </button>
              )}
            </div>
          ))}
          {!builds.length && (
            <Btn secondary onClick={() => go('Build orders')}>
              Add an opening
            </Btn>
          )}
          <p role="status">{msg}</p>
        </C>
        <C
          title="Add a newer update"
          sub="Record a source and a change to test with your active civilization."
        >
          <form
            onSubmit={(e) => {
              const f = form(e)
              change((x) => ({ ...x, patchNotes: [{ ...f, civ: s.civ }, ...x.patchNotes] }))
              e.currentTarget.reset()
            }}
          >
            <Field label="Patch number">
              <input name="patch" required pattern="[0-9]+[.][0-9]+[.][0-9]+" defaultValue={s.patch} />
            </Field>
            <Field label="Source link">
              <input name="source" type="url" required pattern="https?://.*" />
            </Field>
            <Field label="Change and response">
              <textarea name="note" required />
            </Field>
            <button>Save {s.civ} note</button>
          </form>
          {s.patchNotes
            .filter((x) => x.civ === s.civ)
            .map((x, i) => (
              <div key={i} className="strategy-tile">
                {external(x.source, x.patch)}
                <p>{x.note}</p>
                <Btn
                  secondary
                  onClick={() => {
                    if (confirm('Remove this note?'))
                      change((t) => ({ ...t, patchNotes: t.patchNotes.filter((y) => y !== x) }))
                  }}
                >
                  Remove
                </Btn>
              </div>
            ))}
        </C>
      </Grid>
    </>
  )
}
