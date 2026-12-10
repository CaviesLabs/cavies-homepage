// The page's sound: six short sounds from the kit Meow accepted on 9 Dec 2026 (docs/in-action.md,
// "Sound"). Off until the visitor turns it on with the switch, and remembered for the next visit.
// With it off, nothing here fetches a file or makes an audio context. With it on, nothing plays before the
// visitor's first press of the visit, while the tab is hidden, or while the film's or a recording's player
// is open. The scenes name their sounds (World.sounds, and `cue` in their presses); the stage plays them
// from here. No three.js and no React: this file loads with the page.
import type { SoundName } from "./types";

/** Each sound's own level, times the master. One table: change a number here after Meow has listened.
 * The kit's REPORT.md gave these as a starting guess; no agent has heard them. */
export const soundGains: Record<SoundName, number> = {
  press: 1.0,
  ask: 0.9,
  move: 0.8,
  pass: 0.7,
  slide: 0.5,
  paper: 1.0,
};
export const soundMaster = 0.3;

/** The least time between two plays of one sound, in seconds. A close `pass` plays late (one for each tick
 * the visitor sees); a close `slide` or `ask` is dropped. */
const spacing: Partial<Record<SoundName, { gap: number; queue?: boolean }>> = {
  pass: { gap: 0.09, queue: true },
  slide: { gap: 0.06 },
  ask: { gap: 1 },
};

export const soundNames: SoundName[] = ["press", "move", "pass", "ask", "paper", "slide"];
const STORE = "in-action-sound";
const fileOf = (n: SoundName) => `/in-action/sound/${n}.mp3`;

/** The visitor's choice from the last visit. The page works without storage. */
export function soundRemembered(): boolean {
  try {
    return window.localStorage.getItem(STORE) === "on";
  } catch {
    return false;
  }
}

export type Sound = {
  set: (on: boolean) => void;
  /** A scene or the stage names a sound: it plays if nothing holds it back. */
  cue: (name: SoundName) => void;
  /** The film's or a recording's player is open: the page plays nothing. */
  block: (blocked: boolean) => void;
  dispose: () => void;
};

type Counts = Record<SoundName, number>;
/** The test hook: no test can hear, so it counts. `cued` is what the page asked for, `plays` what sounded. */
export type SoundStats = { on: boolean; context: boolean; fetched: number; cued: Counts; plays: Counts };

export function createSound(initial: boolean): Sound {
  const zero = () => Object.fromEntries(soundNames.map((n) => [n, 0])) as Counts;
  const stats: SoundStats = { on: initial, context: false, fetched: 0, cued: zero(), plays: zero() };
  (window as unknown as { __inActionSound?: SoundStats }).__inActionSound = stats;

  let on = initial;
  // the visitor has pressed something on this visit (a press or a key)
  let armed = false;
  let blocked = false;
  let disposed = false;
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let files: Promise<Partial<Record<SoundName, ArrayBuffer>>> | null = null;
  const buffers: Partial<Record<SoundName, AudioBuffer>> = {};
  const last: Partial<Record<SoundName, number>> = {};
  const live = new Set<AudioBufferSourceNode>();
  // asked for while the files were still decoding: played once they are, if still fresh
  const waiting: { name: SoundName; at: number }[] = [];

  const fetchAll = () =>
    (files ??= Promise.all(
      soundNames.map(async (n) => {
        const r = await fetch(fileOf(n));
        if (!r.ok) return [n, null] as const;
        stats.fetched++;
        return [n, await r.arrayBuffer()] as const;
      }),
    )
      .then((got) => Object.fromEntries(got.filter(([, b]) => b)) as Partial<Record<SoundName, ArrayBuffer>>)
      // a failed fetch (offline for a moment) is let go, so the next press tries again
      .catch((e: unknown) => {
        files = null;
        throw e;
      }));

  const quiet = () => disposed || !on || !armed || blocked || document.hidden;

  /** The audio context and the decoded sounds: only once the switch is on and the visitor has pressed. */
  const open = () => {
    if (quiet()) return;
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      stats.context = true;
      master = ctx.createGain();
      master.gain.value = soundMaster;
      master.connect(ctx.destination);
    }
    decode(ctx);
  };
  /** The files fetched and decoded; after a failed fetch, the next press tries again. */
  let decoding = false;
  const decode = (c: AudioContext) => {
    if (decoding || soundNames.every((n) => buffers[n])) return;
    decoding = true;
    fetchAll()
      .then((got) =>
        Promise.all(
          soundNames.map(async (n) => {
            const b = got[n];
            if (b && !buffers[n]) buffers[n] = await c.decodeAudioData(b.slice(0));
          }),
        ),
      )
      .then(() => {
        const now = performance.now();
        for (const w of waiting.splice(0)) if (now - w.at < 300) play(w.name);
      })
      .catch(() => {})
      .finally(() => (decoding = false));
  };

  const stopAll = () => {
    waiting.length = 0;
    for (const s of live) {
      try {
        s.stop();
      } catch {}
    }
    live.clear();
  };

  const play = (name: SoundName) => {
    const buffer = buffers[name];
    if (!ctx || !master || !buffer || quiet()) return;
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    let when = now;
    const sp = spacing[name];
    const prev = last[name];
    if (sp && prev !== undefined && prev + sp.gap > now) {
      if (!sp.queue || prev + sp.gap > now + 1) return;
      when = prev + sp.gap;
    }
    last[name] = when;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = soundGains[name];
    source.connect(gain).connect(master);
    source.onended = () => live.delete(source);
    live.add(source);
    source.start(when);
    stats.plays[name]++;
  };

  const onPress = (e: Event) => {
    if (!e.isTrusted) return;
    armed = true;
    // a press on the switch itself waits for the switch: pressed to turn it off, it fetches nothing
    if (e.target instanceof Element && e.target.closest("[data-sound]")) return;
    open();
    if (ctx?.state === "suspended" && !quiet()) void ctx.resume();
  };
  const onVisibility = () => {
    if (document.hidden) {
      stopAll();
      void ctx?.suspend();
    } else if (!quiet()) void ctx?.resume();
  };
  document.addEventListener("pointerdown", onPress, true);
  document.addEventListener("keydown", onPress, true);
  document.addEventListener("visibilitychange", onVisibility);
  // "on" remembered: the files come a moment after the page, so the first press has them decoded
  // (not if the switch went off in the meantime)
  const early = initial
    ? window.setTimeout(() => {
        if (on && !disposed) void fetchAll().catch(() => {});
      }, 1500)
    : 0;

  return {
    set: (v) => {
      on = v;
      stats.on = v;
      try {
        window.localStorage.setItem(STORE, v ? "on" : "off");
      } catch {}
      if (v) open();
      else {
        stopAll();
        void ctx?.suspend();
      }
      if (v && ctx?.state === "suspended" && !quiet()) void ctx.resume();
    },
    cue: (name) => {
      stats.cued[name]++;
      if (quiet()) return;
      open();
      if (!ctx) return;
      if (buffers[name]) play(name);
      else waiting.push({ name, at: performance.now() });
    },
    block: (b) => {
      blocked = b;
      if (b) stopAll();
    },
    dispose: () => {
      disposed = true;
      window.clearTimeout(early);
      stopAll();
      document.removeEventListener("pointerdown", onPress, true);
      document.removeEventListener("keydown", onPress, true);
      document.removeEventListener("visibilitychange", onVisibility);
      void ctx?.close();
    },
  };
}
