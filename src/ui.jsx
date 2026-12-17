import React, { useState } from 'react'
import * as d3 from 'd3'
import { CIVS } from './data'
import { num } from './core'
import { useDesk } from './store'
import { chartMaximum } from './models'
const themes = ['dark', 'light', 'ocean', 'royal', 'copper']
const useData = () => useDesk((s) => s.data),
  useChange = () => useDesk((s) => s.change)
const C = ({ title, sub, children, className = '' }) => (
  <section className={'card ' + className}>
    {title && <h2>{title}</h2>}
    {sub && <p className="muted">{sub}</p>}
    {children}
  </section>
)
const Grid = ({ children, n = 2 }) => <div className={'grid g' + n}>{children}</div>
const Field = ({ label, children }) => (
  <label className="field">
    {label}
    {children}
  </label>
)
const Select = ({ items, ...props }) => (
  <select {...props}>
    {items.map((x) => (
      <option key={x}>{x}</option>
    ))}
  </select>
)
const Btn = ({ children, secondary = false, ...props }) => (
  <button type="button" className={secondary ? 'secondary' : ''} {...props}>
    {children}
  </button>
)
const Stat = ({ label, value, sub }) => (
  <C>
    <span className="muted">{label}</span>
    <strong className="stat">{value}</strong>
    <small>{sub}</small>
  </C>
)
const Empty = ({ children }) => <div className="empty">{children}</div>
const Table = ({ headers, rows }) => (
  <div className="tablewrap">
    <table>
      <thead>
        <tr>
          {headers.map((x, i) => (
            <th key={i}>{x}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {row.map((x, j) => (
              <td key={j}>{x}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
    {!rows.length && <Empty>No records yet.</Empty>}
  </div>
)
const external = (url, label) =>
  /^https?:\/\//i.test(url || '') ? (
    <a href={url} target="_blank" rel="noreferrer">
      {label} ↗
    </a>
  ) : null
const form = (e) => {
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget))
}
const add = (change, key, value) => change((s) => ({ ...s, [key]: [...s[key], value] }))
const avg = (m, k) => {
  const a = m.filter((x) => x[k] !== '' && x[k] != null)
  return a.length ? (a.reduce((s, x) => s + num(x[k]), 0) / a.length).toFixed(1) : '—'
}
const myCiv = (s) => CIVS.find((x) => x.name === s.civ) || CIVS[0]
function Bars({ data, label = 'Performance' }) {
  const [hover, setHover] = useState(null)
  const max = chartMaximum(data)
  const x = d3
      .scaleBand()
      .domain(data.map((x, i) => String(i)))
      .range([30, 590])
      .padding(0.25),
    y = d3.scaleLinear().domain([0, max]).range([180, 16])
  return data.length ? (
    <>
      <svg viewBox="0 0 620 220" role="img" aria-label={label} className="chart">
        {y.ticks(4).map((t) => (
          <g key={t}>
            <line x1="30" x2="590" y1={y(t)} y2={y(t)} stroke="currentColor" opacity=".13" />
            <text x="25" y={y(t) + 4} textAnchor="end" fontSize="10" fill="currentColor">
              {t}
            </text>
          </g>
        ))}
        {data.map((v, i) => (
          <g
            key={i}
            tabIndex={0}
            onFocus={() => setHover(v)}
            onBlur={() => setHover(null)}
            onClick={() => setHover(v)}
            onMouseEnter={() => setHover(v)}
            onMouseLeave={() => setHover(null)}
          >
            <rect
              x={x(String(i))}
              y={y(v.value)}
              width={x.bandwidth()}
              height={180 - y(v.value)}
              fill="var(--accent)"
              opacity={hover === v ? 1 : 0.72}
              rx="3"
            />
            <text
              x={x(String(i)) + x.bandwidth() / 2}
              y="198"
              textAnchor="middle"
              fontSize="10"
              fill="currentColor"
            >
              {v.label.slice(0, 12)}
            </text>
            <title>
              {v.label}: {v.value}
            </title>
          </g>
        ))}
      </svg>
      <small>{hover ? `${hover.label}: ${hover.value}` : 'Tap or focus a bar for its value.'}</small>
    </>
  ) : (
    <Empty>No chart data yet.</Empty>
  )
}
function MatchTable({ matches, edit, remove }) {
  return (
    <Table
      headers={[
        'Date',
        'Civilization',
        'Opponent',
        'Result',
        'Map',
        'Duration',
        'Lesson',
        ...(edit ? ['Actions'] : []),
      ]}
      rows={matches.map((m) => [
        m.date,
        m.civ,
        m.enemy,
        <span className={m.result === 'Win' ? 'good' : m.result === 'Loss' ? 'bad' : ''}>
          {m.result}
        </span>,
        m.map || '—',
        m.duration + 'm',
        m.lesson || '—',
        ...(edit
          ? [
              <div className="toolbar">
                <Btn secondary onClick={() => edit(m)}>
                  Edit
                </Btn>
                <Btn secondary onClick={() => remove(m)}>
                  Delete
                </Btn>
              </div>,
            ]
          : []),
      ])}
    />
  )
}
export {
  themes,
  useData,
  useChange,
  C,
  Grid,
  Field,
  Select,
  Btn,
  Stat,
  Empty,
  Table,
  external,
  form,
  add,
  avg,
  myCiv,
  Bars,
  MatchTable,
}
