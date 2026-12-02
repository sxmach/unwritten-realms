// Bot players: stand-ins for missing friends during testing. A bot joins like a
// player, gets a ready-made character, and (see server/src/bots.ts) answers roll
// requests and takes its own combat turns. Bots never use AI.

import { CLASSES, CLASS_KEYS, ORIGIN_KEYS, ORIGINS, ATTRIBUTE_KEYS, type AttributeKey } from '@ur/shared/content';
import { STANDARD_ARRAY } from '@ur/shared/rules';
import { buildCharacter } from '../helpers.ts';
import { fail } from '../tx.ts';
import type { HandlerMap } from './types.ts';

const BOT_NAMES = ['Meera', 'Arjun', 'Kavi', 'Tara', 'Dev', 'Isha', 'Rohan', 'Lila'];

export const botHandlers: HandlerMap = {
  'bot:add': (tx) => {
    const bots = Object.values(tx.s.players).filter((p) => p.isBot && !p.kicked);
    if (bots.length >= 6) fail('That is enough bots (6).');
    const used = new Set(Object.values(tx.s.characters).map((c) => c.name));
    const name = BOT_NAMES.find((n) => !used.has(n)) ?? `Bot ${bots.length + 1}`;
    // Pick a class the party doesn't have yet, so bots round out the group.
    const taken = new Set(Object.values(tx.s.characters).filter((c) => c.status === 'active').map((c) => c.classKey));
    const classKey = CLASS_KEYS.find((k) => !taken.has(k)) ?? CLASS_KEYS[tx.dice.roll(CLASS_KEYS.length) - 1]!;
    const cls = CLASSES[classKey]!;
    const originKey = ORIGIN_KEYS[tx.dice.roll(ORIGIN_KEYS.length) - 1]!;

    // Standard array, best scores in the class's key attributes, then the rest.
    const order: AttributeKey[] = [...cls.keyAttributes, ...ATTRIBUTE_KEYS.filter((k) => !cls.keyAttributes.includes(k))];
    const byKey = Object.fromEntries(order.map((k, i) => [k, STANDARD_ARRAY[i]!])) as Record<AttributeKey, number>;
    const scores = ATTRIBUTE_KEYS.map((k) => byKey[k]);

    const playerId = tx.id('p');
    tx.set(['players', playerId], { id: playerId, name: `${name} (bot)`, tokenHash: '', characterId: null, kicked: false, isBot: true });
    tx.set(['charter', 'consent', playerId], 'yes');
    const { character } = buildCharacter(
      tx,
      {
        name, ancestry: 'human', origin: originKey, classKey, scores,
        skills: cls.skillChoices.from.filter((s) => !ORIGINS[originKey]!.skills.includes(s as never)).slice(0, cls.skillChoices.count),
        look: 'A test companion', bond: 'The party', fear: 'Being switched off', secret: 'I am a bot.',
      },
      playerId,
      true,
    );
    tx.set(['players', playerId, 'characterId'], character.id);
    tx.log(`${name} (bot) joins the table as a ${cls.name}.`, { kind: 'public' }, 'system');
  },

  'bot:remove': (tx, { playerId }) => {
    const p = tx.s.players[playerId] ?? fail('No such bot.');
    if (!p.isBot) fail('That is a real player. Use Kick instead.');
    tx.set(['players', playerId, 'kicked'], true);
    if (p.characterId) {
      // Take the bot's character out of any fight.
      for (const cb of Object.values(tx.s.combat.combatants)) {
        if (cb.characterId === p.characterId) tx.set(['combat', 'combatants', cb.id, 'defeated'], true);
      }
      tx.set(['characters', p.characterId, 'ownerPlayerId'], null);
    }
    tx.log(`${p.name} leaves the table.`, { kind: 'public' }, 'system');
  },
};
