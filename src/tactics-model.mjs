import { Chess } from 'chess.js';
import { academyCards } from './academy-model.mjs';
import { studyCards } from './tactics-cards.mjs';
import { attempt } from './advanced-model.mjs';
import { recordRun, dayKey, timerLeft, uci } from './tal-model.mjs';

const DAY = 86400000;
export const ratings = {
  again: { label: 'Retry', delay: 600000, period: '10 minutes' },
  helped: { label: 'With a hint', delay: DAY, period: '1 day' },
  clean: { label: 'Independent', delay: 3 * DAY, period: '3 days' },
  confident: { label: 'Confident', delay: 7 * DAY, period: '7 days' },
  mastered: { label: 'Mastered', delay: 30 * DAY, period: '30 days' },
};
export const presets = [5, 15, 30];
export const levels = [6, 10, 14, 19];
export const blankTactics = () => ({ reviews: {}, attempts: {}, session: null, bar: false, depth: 10 });
export function clearPersonal(t) {
  const keep = (entries) =>
    Object.fromEntries(Object.entries(entries).filter(([id]) => !id.startsWith('p:')));
  return { ...t, session: null, reviews: keep(t.reviews), attempts: keep(t.attempts) };
}

export function schedule(old, grade, at = Date.now()) {
  if (!Object.hasOwn(ratings, grade)) throw Error('Unknown rating');
  const clean = !['again', 'helped'].includes(grade);
  const streak = clean ? (old?.streak || 0) + 1 : 0;
  return {
    grade,
    streak,
    at,
    due: at + ratings[grade].delay,
    count: (old?.count || 0) + 1,
    first: old?.first ?? at,
  };
}

export function recordReview(t, id, grade, at = Date.now()) {
  return { ...t, reviews: { ...t.reviews, [id]: schedule(t.reviews[id], grade, at) } };
}

// A completed run in the original tabs should also reschedule the same
// position. Old aggregate counters give priority, never fabricated grades.
export function syncReviews(s, next) {
  let t = next.tactics;
  if (s.user !== next.user || t !== s.tactics) return next;
  if (s.tal.records !== next.tal.records) {
    for (const [id, r] of Object.entries(next.tal.records)) {
      const old = s.tal.records[id];
      if (r.runs > (old?.runs || 0))
        t = recordReview(
          t,
          't:' + id,
          r.clean > (old?.clean || 0) ? 'clean' : r.matched > (old?.matched || 0) ? 'helped' : 'again',
          r.last,
        );
    }
  }
  return t === next.tactics ? next : { ...next, tactics: t };
}

export function dailyQueue(cards, reviews, legacy, talRecords, now = Date.now()) {
  const due = [],
    buckets = { personal: [], decision: [], tal: [] },
    hard = [];
  let used = 0;
  for (const c of cards) {
    const r = reviews[c.id];
    if (r) {
      if (r.due <= now) due.push(c);
      if (dayKey(new Date(r.first)) === dayKey(new Date(now))) used++;
      continue;
    }
    if(c.kind==='academy')continue; // Unseen positions are introduced by the selected program.
    const past = c.kind === 'personal' ? legacy?.[c.ref] : c.kind === 'tal' ? talRecords?.[c.ref] : null;
    if (past && (past.successes ?? past.clean) < (past.attempts ?? past.runs)) hard.push(c);
    else buckets[c.kind].push(c);
  }
  due.sort((a, b) => reviews[a.id].due - reviews[b.id].due);
  // Interleave sources so a large archive never buries all the studies.
  const fresh = [];
  let index = 0;
  while (fresh.length + hard.length < cards.length && Object.values(buckets).some((b) => index < b.length)) {
    for (const bucket of Object.values(buckets)) if (bucket[index]) fresh.push(bucket[index]);
    index++;
  }
  const newCards = [...hard, ...fresh].slice(0, Math.max(0, 10 - used));
  return { due, newCards, items: [...due, ...newCards] };
}

