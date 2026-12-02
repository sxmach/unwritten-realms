// The bot runner: makes bot players act. After every change it looks for things
// a bot should do (a roll it was asked for, its turn in a fight) and does them
// after a short, human-feeling pause, using the same commands a phone sends.

import { deriveSheet, gridDistance, weaponOptions } from '@ur/shared/rules';
import type { CommandName, GameState } from '@ur/shared/types';
import { currentCombatant, nearestFoe, stepToward } from './engine/handlers/combat.ts';
import { CommandError } from './engine/tx.ts';
import type { Hub } from './realtime.ts';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class BotRunner {
  private busy = new Set<string>();

  private readonly hub: Hub;

  constructor(hub: Hub) {
    this.hub = hub;
    hub.onChange = () => this.review();
  }

  private get s(): GameState {
    return this.hub.game.state;
  }

  private botOwner(characterId: string): string | null {
    const c = this.s.characters[characterId];
    if (!c?.isBot || !c.ownerPlayerId) return null;
    const p = this.s.players[c.ownerPlayerId];
    return p && p.isBot && !p.kicked ? p.id : null;
  }

  private act(playerId: string, name: CommandName, input: unknown): boolean {
    try {
      this.hub.run({ role: 'player', playerId }, name, input);
      return true;
    } catch (err) {
      if (!(err instanceof CommandError)) console.error(`Bot ${name} failed:`, err);
      return false;
    }
  }

  /** Run a job once per key, even if review() is called many times meanwhile. */
  private once(key: string, job: () => Promise<void>) {
    if (this.busy.has(key)) return;
    this.busy.add(key);
    job()
      .catch((err) => console.error('Bot job failed:', err))
      .finally(() => setTimeout(() => this.busy.delete(key), 5000));
  }

  review() {
    // 1. Answer roll requests (checks the DM asked for, death saves).
    for (const req of Object.values(this.s.rollRequests)) {
      const owner = this.botOwner(req.characterId);
      if (!owner) continue;
      this.once(`roll:${req.id}`, async () => {
        await wait(1200 + Math.random() * 1200);
        if (this.s.rollRequests[req.id]) this.act(owner, 'roll:perform', { requestId: req.id });
      });
    }

    // 2. Take its turn in a fight.
    const cur = currentCombatant(this.s);
    if (cur?.characterId) {
      const owner = this.botOwner(cur.characterId);
      if (owner) {
        const key = `turn:${this.s.combat.round}:${this.s.combat.turnIndex}:${cur.id}`;
        this.once(key, () => this.takeTurn(owner, cur.id, key));
      }
    }
  }

  private stillMyTurn(combatantId: string) {
    return currentCombatant(this.s)?.id === combatantId;
  }

  private async takeTurn(owner: string, combatantId: string, _key: string) {
    await wait(1500);
    if (!this.stillMyTurn(combatantId)) return;
    const me = this.s.combat.combatants[combatantId]!;
    const c = this.s.characters[me.characterId!]!;

    if (c.status !== 'active') {
      // Dying: wait for the death save to be rolled, then pass the turn.
      for (let i = 0; i < 10 && Object.values(this.s.rollRequests).some((r) => r.characterId === c.id); i++) await wait(700);
      await wait(800);
      if (this.stillMyTurn(combatantId)) this.act(owner, 'combat:endTurn', {});
      return;
    }

    const foe = nearestFoe(this.s, me);
    const weapons = weaponOptions(c);
    // Prefer the longest reach, then the hardest hitter.
    const weapon = [...weapons].sort((a, b) => b.range - a.range || b.damage.sides * b.damage.count - a.damage.sides * a.damage.count)[0]!;

    if (foe) {
      if (gridDistance(me, foe) > weapon.range) {
        const room = Math.max(0, deriveSheet(c).speed - me.movedSquares);
        const to = stepToward(this.s, me, foe, room, weapon.range);
        if (to.x !== me.x || to.y !== me.y) this.act(owner, 'combat:move', to);
        await wait(900);
      }
      const now = this.s.combat.combatants[combatantId]!;
      const target = this.s.combat.combatants[foe.id];
      if (target && this.stillMyTurn(combatantId)) {
        // Use the best weapon that reaches.
        const usable = weapons.filter((w) => gridDistance(now, target) <= w.range);
        const pick = usable.sort((a, b) => b.damage.sides * b.damage.count - a.damage.sides * a.damage.count)[0];
        if (pick) this.act(owner, 'combat:attack', { targetId: target.id, inventoryLineId: pick.lineId });
      }
      await wait(1100);
    }
    if (this.stillMyTurn(combatantId)) this.act(owner, 'combat:endTurn', {});
  }
}
