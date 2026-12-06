import { describe, expect, it } from 'vitest';
import { useAllExtras } from './testkit.ts';
import { Game } from './game.ts';
import { makeGame } from './testkit.ts';
import { dmCommands } from '@ur/shared/types';
import { CommandError } from './tx.ts';

// These tests cover the full game, so every optional extra is switched on here.
// The simple game (extras off, the current default) is tested in simple.test.ts.
useAllExtras();

describe('event log and rebuilding (Step 3)', () => {
  it('rebuilds exactly the same state from the database after a restart', () => {
    const t = makeGame([14, 6, 9]);
    const a = t.join('Asha');
    t.dm('roll:request', { characterIds: [a.characterId], kind: 'skill', key: 'stealth', dc: 15, mode: 'risky', advantage: 'none', secret: false, reason: '' });
    const req = Object.values(t.game.state.rollRequests)[0]!;
    t.as(a.playerId, 'roll:perform', { requestId: req.id });
    t.dm('character:adjust', { characterId: a.characterId, field: 'hp', delta: -3 });

    // "Restart": load the campaign fresh from the same database.
    const reloaded = Game.load(t.store, t.game.campaignId);
    expect(reloaded.state).toEqual(t.game.state);
  });

  it('a failed command changes nothing and records nothing', () => {
    const t = makeGame();
    const before = structuredClone(t.game.state);
    expect(() => t.dm('character:adjust', { characterId: 'nope', field: 'hp', delta: 1 })).toThrow(CommandError);
    expect(t.game.state).toEqual(before);
    expect(Game.load(t.store, t.game.campaignId).state).toEqual(before);
  });
});

describe('joining and characters', () => {
  it('a wrong session code is refused; a locked session refuses new players', () => {
    const t = makeGame();
    expect(() => t.game.dispatch({ role: 'system' }, 'session:join', { code: 'WRONG', name: 'X' })).toThrow(/not open/);
    t.dm('session:lock', { locked: true });
    expect(() => t.game.dispatch({ role: 'system' }, 'session:join', { code: t.game.state.session.code, name: 'X' })).toThrow(/locked/);
  });

  it('creates a level-1 character with origin bonuses, HP and a 4-digit PIN', () => {
    const t = makeGame();
    const a = t.join('Asha', 'yoddha');
    const c = t.game.state.characters[a.characterId]!;
    expect(a.pin).toMatch(/^\d{4}$/);
    expect(c.attributes.bala).toBe(17); // 15 + 2 (Caravan Guard)
    expect(c.attributes.dum).toBe(14); // 13 + 1 (Caravan Guard)
    expect(c.hpMax).toBe(10 + 2); // d10 maximum + Dum modifier (+2 at 14)
    expect(c.skills).toEqual(expect.arrayContaining(['athletics', 'perception']));
  });

  it('a character can be reclaimed on a new device with the right PIN only', () => {
    const t = makeGame();
    const a = t.join('Asha');
    const { playerId: newDevice } = t.game.dispatch({ role: 'system' }, 'session:join', { code: t.game.state.session.code, name: 'Asha again' }) as { playerId: string };
    const wrong = a.pin === '0000' ? '1111' : '0000';
    expect(() => t.as(newDevice, 'character:claim', { characterId: a.characterId, pin: wrong })).toThrow(/Wrong PIN/);
    t.as(newDevice, 'character:claim', { characterId: a.characterId, pin: a.pin });
    expect(t.game.state.characters[a.characterId]!.ownerPlayerId).toBe(newDevice);
    expect(t.game.state.players[a.playerId]!.characterId).toBeNull();
  });
});

describe('leaving the party', () => {
  it('kicking a player takes their character out of the party', () => {
    const t = makeGame();
    const a = t.join('Asha');
    t.dm('player:kick', { playerId: a.playerId });
    expect(t.game.state.characters[a.characterId]!.ownerPlayerId).toBeNull();
    expect(t.game.state.players[a.playerId]!.characterId).toBeNull();
  });

  it('the DM can remove a character; the player makes a new one or takes it back with the PIN', () => {
    const t = makeGame();
    const a = t.join('Asha');
    t.dm('roll:request', { characterIds: [a.characterId], kind: 'skill', key: 'stealth', dc: 10, mode: 'routine', advantage: 'none', secret: false, reason: '' });
    t.dm('character:remove', { characterId: a.characterId });
    expect(t.game.state.characters[a.characterId]!.ownerPlayerId).toBeNull();
    expect(t.game.state.players[a.playerId]!.characterId).toBeNull();
    expect(Object.keys(t.game.state.rollRequests)).toHaveLength(0); // no roll left waiting for them
    expect(() => t.dm('character:remove', { characterId: a.characterId })).toThrow(/not in the party/);
    t.as(a.playerId, 'character:claim', { characterId: a.characterId, pin: a.pin });
    expect(t.game.state.characters[a.characterId]!.ownerPlayerId).toBe(a.playerId);
  });

  it('removing a character is a DM-only command', () => {
    // Sockets refuse anything in dmCommands unless the sender signed in as the DM.
    expect('character:remove' in dmCommands).toBe(true);
  });
});