function newStep() {
  return { step: 0, hinted: false, answer: null, moves: [], finished: false, flipped: false };
}
export function startSession(cards, mode = 'drill', minutes = 0, focus = false, now = Date.now()) {
  if (!cards.length) throw Error('Choose a position');
  const order = [...new Set(cards.map((c) => c.id))];
  return {
    order,
    index: 0,
    mode,
    focus,
    timer: minutes ? { minutes, left: minutes * 60000, since: now } : null,
    ...newStep(),
  };
}
export const currentId = (q) => q.order[q.index];
export function changeCard(q, index) {
  if (index === q.index || index < 0 || index >= q.order.length) return q;
  return { ...q, index, ...newStep() };
}
export function pauseSession(q, now = Date.now()) {
  if (!q?.timer || q.timer.since === null) return q;
  return { ...q, timer: { ...q.timer, left: timerLeft(q.timer, now), since: null } };
}
export function toggleClock(q, now = Date.now()) {
  if (!q.timer || !timerLeft(q.timer, now)) return q;
  return q.timer.since === null ? { ...q, timer: { ...q.timer, since: now } } : pauseSession(q, now);
}
export function attemptMove(s, c, move, at = Date.now()) {
  const t = s.tactics,
    q = t.session;
  if (!q || q.mode !== 'drill' || q.answer || c.id !== currentId(q)) return s;
  const matched = move === c.moves[q.step];
  if (matched && q.step + 1 < c.moves.length) {
    return { ...s, tactics: { ...t, session: { ...q, step: q.step + 2 } } };
  }
  const grade = !matched ? 'again' : q.hinted ? 'helped' : 'clean';
  const answer = { grade, move, at };
  let next = { ...s, tactics: { ...recordReview(t, c.id, grade, at), session: { ...q, answer } } };
  if (c.kind === 'tal') next.tal = recordRun(s.tal, c.ref, matched, q.hinted, at);
  if (c.kind === 'personal') {
    const puzzles = s.advanced.puzzles;
    next.advanced = {
      ...s.advanced,
      puzzles: { ...puzzles, [c.ref]: attempt(puzzles[c.ref], grade === 'clean', at) },
    };
  }
  return next;
}
export function rateRecall(t, grade) {
  const q = t.session;
  if (!q?.answer || q.mode !== 'drill' || !['clean', 'confident', 'mastered'].includes(grade)) return t;
  const id = currentId(q),
    r = t.reviews[id];
  if (!r || r.at !== q.answer.at || !r.streak || !['clean', 'confident', 'mastered'].includes(q.answer.grade))
    return t;
  return {
    ...t,
    reviews: { ...t.reviews, [id]: { ...r, grade, due: r.at + ratings[grade].delay } },
    session: { ...q, answer: { ...q.answer, grade } },
  };
}

export function boardAt(fen, moves) {
  const board = new Chess(fen);
  for (const m of moves) {
    if (board.isGameOver() || uci(board.move(m)) !== m) throw Error('Invalid continuation');
  }
  return board;
}
export function lineSan(fen, moves) {
  const c = new Chess(fen),
    items = [];
  for (const m of moves) {
    try {
      const v = c.move(m);
      items.push(
        (v.color === 'w' ? v.before.split(' ')[5] + '.' : items.length ? '' : v.before.split(' ')[5] + '…') +
          v.san,
      );
    } catch {
      break;
    }
  }
  return items;
}
export const MAX_PLIES = 120;
export function outcome(board, plies) {
  if (board.isCheckmate()) return board.turn() === 'w' ? 'Black wins' : 'White wins';
  if (board.isStalemate()) return 'Stalemate';
  if (board.isThreefoldRepetition()) return 'Repetition';
  if (board.isDraw()) return 'Draw';
  return plies >= MAX_PLIES ? 'Practice limit' : 'Line saved';
}
export function advancePlay(q, card, move, computer) {
  if (
    !q ||
    q.mode !== 'play' ||
    q.finished ||
    currentId(q) !== card.id ||
    q.moves.length >= MAX_PLIES ||
    Boolean(q.moves.length % 2) !== computer
  )
    return q;
  const board = boardAt(card.fen, q.moves);
  if (board.isGameOver()) return q;
  const played = board.move(move);
  return { ...q, moves: [...q.moves, uci(played)] };
}
const summary = (e) => ({ kind: e.kind, value: e.value });
export function finishPlay(t, card, before, after, at = Date.now()) {
  const q = t.session;
  if (!q || q.mode !== 'play' || q.finished || !q.moves.length || currentId(q) !== card.id) return t;
  const board = boardAt(card.fen, q.moves);
  if (!board.isGameOver() && q.moves.length % 2) return t;
  const entry = {
    at,
    moves: q.moves,
    depth: t.depth,
    fen: card.fen,
    before: summary(before),
    after: summary(after),
    result: outcome(board, q.moves.length),
  };
  return {
    ...t,
    session: { ...q, finished: true },
    attempts: { ...t.attempts, [card.id]: [entry, ...(t.attempts[card.id] || [])].slice(0, 6) },
  };
}

