import React, { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { resources } from '../rehearsal'
import { link, dataVersion } from '../reference'
import { presets, baseEconomy, simulate, catalog } from '../catalog'
import { useChange, useData, C, Field, Grid, Btn, Table, external } from '../ui'
const bonuses = {
  English: ['Campfire hunt', 15],
  Vikings: ['Farmstead', 45],
  'Holy Roman Empire': ['Prelate inspiration', 40],
  Malians: ['Fulani Corral · one animal', 16],
}
const number = (label, v, fn, max = 100000, min = 0, step = 1) => (
  <Field key={label} label={label}>
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={v}
      onFocus={(e) => e.target.select()}
      onChange={(e) =>
        fn(Math.min(max, Math.max(min, step === 1 ? Math.floor(+e.target.value) : +e.target.value)))
      }
    />
  </Field>
)
const fields = (title, values, fn, step = 1) => (
  <div>
    <h3>{title}</h3>
    <div className="counts">
      {resources.map((r, i) =>
        number(r, values[i], (x) => fn(values.map((v, j) => (i === j ? x : v))), 100000, 0, step),
      )}
    </div>
  </div>
)
export default function Economy({ context, go }) {
  const s = useData(),
    change = useChange()
  const civ = context.sourceCiv || s.civ,
    list = presets(civ),
    base = baseEconomy(civ)
  const [p, set] = useState(() => {
    const v = s.scenarios[civ] || base,
      q = list.find((x) => x.id === context.queue)
    return q && !v.queues.some((x) => x.id === q.id) ? { ...v, queues: [...v.queues, q] } : v
  })
  const [msg, M] = useState(''),
    [metric, V] = useState('Net flow'),
    [tech, T] = useState('')
  const o = simulate(p),
    bonus = bonuses[civ],
    upgrades = catalog(civ).filter(
      (r) =>
        r.kind === 'technology' &&
        r.fx.some(([k, m, n]) => /GatherRate/.test(k) && m === 'multiply' && n > 1),
    )
  function update(v) {
    set({ ...p, ...v })
    M('')
  }
  function queue(i, patch) {
    update({ queues: p.queues.map((v, j) => (j === i ? { ...v, ...patch } : v)) })
  }
  function applyTech(id) {
    T(id)
    const r = upgrades.find((x) => x.key === id)
    if (!r) return
    const bonus = [...p.bonus]
    for (const [key, m, n] of r.fx) {
      if (!/GatherRate/.test(key) || m !== 'multiply' || n <= 1) continue
      const i = key.startsWith('wood') ? 1 : key.startsWith('gold') ? 2 : key.startsWith('stone') ? 3 : 0
      bonus[i] = Math.round((n - 1) * 10000) / 100
    }
    update({ bonus })
  }
  const workers = o.required.some((x) => x === null) ? null : o.required.reduce((a, b) => a + b, 0)
  const fmt = (x) => Math.round(x * 10) / 10
  return (
    <>
      <C
        title={civ + ' production plan'}
        sub="Model simultaneous queues, including continuous villager production. Edit the base values for your build."
      >
        <div className="toolbar">
          <Btn
            onClick={() => {
              change((x) => ({ ...x, scenarios: { ...x.scenarios, [civ]: p } }))
              M('Saved for ' + civ)
            }}
          >
            Save plan
          </Btn>
          <Btn
            secondary
            onClick={() => {
              set(base)
              M('Defaults loaded. Save to replace your plan.')
              T('')
            }}
          >
            Load defaults
          </Btn>
          <button className="link" onClick={() => go('Tech tree')}>
            Explore tech tree →
          </button>
        </div>
        <p role="status">{msg}</p>
        {['Mongols', 'Golden Horde'].includes(civ) && (
          <small>
            Set stone income through passive sources.{' '}
            {civ === 'Golden Horde' &&
              'Common military and villager queues start with a two-unit batch assumption. Check batch discounts and size for your upgrades.'}
          </small>
        )}
        <div className="between">
          <h2>{workers == null ? 'A gather rate is missing' : workers + ' villagers needed'}</h2>
          <span>{p.workers.reduce((a, b) => a + b, 0)} assigned</span>
        </div>
        <div className="allocation">
          {resources.map((r, i) => (
            <div key={r} className={'resource r' + i}>
              <small>{r}</small>
              <b>{o.required[i] ?? '—'}</b>
              <small>
                {o.required[i] == null
                  ? 'No income'
                  : o.required[i] > p.workers[i]
                    ? 'Add ' + (o.required[i] - p.workers[i])
                    : 'Covered'}
              </small>
            </div>
          ))}
        </div>
        <Btn secondary disabled={workers == null} onClick={() => update({ workers: o.required })}>
          Apply required allocation
        </Btn>
      </C>
      <div className="buildgrid">
        <div className="stack">
          {p.queues.map((q, i) => (
            <C key={i}>
              <div className="between">
                <h2>Queue {i + 1}</h2>
                <button
                  className="iconbtn"
                  aria-label={'Remove queue ' + (i + 1)}
                  onClick={() => update({ queues: p.queues.filter((_, j) => j !== i) })}
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <Field label="Unit and production option">
                <select
                  value={q.id}
                  onChange={(e) =>
                    queue(
                      i,
                      list.find((x) => x.id === e.target.value) || { id: 'custom', name: 'Custom' },
                    )
                  }
                >
                  <option value="custom">Custom</option>
                  {list.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </Field>
              {fields('Cost per unit', q.cost, (cost) => queue(i, { cost }))}
              <Grid n={3}>
                {number('Buildings', q.count, (count) => queue(i, { count }), 100)}
                {number('Cycle (s)', q.cycle, (cycle) => queue(i, { cycle }), 3600, 0.1, 0.1)}
                {number('Units / cycle', q.batch, (batch) => queue(i, { batch }), 100, 1)}
              </Grid>
              <Grid>
                {number('Speed bonus %', q.speed, (speed) => queue(i, { speed }), 1000, 0, 0.1)}
                {number('Discount %', q.discount, (discount) => queue(i, { discount }), 100, 0, 0.1)}
              </Grid>
              <small>
                {fmt((q.count * q.batch * 60 * (1 + q.speed / 100)) / q.cycle)} units per minute ·{' '}
                {q.name}
              </small>
            </C>
          ))}
          <Btn
            secondary
            onClick={() =>
              update({
                queues: [
                  ...p.queues,
                  { ...list[0], id: 'custom', name: 'Custom', cycle: 30, cost: [0, 0, 0, 0] },
                ],
              })
            }
          >
            <Plus size={16} />
            Add production queue
          </Btn>
        </div>
        <C title="Gathering assumptions">
          {fields('Villagers', p.workers, (workers) => update({ workers }))}
          {fields('Rate per worker / min', p.rates, (rates) => update({ rates }), 0.1)}
          {fields('Gather bonus %', p.bonus, (bonus) => update({ bonus }), 0.1)}
          {bonus && (
            <Btn
              secondary
              onClick={() =>
                civ === 'Malians'
                  ? update({ passive: [bonus[1], ...p.passive.slice(1)] })
                  : update({
                      bonus:
                        civ === 'Holy Roman Empire' ? [40, 40, 40, 40] : [bonus[1], ...p.bonus.slice(1)],
                    })
              }
            >
              Apply {bonus[0]} +{bonus[1]}
              {civ === 'Malians' ? ' food/min' : '%'}
            </Btn>
          )}
          {upgrades.length > 0 && (
            <Field label="Apply a researched bonus">
              <select value={tech} onChange={(e) => applyTech(e.target.value)}>
                <option value="">Choose technology</option>
                {upgrades.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <small>
            Presets replace affected rates and assume all assigned workers benefit. Adjust for partial
            coverage or stacking. Account for passive sources separately.
          </small>
          {fields('Passive income / min', p.passive, (passive) => update({ passive }), 0.1)}
          {fields('Starting stock', p.stock, (stock) => update({ stock }))}
          {number('Projection minutes', p.minutes, (minutes) => update({ minutes }), 600, 1)}
        </C>
      </div>
      <C
        title="Resource flow"
        sub="Constant workforce, average demand and uninterrupted queues. A deficit shows unmet demand."
      >
        <Table
          headers={[
            'Resource',
            'Income/min',
            'Demand/min',
            'Net/min',
            'Projected',
            'Runs out',
            'Workers',
          ]}
          rows={resources.map((r, i) => [
            r,
            fmt(o.income[i]),
            fmt(o.demand[i]),
            <span className={o.net[i] < 0 ? 'bad' : 'good'}>{fmt(o.net[i])}</span>,
            fmt(o.projected[i]),
            o.out[i] === null ? '—' : fmt(o.out[i]) + ' min',
            o.required[i] ?? '—',
          ])}
        />
        <div className="toolbar">
          {['Net flow', 'Income', 'Demand'].map((n) => (
            <Btn key={n} secondary={n !== metric} onClick={() => V(n)}>
              {n}
            </Btn>
          ))}
        </div>
        {resources.map((r, i) => {
          const values = o[metric === 'Net flow' ? 'net' : metric.toLowerCase()]
          return (
            <div className="measure" key={r}>
              <b>{r}</b>
              <progress
                style={{ '--bar': values[i] < 0 ? 'var(--bad)' : 'var(--good)' }}
                max={Math.max(1, ...values.map(Math.abs))}
                value={Math.abs(values[i])}
              />
              <span>{fmt(values[i])}</span>
            </div>
          )
        })}
        <small>
          {external(link, 'AoE4 World · ' + dataVersion)} · Four-resource queues only. Alternate venues
          may have additional speed or batch modifiers. Enter these manually. Excludes special currencies
          and travel time.
        </small>
      </C>
    </>
  )
}
