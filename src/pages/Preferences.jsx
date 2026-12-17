import { exportData } from '../store'
import React, { useState } from 'react'
import { Download } from 'lucide-react'
import { num, migrate } from '../core'
import { useDesk } from '../store'
import { themes, useData, useChange, C, Grid, Field, Select, Btn, external, form } from '../ui'
function Preferences({ install }) {
  const s = useData(),
    history = useDesk((x) => x.history),
    change = useChange(),
    restore = useDesk((x) => x.restore),
    [msg, M] = useState('')
  function exp() {
    exportData(s)
  }
  return (
    <Grid>
      <C title="Appearance and practice">
        <Field label="Theme">
          <Select
            items={themes}
            value={s.theme}
            onChange={(e) => change((x) => ({ ...x, theme: e.target.value }))}
          />
        </Field>
        <div className="themes">
          {themes.map((t) => (
            <button
              key={t}
              data-theme={t}
              className="swatch"
              onClick={() => change((x) => ({ ...x, theme: t }))}
            >
              {t}
            </button>
          ))}
        </div>
        <Field label="Layout">
          <Select
            items={['comfortable', 'compact']}
            value={s.layout}
            onChange={(e) => change((x) => ({ ...x, layout: e.target.value }))}
          />
        </Field>
        <form
          onSubmit={(e) => {
            const v = form(e)
            change((x) => ({ ...x, budget: num(v.budget) }))
            M('Preferences saved')
          }}
        >
          <Field label="Daily practice budget (minutes)">
            <input
              key={s.budget}
              name="budget"
              type="number"
              min="10"
              max="600"
              required
              defaultValue={s.budget}
            />
          </Field>
          <button>Save budget</button>
        </form>
        <label className="check">
          <input
            type="checkbox"
            checked={s.audio}
            onChange={(e) => change((x) => ({ ...x, audio: e.target.checked }))}
          />{' '}
          Timer audio cues
        </label>
      </C>
      <C title="Local database and backups">
        <p>
          IndexedDB stores records on this device. Back up before changing domains or clearing browser
          data. Versions 1 through 4 import here. Keep your old export if you need to roll back.
        </p>
        <Btn onClick={exp}>
          <Download size={16} /> Export JSON
        </Btn>
        <Field label="Restore v1 – v4 backup">
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              try {
                if (f.size > 50000000) throw Error('Backup too large')
                const d = migrate(JSON.parse(await f.text()))
                if (confirm('Replace all current records? Export first if needed.')) {
                  await restore(d)
                  M('Backup restored')
                }
              } catch (err) {
                M(err.message)
              } finally {
                e.target.value = ''
              }
            }}
          />
        </Field>
        <p role="status">{msg}</p>
      </C>
      <C
        title="Recovery snapshots"
        sub="Up to six local copies. A new checkpoint is taken before a restore or deletion and at the first save after 15 minutes."
      >
        <Btn
          secondary
          onClick={async () => {
            try {
              await useDesk.getState().checkpoint()
              M('Snapshot saved')
            } catch (e) {
              M(e.message)
            }
          }}
        >
          Save snapshot
        </Btn>
        {history.map((h, i) => (
          <div className="listrow" key={i}>
            <span>
              {h.reason}
              <small style={{ display: 'block' }}>
                {new Date(h.at).toLocaleString()} · {h.data.matches?.length || 0} matches
              </small>
            </span>
            <div className="toolbar">
              <Btn secondary onClick={() => exportData(h.data, 'snapshot')}>
                Export
              </Btn>
              <Btn
                secondary
                onClick={async () => {
                  if (!confirm('Return to this snapshot? A copy of the current workspace will be kept.'))
                    return
                  try {
                    await restore(h.data, 'Before recovery')
                    M('Snapshot recovered')
                  } catch (e) {
                    M(e.message)
                  }
                }}
              >
                Recover
              </Btn>
            </div>
          </div>
        ))}
        {!history.length && <small>No checkpoints yet.</small>}
      </C>
      <C title="Install and offline">
        <p>
          After the production app loads and the service worker caches its assets, core training features
          work offline. External API and guides need internet.
        </p>
        <Btn onClick={install}>Install app</Btn>
      </C>
      <C title="Reference library">
        <p>{external('https://www.ageofempires.com/civilizations/', 'Official civilizations')}</p>
        <p>{external('https://aoe4world.com/explorer', 'Unit data')}</p>
        <p>{external('https://aoe4guides.com/', 'Build orders')}</p>
        <p>{external('https://aoe4world.com/api/', 'Public API')}</p>
        <small>
          Unofficial training companion. Game data from AoE4 World, by Robert van Hoesel and
          contributors. Age of Empires IV © Microsoft Corporation. Made under Microsoft’s Game Content
          Usage Rules. This project is independent of Microsoft.
        </small>
        <p>
          {external('https://github.com/aoe4world/data', 'Data and credits')} ·{' '}
          {external('https://www.xbox.com/en-US/developers/rules', 'Usage rules')}
        </p>
      </C>
    </Grid>
  )
}
export default Preferences