describe('rolls and actions', () => {
  it('a risky check resolves into a band and the DM can set the cost', () => {
    const t = makeGame([12]);
    const a = t.join('Asha');
    t.dm('roll:request', { characterIds: [a.characterId], kind: 'skill', key: 'athletics', dc: 15, mode: 'risky', advantage: 'none', secret: false, reason: '' });
    const req = Object.values(t.game.state.rollRequests)[0]!;
    t.as(a.playerId, 'roll:perform', { requestId: req.id });
    const r = t.game.state.rollResults.at(-1)!;
    // 12 + Bala mod 3 + proficiency 2 = 17 vs 15 → success
    expect([r.total, r.outcome]).toEqual([17, 'success']);

    t.setRolls([5]);
    t.dm('roll:request', { characterIds: [a.characterId], kind: 'skill', key: 'athletics', dc: 15, mode: 'risky', advantage: 'none', secret: false, reason: '' });
    t.as(a.playerId, 'roll:perform', { requestId: Object.values(t.game.state.rollRequests)[0]!.id });
    const r2 = t.game.state.rollResults.at(-1)!;
    expect([r2.total, r2.outcome, r2.costResolved]).toEqual([10, 'consequence', false]);
    t.dm('roll:setCost', { resultId: r2.id, cost: 'You slip and fall', effect: 'injury' });
    expect(t.game.state.characters[a.characterId]!.injuries).toHaveLength(1);
  });

  it('"I climb the temple to take the statue\'s eye": submitted, approved as risky, resolved', () => {
    const t = makeGame([16]);
    const a = t.join('Asha');
    const { actionId } = t.as(a.playerId, 'action:submit', { kind: 'freeform', text: "I climb the temple to take the statue's eye", secret: false, targetCharacterId: null }) as { actionId: string };
    t.dm('action:approve', { actionId, key: 'athletics', kind: 'skill', dc: 20, mode: 'risky', advantage: 'none' });
    expect(t.game.state.actions[actionId]!.status).toBe('awaiting-roll');
    const req = Object.values(t.game.state.rollRequests).find((r) => r.actionId === actionId)!;
    t.as(a.playerId, 'roll:perform', { requestId: req.id });
    expect(t.game.state.actions[actionId]!.status).toBe('resolved');
    expect(t.game.state.rollResults.at(-1)!.outcome).toBe('success'); // 16+5 = 21 vs 20
  });

  it('a player cannot roll for someone else', () => {
    const t = makeGame();
    const a = t.join('Asha');
    const b = t.join('Bo');
    t.dm('roll:request', { characterIds: [a.characterId], kind: 'attribute', key: 'bala', dc: 10, mode: 'routine', advantage: 'none', secret: false, reason: '' });
    const req = Object.values(t.game.state.rollRequests)[0]!;
    expect(() => t.as(b.playerId, 'roll:perform', { requestId: req.id })).toThrow(/not yours/);
  });

  it('with PvP Off (the default) a player cannot target another player\'s character (Step 17)', () => {
    const t = makeGame();
    const a = t.join('Asha');
    const b = t.join('Bo');
    expect(t.game.state.charter.pvp).toBe('off');
    expect(() =>
      t.as(a.playerId, 'action:submit', { kind: 'Attack', text: 'I stab Bo', secret: true, targetCharacterId: b.characterId }),
    ).toThrow(/Player-vs-player is Off/);
    t.dm('charter:update', { ...t.game.state.charter, pvp: 'consent' });
    expect(() =>
      t.as(a.playerId, 'action:submit', { kind: 'Attack', text: 'I stab Bo', secret: true, targetCharacterId: b.characterId }),
    ).not.toThrow();
  });

  it('three practice marks on a skill become proficiency at the next long rest', () => {
    const t = makeGame([15]);
    const a = t.join('Asha');
    const c = () => t.game.state.characters[a.characterId]!;
    for (let session = 0; session < 3; session++) {
      t.dm('roll:request', { characterIds: [a.characterId], kind: 'skill', key: 'stealth', dc: 10, mode: 'risky', advantage: 'none', secret: false, reason: '' });
      t.as(a.playerId, 'roll:perform', { requestId: Object.values(t.game.state.rollRequests)[0]!.id });
      // A second use in the same session earns nothing more.
      t.dm('roll:request', { characterIds: [a.characterId], kind: 'skill', key: 'stealth', dc: 10, mode: 'risky', advantage: 'none', secret: false, reason: '' });
      t.as(a.playerId, 'roll:perform', { requestId: Object.values(t.game.state.rollRequests)[0]!.id });
      t.dm('session:open', {});
    }
    expect(c().practiceMarks.stealth).toBe(3);
    expect(c().skills).not.toContain('stealth');
    t.dm('rest:long', { characterIds: [a.characterId], safe: true });
    expect(c().skills).toContain('stealth');
  });
});

