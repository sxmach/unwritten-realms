// A transaction: one command's worth of changes. Each change is applied to a
// working copy of the state straight away (so later steps of the same command
// see it) and recorded as an op for the event log. If the command fails part
// way, the working copy is thrown away and nothing is saved.

import { randomBytes } from 'node:crypto';
import type { GameState, LogEntry, Visibility } from '@ur/shared/types';
import type { Dice } from './dice.ts';
import { applyOp, type Op, type Path } from './ops.ts';

export type Actor = { role: 'dm' } | { role: 'player'; playerId: string } | { role: 'system' };

export class CommandError extends Error {}

/** Stop the command with a message the client will show. */
export function fail(message: string): never {
  throw new CommandError(message);
}

export class Tx {
  readonly ops: Op[] = [];
  summary = '';
  visibility: Visibility = { kind: 'public' };

  readonly s: GameState;
  readonly actor: Actor;
  readonly dice: Dice;
  readonly now: number;

  constructor(s: GameState, actor: Actor, dice: Dice, now: number) {
    this.s = s;
    this.actor = actor;
    this.dice = dice;
    this.now = now;
  }

  private record(op: Op) {
    applyOp(this.s, op);
    this.ops.push(op);
  }

  set(path: Path, value: unknown) {
    this.record({ op: 'set', path, value });
  }

  push(path: Path, value: unknown) {
    this.record({ op: 'push', path, value });
  }

  delete(path: Path) {
    this.record({ op: 'delete', path });
  }

  trim(path: Path, keepLast: number) {
    this.record({ op: 'trim', path, keepLast });
  }

  /** A short unique id, e.g. "c_k3j9x2ab". */
  id(prefix: string): string {
    return `${prefix}_${randomBytes(6).toString('base64url')}`;
  }

  /** Add a line to the game log (the journal), with who may see it. */
  log(text: string, visibility: Visibility = { kind: 'public' }, kind: LogEntry['kind'] = 'event') {
    const entry: LogEntry = { id: this.id('l'), at: this.now, gameMinutes: this.s.gameMinutes, text, visibility, kind };
    this.push(['log'], entry);
    this.trim(['log'], 500);
    if (!this.summary) this.summary = text;
  }

  get playerId(): string | null {
    return this.actor.role === 'player' ? this.actor.playerId : null;
  }

  get isDm(): boolean {
    return this.actor.role === 'dm' || this.actor.role === 'system';
  }
}
