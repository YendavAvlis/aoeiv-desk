import React, { useState } from 'react'
import { Coins, Crown, FlaskConical } from 'lucide-react'
import { names } from '../core'
import { useData, C, Field, Btn, Select, external, Grid } from '../ui'
import { catalog, costLabel, describeEffect, suggested, presets } from '../catalog'
import { link, dataVersion, ages, titleCase } from '../reference'
function Entry({ r, civ, go, inspect, full = false }) {
  const fx = r.fx.map(describeEffect).filter(Boolean),
    kids = catalog(civ).filter((x) => x.via.includes(r.id.replace(/-\d+$/, '')))
  return (
    <details className="entry" open={full || undefined}>
      <summary>
        <span>
          {r.name} {r.unique && <Crown size={13} aria-label="Unique" />}
        </span>
        <small>{r.kind}</small>
      </summary>
      <div className="stack">
        <small>
          {r.role} · {ages[r.age]}
        </small>
        <b>
          {costLabel(r.cost, r.extra)} {r.cycle ? ' · ' + r.cycle + 's' : ''}
        </b>
        {r.via.length > 0 && (
          <div className="toolbar">
            <small>Available through</small>
            {r.via.map((v) => (
              <button className="link" key={v} onClick={() => inspect(v)}>
                {titleCase(v)}
              </button>
            ))}
          </div>
        )}
        {r.stats && (
          <p>
            {['HP', 'Primary damage', 'Melee armour', 'Ranged armour', 'Speed']
              .map((k, i) => (r.stats[i] != null ? k + ' ' + r.stats[i] : null))
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
        {fx.map((x, i) => (
          <p key={i}>{x}</p>
        ))}
        {r.variants.map(([where, c, t, extra], i) => (
          <small key={i}>
            {titleCase(where)} · {costLabel(c, extra)} {t ? ' · ' + t + 's' : ''}
          </small>
        ))}
        {kids.length > 0 && (
          <div className="toolbar">
            <small>Unlocks / produces</small>
            {kids.map((k) => (
              <button key={k.key} className="link" onClick={() => inspect(k.id)}>
                {k.name}
              </button>
            ))}
          </div>
        )}
        {r.kind === 'unit' && presets(civ).some((x) => x.id === r.id) && (
          <Btn secondary onClick={() => go('Economy lab', { queue: r.id, sourceCiv: civ })}>
            <Coins size={14} />
            Model production
          </Btn>
        )}
      </div>
    </details>
  )
}
export default function TechTree({ go, context }) {
  const s = useData(),
    [other, O] = useState(context.other && context.other !== s.civ ? context.other : 'None'),
    [query, Q] = useState(''),
    [kind, K] = useState('All'),
    [unique, U] = useState(false),
    [goal, G] = useState('Economy'),
    [age, A] = useState('All'),
    [selected, S] = useState('')
  const civs = [s.civ, ...(other === 'None' ? [] : [other])]
  function inspect(id) {
    S(id)
    K('All')
    Q('')
    U(false)
    A('All')
    window.scrollTo(0, 0)
  }
  function column(civ) {
    const all = catalog(civ),
      matches = all.filter(
        (r) =>
          (kind === 'All' || r.kind === kind) &&
          (!unique || r.unique) &&
          (age === 'All' || ages[r.age] === age) &&
          (selected
            ? r.id === selected || r.id.replace(/-\d+$/, '') === selected
            : [r.name, r.id, ...r.via, r.role, ...r.fx.map((x) => x[0])]
                .join(' ')
                .toLowerCase()
                .replaceAll('-', ' ')
                .includes(query.trim().toLowerCase().replaceAll('-', ' '))),
      )
    const targeted = selected || query || age !== 'All'
    return (
      <C
        title={civ}
        key={civ}
        sub={matches.length + ' of ' + all.length + ' entries · crown marks unique items'}
      >
        {!matches.length && <p>No match in this tree. Try a different name or reset the filters.</p>}
        {[1, 2, 3, 4, 0].map((i) => {
          const rows = matches.filter((r) => r.age === i)
          if (!rows.length) return null
          return (
            <details
              key={i + kind + query + age + selected + unique}
              className="age"
              open={!!targeted || i === 1}
            >
              <summary>
                {ages[i]}
                <span>{rows.length}</span>
              </summary>
              <div className="branch">
                {['building', 'unit', 'technology', 'upgrade'].map((type) => {
                  const items = rows.filter((r) => r.kind === type)
                  return items.length ? (
                    <details key={type} open={!!targeted || kind !== 'All' || unique}>
                      <summary>
                        {
                          {
                            building: 'Buildings & landmarks',
                            unit: 'Units',
                            technology: 'Technologies',
                            upgrade: 'Unit upgrades',
                          }[type]
                        }{' '}
                        · {items.length}
                      </summary>
                      {items.map((r) => (
                        <Entry
                          key={r.key}
                          r={r}
                          civ={civ}
                          go={go}
                          inspect={inspect}
                          full={!!selected || matches.length === 1}
                        />
                      ))}
                    </details>
                  ) : null
                })}
              </div>
            </details>
          )
        })}
      </C>
    )
  }
  return (
    <>
      <C
        title="Civilization tech tree"
        sub="Expand an age, then a branch and an item. Landmark ages indicate when construction can begin."
      >
        <Grid n={3}>
          <Field label="Search tree">
            <input
              value={query}
              placeholder="Unit, building, effect…"
              onChange={(e) => {
                Q(e.target.value)
                S('')
              }}
            />
          </Field>
          <Field label="Compare with">
            <Select
              items={['None', ...names.filter((n) => n !== s.civ)]}
              value={other}
              onChange={(e) => O(e.target.value)}
            />
          </Field>
          <Field label="Training priority">
            <Select
              items={['Economy', 'Offence', 'Defence']}
              value={goal}
              onChange={(e) => G(e.target.value)}
            />
          </Field>
        </Grid>
        <div className="toolbar">
          <Select
            aria-label="Age"
            items={['All', ...ages]}
            value={age}
            onChange={(e) => A(e.target.value)}
          />
          <Select
            aria-label="Branch"
            items={['All', 'unit', 'building', 'technology', 'upgrade']}
            value={kind}
            onChange={(e) => K(e.target.value)}
          />
          <label className="check">
            <input type="checkbox" checked={unique} onChange={(e) => U(e.target.checked)} />
            Unique only
          </label>
          <Btn secondary onClick={() => inspect('')}>
            Reset filters
          </Btn>
        </div>
        {selected && (
          <div className="toolbar">
            <span className="tag">{titleCase(selected)}</span>
            <button className="link" onClick={() => inspect('')}>
              Show full tree
            </button>
          </div>
        )}
        {civs.map((civ) => (
          <div className="toolbar" key={civ}>
            <small>{civ} · research ideas</small>
            {suggested(civ, goal).map((r) => (
              <button key={r.key} className="link" onClick={() => inspect(r.id)}>
                <FlaskConical size={14} />
                {r.name}
              </button>
            ))}
          </div>
        ))}
        <small>
          {external(link, 'AoE4 World ' + dataVersion)} · Base values and selected effects. Research
          ideas use your objective and age availability. Confirm special requirements, landmark choices
          and bonuses in game.
        </small>
      </C>
      <Grid n={civs.length}>{civs.map(column)}</Grid>
    </>
  )
}
