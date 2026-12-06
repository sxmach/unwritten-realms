// Step 7 and Step 13: prove that each player only ever receives what they may see.
// Each test sets up a secret, builds the views, and searches the *entire* view
// that would be sent over the network for the secret text.

import { describe, expect, it } from 'vitest';
import { makeGame, useAllExtras } from './testkit.ts';
import { dmView, playerView, type ViewContext } from './visibility.ts';

// These tests cover the full game, so every optional extra is switched on here.
// The simple game (extras off, the current default) is tested in simple.test.ts.
useAllExtras();

const ctx: ViewContext = { connectedPlayerIds: new Set(), joinUrl: 'http://x/play', qrDataUrl: '', campaigns: [] };

function setup() {
  const t = makeGame([11]);
  const asha = t.join('Asha');
  const bo = t.join('Bo');
  const sent = (playerId: string) => JSON.stringify(playerView(t.game.state, playerId, ctx));
  const dmSent = () => JSON.stringify(dmView(t.game.state, ctx));
  return { t, asha, bo, sent, dmSent };
}

describe('visibility', () => {
  it("a player never receives the DM's scene notes", () => {
    const { t, asha, sent, dmSent } = setup();
    t.dm('scene:update', { title: 'Stepwell', narration: 'Dust.', dmNotes: 'DM-ONLY: the keeper is a ghost' });
    expect(sent(asha.playerId)).not.toContain('DM-ONLY');
    expect(dmSent()).toContain('DM-ONLY');
  });

  it("a player never receives another player's private or secret notes; party notes are shared", () => {
    const { t, asha, bo, sent, dmSent } = setup();
    t.as(asha.playerId, 'note:add', { scope: 'personal', text: 'PERSONAL-ASHA' });
    t.as(asha.playerId, 'note:add', { scope: 'secret', text: 'SECRET-ASHA' });
    t.as(asha.playerId, 'note:add', { scope: 'party', text: 'PARTY-ASHA' });
    expect(sent(bo.playerId)).not.toContain('PERSONAL-ASHA');
    expect(sent(bo.playerId)).not.toContain('SECRET-ASHA');
    expect(sent(bo.playerId)).toContain('PARTY-ASHA');
    expect(sent(asha.playerId)).toContain('PERSONAL-ASHA');
    // Secret notes go to the DM; personal notes stay with their owner.
    expect(dmSent()).toContain('SECRET-ASHA');
    expect(dmSent()).not.toContain('PERSONAL-ASHA');
  });

  it("a player never receives another character's secret, PIN hash or token hashes", () => {
    const { t, asha, bo, sent } = setup();
    const view = sent(bo.playerId);
    expect(view).not.toContain('Asha secretly fears the dark');
    expect(view).not.toContain(t.game.state.characters[asha.characterId]!.pinHash);
    expect(view).not.toContain(t.game.state.players[asha.playerId]!.tokenHash);
    expect(view).not.toContain('pinHash');
    expect(view).not.toContain('tokenHash');
    expect(sent(asha.playerId)).toContain('Asha secretly fears the dark');
  });

  it('secret actions and their results reach only the actor and the DM (Step 13)', () => {
    const { t, asha, bo, sent, dmSent } = setup();
    const { actionId } = t.as(asha.playerId, 'action:submit', { kind: 'freeform', text: 'POISON-THE-WELL', secret: true, targetCharacterId: null }) as { actionId: string };
    t.dm('action:approve', { actionId, key: 'sleight', kind: 'skill', dc: 15, mode: 'risky', advantage: 'none' });
    const req = Object.values(t.game.state.rollRequests)[0]!;
    t.as(asha.playerId, 'roll:perform', { requestId: req.id });

    expect(sent(bo.playerId)).not.toContain('POISON-THE-WELL');
    expect(sent(bo.playerId)).not.toContain('Sleight of Hand'); // the roll itself is hidden too
    expect(sent(asha.playerId)).toContain('POISON-THE-WELL');
    expect(sent(asha.playerId)).toContain('Sleight of Hand');
    expect(dmSent()).toContain('POISON-THE-WELL');
  });

  it("a secret roll request never tells the player (or anyone else) the DM's reason", () => {
    const { t, asha, bo, sent } = setup();
    t.dm('roll:request', {
      characterIds: [asha.characterId], kind: 'skill', key: 'insight', dc: 15, mode: 'routine', advantage: 'none',
      secret: true, reason: 'REASON: Bo is lying to you',
    });
    expect(sent(asha.playerId)).not.toContain('REASON');
    expect(sent(bo.playerId)).not.toContain('Insight');
  });

  it("each player's charter consent is private", () => {
    const { t, asha, bo, sent, dmSent } = setup();
    t.as(asha.playerId, 'charter:consent', { consent: 'no' });
    const boView = playerView(t.game.state, bo.playerId, ctx)!;
    expect(boView.charter.consent).toBeUndefined();
    expect(boView.charter.myConsent).toBe('ask');
    expect(sent(bo.playerId)).not.toContain('set their consent');
    expect(dmSent()).toContain('set their consent');
    expect(playerView(t.game.state, asha.playerId, ctx)!.charter.myConsent).toBe('no');
  });

  it('unrevealed places stay off the player map until the DM reveals them (Step 18)', () => {
    const { t, asha } = setup();
    expect(playerView(t.game.state, asha.playerId, ctx)!.places).toHaveLength(0);
    t.dm('place:reveal', { placeId: 'oldFort', revealed: true });
    expect(playerView(t.game.state, asha.playerId, ctx)!.places.map((p) => p.id)).toEqual(['oldFort']);
  });

  it("players see enemies' health only roughly, never exact HP or AC", () => {
    const { t, asha } = setup();
    t.dm('combat:start', {});
    t.dm('combat:addEnemy', { enemyKey: 'banditCaptain', count: 1 });
    const enemy = Object.values(playerView(t.game.state, asha.playerId, ctx)!.combat.combatants).find((c) => c.kind === 'enemy')!;
    expect([enemy.hp, enemy.hpMax, enemy.ac]).toEqual([4, 4, 0]);
  });

  it('a kicked player receives nothing', () => {
    const { t, asha } = setup();
    t.dm('player:kick', { playerId: asha.playerId });
    expect(playerView(t.game.state, asha.playerId, ctx)).toBeNull();
  });
});
