// The simple game: every optional extra in shared/content/extras.ts is off (the
// current default). These tests prove the extras really have no effect.

import { describe, expect, it } from 'vitest';
import { EXTRAS } from '@ur/shared/content';
import { makeGame } from './testkit.ts';

describe('simple game (extras off)', () => {
  it('every extra is switched off by default', () => {
    expect(Object.values(EXTRAS).every((on) => on === false)).toBe(true);
  });

  it('a check asked for as risky is plain pass or fail, with no cost and no practice mark', () => {
    const t = makeGame([5]);
    const a = t.join('Asha');
    t.dm('roll:request', { characterIds: [a.characterId], kind: 'skill', key: 'stealth', dc: 15, mode: 'risky', advantage: 'none', secret: false, reason: '' });
    t.as(a.playerId, 'roll:perform', { requestId: Object.values(t.game.state.rollRequests)[0]!.id });
    const r = t.game.state.rollResults.at(-1)!;
    expect([r.mode, r.outcome, r.costResolved]).toEqual(['routine', 'failure', true]);
    expect(t.game.state.characters[a.characterId]!.practiceMarks).toEqual({});
  });

  it('dropping to 0 HP means dying, with no injury', () => {
    const t = makeGame();
    const a = t.join('Asha');
    t.dm('character:adjust', { characterId: a.characterId, field: 'hp', delta: -100 });
    const c = t.game.state.characters[a.characterId]!;
    expect([c.hp, c.status, c.injuries.length]).toEqual([0, 'dying', 0]);
  });

  it('exhaustion and Corruption do not change', () => {
    const t = makeGame();
    const a = t.join('Asha');
    t.dm('character:adjust', { characterId: a.characterId, field: 'exhaustion', delta: 3 });
    t.dm('character:adjust', { characterId: a.characterId, field: 'corruption', delta: 10 });
    const c = t.game.state.characters[a.characterId]!;
    expect([c.exhaustion, c.corruption, c.status]).toEqual([0, 0, 'active']);
  });

  it('abilities cost no Focus, and abilities that cost Corruption are not available', () => {
    const t = makeGame();
    const a = t.join('Asha', 'tantrik');
    const focusBefore = t.game.state.characters[a.characterId]!.focus;
    expect(() => t.as(a.playerId, 'action:submit', { kind: 'ability:bloodRite', text: '', secret: false, targetCharacterId: null })).toThrow();
    const { actionId } = t.as(a.playerId, 'action:submit', { kind: 'ability:bind', text: 'Who drowned here?', secret: false, targetCharacterId: null }) as { actionId: string };
    t.dm('action:approve', { actionId, key: 'spiritLore', kind: 'skill', dc: 10, mode: 'routine', advantage: 'none' });
    expect(t.game.state.characters[a.characterId]!.focus).toBe(focusBefore);
  });

  it('secret actions and physical dice stay off even if the charter says on', () => {
    const t = makeGame();
    const a = t.join('Asha');
    t.dm('charter:update', { ...t.game.state.charter, secretActions: true, physicalDice: true });
    expect(() => t.as(a.playerId, 'action:submit', { kind: 'freeform', text: 'psst', secret: true, targetCharacterId: null })).toThrow(/Secret actions/);
    t.dm('roll:request', { characterIds: [a.characterId], kind: 'skill', key: 'stealth', dc: 10, mode: 'routine', advantage: 'none', secret: false, reason: '' });
    expect(() => t.as(a.playerId, 'roll:perform', { requestId: Object.values(t.game.state.rollRequests)[0]!.id, entered: 20 })).toThrow(/Physical dice/);
  });
});
