// Wazo — the running game: state + clock + save + event dispatch.
// Every player action goes through session.act(); the state is written to
// localStorage after each action and each tick (see src/core/storage.js).

import { act as gameAct, tick as gameTick, serialize } from '../game/store.js';
import { writeSave } from '../core/storage.js';

/**
 * @param {{ state: object, clock: { now(): number }, persist?: boolean }} opts
 */
export function createSession({ state, clock, persist = true }) {
  const listeners = new Set();
  let saving = persist;

  const session = {
    state,
    clock,
    now: () => clock.now(),

    /** Apply a player action; returns the events (already dispatched). */
    act(action) {
      const events = gameAct(session.state, action, session.now());
      session.save();
      session.dispatch(events, action);
      return events;
    },

    /** Periodic update (needs, new day, feeder, dated events). */
    tick() {
      const events = gameTick(session.state, session.now());
      session.save();
      if (events.length) session.dispatch(events, null);
      return events;
    },

    /** Write the save (never throws). */
    save() {
      if (!saving) return false;
      return writeSave(serialize(session.state));
    },

    /** Stop writing (save error screen, import / reset in progress). */
    freeze() {
      saving = false;
    },

    /** Send events produced elsewhere (loadGame, cheats) to the listeners. */
    dispatch(events, action = null) {
      for (const fn of [...listeners]) {
        try {
          fn(events, action);
        } catch (err) {
          console.error(err);
        }
      }
    },

    on(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
  return session;
}
