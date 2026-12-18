import React, { useState, useEffect, useRef, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  Castle,
  Timer,
  Target,
  Swords,
  BookOpen,
  ChartNoAxesCombined,
  Settings,
  Database,
  Map,
  GraduationCap,
  Coins,
  Menu,
  Star,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Search,
  ShieldCheck,
  CalendarDays,
  ScrollText,
  Network,
  Compass,
  Keyboard,
  Table2,
  Flag,
  BookMarked,
  Video,
  Scale,
  Trophy,
  Crosshair,
  X,
  Layers,
  CloudOff,
} from 'lucide-react'
import { names, migrate } from './core'
import { useDesk, exportData } from './store'
import { useData, useChange, Field, Btn } from './ui'
import './style.css'
import './desk.css'
import Overview from './pages/Overview'
import Civilizations from './pages/Civilizations'
import BuildOrders from './pages/BuildOrders'
import Practice from './pages/Practice'
import Combat from './pages/Combat'
import Matchup from './pages/Matchup'
import MapLab from './pages/MapLab'
import Journal from './pages/Journal'
import World from './pages/World'
import Analytics from './pages/Analytics'
import Academy from './pages/Academy'
import Preferences from './pages/Preferences'
import { Mastery, Decisions, Library, Matrix, Army, Replay, Hotkeys, Benchmarks } from './pages/Advanced'
import { Coach, Planner } from './pages/Coach'
import Tactics from './pages/Tactics'
import Patches from './pages/Patches'
const TechTree = lazy(() => import('./pages/TechTree'))
const Economy = lazy(() => import('./pages/Economy'))
const groups = {
  Workspace: [
    ['Command center', LayoutDashboard, Overview],
    ['Strategic coach', Compass, Coach],
    ['Weekly plan', CalendarDays, Planner],
    ['Mastery', Trophy, Mastery],
  ],
  Training: [
    ['Build orders', Timer, BuildOrders],
    ['Practice lab', Target, Practice],
    ['Decision simulator', Crosshair, Tactics],
    ['Hotkey trainer', Keyboard, Hotkeys],
    ['Training academy', GraduationCap, Academy],
  ],
  'Match review': [
    ['Match journal', BookOpen, Journal],
    ['Replay studio', Video, Replay],
    ['AoE4 World', Database, World],
    ['Analytics', ChartNoAxesCombined, Analytics],
  ],
  Reference: [
    ['Civilizations', Castle, Civilizations],
    ['Tech tree', Network, TechTree],
    ['Patch intelligence', ScrollText, Patches],
    ['Guide library', BookMarked, Library],
    ['Map intelligence', Map, MapLab],
  ],
  Analysis: [
    ['Economy lab', Coins, Economy],
    ['Combat lab', Swords, Combat],
    ['Army simulator', Layers, Army],
    ['Matchup coach', Flag, Matchup],
    ['Matchup matrix', Table2, Matrix],
    ['Benchmarks', Scale, Benchmarks],
  ],
  Preferences: [['Settings', Settings, Preferences]],
}
const pages = Object.values(groups).flat()
const pageByName = (name) => pages.find((x) => x[0] === name)
function Palette({ close, go }) {
  const ref = useRef(null),
    [q, Q] = useState(''),
    [index, I] = useState(0)
  const items = pages.filter(([n]) => n.toLowerCase().includes(q.toLowerCase().trim()))
  useEffect(() => {
    ref.current.showModal()
  }, [])
  useEffect(() => {
    ref.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [index])
  return (
    <dialog
      className="palette"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      aria-label="Command palette"
      onKeyDown={(e) => {
        if (!items.length) return
        if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
          e.preventDefault()
          I((index + (e.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length)
        }
        if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
          e.preventDefault()
          go(items[index][0])
        }
      }}
    >
      <div>
        <div className="toolbar">
          <Search size={20} />
          <input
            aria-label="Find a tool"
            autoFocus
            value={q}
            placeholder="Find a tool…"
            onChange={(e) => {
              Q(e.target.value)
              I(0)
            }}
          />
          <Btn secondary aria-label="Close search" onClick={close}>
            <X size={16} />
          </Btn>
        </div>
        <div className="results" role="listbox" aria-label="Training tools">
          {items.map(([name, Icon], i) => (
            <button key={name} role="option" aria-selected={index === i} onClick={() => go(name)}>
              <Icon size={17} />
              {name}
              <ArrowRight size={14} />
            </button>
          ))}
          {!items.length && <p>No tool matches this search.</p>}
        </div>
        <small>↑ ↓ to choose · Enter to open · Esc to close</small>
      </div>
    </dialog>
  )
}
function App() {
  const s = useData(),
    change = useChange(),
    { ready, error, init, stale, saving, restore } = useDesk()
  const [route, setRoute] = useState({ name: 'Command center', context: {}, seq: 0 }),
    page = route.name
  const [menu, M] = useState(false),
    [palette, P] = useState(false),
    [online, O] = useState(navigator.onLine),
    [prompt, Ask] = useState(null),
    [cached, Cache] = useState(false)

  const collapsed = s.collapsed
  useEffect(() => {
    init()
    const connection = () => O(navigator.onLine),
      install = (e) => {
        e.preventDefault()
        Ask(e)
      }
    const keys = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        P((x) => !x)
      } else if (e.key === 'Escape') {
        M(false)
        P(false)
      }
    }
    window.addEventListener('keydown', keys)
    window.addEventListener('online', connection)
    window.addEventListener('offline', connection)
    window.addEventListener('beforeinstallprompt', install)
    if (import.meta.env.PROD && 'serviceWorker' in navigator)
      navigator.serviceWorker
        .register('./sw.js')
        .then(() => navigator.serviceWorker.ready)
        .then(() => Cache(true))
        .catch(() => Cache(false))
    return () => {
      window.removeEventListener('keydown', keys)
      window.removeEventListener('online', connection)
      window.removeEventListener('offline', connection)
      window.removeEventListener('beforeinstallprompt', install)
    }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = s.theme
    document.documentElement.dataset.layout = s.layout
  }, [s.theme, s.layout])
  function go(name, context = {}) {
    if (!pageByName(name)) return
    setRoute((r) => ({ name, context: { ...context, civ: s.civ }, seq: r.seq + 1 }))
    M(false)
    P(false)
    window.scrollTo(0, 0)
  }
  function toggle(group) {
    const next = collapsed.includes(group) ? collapsed.filter((x) => x !== group) : [...collapsed, group]
    change((x) => ({ ...x, collapsed: next }))
  }
  const install = async () => {
    if (prompt) {
      await prompt.prompt()
      Ask(null)
    } else
      alert(
        'Open your browser menu and choose Install app or Add to Home Screen. Use HTTPS or localhost.',
      )
  }
  if (!ready)
    return (
      <main className="loading">
        <h1>AoE IV Training Desk</h1>
        <p>{error || 'Opening your desk…'}</p>
        {error && (
          <Field label="Restore a backup">
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                try {
                  const f = e.target.files[0]
                  if (f && confirm('Recover your workspace from this file?'))
                    await restore(migrate(JSON.parse(await f.text())))
                } catch (e) {
                  alert(e.message)
                }
              }}
            />
          </Field>
        )}
      </main>
    )
  const View = pageByName(page)[2]
  const pinned = s.pinned.filter(pageByName)
  const navButton = ([name, Icon], short = false) => (
    <button
      key={name}
      aria-current={page === name ? 'page' : undefined}
      className={page === name ? 'active' : ''}
      onClick={() => go(name)}
    >
      <Icon size={18} strokeWidth={1.8} />
      {short
        ? {
            'Command center': 'Home',
            'Build orders': 'Builds',
            'Weekly plan': 'Plan',
            'Match journal': 'Journal',
          }[name]
        : name}
    </button>
  )
  return (
    <div className="shell">
      <aside className={menu ? 'open' : ''}>
        <div className="brand">
          <div className="crest">
            <Castle size={23} strokeWidth={1.8} />
          </div>
          <div>
            <b>Training Desk</b>
            <small>AGE OF EMPIRES IV</small>
          </div>
          <button className="mobile-menu" aria-label="Close menu" onClick={() => M(false)}>
            <X size={18} />
          </button>
        </div>
        <button className="quick" onClick={() => P(true)}>
          <Search size={16} />
          Find a tool<kbd>Ctrl K</kbd>
        </button>
        <nav aria-label="Training modules">
          {Object.entries(groups).map(([group, items]) => (
            <div key={group} className="navset">
              {group !== 'Preferences' && (
                <button
                  className="navgroup"
                  onClick={() => toggle(group)}
                  aria-expanded={!collapsed.includes(group)}
                >
                  {group}
                  {collapsed.includes(group) ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                </button>
              )}
              {(!collapsed.includes(group) || group === 'Preferences') &&
                items.map((item) => navButton(item))}
            </div>
          ))}
        </nav>
        <div className="sidefoot">
          <span className={'dot ' + (!online ? 'dim' : '')} />
          {online ? 'Online' : 'Offline'} · {cached ? 'Offline ready' : 'Local storage'}
          <small>Training Desk &nbsp; v4.1</small>
        </div>
      </aside>
      {menu && <div className="overlay" onClick={() => M(false)} />}
      <main>
        <header>
          <div className="toolbar">
            <Btn secondary className="mobile-menu" onClick={() => M(!menu)} aria-label="Menu">
              <Menu size={20} />
            </Btn>
            <h1>{page}</h1>
            <button
              className="iconbtn pin"
              title={pinned.includes(page) ? 'Remove favourite' : 'Add to favourites'}
              aria-label="Favourite this tool"
              aria-pressed={pinned.includes(page)}
              onClick={() =>
                change((x) => ({
                  ...x,
                  pinned: pinned.includes(page) ? pinned.filter((k) => k !== page) : [...pinned, page],
                }))
              }
            >
              <Star size={17} fill={pinned.includes(page) ? 'currentColor' : 'none'} />
            </button>
          </div>
          <div className="toolbar headtools">
            <small role="status" className="savestate">
              {online ? <ShieldCheck size={15} /> : <CloudOff size={15} />}
              {error ? 'Save issue' : saving ? 'Saving…' : online ? 'Saved locally' : 'Offline'}
            </small>
            <div className="civpick">
              <Flag size={16} />
              <select
                aria-label="Active civilization"
                value={s.civ}
                onChange={(e) => {
                  const civ = e.target.value
                  change((x) => ({ ...x, civ }))
                  setRoute((r) => ({ ...r, context: {} }))
                }}
              >
                {s.favorites.length > 0 && (
                  <optgroup label="Favourites">
                    {s.favorites.map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="All civilizations">
                  {names
                    .filter((n) => !s.favorites.includes(n))
                    .map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                </optgroup>
              </select>
            </div>
            <button
              className="iconbtn settingsbtn"
              aria-label="Open settings"
              onClick={() => go('Settings')}
            >
              <Settings size={19} />
            </button>
          </div>
        </header>
        {error && (
          <div className="notice toolbar" role="alert">
            {error}
            <Btn onClick={() => exportData(s)}>Export this copy</Btn>
            <Btn secondary onClick={() => location.reload()}>
              Reload latest
            </Btn>
          </div>
        )}
        <div className="content" inert={stale} key={page + route.seq + s.civ}>
          <Suspense fallback={<div className="empty">Opening the reference tables…</div>}>
            <View go={go} context={route.context} install={install} quiz={Decisions} />
          </Suspense>
        </div>
        <footer>Independent practice companion · Training Desk 4.1</footer>
      </main>
      <nav className="bottom" aria-label="Quick access">
        {['Command center', 'Build orders', 'Weekly plan', 'Match journal'].map((n) =>
          navButton(pageByName(n), true),
        )}
        <button onClick={() => P(true)}>
          <Search size={19} />
          Search
        </button>
      </nav>
      {palette && <Palette close={() => P(false)} go={go} />}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