describe('health (Step 14)', () => {
  it('drops to 0 HP, takes an injury, makes death saves and is stabilised', () => {
    const t = makeGame([12]);
    const a = t.join('Asha');
    const c = () => t.game.state.characters[a.characterId]!;
    t.dm('character:adjust', { characterId: a.characterId, field: 'hp', delta: -100 });
    expect([c().hp, c().status, c().injuries.length]).toEqual([0, 'dying', 1]);
    for (let i = 0; i < 3; i++) {
      t.dm('dm:deathSave', { characterId: a.characterId });
      t.as(a.playerId, 'roll:perform', { requestId: Object.values(t.game.state.rollRequests)[0]!.id });
    }
    expect(c().status).toBe('stable');
    t.dm('character:adjust', { characterId: a.characterId, field: 'hp', delta: 4 });
    expect([c().hp, c().status]).toEqual([4, 'active']);
  });

  it('three failed death saves kill', () => {
    const t = makeGame([3]);
    const a = t.join('Asha');
    t.dm('character:adjust', { characterId: a.characterId, field: 'hp', delta: -100 });
    for (let i = 0; i < 3; i++) {
      t.dm('dm:deathSave', { characterId: a.characterId });
      t.as(a.playerId, 'roll:perform', { requestId: Object.values(t.game.state.rollRequests)[0]!.id });
    }
    expect(t.game.state.characters[a.characterId]!.status).toBe('dead');
  });

  it('Corruption 10 consumes the character (Confirmed decision)', () => {
    const t = makeGame();
    const a = t.join('Asha');
    t.dm('character:adjust', { characterId: a.characterId, field: 'corruption', delta: 10 });
    expect(t.game.state.characters[a.characterId]!.status).toBe('consumed');
    expect(t.game.state.log.some((l) => /gains a Mark/.test(l.text))).toBe(true);
  });

  it('a long rest moves the calendar forward by 8 hours (Step 19)', () => {
    const t = makeGame();
    const a = t.join('Asha');
    const before = t.game.state.gameMinutes;
    t.dm('rest:long', { characterIds: [a.characterId], safe: true });
    expect(t.game.state.gameMinutes - before).toBe(8 * 60);
  });
});

describe('inventory (Step 15)', () => {
  it('going over the slot limit marks the character Burdened', async () => {
    const { deriveSheet } = await import('@ur/shared/rules');
    const t = makeGame();
    const a = t.join('Asha');
    const c = () => t.game.state.characters[a.characterId]!;
    expect(deriveSheet(c()).burdened).toBe(false);
    t.dm('character:giveItem', { characterId: a.characterId, itemKey: 'khanda', name: '', quantity: 1 });
    t.dm('character:giveItem', { characterId: a.characterId, itemKey: 'rope', name: '', quantity: 1 });
    // Bala 17 → 13 slots. The kit and these use 12, so we're at the limit, not over.
    for (let i = 0; i < 3; i++) t.dm('character:giveItem', { characterId: a.characterId, itemKey: null, name: 'Stone idol', quantity: 1 });
    expect(deriveSheet(c())).toMatchObject({ slotsMax: 13, slotsUsed: 12, burdened: false });
    t.dm('character:giveItem', { characterId: a.characterId, itemKey: null, name: 'Bronze bell', quantity: 1 });
    t.dm('character:giveItem', { characterId: a.characterId, itemKey: null, name: 'Iron chest', quantity: 1 });
    expect(deriveSheet(c())).toMatchObject({ slotsUsed: 14, burdened: true, speed: 3 });
  });
});

