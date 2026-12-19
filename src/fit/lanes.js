// Fitter lanes (JavaScript only; PolyWorld's native helper uses C++ threads).
//
// Several threads run the same fit query in lockstep, each on its own copy
// of the scene. Only the trial poses of each placement are shared out: every
// lane races the first trial, where most placements end, then the lanes
// claim the remaining trials in order and drop any above a clear one. Each
// lane then reads the trial records in order up to the first clear trial,
// so every lane makes the sequential search's decision and the scenes stay
// identical.
//
// A placement's records live in one slot of a small ring, so a lane can run
// up to RING placements ahead of the slowest one instead of waiting for it
// after every placement. The last lane to finish with a slot hands it on.
//
// The host starts the pool once with startNode(n) or startBrowser(n), at
// most MAX_HELPERS helpers. With no pool, or no SharedArrayBuffer (a page
// that is not cross-origin isolated), the fitter runs on one thread.
//
// A query reaches the helpers by postMessage while its thread blocks in
// Atomics.wait. A browser may pass messages to a new nested worker only
// once the thread that made it has run another task, so start() waits for
// a reply from every helper before the pool is used. A helper that has not
// joined a query when the caller needs its slot back sends the query, and
// the ones after it, to the caller's thread alone (see Lanes.wait).
export const ABORTED = new Error('fit lanes aborted');
// Thrown from inside a trial that can no longer be the answer (cancel.check).
export const CANCELLED = new Error('fit trial cancelled');
export const cancel = { check: null };

const INF = 0x7fffffff, RING = 32, HEAD = 8, WORDS = 8, JOINED = 1, LATE = 20;
// Control words: 0 abort (1 a lane failed, 2 the query is answered, 3 a
// helper never joined), 1 helpers that have joined the query.
// Per slot: the placement it holds, the lowest clear trial found so far,
// the next unclaimed trial, the first trial's record (0 open, 1 being
// written, 2 written), lanes done with the slot, records written.
const STAMP = 0, BEST = 1, NEXT = 2, FIRST = 3, DONE = 4, WRITTEN = 5;

// The fitter never uses more than four threads: the caller and three helpers.
export const MAX_HELPERS = 3;
let pool = [];
export const size = () => pool.length;

export async function start(n, spawn) {
  stop();
  n = Math.min(MAX_HELPERS, Math.max(0, Math.floor(n) || 0));
  if (n < 1 || typeof SharedArrayBuffer === 'undefined' || typeof Atomics === 'undefined' ||
    globalThis.crossOriginIsolated === false) return 0;
  const made = [];
  try {
    for (let i = 0; i < n; i++) made.push(spawn(new URL('./lane_worker.js', import.meta.url)));
    await Promise.all(made.map((h) => h.ready));
    // A round trip proves that messages from this thread now reach each
    // helper without this thread running another task.
    await Promise.all(made.map((h) => h.ping()));
    pool = made;
  } catch {
    for (const h of made) h.terminate();
  }
  return pool.length;
}
// Pools for the two hosts this code runs in.
export function startBrowser(n) {
  return start(n, (url) => {
    const worker = new Worker(url, { type: 'module' });
    let pong = null;
    const ready = new Promise((resolve, reject) => {
      worker.onmessage = (e) => { if (e.data === 'ready') resolve(); else if (e.data === 'pong') pong?.(); };
      worker.onerror = (e) => reject(e);
    });
    const ping = () => new Promise((resolve) => { pong = resolve; worker.postMessage('ping'); });
    return { post: (m) => worker.postMessage(m), ready, ping, terminate: () => worker.terminate() };
  });
}
export async function startNode(n) {
  const { Worker } = await import('node:worker_threads');
  return start(n, (url) => {
    const worker = new Worker(url);
    worker.unref();
    let pong = null;
    const ready = new Promise((resolve, reject) => {
      worker.on('message', (m) => { if (m === 'ready') resolve(); else if (m === 'pong') pong?.(); });
      worker.once('error', reject);
    });
    const ping = () => new Promise((resolve) => { pong = resolve; worker.postMessage('ping'); });
    return { post: (m) => worker.postMessage(m), ready, ping, terminate: () => worker.terminate() };
  });
}
export function stop() {
  for (const h of pool) h.terminate();
  pool = [];
}
// Send one query to every helper; lane 0 is the caller.
export function post(message) {
  pool.forEach((h, i) => h.post({ ...message, w: i + 1 }));
}

