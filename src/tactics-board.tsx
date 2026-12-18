import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Eye,
  Hourglass,
  Lightbulb,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Save,
  Swords,
  Timer,
  Undo2,
  Expand,
  Shrink,
} from 'lucide-react';

import { Interactive } from './interactive-board';
import { MoveEntry } from './tal-practice';
import { Choice, Segmented } from './controls';
import { clockLabel } from './tal-match.mjs';
import { timerLeft, dayKey, tryMove, uci } from './tal-model.mjs';
import { uid } from './model.mjs';
import { formatEval } from './engine-model.mjs';
import { whiteShare } from './live-engine-model.mjs';
import {
  advancePlay,
  attemptMove,
  boardAt,
  changeCard,
  finishPlay,
  levels,
  lineSan,
  MAX_PLIES,
  outcome,
  pauseSession,
  presets,
  rateRecall,
  toggleClock,
} from './tactics-model.mjs';
import { useTacticalEngine } from './tactics-engine';
import { Analysis, Comparison, Decision, DrillResult, Playback, type Preview } from './tactics-review';
import type { State, TacticalSession, TacticalCard, Tactics, EngineEval } from './types';

type Props = {
  s: State;
  card: TacticalCard;
  session: TacticalSession;
  save: (s: State) => void;
  back: (finish?: boolean) => void;
  busy: boolean;
  saveStatus: string;
};

function BoardFrame({
  focus,
  leave,
  children,
}: {
  focus: boolean;
  leave: () => void;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!focus) return;
    const el = dialog.current!,
      previous = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      el.close();
      document.body.style.overflow = previous;
    };
  }, [focus]);
  if (!focus) return <>{children}</>;
  return (
    <dialog
      ref={dialog}
      aria-label="Training focus"
      className="ts-focus"
      onCancel={(e) => {
        e.preventDefault();
        leave();
      }}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
          e.stopPropagation();
          e.preventDefault();
        }
      }}
    >
      {children}
    </dialog>
  );
}

function EvalBar({ ev, black }: { ev: EngineEval; black: boolean }) {
  const percent = whiteShare(ev) ?? 50;
  return (
    <div
      role="img"
      aria-label={'White evaluation ' + formatEval(ev)}
      className={'ts-meter' + (black ? ' reverse' : '')}
    >
      <span style={{ height: percent + '%' }} />
    </div>
  );
}

