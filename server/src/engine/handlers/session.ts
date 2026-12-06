// Joining, characters, the table charter, notes and the pause button.

import { randomBytes } from 'node:crypto';
import { ANCESTRIES, ATTRIBUTE_KEYS, CLASSES, ORIGINS, SKILL_KEYS } from '@ur/shared/content';
import { isStandardArray, isValidPointBuy } from '@ur/shared/rules';
import type { Player } from '@ur/shared/types';
import { buildCharacter, character, newPin, newSessionCode, pinHash, releaseCharacter, sha256 } from '../helpers.ts';
import { fail } from '../tx.ts';
import type { HandlerMap } from './types.ts';

export const sessionHandlers: HandlerMap = {
  'session:open': (tx) => {
    const number = tx.s.session.number + 1;
    tx.set(['session'], { code: newSessionCode(), open: true, locked: false, number });
    // A new session lets every skill earn a practice mark again (GDD Decision 29).
    for (const c of Object.values(tx.s.characters)) tx.set(['characters', c.id, 'markedThisSession'], []);
    tx.log(`Session ${number} begins.`, { kind: 'public' }, 'system');
  },

  'session:lock': (tx, { locked }) => {
    tx.set(['session', 'locked'], locked);
    tx.log(locked ? 'The DM locked the session to new players.' : 'The session is open to new players.', { kind: 'dm' }, 'system');
  },

  'session:close': (tx) => {
    tx.set(['session', 'open'], false);
    tx.log(`Session ${tx.s.session.number} ends.`, { kind: 'public' }, 'system');
  },

  'session:join': (tx, { code, name }) => {
    const s = tx.s.session;
    if (!s.open || code.trim().toUpperCase() !== s.code) fail('That session code is not open right now.');
    if (s.locked) fail('The DM has locked this session.');
    const token = randomBytes(24).toString('base64url');
    const player: Player = { id: tx.id('p'), name, tokenHash: sha256(token), characterId: null, kicked: false, isBot: false };
    tx.set(['players', player.id], player);
    tx.set(['charter', 'consent', player.id], 'ask'); // GDD default: "Ask me"
    tx.log(`${name} joined the table.`, { kind: 'public' }, 'system');
    return { token, playerId: player.id };
  },

  'player:kick': (tx, { playerId }) => {
    const p = tx.s.players[playerId] ?? fail('No such player.');
    tx.set(['players', playerId, 'kicked'], true);
    // Their character leaves the party too.
    if (p.characterId) releaseCharacter(tx, p.characterId);
    tx.log(`${p.name} was removed from the table.`, { kind: 'public' }, 'system');
  },

  'character:remove': (tx, { characterId }) => {
    const c = character(tx, characterId);
    if (!c.ownerPlayerId) fail(`${c.name} is not in the party.`);
    releaseCharacter(tx, c.id);
    tx.log(`${c.name} leaves the party.`, { kind: 'public' }, 'system');
  },

  'player:resetPin': (tx, { characterId }) => {
    const c = character(tx, characterId);
    const pin = newPin();
    tx.set(['characters', c.id, 'pinHash'], pinHash(c.id, pin));
    tx.log(`The DM reset ${c.name}'s PIN.`, { kind: 'dm' }, 'system');
    return { pin };
  },

  'character:create': (tx, input) => {
    const pid = tx.playerId ?? fail('Only players create characters this way.');
    const player = tx.s.players[pid]!;
    const current = player.characterId ? tx.s.characters[player.characterId] : null;
    if (current && current.status !== 'dead' && current.status !== 'consumed') fail('You already have a character.');

    const ancestry = ANCESTRIES[input.ancestry] ?? fail('Choose an ancestry.');
    if (ancestry.rare && !tx.s.charter.rareAncestries) fail('The DM has not allowed rare ancestries in this campaign.');
    const origin = ORIGINS[input.origin] ?? fail('Choose an origin.');
    const cls = CLASSES[input.classKey] ?? fail('Choose a class.');

    const ok = input.method === 'standardArray' ? isStandardArray(input.scores) : isValidPointBuy(input.scores);
    if (!ok) fail(input.method === 'standardArray' ? 'Use each standard-array number once.' : 'Point buy: 27 points, scores 8–15.');

    // Skills: the class's choices, plus one free choice for humans (GDD trait).
    const chosen = [...new Set(input.skills)].filter((s) => !origin.skills.includes(s as never));
    if (chosen.some((s) => !SKILL_KEYS.includes(s))) fail('Unknown skill.');
    const outsideClassList = chosen.filter((s) => !cls.skillChoices.from.includes(s)).length;
    if (outsideClassList > ancestry.extraSkills || chosen.length > cls.skillChoices.count + ancestry.extraSkills) {
      fail(`Choose ${cls.skillChoices.count} class skills${ancestry.extraSkills ? ' and 1 extra skill' : ''}.`);
    }

    const { character: c, pin } = buildCharacter(tx, input, pid, false);
    tx.set(['players', pid, 'characterId'], c.id);
    tx.log(`${player.name} created ${c.name}, a ${ancestry.name} ${cls.name}.`, { kind: 'public' }, 'system');
    return { characterId: c.id, pin };
  },

  'character:claim': (tx, { characterId, pin }) => {
    const pid = tx.playerId ?? fail('Only players can claim characters.');
    const c = character(tx, characterId);
    if (c.isBot) fail('That character belongs to a bot.');
    if (c.pinHash !== pinHash(c.id, pin)) fail('Wrong PIN.');
    // Release it from whichever player record held it before (an old device).
    if (c.ownerPlayerId && c.ownerPlayerId !== pid && tx.s.players[c.ownerPlayerId]) {
      tx.set(['players', c.ownerPlayerId, 'characterId'], null);
    }
    tx.set(['characters', c.id, 'ownerPlayerId'], pid);
    tx.set(['players', pid, 'characterId'], c.id);
    // Re-point their private notes to the new player record.
    tx.s.notes.forEach((n, i) => {
      if (n.ownerPlayerId && n.ownerPlayerId === c.ownerPlayerId) tx.set(['notes', i, 'ownerPlayerId'], pid);
    });
    tx.log(`${tx.s.players[pid]!.name} took up ${c.name}.`, { kind: 'public' }, 'system');
  },

  'charter:update': (tx, input) => {
    tx.set(['charter'], { ...input, consent: tx.s.charter.consent });
    tx.log(
      `Table charter: PvP ${input.pvp}, secret actions ${input.secretActions ? 'on' : 'off'}${input.physicalDice ? ', physical dice allowed' : ''}.`,
      { kind: 'public' },
      'system',
    );
  },

  'charter:consent': (tx, { consent }) => {
    const pid = tx.playerId ?? fail('Only players set this.');
    tx.set(['charter', 'consent', pid], consent);
    // Private: only the DM learns each player's setting.
    tx.log(`${tx.s.players[pid]!.name} set their consent to "${consent}".`, { kind: 'dm' }, 'system');
  },

  'note:add': (tx, { scope, text }) => {
    const pid = tx.playerId ?? fail('Only players write notes here.');
    tx.push(['notes'], { id: tx.id('n'), ownerPlayerId: pid, scope, text, at: tx.now });
    tx.summary = `Note (${scope})`;
    tx.visibility = scope === 'party' ? { kind: 'public' } : { kind: 'players', playerIds: [pid] };
  },

  'pause:tap': (tx) => {
    // Anonymous: the log does not say who pressed it.
    if (tx.s.pausedAt) return;
    tx.set(['pausedAt'], tx.now);
    tx.log('Someone pressed pause. The game waits.', { kind: 'public' }, 'system');
  },

  'pause:clear': (tx) => {
    tx.set(['pausedAt'], null);
    tx.log('The game resumes.', { kind: 'public' }, 'system');
  },
};

/** Attribute scores in the order the client sends them. */
export const SCORE_ORDER = ATTRIBUTE_KEYS;
