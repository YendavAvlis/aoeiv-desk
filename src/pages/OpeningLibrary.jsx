import React, { useState } from 'react'
import {
  Star,
  Castle,
  Swords,
  Shield,
  Wheat,
  Crosshair,
  SlidersHorizontal,
  Compass,
  ArrowRight,
} from 'lucide-react'
import { names } from '../core'
import { MAPS } from '../maps'
import { openings, presetFor } from '../openings'
import { buildMastery } from '../openingCoach'
import { useChange, useData, C, Field, Grid, Select, Btn, Table } from '../ui'
import './openings.css'
const icons = [Shield, Swords, Wheat, Castle, Crosshair]
export const splitText = (values) => ['F', 'W', 'G', 'S'].map((key, i) => values[i] + key).join(' · ')
export function Favorite({ b, trainer = false }) {
  const s = useData(),
    change = useChange()
  const on = s.favoriteBuilds.includes(b.id)
  if (b.id === 'template') return null
  return (
    <button
      type="button"
      className="iconbtn opening-star"
      aria-pressed={on}
      aria-label={(trainer ? 'Favourite selected build · ' : 'Favourite ') + b.title}
      title="Your latest favourite opens first for this civilization"
      onClick={() =>
        change((x) => ({
          ...x,
          favoriteBuilds: on ? x.favoriteBuilds.filter((v) => v !== b.id) : [b.id, ...x.favoriteBuilds],
        }))
      }
    >
      <Star size={18} fill={on ? 'currentColor' : 'none'} />
    </button>
  )
}
function Compare({ b, items, choose }) {
  const [id, set] = useState('')
  const others = items.filter((x) => x.id !== b.id)
  const other = others.find((x) => x.id === id) || others[0]
  return (
    <details className="opening-detail">
      <summary>Compare openings</summary>
      <Field label="Compare against">
        <select value={other.id} onChange={(e) => set(e.target.value)}>
          {others.map((x) => (
            <option key={x.id} value={x.id}>
              {x.category} · {x.title}
            </option>
          ))}
        </select>
      </Field>
      <Table
        headers={['Target', b.title, other.title]}
        rows={[
          ['Feudal choice', b.age, other.age],
          ['Start age-up', b.click, other.click],
          ['Feudal', b.feudal, other.feudal],
          ['Gatherers at Feudal', splitText(b.feudalTarget), splitText(other.feudalTarget)],
          ['First move', b.first, other.first],
          [
            'Follow-up',
            b.firstMove + ' · ' + (b.castle ? 'Bank for Castle' : b.follow),
            other.firstMove + ' · ' + (other.castle ? 'Bank for Castle' : other.follow),
          ],
          [
            'Castle',
            b.castle ? b.castleTime + ' · ' + b.castle : 'Open',
            other.castle ? other.castleTime + ' · ' + other.castle : 'Open',
          ],
          ['Upgrade', b.tech, other.tech],
        ]}
      />
      <small>F food · W wood · G gold · S stone. Open means the timing depends on the game.</small>
      <Btn secondary onClick={() => choose(other.id)}>
        Use {other.title}
      </Btn>
    </details>
  )
}
export function OpeningLibrary({ b, choose, rec, enemy, setEnemy, go }) {
  const s = useData(),
    change = useChange()
  const items = openings(s.civ)
  const original = presetFor(s.civ, b.id)
  const favorites = s.favoriteBuilds
    .map((id) => [...items, ...s.builds].find((v) => v.id === id && v.civ === s.civ))
    .filter(Boolean)
  return (
    <C className="opening-library">
      <div className="between">
        <div>
          <small className="opening-kicker">{s.civ} · 5 built in</small>
          <h2>Choose an opening</h2>
        </div>
        <Compass size={23} aria-hidden="true" />
      </div>
      <div className="opening-list">
        {items.map((item, i) => {
          const Icon = icons[i],
            current = item.id === b.id,
            pick = item.id === rec.build.id
          return (
            <div key={item.id} className={'opening-row' + (current ? ' is-active' : '')}>
              <button
                className="opening-choice"
                type="button"
                aria-pressed={current}
                onClick={() => choose(item.id)}
              >
                <span className="opening-icon">
                  <Icon size={19} />
                </span>
                <span>
                  <small>
                    {item.category}
                    {pick && <em>Coach pick</em>}
                  </small>
                  <b>{item.title}</b>
                </span>
                <time>{item.steps.at(-1).time}</time>
              </button>
              <Favorite b={item} />
            </div>
          )
        })}
      </div>
      <div className="coach-note">
        <b>
          {rec.build.title} · {rec.skill}
        </b>
        <p>{rec.reason}</p>
        {rec.rival && (
          <small>
            vs {rec.rival}
            {rec.losses ? ' · ' + rec.losses + ' recorded losses' : ''}
          </small>
        )}
        {rec.note && <small>{rec.note}</small>}
        <details className="opening-detail">
          <summary>
            <SlidersHorizontal size={14} />
            Adjust coach pick
          </summary>
          <Grid>
            <Field label="Experience">
              <Select
                items={['Auto', 'Beginner', 'Intermediate', 'Advanced']}
                value={s.openingLevel}
                onChange={(e) => change((x) => ({ ...x, openingLevel: e.target.value }))}
              />
            </Field>
            <Field label="Map">
              <Select
                items={MAPS.map((m) => m[0])}
                value={s.map}
                onChange={(e) => change((x) => ({ ...x, map: e.target.value }))}
              />
            </Field>
          </Grid>
          <Field label="Opponent for this session">
            <select value={enemy} onChange={(e) => setEnemy(e.target.value)}>
              <option value="">Auto · recent losses</option>
              {names.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </Field>
          <small>
            Auto estimates experience with {s.civ} from logged games and timed runs. Your map is shared
            with Map intelligence.
          </small>
          {b.id !== rec.build.id && (
            <Btn onClick={() => choose(rec.build.id)}>
              Use coach pick <ArrowRight size={14} />
            </Btn>
          )}
        </details>
      </div>
      {original && <Compare b={b} items={items} choose={choose} />}
      {favorites.length > 0 && (
        <div className="opening-favorites">
          <small>Your latest favourite opens first unless a rehearsal is active.</small>
          <div className="toolbar">
            {favorites.map((x) => (
              <button key={x.id} className="link" onClick={() => choose(x.id)}>
                <Star size={14} />
                {x.title}
              </button>
            ))}
          </div>
        </div>
      )}
      <button className="link" onClick={() => go('Guide library')}>
        Explore community guides <ArrowRight size={14} />
      </button>
    </C>
  )
}
export function OpeningBrief({ b, choose }) {
  const s = useData()
  const selected = presetFor(s.civ, b.id)
  const stats = buildMastery(s.attempts, b)
  return (
    <C className="opening-brief">
      {selected && (
        <>
          <div className="between">
            <h2>{selected.title}</h2>
            <span className="tag">{selected.category}</span>
          </div>
          <div className="milestones">
            <div>
              <small>Start age-up</small>
              <b>{selected.click}</b>
            </div>
            <div>
              <small>Feudal</small>
              <b>{selected.feudal}</b>
            </div>
            <div>
              <small>{selected.castle ? 'Castle' : 'Follow-up'}</small>
              <b>{selected.castleTime || selected.firstMove}</b>
            </div>
          </div>
          <p>
            <b>Age up</b> {selected.age}
            {selected.castle && ' → ' + selected.castle}
          </p>
          <p>
            <b>Scout</b> {selected.scout}
          </p>
          <p>
            <b>First move</b> {selected.first}
          </p>
          <p>
            <b>Upgrade</b> {selected.tech}
          </p>
          <p>
            <b>Adapt</b> {selected.adapt}
          </p>
        </>
      )}
      <div>
        <h3>Build mastery</h3>
        {stats.n ? (
          <>
            <progress value={stats.average} max={100} />
            <small>
              {stats.average}% on time over {stats.n} scored {stats.n === 1 ? 'run' : 'runs'} · Best{' '}
              {stats.best}% · Latest {stats.latest}%
            </small>
          </>
        ) : (
          <small>Finish a timed run to measure how many steps land within 10 seconds.</small>
        )}
      </div>
      <details className="opening-detail">
        <summary>Progress by strategy</summary>
        <Table
          headers={['Opening', 'Attempts', 'Recent', 'Best']}
          rows={openings(s.civ).map((x) => {
            const m = buildMastery(s.attempts, x)
            return [
              <button className="link" onClick={() => choose(x.id)}>
                {x.category}
              </button>,
              m.runs,
              m.n ? m.average + '%' : '—',
              m.n ? m.best + '%' : '—',
            ]
          })}
        />
        <small>
          Recent shows the average of up to five scored runs for each built-in opening. Copies keep their
          own scores.
        </small>
      </details>
    </C>
  )
}
