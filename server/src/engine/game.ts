// One running campaign. Commands come in, change the state through a
// transaction, and are saved as events before the new state is used.

import { randomBytes } from 'node:crypto';
import type { CommandInput, CommandName, GameState } from '@ur/shared/types';
import type { Store } from '../db.ts';
import { secureDice, type Dice } from './dice.ts';
import { botHandlers } from './handlers/bots.ts';
import { combatHandlers } from './handlers/combat.ts';
import { playHandlers } from './handlers/play.ts';
import { sessionHandlers } from './handlers/session.ts';
import type { Handler, HandlerMap } from './handlers/types.ts';
import { newGameState } from './initial.ts';
import { applyOps } from './ops.ts';
import { Tx, type Actor } from './tx.ts';

const HANDLERS: HandlerMap = { ...sessionHandlers, ...playHandlers, ...combatHandlers, ...botHandlers };

/** Save a full snapshot after this many events, so restarts stay fast. */
const SNAPSHOT_EVERY = 25;

function actorLabel(a: Actor): string {
  return a.role === 'player' ? `player:${a.playerId}` : a.role;
}

export class Game {
  state: GameState;
  private lastSeq = 0;
  private sinceSnapshot = 0;

  private readonly store: Store;
  readonly campaignId: string;
  private readonly dice: Dice;

  private constructor(store: Store, campaignId: string, dice: Dice) {
    this.store = store;
    this.campaignId = campaignId;
    this.dice = dice;
    // Rebuild the state: the latest snapshot, then every event recorded after it.
    const snap = store.latestSnapshot(campaignId);
    if (!snap) throw new Error(`Campaign ${campaignId} has no snapshot`);
    this.state = JSON.parse(snap.state) as GameState;
    this.lastSeq = snap.seq;
    for (const e of store.eventsAfter(campaignId, snap.seq)) {
      applyOps(this.state, JSON.parse(e.ops));
      this.lastSeq = e.seq;
      this.sinceSnapshot++;
    }
  }

  static load(store: Store, campaignId: string, dice: Dice = secureDice): Game {
    return new Game(store, campaignId, dice);
  }

  static create(store: Store, name: string, dice: Dice = secureDice): Game {
    const id = `camp_${randomBytes(6).toString('base64url')}`;
    const now = Date.now();
    store.transaction(() => {
      store.createCampaign({ id, name, createdAt: now });
      store.saveSnapshot(id, 0, newGameState(id, name, now));
    });
    return new Game(store, id, dice);
  }

  /**
   * Run a command. Throws CommandError with a friendly message if it can't be done,
   * in which case nothing changes. Returns the handler's reply data.
   */
  dispatch<K extends CommandName>(actor: Actor, name: K, input: CommandInput<K>): Record<string, unknown> | void {
    const handler = HANDLERS[name] as Handler<K> | undefined;
    if (!handler) throw new Error(`No handler for ${name}`);

    // Work on a copy: if the handler fails half way, the real state is untouched.
    const draft = structuredClone(this.state);
    const tx = new Tx(draft, actor, this.dice, Date.now());
    const data = handler(tx, input);
    if (tx.ops.length === 0) return data;

    this.store.transaction(() => {
      this.lastSeq = this.store.appendEvent({
        campaignId: this.campaignId,
        type: name,
        summary: tx.summary || name,
        actor: actorLabel(actor),
        visibility: JSON.stringify(tx.visibility),
        ops: JSON.stringify(tx.ops),
        at: tx.now,
      });
      if (++this.sinceSnapshot >= SNAPSHOT_EVERY) {
        this.store.saveSnapshot(this.campaignId, this.lastSeq, draft);
        this.sinceSnapshot = 0;
      }
    });
    this.state = draft;
    return data;
  }

  /** Save a snapshot now (used when the server shuts down cleanly). */
  snapshot() {
    if (this.sinceSnapshot === 0) return;
    this.store.saveSnapshot(this.campaignId, this.lastSeq, this.state);
    this.sinceSnapshot = 0;
  }
}
