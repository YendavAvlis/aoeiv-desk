import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  ArrowUpDown,
  Lightbulb,
  Eye,
  ChevronLeft,
  ChevronRight,
  Keyboard,
  CheckCircle2,
  BookOpen,
  Timer,
} from 'lucide-react';
import { Interactive } from './interactive-board';
import { Choice, Range } from './controls';
import { AnalysisDepth, useAnalysisDepth } from './analysis-depth';
import { LiveStatusLine, useLiveEngine } from './live-engine';
import { positionCache } from './live-engine-model.mjs';
import { formatEval } from './engine-model.mjs';
import { drills, questions, motifs } from './tal-lessons.mjs';
import { clockLabel } from './tal-match.mjs';
import { drillData, printMove, recordRun, tryMove, uci } from './tal-model.mjs';
import type { TalProgress } from './types';

export type TalProps = { tal: TalProgress; update: (t: TalProgress) => void; busy: boolean };
export type PickDrill = (id: string) => void;

export function MoveEntry({
  fen,
  disabled,
  play,
}: {
  fen: string;
  disabled: boolean;
  play: (value: string) => void;
}) {
  const [value, setValue] = useState(''),
    [error, setError] = useState(false);
  useEffect(() => {
    setValue('');
    setError(false);
  }, [fen]);
  return (
    <details className="tal-notation">
      <summary>
        <Keyboard size={16} /> Enter a move by keyboard
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const m = tryMove(fen, value);
          if (!m) {
            setError(true);
            return;
          }
          if (!disabled) play(uci(m));
          setValue('');
          setError(false);
        }}
      >
        <input
          aria-label="Chess move"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="SAN or UCI, e.g. Nf3 or g1f3"
          value={value}
          disabled={disabled}
          onChange={(e) => {
            setValue(e.target.value);
            setError(false);
          }}
        />
        <button disabled={disabled || !value.trim()}>Play move</button>
      </form>
      {error && <small role="alert">Enter a legal move for this position.</small>}
    </details>
  );
}

function EngineReadout({ fen, busy }: { fen: string; busy: boolean }) {
  const cache = useMemo(() => positionCache(80), []);
  const [depth, setDepth] = useAnalysisDepth();
  const live = useLiveEngine({ fen, depth, enabled: true, blocked: busy, existing: undefined, cache });
  const ev = live.result || live.provisional;
  const board = new Chess(fen);
  const pv: string[] = [];
  for (const move of ev?.pv?.slice(0, 6) || []) {
    try {
      pv.push(board.move(move).san);
    } catch {
      break;
    }
  }
  return (
    <div className="tal-eval">
      <AnalysisDepth depth={depth} onChange={setDepth} disabled={busy} />
      <LiveStatusLine phase={live.phase} depth={depth} ev={ev} error={live.error} retry={live.retry} />
      {ev && (
        <div>
          <strong>{formatEval(ev)}</strong> · White’s perspective · depth {ev.depth}
          {pv.length > 0 && <p>{pv.join(' ')}</p>}
        </div>
      )}
    </div>
  );
}

