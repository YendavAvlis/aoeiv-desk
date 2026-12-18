import React, { useState } from 'react'
import { Star } from 'lucide-react'
import { CIVS } from '../data'
import { names } from '../core'
import { useData, useChange, C, Grid, Field, Select, Btn, Empty, external, myCiv } from '../ui'
function Civilizations({ go }) {
  const s = useData(),
    change = useChange(),
    [q, Q] = useState(''),
    [pack, P] = useState('All'),
    [fav, F] = useState(false),
    [compare, K] = useState('French')
  const items = CIVS.filter(
    (c) =>
      (pack === 'All' || c.pack === pack) &&
      (!fav || s.favorites.includes(c.name)) &&
      `${c.name} ${c.style} ${c.mechanic}`.toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <>
      <C title="Compare civilizations">
        <Field label="Compare with">
          <Select items={names} value={compare} onChange={(e) => K(e.target.value)} />
        </Field>
        <Btn secondary onClick={() => go('Tech tree', { other: compare })}>
          Compare tech trees
        </Btn>
        <Grid>
          {[myCiv(s), CIVS.find((c) => c.name === compare)].map((c, i) => (
            <div key={i}>
              <h3>{c.name}</h3>
              <p>
                {c.style} · {c.mechanic}
              </p>
              <p>{c.drill}</p>
              <small>{c.risk}</small>
            </div>
          ))}
        </Grid>
      </C>
      <div className="toolbar">
        <input placeholder="Search all 25 civilizations" value={q} onChange={(e) => Q(e.target.value)} />
        <Select
          items={['All', ...new Set(CIVS.map((c) => c.pack))]}
          value={pack}
          onChange={(e) => P(e.target.value)}
        />
        <Btn secondary onClick={() => F(!fav)}>
          {fav ? 'All civilizations' : 'Favorites only'}
        </Btn>
      </div>
      <Grid n={3}>
        {items.map((c) => (
          <C key={c.name} className={s.civ === c.name ? 'selected' : ''}>
            <div className="between">
              <small>{c.pack}</small>
              <Btn
                secondary
                aria-label={'Favorite ' + c.name}
                onClick={() =>
                  change((x) => ({
                    ...x,
                    favorites: x.favorites.includes(c.name)
                      ? x.favorites.filter((y) => y !== c.name)
                      : [...x.favorites, c.name],
                  }))
                }
              >
                <Star size={16} fill={s.favorites.includes(c.name) ? 'currentColor' : 'none'} />
              </Btn>
            </div>
            <div
              className="civbanner"
              style={{ '--civ-accent': `hsl(${(CIVS.indexOf(c) * 137.508) % 360} 48% 45%)` }}
            >
              <span className="civshield" aria-hidden="true">
                {c.name.split(' ').length > 1
                  ? c.name
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 3)
                  : c.name.slice(0, 3).toUpperCase()}
              </span>
              <h2>{c.name}</h2>
            </div>
            <span className="tag">{c.style}</span>
            <p>{c.mechanic}</p>
            <p>{c.drill}</p>
            <small>{c.risk}</small>
            <Btn onClick={() => change((x) => ({ ...x, civ: c.name }))}>
              {s.civ === c.name ? 'Selected' : 'Train this civilization'}
            </Btn>
            <Btn
              secondary
              aria-label={'Open builds for ' + c.name}
              onClick={() => {
                if (s.civ !== c.name) change((x) => ({ ...x, civ: c.name }))
                go('Build orders')
              }}
            >
              Open 5 build orders
            </Btn>
          </C>
        ))}
      </Grid>
      {!items.length && <Empty>No matching civilizations.</Empty>}
      <p>{external('https://aoe4world.com/explorer', 'Detailed patch-specific unit data')}</p>
    </>
  )
}
export default Civilizations