describe('tactical combat (Step 20)', () => {
  it('runs a fight between two players and three enemies to the end', () => {
    const t = makeGame([15]);
    const a = t.join('Asha', 'yoddha');
    const b = t.join('Bo', 'dhanurdhara');
    t.dm('combat:start', {});
    t.dm('combat:addEnemy', { enemyKey: 'bandit', count: 3 });
    t.setRolls([20, 19, 5, 4, 3]); // initiative: players first
    t.dm('combat:rollInitiative', {});
    const combat = () => t.game.state.combat;
    const pcOf = (cid: string) => Object.values(combat().combatants).find((c) => c.characterId === cid)!;
    const enemies = () => Object.values(combat().combatants).filter((c) => c.kind === 'enemy' && !c.defeated);

    let guard = 0;
    while (enemies().length > 0 && guard++ < 60) {
      const cur = combat().combatants[combat().order[combat().turnIndex]!]!;
      if (cur.kind === 'enemy') {
        t.setRolls([2]); // enemies keep missing
        t.dm('combat:enemyAuto', { combatantId: cur.id });
        continue;
      }
      const who = cur.characterId === a.characterId ? a : b;
      const me = pcOf(who.characterId);
      const target = enemies()[0]!;
      // Walk next to the target if needed (ranged weapons reach anyway).
      const sheet = t.game.state.characters[who.characterId]!;
      const weapon = sheet.inventory.find((l) => l.equipped && ['talwar', 'bow'].includes(l.itemKey ?? ''))!;
      if (weapon.itemKey === 'talwar' && Math.max(Math.abs(me.x - target.x), Math.abs(me.y - target.y)) > 1) {
        const step = (from: number, to: number) => (to > from ? Math.min(to - 1, from + 6) : Math.max(to + 1, from - 6));
        try {
          t.as(who.playerId, 'combat:move', { x: step(me.x, target.x), y: target.y });
        } catch {
          /* blocked square: attack anyway next turn */
        }
      }
      t.setRolls([18, 6, 6]);
      try {
        t.as(who.playerId, 'combat:attack', { targetId: target.id, inventoryLineId: weapon.id });
      } catch {
        /* out of reach this turn */
      }
      t.as(who.playerId, 'combat:endTurn', {});
    }
    expect(enemies()).toHaveLength(0);
    t.dm('combat:end', {});
    expect([combat().active, t.game.state.scene.mode]).toEqual([false, 'narrative']);
  });

  it('a player cannot act out of turn', () => {
    const t = makeGame([10]);
    const a = t.join('Asha');
    t.dm('combat:start', {});
    t.dm('combat:addEnemy', { enemyKey: 'wolf', count: 1 });
    t.setRolls([1, 20]); // the wolf goes first
    t.dm('combat:rollInitiative', {});
    expect(() => t.as(a.playerId, 'combat:endTurn', {})).toThrow(/isn't your turn/);
  });

  it('a Minor action is logged with what it was, once per turn', () => {
    const t = makeGame([10]);
    const a = t.join('Asha');
    t.dm('combat:start', {});
    t.dm('combat:addEnemy', { enemyKey: 'wolf', count: 1 });
    t.setRolls([20, 1]); // Asha goes first
    t.dm('combat:rollInitiative', {});
    t.as(a.playerId, 'combat:minor', { what: 'Drink a potion' });
    expect(t.game.state.log.some((l) => l.text === "Asha's hero uses a Minor action: Drink a potion.")).toBe(true);
    expect(() => t.as(a.playerId, 'combat:minor', {})).toThrow(/already used your Minor/);
  });
});

describe('bots', () => {
  it('a bot joins with a ready character', () => {
    const t = makeGame();
    t.dm('bot:add', {});
    const bot = Object.values(t.game.state.players).find((p) => p.isBot)!;
    const c = t.game.state.characters[bot.characterId!]!;
    expect([c.isBot, c.level, c.hp > 0]).toEqual([true, 1, true]);
  });
});