type Study = ReturnType<typeof drillData>;
// History is traversable after the exercise. A move played from any position
// creates a local variation that can be undone without changing the score.
function ReviewBoard({
  data,
  start,
  end,
  initial,
  attempt,
  black,
  busy,
}: {
  data: Study;
  start: number;
  end: number;
  initial: number;
  attempt: { at: number; san: string } | null;
  black: boolean;
  busy: boolean;
}) {
  const [at, setAt] = useState(initial),
    [branch, setBranch] = useState<string[]>([]),
    [live, setLive] = useState(false);
  const c = new Chess(data.fens[at]);
  const last = branch.map((san) => c.move(san)).at(-1) || data.moves[at - 1];
  const fen = c.fen();
  const jump = (n: number) => {
    setAt(n);
    setBranch([]);
  };
  const play = (u: string) => {
    const m = tryMove(fen, u);
    if (m) setBranch([...branch, m.san]);
  };
  const numbered = data.moves.slice(start, end).map(printMove);
  return (
    <>
      <div className="tal-review-title">
        <strong>
          {branch.length
            ? 'Your variation'
            : at === start
              ? 'Starting position'
              : at === 0
                ? 'Game start'
                : printMove(data.moves[at - 1])}
        </strong>
        <small>
          {c.turn() === 'w' ? 'White' : 'Black'} to move · {at}/{data.moves.length}
        </small>
      </div>
      <Interactive
        fen={fen}
        black={black}
        lastMove={last ? [last.from, last.to] : []}
        onMove={play}
        disabled={c.isGameOver()}
      />
      <div className="tal-toolbar">
        <button
          disabled={at === 0 && !branch.length}
          onClick={() => (branch.length ? setBranch(branch.slice(0, -1)) : jump(at - 1))}
        >
          <ChevronLeft />
          Back
        </button>
        <button onClick={() => jump(start)}>Position</button>
        <button onClick={() => jump(at + 1)} disabled={at >= data.moves.length || !!branch.length}>
          Next
          <ChevronRight />
        </button>
      </div>
      <div className="tal-line">
        {numbered.map((san, i) => (
          <button
            key={i}
            aria-pressed={at === i + start + 1 && !branch.length}
            onClick={() => jump(i + start + 1)}
          >
            {san}
          </button>
        ))}
      </div>
      {branch.length > 0 && (
        <div className="tal-inline">
          <b>{branch.join(' ')}</b>
          <button onClick={() => jump(at)}>Exit variation</button>
        </div>
      )}
      {attempt && (
        <button
          onClick={() => {
            setAt(attempt.at);
            setBranch([attempt.san]);
          }}
        >
          Compare my move · {attempt.san}
        </button>
      )}
      <Choice
        label="Live Stockfish"
        variant="switch"
        icon="cpu"
        checked={live}
        onChange={setLive}
        description="Explore a different line on the board. Evaluations are for White."
      />
      {live && <EngineReadout fen={fen} busy={busy} />}
      <MoveEntry fen={fen} disabled={c.isGameOver()} play={play} />
      <details className="tal-full">
        <summary>
          <BookOpen size={16} />
          Full replay · {data.moves.length} plies
        </summary>
        <Range
          aria-label="Full game timeline"
          min={0}
          max={data.moves.length}
          value={at}
          onChange={(e) => jump(+e.target.value)}
        />
        <div className="tal-line">
          {data.moves.map((m, i) => (
            <button key={i} aria-pressed={at === i + 1 && !branch.length} onClick={() => jump(i + 1)}>
              {printMove(m)}
            </button>
          ))}
        </div>
      </details>
    </>
  );
}