const plain = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const time = (x) => Number.isSafeInteger(x) && x >= 0 && x < 8640000000000000;
const key = (x) =>
  typeof x === 'string' && (!x.startsWith('a:') || academyCards().some(c=>c.id===x)) && /^(?:[adt]:[a-z0-9-]{1,64}|p:\d+:\d+:\d+:\d+)$/.test(x) && x.length < 100;
const isMove = (m) => typeof m === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m);
const validMoves = (a) => Array.isArray(a) && a.length <= MAX_PLIES && a.every(isMove);
const score = (x) => plain(x) && ['cp', 'mate'].includes(x.kind) && Number.isSafeInteger(x.value);
function validEntry(e) {
  if (
    !plain(e) ||
    !time(e.at) ||
    typeof e.fen !== 'string' ||
    e.fen.length > 120 ||
    !validMoves(e.moves) ||
    !e.moves.length ||
    !levels.includes(e.depth) ||
    !score(e.before) ||
    !score(e.after)
  )
    return false;
  const b = boardAt(e.fen, e.moves);
  return (b.isGameOver() || e.moves.length % 2 === 0) && e.result === outcome(b, e.moves.length);
}
function validSession(q, t) {
  if (q === null) return true;
  if (
    !plain(q) ||
    !['drill', 'play'].includes(q.mode) ||
    !Array.isArray(q.order) ||
    !q.order.length ||
    !q.order.every(key) ||
    new Set(q.order).size !== q.order.length ||
    !time(q.index) ||
    q.index >= q.order.length ||
    ![q.flipped, q.hinted, q.focus, q.finished].every((v) => typeof v === 'boolean') ||
    !time(q.step) ||
    q.step % 2 !== 0 ||
    q.step > 50 ||
    !validMoves(q.moves)
  )
    return false;
  const { answer: a, timer } = q;
  const id = currentId(q);
  if (
    timer !== null &&
    !(
      plain(timer) &&
      presets.includes(timer.minutes) &&
      time(timer.left) &&
      timer.left <= timer.minutes * 60000 &&
      (timer.since === null || time(timer.since))
    )
  )
    return false;
  if (
    a !== null &&
    !(
      plain(a) &&
      time(a.at) &&
      Object.hasOwn(ratings, a.grade) &&
      (a.move === null || isMove(a.move)) &&
      t.reviews[id]
    )
  )
    return false;
  if (q.finished && !t.attempts[id]?.length) return false;
  if (q.mode === 'drill' && (q.moves.length || q.finished)) return false;
  const c = (id.startsWith('a:')?academyCards():studyCards()).find((x) => x.id === id);
  if (c) {
    if (q.step >= c.moves.length) return false;
    if (a?.move) boardAt(c.fen, [...c.moves.slice(0, q.step), a.move]);
    boardAt(c.fen, q.moves);
  } else if (q.step !== 0) return false;
  return true;
}
export function validateTactics(t) {
  if (t === undefined) return blankTactics();
  try {
    if (
      plain(t) &&
      typeof t.bar === 'boolean' &&
      levels.includes(t.depth) &&
      plain(t.reviews) &&
      plain(t.attempts) &&
      Object.entries(t.reviews).every(
        ([id, r]) =>
          key(id) &&
          plain(r) &&
          Object.hasOwn(ratings, r.grade) &&
          [r.at, r.first, r.due, r.streak, r.count].every(time) &&
          r.count > 0 &&
          r.streak <= r.count &&
          r.at + ratings[r.grade].delay === r.due,
      ) &&
      Object.entries(t.attempts).every(
        ([id, list]) => key(id) && Array.isArray(list) && list.length <= 6 && list.every(validEntry),
      ) &&
      validSession(t.session, t)
    )
      return t;
  } catch {}
  throw Error('Invalid Tactical Studio data in backup');
}
