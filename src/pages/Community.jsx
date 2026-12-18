import React, { useEffect, useRef, useState } from 'react'
import { useData, useChange, C, Field, Btn, external, form, add } from '../ui'
import { loadGuides, previewGuide, guideLink, importGuide } from '../community'
import { compareTag } from '../rehearsal'
import { splitText } from './OpeningLibrary'
function Guide({ item, go }) {
  const s = useData(),
    change = useChange()
  const saved = s.builds.find((b) => b.civ === s.civ && b.guideId === item.id)
  let preview, error
  try {
    preview = previewGuide(item, s.civ)
  } catch (e) {
    error = e.message
  }
  function train() {
    const build = saved || importGuide(item, s.civ)
    if (!saved) add(change, 'builds', build)
    go('Build orders', { buildId: build.id })
  }
  return (
    <div className="strategy-tile">
      <b>{item.title}</b>
      <p>
        {item.author} · {item.patch} · {compareTag(item.patch, s.patch)}
      </p>
      {external(guideLink(item.id), 'Original on AoE4 Guides')}
      {preview ? (
        <>
          <details className="opening-detail">
            <summary>Preview {preview.steps.length} timed steps</summary>
            <div className="guide-preview" tabIndex="0">
              {preview.steps.map((x, i) => (
                <p key={i}>
                  <b>{x.time}</b> {x.text} {x.allocation && <small>{splitText(x.allocation)}</small>}
                </p>
              ))}
            </div>
          </details>
          {preview.skipped > 0 && (
            <small>
              {preview.skipped} rows without a usable time or instruction stay in the original. Only
              timed steps will be saved.
            </small>
          )}
          {preview.missingSplits > 0 && (
            <small>Some resource counts were unclear and will be left blank.</small>
          )}
        </>
      ) : (
        <small>{error}</small>
      )}
      {(preview || saved) && (
        <Btn secondary onClick={train}>
          {saved ? 'Open saved copy' : 'Import ' + preview.steps.length + ' timed steps'}
        </Btn>
      )}
    </div>
  )
}
export default function Community({ go }) {
  const s = useData(),
    [list, setList] = useState([]),
    [status, setStatus] = useState(''),
    [busy, setBusy] = useState(false)
  const active = useRef(true)
  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])
  async function load(input = '') {
    setBusy(true)
    setList([])
    setStatus('Loading guides…')
    try {
      const result = await loadGuides(s.civ, input)
      if (!active.current) return
      setList(result)
      setStatus('Check the author, timing and patch before practising.')
    } catch (e) {
      setStatus(e.message + ' You can also use a built-in opening or save steps manually.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <C
      title="Community guides"
      sub={s.civ + ' · Browse up to ten orders at a time. Imports stay on this device.'}
    >
      <Btn disabled={busy} onClick={() => load()}>
        Fetch up to 10 community guides
      </Btn>
      <form
        onSubmit={(e) => {
          const { guide } = form(e)
          if (guide.trim()) load(guide)
        }}
      >
        <Field label="AoE4 Guides link, ID or JSON">
          <textarea name="guide" rows={2} placeholder="https://aoe4guides.com/builds/…" required />
        </Field>
        <button disabled={busy}>Preview guide</button>
      </form>
      <small>
        Online lookups send a civilization code or guide ID to AoE4 Guides. Pasted JSON stays local. Only
        ordered M:SS instructions can be imported.
      </small>
      <p>{external('https://aoe4guides.com/', 'Browse AoE4 Guides')}</p>
      <div role="status">{status}</div>
      {list.map((item) => (
        <Guide key={item.id} item={item} go={go} />
      ))}
    </C>
  )
}