export function Practice({ tal, update, busy, pick }: { pick: PickDrill } & TalProps) {
  const index = drills.findIndex((d) => d.id === tal.position),
    drill = drills[index],
    { game, id, start } = drill;
  const data = useMemo(() => drillData(drill), [drill]);
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(Date.now);
  const visualizing = deadline > now;
  useEffect(() => {
    if (!visualizing) return;
    const id = setInterval(() => setNow(Date.now()), 300);
    return () => clearInterval(id);
  }, [visualizing]);
  const [step, setStep] = useState(0),
    [hint, setHint] = useState(false),
    [black, setBlack] = useState(game.black);
  const [alternate, setAlternate] = useState<{ at: number; san: string } | null>(null);
  const [verdict, setVerdict] = useState(''),
    [checks, setChecks] = useState<number[]>([]);
  const [feedback, setFeedback] = useState(''),
    [note, setNote] = useState(tal.notes[id] || '');
  const record = tal.records[id],
    end = start + data.line.length;
  const assisted = !!alternate || hint,
    waiting = step % 2 === 1 && !verdict;
  const shown = start + step,
    last = data.moves[shown - 1],
    fen = data.fens[shown];
  const source = game.source ? 'Tal’s' : 'the sample';
  const locked = useRef(false);
  useEffect(() => {
    if (!waiting) return;
    const id = window.setTimeout(() => {
      setStep((v) => v + 1);
      setFeedback('Your turn. Find the follow-up.');
    }, 520);
    return () => clearTimeout(id);
  }, [waiting, step]);
  function finish(matched: boolean) {
    if (locked.current || busy) return;
    locked.current = true;
    setVerdict(matched ? (assisted ? 'Line completed with help' : 'Matched the full line') : 'Line revealed');
    const progress = recordRun(tal, id, matched, assisted);
    update({ ...progress, notes: { ...tal.notes, [id]: note } });
  }
  function play(value: string) {
    if (waiting || busy || locked.current || visualizing) return;
    const m = tryMove(fen, value);
    if (!m) return;
    if (uci(data.line[step]) !== value) {
      setAlternate({ at: shown, san: m.san });
      setFeedback(
        m.san +
          ' is legal and differs from ' +
          source +
          ' move. Try another idea or reveal the line to compare.',
      );
      return;
    }
    if (step + 1 === data.line.length) finish(true);
    else {
      setStep(step + 1);
      setFeedback('That matches. Replaying the reply…');
    }
  }
  function reset() {
    locked.current = false;
    setDeadline(0);
    setStep(0);
    setHint(false);
    setAlternate(null);
    setVerdict('');
    setFeedback('');
    setChecks([]);
  }
  const navigate = (offset: number) => pick(drills[(index + drills.length + offset) % drills.length].id);
  const moveNo = Number(data.fens[start].split(' ')[5]);
  return (
    <div className="tal-left">
      <section className="card tal-board-card">
        <div className="tal-between">
          <div className="tal-meta">
            Position {String(index + 1).padStart(2, '0')} / {drills.length}
          </div>
          <div className="tal-inline">
            <button
              className="tal-icon"
              disabled={busy}
              aria-label="Previous position"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft />
            </button>
            <button
              className="tal-icon"
              disabled={busy}
              aria-label="Skip to next position"
              onClick={() => navigate(1)}
            >
              <ArrowRight />
            </button>
          </div>
        </div>
        <h2>{game.title}</h2>
        <p className="tal-question">{drill.prompt}</p>
        <div className="tal-between tal-turn-row">
          <span className="tal-turn">
            <i className={game.black ? 'black' : 'white'} />
            {verdict ? 'Played as ' : ''}
            {game.black ? 'Black' : 'White'}
            {!verdict && ' · Move ' + (moveNo + Math.floor(step / 2))}
          </span>
          {!verdict && (
            <span
              className="tal-steps"
              aria-label={Math.ceil(step / 2) + ' of ' + drill.turns + ' moves matched'}
            >
              {Array.from({ length: drill.turns }, (_, i) => (
                <i key={i} className={i < Math.ceil(step / 2) ? 'filled' : ''} />
              ))}
            </span>
          )}
          <button className="tal-flat" onClick={() => setBlack(!black)}>
            <ArrowUpDown /> Flip
          </button>
        </div>
        {verdict ? (
          <>
            <div className="tal-solution" role="status">
              <strong>
                <CheckCircle2 size={17} /> {verdict}
              </strong>
              <p>{drill.lesson}</p>
              <small>
                {motifs[drill.motif][0]} · {record?.clean || 0} unaided / {record?.runs || 0}{' '}
                {record?.runs === 1 ? 'attempt' : 'attempts'}
              </small>
            </div>
            <ReviewBoard
              data={data}
              start={start}
              end={end}
              initial={verdict === 'Line revealed' ? start : end}
              black={black}
              busy={busy}
              attempt={alternate}
            />
            <div className="tal-toolbar">
              <button onClick={reset}>
                <RotateCcw /> Retry
              </button>
              <button className="primary" disabled={busy} onClick={() => navigate(1)}>
                Next position <ArrowRight />
              </button>
            </div>
            {game.source && (
              <a href={game.source} target="_blank" rel="noreferrer">
                View game source ↗
              </a>
            )}
          </>
        ) : (
          <>
            <Interactive
              fen={fen}
              black={black}
              disabled={!!waiting || busy || visualizing}
              onMove={play}
              lastMove={step > 0 ? [last.from, last.to] : []}
            />
            <div role="status" className="tal-status">
              {visualizing
                ? 'Keep the pieces still. Compare two candidates and their best replies.'
                : feedback || 'Play the first move. The board replies with the recorded continuation.'}
            </div>
            {step > 0 && <strong>{data.line.slice(0, step).map(printMove).join(' ')}</strong>}
            {hint && !waiting && (
              <div className="tal-coach">
                {drill.hint} {step > 0 ? 'Try the piece on ' + data.line[step].from + '.' : ''}
              </div>
            )}
            <div className="tal-toolbar">
              <button
                aria-pressed={visualizing}
                disabled={busy || !!waiting}
                onClick={() => {
                  const t = Date.now();
                  setNow(t);
                  setDeadline(visualizing ? 0 : t + 180000);
                }}
              >
                <Timer />
                {visualizing ? 'End ' + clockLabel(deadline - now) : 'Think 3 min'}
              </button>
              <button disabled={busy || !!waiting || visualizing} onClick={() => setHint(true)}>
                <Lightbulb /> Hint
              </button>
              <button disabled={busy || !!waiting || visualizing} onClick={() => finish(false)}>
                <Eye /> Reveal line
              </button>
            </div>
            <MoveEntry fen={fen} disabled={busy || !!waiting || visualizing} play={play} />
          </>
        )}
      </section>
      <section className="card tal-panel">
        <h2>Calculate first</h2>
        <label>
          Candidate moves and the strongest defense
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={4000}
            rows={3}
            placeholder="If I play … they can … My follow-up is …"
          />
        </label>
        <button
          disabled={busy || note === (tal.notes[id] || '')}
          onClick={() => update({ ...tal, notes: { ...tal.notes, [id]: note } })}
        >
          {tal.notes[id] !== undefined && note === tal.notes[id] ? 'Notes saved' : 'Save notes'}
        </button>
        <details>
          <summary>Before you sacrifice · {checks.length}/6</summary>
          <div className="tal-checklist">
            {questions.map((q, i) => (
              <Choice
                key={q}
                label={q}
                checked={checks.includes(i)}
                onChange={(v) => setChecks(v ? [...checks, i] : checks.filter((k) => k !== i))}
              />
            ))}
          </div>
        </details>
      </section>
    </div>
  );
}
