import React, { useState } from 'react'
import { CIVS, COUNTERS } from '../data'
import { names, winrate } from '../core'
import { useData, useChange, C, Grid, Field, Select, Table, form, myCiv } from '../ui'
function Matchup({ context }) {
  const s = useData(),
    change = useChange(),
    [enemy, E] = useState(context.enemy || 'French'),
    c = CIVS.find((x) => x.name === enemy),
    key = s.civ + '|' + enemy,
    m = s.matches.filter((x) => x.civ === s.civ && x.enemy === enemy)
  return (
    <>
      <Grid>
        <C title={`${s.civ} vs ${enemy}`}>
          <Field label="Opponent">
            <Select items={names} value={enemy} onChange={(e) => E(e.target.value)} />
          </Field>
          <span className="tag">{c.style}</span>
          <p>{c.mechanic}</p>
          <h3>Scout and prepare</h3>
          <p>{c.risk} Confirm actual production and resource allocation before investing in counters.</p>
          <h3>Your plan</h3>
          <p>{myCiv(s).drill}</p>
          <p>
            {m.length} logged matches · {m.length ? winrate(m) + '% wins' : 'No result data'}
          </p>
        </C>
        <C title="Matchup notebook">
          <form
            key={key}
            onSubmit={(e) => {
              const v = form(e)
              change((x) => ({ ...x, notes: { ...x.notes, [key]: v.note } }))
            }}
          >
            <textarea
              name="note"
              rows="10"
              defaultValue={s.notes[key] || ''}
              placeholder="Opening, scouting cues, response, transitions…"
            />
            <button>Save matchup plan</button>
          </form>
        </C>
      </Grid>
      <C title="Counter guide">
        <Table headers={['Enemy', 'Typical counter', 'Execution']} rows={COUNTERS} />
      </C>
    </>
  )
}
export default Matchup