export function StudioBoard({ s, session: q, card, busy, back, save, saveStatus }: Props) {
  const t = s.tactics;
  const [large, enlarge] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [now, setNow] = useState(Date.now);
  const [expanded, expand] = useState(true);
  const [message, say] = useState('');
  const [hidden, setHidden] = useState(document.hidden);
  const [clockMenu, showClockMenu] = useState(false);
  const container = useRef<HTMLDivElement>(null);

  const gesture = useRef<number[] | null>(null);
  const left = timerLeft(q.timer, now),
    expired = !!q.timer && left <= 0;
  const paused = !!q.timer && q.timer.since === null && !expired;
  const blocked = busy || expired || paused || hidden;
  const playing = q.mode === 'play',
    answered = !playing && !!q.answer;
  const decision = card.kind === 'decision';
  const side = card.fen.split(' ')[1];
  const black = (side === 'b') !== q.flipped;
  const title = playing
    ? 'Play it out'
    : decision
      ? 'Would Tal sacrifice?'
      : card.kind === 'personal'
        ? 'My mistakes'
        : card.kind==='academy'?'Grandmaster Academy':'Play like Tal';
  const tries = t.attempts[card.id] || [];
  const saveT = (value: Tactics) => {
    if (!busy) save({ ...s, tactics: value });
  };
  const depthPicker = (
    <Segmented
      label="Stockfish depth"
      disabled={blocked}
      value={String(t.depth)}
      options={levels.map((n) => ({ value: String(n), label: String(n) }))}
      onChange={(v) => saveT({ ...t, depth: +v })}
    />
  );
  const update = (patch: Partial<TacticalSession>) => {
    if (patch.focus === false) enlarge(false);
    saveT({ ...t, session: { ...q, ...patch } });
  };
  const top = () => {
    if (q.focus) container.current?.closest('dialog')?.scrollTo(0, 0);
    else window.scrollTo(0, 0);
  };
  const resetUI = () => {
    enlarge(false);
    setPreview(null);
    say('');
    expand(true);
    top();
  };
  const inspect = (v: Preview | null) => {
    setPreview(v);
    top();
  };
  const canLeave = () =>
    !playing ||
    !q.moves.length ||
    q.finished ||
    confirm('Leave this unfinished line? Save it first to compare attempts.');
  const go = (direction: number) => {
    const next = changeCard(q, q.index + direction);
    if (next !== q && canLeave()) {
      resetUI();
      update(next);
    }
  };
  const flipMode = () => {
    if (!canLeave()) return;
    resetUI();
    update({
      mode: playing ? 'drill' : 'play',
      moves: [],
      finished: false,
      hinted: q.hinted || !!(playing && !q.answer && q.moves.length),
    });
  };
  const replay = () => {
    if (!canLeave()) return;
    resetUI();
    update(playing ? { moves: [], finished: false } : { answer: null, step: 0, hinted: false });
  };

  useEffect(() => {
    if (!q.timer?.since || expired) return;
    const id = window.setInterval(() => setNow(Date.now()), 300);
    return () => window.clearInterval(id);
  }, [q.timer?.since, expired]);
  useEffect(() => {
    const pause = () => {
      setHidden(document.hidden);
      setNow(Date.now());
      if (document.hidden && q.timer?.since) update(pauseSession(q));
    };
    document.addEventListener('visibilitychange', pause);
    return () => document.removeEventListener('visibilitychange', pause);
  }, [s, q]);
  const baseFen = useMemo(() => boardAt(card.fen, card.moves.slice(0, q.step)).fen(), [card, q.step]);
  const line = useMemo(() => {
    const moves = playing ? q.moves : q.answer ? [q.answer.move || card.moves[q.step]] : [];
    return boardAt(playing ? card.fen : baseFen, moves);
  }, [baseFen, card, playing, q.moves, q.answer, q.step]);
  const shown = useMemo(
    () => (preview ? boardAt(preview.fen, preview.moves.slice(0, preview.index)) : line),
    [preview, line],
  );
  const last = shown.history({ verbose: true }).at(-1);
  const fen = line.fen();
  const terminal = playing && (line.isGameOver() || q.moves.length >= MAX_PLIES);
  const engineTurn = playing && !terminal && line.turn() !== side;
  const accept = !blocked && !preview && !answered && !engineTurn && !terminal && !(playing && q.finished);
  const suggested = card.moves[q.step];
  const recommendation = useMemo(
    () => (answered ? boardAt(baseFen, [suggested]).fen() : ''),
    [baseFen, suggested, answered],
  );
  const different = answered && !!q.answer?.move && q.answer.move !== suggested;
  const positions = playing
    ? engineTurn
      ? [fen]
      : [card.fen, fen]
    : answered
      ? [recommendation, ...(different ? [fen] : [])]
      : [];
  const worker = useTacticalEngine(
    positions,
    t.depth,
    !blocked && !preview,
    card.id + q.mode + q.moves.length,
  );
  const results = worker.results;
  const currentScore =
    terminal && line.isDraw() ? { kind: 'cp' as const, value: 0, depth: 0, pv: [] } : results?.at(-1);
  const reply = engineTurn ? results?.[0]?.best : undefined;
  const played = useMemo(() => (q.moves.length ? lineSan(card.fen, q.moves) : []), [card, q.moves]);
  useEffect(() => {
    if (!reply || blocked || !engineTurn || preview) return;
    const handle = window.setTimeout(() => {
      update(advancePlay(q, card, reply, true));
    }, 230);
    return () => window.clearTimeout(handle);
  }, [reply, q, card, blocked, preview, engineTurn]);
  function play(value: string) {
    if (!accept || (q.timer && !timerLeft(q.timer, Date.now()))) return;
    const m = tryMove(fen, value);
    if (!m) return;
    if (playing) {
      update(advancePlay(q, card, uci(m), false));
      return;
    }
    if (decision && !card.candidates!.some((c) => c.move === uci(m))) {
      enlarge(false);
      say('That move is legal. Choose one of the five listed moves for this exercise.');
      return;
    }
    const next = attemptMove(s, card, uci(m));
    if (next.tactics.session.answer) enlarge(false);
    if (!next.tactics.session.answer) {
      say(lineSan(baseFen, card.moves.slice(q.step, q.step + 2)).join(' ') + ' · Your turn again.');
    } else say('');
    save(next);
  }
  function saveLine() {
    if (!results || engineTurn || !q.moves.length) return;
    const final = line.isDraw() ? { kind: 'cp', value: 0 } : results[1];
    saveT(finishPlay(t, card, results[0], final));
    say('Line saved for comparison.');
  }
  function timerStart(minutes: number) {
    const at = Date.now();
    setNow(at);
    showClockMenu(false);
    update({ timer: { minutes, since: at, left: minutes * 60000 } });
  }
  function logSession() {
    if (!expired || !q.timer) return;
    const minutes = q.timer.minutes;
    save({
      ...s,
      sessions: [
        ...s.sessions,
        { id: uid(), minutes, topic: 'Tactical Studio', notes: 'Focus session', date: dayKey() },
      ],
      tactics: { ...t, session: { ...q, timer: null } },
    });
    say('Session logged in Study history.');
  }
  const peek = !preview && (playing || answered) && t.bar && currentScore;
  const activeLine = preview ? preview.index : 0;
  const boardOnly = q.focus && large && !preview && !worker.error && !paused && !expired && !terminal;
  const zoom = () => {
    if (!q.focus) update({ focus: true });
    enlarge(!large);
    top();
  };
  const swipeStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    gesture.current =
      !preview &&
      e.touches.length === 1 &&
      !(e.target as HTMLElement).closest('.board,button,input,select,details')
        ? [touch.clientX, touch.clientY]
        : null;
  };
  const swipeEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!gesture.current) return;
    const [x, y] = gesture.current;
    gesture.current = null;
    const dx = e.changedTouches[0].clientX - x,
      dy = e.changedTouches[0].clientY - y;
    if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.6) go(dx < 0 ? 1 : -1);
  };
  const clockControls = (
    <div className="ts-row ts-clock">
      {q.timer ? (
        <button
          aria-label={expired ? 'Time complete' : paused ? 'Resume timer' : 'Pause timer'}
          disabled={expired}
          onClick={() => {
            setNow(Date.now());
            update(toggleClock(q));
          }}
        >
          {paused ? <Play /> : expired ? <Check /> : <Pause />}
          {clockLabel(left)}
        </button>
      ) : (
        <button
          title="Set timer"
          aria-label="Set timer"
          aria-expanded={clockMenu}
          onClick={() => showClockMenu(!clockMenu)}
        >
          <Timer />
          <span>Timer</span>
        </button>
      )}
      <button
        title={q.focus ? 'Exit focus' : 'Focus mode'}
        aria-label={q.focus ? 'Exit focus' : 'Focus mode'}
        onClick={() => update({ focus: !q.focus })}
      >
        {q.focus ? <Minimize2 /> : <Maximize2 />}
        <span>{q.focus ? 'Exit focus' : 'Focus'}</span>
      </button>
    </div>
  );
  const analysisLines =
    results && !engineTurn && !terminal
      ? playing
        ? [{ name: 'Best continuation', fen, prefix: [], ev: results[1] }]
        : answered
          ? [
              ...(different
                ? [{ name: 'Reply to your move', fen: baseFen, prefix: [q.answer!.move!], ev: results[1] }]
                : []),
              { name: 'Reply to the reference', fen: baseFen, prefix: [suggested], ev: results[0] },
            ]
          : []
      : [];
  const barSwitch = () => saveT({ ...t, bar: !t.bar });
  const afterMove = currentScore?.pv?.length
    ? lineSan(different || playing ? fen : recommendation, currentScore.pv.slice(0, 1))[0]
    : null;
  return (
    <BoardFrame focus={q.focus} leave={() => update({ focus: false })}>
      <div
        className={
          'ts-studio ts-board-page' + (q.focus ? ' in-focus' : '') + (boardOnly ? ' ts-board-only' : '')
        }
        ref={container}
        onTouchStart={swipeStart}
        onTouchEnd={swipeEnd}
        onTouchCancel={() => {
          gesture.current = null;
        }}
      >
        <div className="ts-between ts-top">
          <button aria-label="Back to studio" onClick={() => back()}>
            <ArrowLeft /> Studio
          </button>
          <strong>
            {q.index + 1} / {q.order.length}
          </strong>
          {clockControls}
        </div>
        {clockMenu && !q.timer && (
          <div className="ts-row ts-time-pick">
            {presets.map((x) => (
              <button key={x} onClick={() => timerStart(x)}>
                {x} min
              </button>
            ))}
          </div>
        )}
        {(paused || expired) && (
          <div className="ts-between ts-break" role="status">
            <b>{expired ? 'Time’s up · ' + q.timer!.minutes + ' min' : 'Session paused'}</b>
            <div className="ts-row">
              {expired ? (
                <>
                  <button className="primary" onClick={logSession}>
                    <Check /> Log session
                  </button>
                  <button onClick={() => update({ timer: null })}>Continue untimed</button>
                </>
              ) : (
                <>
                  <button
                    className="primary"
                    onClick={() => {
                      setNow(Date.now());
                      update(toggleClock(q));
                    }}
                  >
                    Resume session
                  </button>
                  <button onClick={() => update({ timer: null })}>Stop timer</button>
                </>
              )}
            </div>
          </div>
        )}
        {saveStatus.includes('failed') && <div role="alert">{saveStatus}</div>}
        <div className="ts-arena">
          <section className="ts-position">
            <div className="ts-between ts-strap">
              <h2>{title}</h2>
              <div className="ts-row">
                {!preview && (
                  <button
                    className="ts-subtle"
                    onClick={zoom}
                    aria-label={boardOnly ? 'Show controls' : 'Maximize board'}
                    title={boardOnly ? 'Show controls' : 'Maximize board'}
                  >
                    {boardOnly ? (
                      <>
                        <Shrink /> Controls
                      </>
                    ) : (
                      <Expand />
                    )}
                  </button>
                )}
                <button
                  className="ts-subtle"
                  onClick={() => update({ flipped: !q.flipped })}
                  title="Flip board"
                  aria-label="Flip board"
                >
                  <ArrowUpDown />
                </button>
              </div>
            </div>
            <div className="ts-board-wrap">
              {peek && <EvalBar ev={peek} black={black} />}
              <div className="ts-grid">
                <Interactive
                  key={card.id + q.mode}
                  fen={shown.fen()}
                  onMove={play}
                  disabled={!accept}
                  black={black}
                  lastMove={last ? [last.from, last.to] : undefined}
                />
              </div>
            </div>
            <div className="ts-between ts-step" aria-label="Exercise navigation">
              <button disabled={!q.index || !!preview} onClick={() => go(-1)} aria-label="Previous exercise">
                <ChevronLeft />
              </button>
              <div className="ts-step-center">
                <b>
                  {preview
                    ? 'Replay · ' + activeLine + ' / ' + preview.moves.length
                    : terminal
                      ? outcome(line, q.moves.length)
                      : engineTurn
                        ? 'Stockfish to move'
                        : (shown.turn() === 'w' ? 'White' : 'Black') + ' to move'}
                  {peek ? ' · ' + formatEval(peek) : ''}
                </b>
                <small>
                  {preview
                    ? preview.name
                    : q.order.length > 1
                      ? 'Swipe here to change positions'
                      : card.title}
                </small>
              </div>
              <button
                disabled={q.index === q.order.length - 1 || !!preview}
                onClick={() => go(1)}
                aria-label="Next exercise"
              >
                <ChevronRight />
              </button>
            </div>

            {accept && !boardOnly && (!decision || playing) && (
              <MoveEntry fen={fen} disabled={!accept} play={play} />
            )}
          </section>
          <section hidden={boardOnly} className="card ts-stack ts-coach" key={card.id + q.mode}>
            {preview ? (
              <Playback v={preview} update={inspect} />
            ) : (
              <>
                <div className="ts-between">
                  <span className="ts-kicker">{playing ? 'Practice · Stockfish' : card.title}</span>
                  <small>
                    {playing
                      ? 'Unrated'
                      : answered
                        ? 'Review'
                        : decision
                          ? 'Choose 1 of 5'
                          : 'Move ' + (1 + q.step / 2) + ' of ' + Math.ceil(card.moves.length / 2)}
                  </small>
                </div>
                {message && (
                  <p className="ts-feedback" role="status">
                    {message}
                  </p>
                )}
                {playing ? (
                  <>
                    <div className="ts-stack">
                      <h2>{card.goal || 'Try a continuation'}</h2>
                      <p>
                        {card.source} · You play {side === 'w' ? 'White' : 'Black'}
                        {card.played ? ' · You played ' + card.played + ' in the game.' : ''}
                      </p>
                      {!q.moves.length ? (
                        <>
                          {depthPicker}
                          <p>
                            Play a move and let Stockfish reply. Save the line when you’re ready to compare.
                          </p>
                          <Choice
                            variant="switch"
                            label="Evaluation bar"
                            checked={t.bar}
                            onChange={barSwitch}
                          />
                        </>
                      ) : (
                        <>
                          <button
                            className="ts-line"
                            onClick={() =>
                              inspect({ name: 'Practice line', fen: card.fen, moves: q.moves, index: 1 })
                            }
                          >
                            {played.join(' ')} <Eye />
                          </button>
                          {!q.finished && (
                            <div className="ts-row">
                              <button
                                className="primary"
                                disabled={blocked || engineTurn || !results}
                                onClick={saveLine}
                              >
                                <Save /> Save &amp; compare
                              </button>
                              <button
                                disabled={blocked}
                                onClick={() => {
                                  update({ moves: q.moves.slice(0, q.moves.length % 2 ? -1 : -2) });
                                  say('');
                                }}
                              >
                                <Undo2 /> Undo turn
                              </button>
                            </div>
                          )}
                        </>
                      )}
                      {terminal && (
                        <b role="status">
                          {outcome(line, q.moves.length)} ·{' '}
                          {currentScore ? formatEval(currentScore) : 'Checking the board…'}
                        </b>
                      )}
                      {tries.length > 0 && <Comparison attempts={tries} preview={inspect} />}
                    </div>
                  </>
                ) : answered ? (
                  <DrillResult
                    card={card}
                    q={q}
                    t={t}
                    rate={(grade) => saveT(rateRecall(t, grade))}
                    preview={inspect}
                  />
                ) : (
                  <>
                    <p>{card.prompt}</p>
                    {decision && <Decision card={card} disabled={!accept} onMove={play} />}
                    {q.hinted && (
                      <p className="ts-feedback">
                        <Lightbulb /> {q.step ? 'Try the piece on ' + suggested.slice(0, 2) + '.' : card.hint}
                      </p>
                    )}
                    <div className="ts-row">
                      <button disabled={!accept || q.hinted} onClick={() => update({ hinted: true })}>
                        <Lightbulb /> Hint
                      </button>
                      <button
                        disabled={!accept}
                        onClick={() => {
                          say('');
                          save(attemptMove(s, card, null));
                        }}
                      >
                        <Eye /> Reveal
                      </button>
                    </div>
                  </>
                )}
                {answered && depthPicker}
                {worker.error && (
                  <div role="alert">
                    {worker.error} <button onClick={worker.retry}>Retry engine</button>
                  </div>
                )}
                {engineTurn && !blocked && !worker.error && (
                  <small role="status">Stockfish is thinking…</small>
                )}
                {(answered || (playing && !engineTurn && !terminal && !!q.moves.length)) &&
                  !blocked &&
                  !worker.error && (
                    <>
                      {!currentScore ? (
                        <small role="status">
                          <Hourglass /> Checking the position…
                        </small>
                      ) : (
                        <>
                          {answered && (
                            <div className="ts-reply">
                              <b>{afterMove ? 'Stockfish replies ' + afterMove : 'End position'}</b>
                              <small>
                                {different ? 'Against your move' : 'Against the reference'} ·{' '}
                                {formatEval(currentScore)} for White
                              </small>
                            </div>
                          )}
                          <details
                            className="ts-engine"
                            open={expanded}
                            onToggle={(e) => expand(e.currentTarget.open)}
                          >
                            <summary>Stockfish analysis · d{t.depth}</summary>
                            <Analysis
                              lines={analysisLines}
                              preview={inspect}
                              bar={t.bar}
                              toggle={barSwitch}
                            />
                          </details>
                        </>
                      )}
                    </>
                  )}
                <div className="ts-row ts-tools">
                  {(answered || (playing && q.moves.length > 0)) && (
                    <button onClick={replay}>
                      <RotateCcw /> Try again
                    </button>
                  )}
                  <button onClick={flipMode}>
                    <Swords />
                    {playing ? 'Back to exercise' : 'Play it out'}
                  </button>
                  {(answered || (playing && q.finished)) &&
                    (q.index + 1 < q.order.length ? (
                      <button className="primary" onClick={() => go(1)}>
                        Next <ArrowRight />
                      </button>
                    ) : (
                      <button
                        className="primary"
                        onClick={() => {
                          if (
                            q.timer &&
                            timerLeft(q.timer, Date.now()) &&
                            !confirm('End this timed session now? Saved reviews and lines stay available.')
                          )
                            return;
                          back(true);
                        }}
                      >
                        <Check /> Finish set
                      </button>
                    ))}
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </BoardFrame>
  );
}