export class Lanes {
  // W lanes, trials numbered 0..trials.
  static create(W, trials) {
    const T = trials + 1;
    const sab = new SharedArrayBuffer(4 * (HEAD + RING * WORDS + RING * T));
    const c = new Int32Array(sab, 0, HEAD + RING * WORDS);
    for (let s = 0; s < RING; s++) { c[HEAD + s * WORDS + STAMP] = s; c[HEAD + s * WORDS + BEST] = INF; }
    return new Lanes(sab, W, 0, T);
  }
  constructor(sab, W, w, T) {
    this.sab = sab; this.W = W; this.w = w; this.T = T;
    this.ctrl = new Int32Array(sab, 0, HEAD + RING * WORDS);
    // One record per trial and slot: ((placement + 1) << 4) | outcome (0
    // blocked, 1 free mesh clear, 2 folded clear) | 4 a neighbour was
    // touched | 8 the trial was blocked on fixed geometry.
    this.rec = Array.from({ length: RING }, (_, s) => new Int32Array(sab, 4 * (HEAD + RING * WORDS + s * T), T));
    this.k = 0;
    // Set by the trial being evaluated (see mesh_fit.js place()).
    this.curTouched = 0; this.curBlocked = 0;
    // What the search found, for the placement just decided.
    this.touched = false; this.outcome = 0; this.blocked = [];
  }
  // Trials first..last of one placement: returns the lowest clear trial,
  // or -1, and sets touched (a neighbour was hit in a trial up to it),
  // outcome (of that trial) and blocked (its trials blocked on fixed
  // geometry), as the sequential loop would have seen them.
  search(first, last, test) {
    this.touched = false; this.outcome = 0; this.blocked.length = 0;
    if (first > last) return -1;
    // A helper still replaying an answered query stops here.
    if (last >= this.T || this.done()) throw ABORTED;
    const k = this.k++, s = k % RING, c = this.ctrl, o = HEAD + s * WORDS, rec = this.rec[s], tag = (k + 1) << 4;
    this.wait(o + STAMP, (v) => v === k, this.w === 0);
    const record = (m, hit) => {
      Atomics.store(rec, m, tag | hit | this.curTouched << 2 | this.curBlocked << 3);
      if (hit) for (let seen = Atomics.load(c, o + BEST); m < seen; seen = Atomics.load(c, o + BEST)) {
        if (Atomics.compareExchange(c, o + BEST, seen, m) === seen) break;
      }
      Atomics.add(c, o + WRITTEN, 1);
      Atomics.notify(c, o + WRITTEN);
    };
    // The first trial: the first lane to finish it writes its record, and
    // the others stop as soon as it has.
    if (Atomics.load(c, o + FIRST) === 0) {
      const hit = this.attempt(first, test, () => Atomics.load(c, o + FIRST) !== 0 || Atomics.load(c, 0) !== 0);
      if (hit >= 0 && Atomics.compareExchange(c, o + FIRST, 0, 1) === 0) {
        record(first, hit);
        Atomics.store(c, o + FIRST, 2);
        Atomics.notify(c, o + FIRST);
      }
    }
    this.wait(o + FIRST, (v) => v === 2);
    // The rest: claim trials in order, so faster cores take more of them,
    // and drop any above a known clear trial.
    if ((Atomics.load(rec, first) & 3) === 0) for (;;) {
      const m = first + 1 + Atomics.add(c, o + NEXT, 1);
      if (m > last || Atomics.load(c, o + BEST) < m) break;
      const hit = this.attempt(m, test, () => Atomics.load(c, o + BEST) < m || Atomics.load(c, 0) !== 0);
      if (hit < 0) break;
      record(m, hit);
      if (hit) break;
    }
    // Decide from the records alone, in trial order. Every trial below the
    // first clear one is claimed and runs to the end, since no clear trial
    // lies below it.
    let pick = -1;
    for (let m = first; m <= last;) {
      const seen = Atomics.load(c, o + WRITTEN), r = Atomics.load(rec, m);
      if (r >> 4 !== k + 1) {
        if (Atomics.load(c, 0)) throw ABORTED;
        if (Atomics.load(rec, m) >> 4 !== k + 1) Atomics.wait(c, o + WRITTEN, seen, 100);
        continue;
      }
      if (r & 4) this.touched = true;
      if (r & 8) this.blocked.push(m);
      if (r & 3) { pick = m; this.outcome = r & 3; break; }
      m++;
    }
    // The last lane done with the slot readies it for placement k + RING.
    if (Atomics.add(c, o + DONE, 1) + 1 === this.W) {
      Atomics.store(c, o + BEST, INF); Atomics.store(c, o + NEXT, 0); Atomics.store(c, o + FIRST, 0);
      Atomics.store(c, o + DONE, 0); Atomics.store(c, o + WRITTEN, 0);
      Atomics.store(c, o + STAMP, k + RING);
      Atomics.notify(c, o + STAMP);
    }
    return pick;
  }
  // One trial; -1 if stale() became true while it ran (its answer is no
  // longer needed). The fitter polls cancel.check during long searches.
  attempt(m, test, stale) {
    this.curTouched = 0; this.curBlocked = 0;
    cancel.check = stale;
    try {
      return test(m);
    } catch (e) {
      if (e === CANCELLED) return -1;
      throw e;
    } finally {
      cancel.check = null;
    }
  }
  // Waits until ok(word i). The caller (late true), waiting for a slot that
  // a helper has to release, gives up after LATE tenths of a second if some
  // helper has not even joined the query: its message has not reached it.
  wait(i, ok, late = false) {
    const c = this.ctrl;
    for (let v = Atomics.load(c, i), n = 0; !ok(v); v = Atomics.load(c, i)) {
      if (Atomics.load(c, 0)) throw ABORTED;
      if (Atomics.wait(c, i, v, 100) === 'timed-out' && late && ++n >= LATE && Atomics.load(c, JOINED) < this.W - 1) {
        this.abort(3);
        throw ABORTED;
      }
    }
  }
  // A helper starting the query.
  join() { Atomics.add(this.ctrl, JOINED, 1); }
  done() { return Atomics.load(this.ctrl, 0) !== 0; }
  missing() { return Atomics.load(this.ctrl, 0) === 3; }
  // A lane failed (1) or the query is answered (2): every lane stops.
  abort(why = 1) {
    const c = this.ctrl;
    Atomics.compareExchange(c, 0, 0, why);
    for (let s = 0; s < RING; s++) for (const i of [STAMP, FIRST, WRITTEN]) Atomics.notify(c, HEAD + s * WORDS + i);
  }
}
