// Every message a client can send to the server, with its Zod schema.
// The server validates each one before acting (CLAUDE.md rule: never trust the client).

import { z } from 'zod';

const id = z.string().min(1).max(64);
const shortText = z.string().trim().max(200);
const longText = z.string().trim().max(2000);
const attr = z.enum(['bala', 'phurti', 'dum', 'buddhi', 'soojh', 'prabhav']);
const advantage = z.enum(['none', 'advantage', 'disadvantage']);
const mode = z.enum(['routine', 'risky']);
const dc = z.number().int().min(1).max(40);

/** Commands anyone may send before they are known (joining, logging in). */
export const publicCommands = {
  'dm:login': z.object({ password: z.string().min(1).max(200) }),
  'dm:resume': z.object({ token: z.string().min(1).max(200) }),
  'session:join': z.object({ code: z.string().trim().min(1).max(12), name: z.string().trim().min(1).max(40) }),
  'player:resume': z.object({ token: z.string().min(1).max(200) }),
};

/** Commands a joined player may send. */
export const playerCommands = {
  'character:create': z.object({
    name: z.string().trim().min(1).max(40),
    ancestry: z.string().max(40),
    origin: z.string().max(40),
    classKey: z.string().max(40),
    method: z.enum(['pointBuy', 'standardArray']),
    /** Scores before origin bonuses, in attribute order bala..prabhav. */
    scores: z.array(z.number().int()).length(6),
    skills: z.array(z.string().max(40)).max(6),
    look: shortText,
    bond: shortText,
    fear: shortText,
    secret: longText,
  }),
  'character:claim': z.object({ characterId: id, pin: z.string().regex(/^\d{4}$/) }),
  'roll:perform': z.object({ requestId: id, entered: z.number().int().min(1).max(20).optional() }),
  'roll:humanReroll': z.object({ resultId: id }),
  'action:submit': z.object({
    kind: z.string().max(60),
    text: longText,
    secret: z.boolean(),
    targetCharacterId: id.nullable(),
  }),
  'note:add': z.object({ scope: z.enum(['personal', 'party', 'secret']), text: z.string().trim().min(1).max(2000) }),
  'charter:consent': z.object({ consent: z.enum(['yes', 'ask', 'no']) }),
  'pause:tap': z.object({}),
  'combat:move': z.object({ x: z.number().int().min(0).max(63), y: z.number().int().min(0).max(63) }),
  'combat:attack': z.object({ targetId: id, inventoryLineId: id.nullable() }),
  'combat:minor': z.object({ what: z.string().trim().max(80).optional() }),
  'combat:endTurn': z.object({}),
  'inventory:equip': z.object({ lineId: id, equipped: z.boolean() }),
  'inventory:drop': z.object({ lineId: id }),
};

/** Commands only the DM may send. */
export const dmCommands = {
  'campaign:create': z.object({ name: z.string().trim().min(1).max(60) }),
  'campaign:open': z.object({ campaignId: id }),
  'session:open': z.object({}),
  'session:lock': z.object({ locked: z.boolean() }),
  'session:close': z.object({}),
  'player:kick': z.object({ playerId: id }),
  'player:resetPin': z.object({ characterId: id }),
  'character:remove': z.object({ characterId: id }),
  'bot:add': z.object({}),
  'bot:remove': z.object({ playerId: id }),
  'charter:update': z.object({
    pvp: z.enum(['off', 'consent', 'open']),
    secretActions: z.boolean(),
    lines: z.array(z.string().trim().min(1).max(120)).max(30),
    veils: z.array(z.string().trim().min(1).max(120)).max(30),
    physicalDice: z.boolean(),
    rareAncestries: z.boolean(),
    confirmed: z.boolean(),
  }),
  'pause:clear': z.object({}),
  'roll:request': z.object({
    characterIds: z.array(id).min(1).max(8),
    kind: z.enum(['skill', 'attribute', 'save']),
    key: z.string().max(40),
    dc,
    mode,
    advantage,
    secret: z.boolean(),
    reason: shortText,
  }),
  'roll:cancel': z.object({ requestId: id }),
  'roll:setCost': z.object({ resultId: id, cost: z.string().trim().max(300), effect: z.enum(['injury', 'exhaustion', 'corruption']).nullable() }),
  'action:approve': z.object({ actionId: id, key: z.string().max(40), kind: z.enum(['skill', 'attribute']), dc, mode, advantage }),
  'action:resolveNoRoll': z.object({ actionId: id, outcome: shortText }),
  'action:reject': z.object({ actionId: id, reason: shortText }),
  'character:adjust': z.object({
    characterId: id,
    field: z.enum(['hp', 'focus', 'exhaustion', 'corruption', 'xp', 'level', 'silver', 'copper', 'gold']),
    delta: z.number().int().min(-1000).max(100000),
  }),
  'character:set': z.object({
    characterId: id,
    field: z.enum(['hp', 'hpMax', 'focus', 'focusMax', 'exhaustion', 'corruption', 'xp', 'level', 'status', 'name']),
    value: z.union([z.number().int().min(-1000).max(100000), z.string().max(60)]),
  }),
  'character:injury': z.object({ characterId: id, severity: z.enum(['minor', 'serious', 'permanent']), text: shortText }),
  'character:healInjury': z.object({ characterId: id, injuryId: id }),
  'character:giveItem': z.object({ characterId: id, itemKey: z.string().max(40).nullable(), name: shortText, quantity: z.number().int().min(1).max(999) }),
  'character:skill': z.object({ characterId: id, skill: z.string().max(40), proficient: z.boolean() }),
  'rest:short': z.object({ characterIds: z.array(id).min(1) }),
  'rest:long': z.object({ characterIds: z.array(id).min(1), safe: z.boolean() }),
  'xp:award': z.object({ characterIds: z.array(id).min(1), amount: z.number().int().min(1).max(10000), reason: shortText }),
  'scene:update': z.object({ title: shortText, narration: longText, dmNotes: longText }),
  'scene:mode': z.object({ mode: z.enum(['narrative', 'tactical']) }),
  'narrate': z.object({ text: z.string().trim().min(1).max(2000), secretTo: z.array(id).max(8) }),
  'quest:add': z.object({ title: z.string().trim().min(1).max(120), text: longText }),
  'quest:toggle': z.object({ questId: id }),
  'favour:add': z.object({ from: z.string().trim().min(1).max(80), characterId: id.nullable(), text: shortText }),
  'place:reveal': z.object({ placeId: id, revealed: z.boolean() }),
  'place:add': z.object({ name: z.string().trim().min(1).max(60), x: z.number().min(0).max(100), y: z.number().min(0).max(100), description: longText }),
  'time:advance': z.object({ minutes: z.number().int().min(-525600).max(525600) }),
  'combat:start': z.object({}),
  'combat:addEnemy': z.object({ enemyKey: z.string().max(40), count: z.number().int().min(1).max(8) }),
  'combat:rollInitiative': z.object({}),
  'combat:place': z.object({ combatantId: id, x: z.number().int().min(0).max(63), y: z.number().int().min(0).max(63) }),
  'combat:enemyAttack': z.object({ combatantId: id, targetId: id }),
  'combat:enemyAuto': z.object({ combatantId: id }),
  'combat:damage': z.object({ combatantId: id, amount: z.number().int().min(-500).max(500) }),
  'combat:condition': z.object({ combatantId: id, key: z.string().max(30), rounds: z.number().int().min(1).max(100).nullable(), add: z.boolean() }),
  'combat:remove': z.object({ combatantId: id }),
  'combat:nextTurn': z.object({}),
  'combat:end': z.object({}),
  'dm:deathSave': z.object({ characterId: id }),
};

export type PublicCommandName = keyof typeof publicCommands;
export type PlayerCommandName = keyof typeof playerCommands;
export type DmCommandName = keyof typeof dmCommands;

export const allCommands = { ...publicCommands, ...playerCommands, ...dmCommands };
export type CommandName = keyof typeof allCommands;
export type CommandInput<K extends CommandName> = z.infer<(typeof allCommands)[K]>;

/** Every command gets an answer through the acknowledgement callback. */
export type CommandReply =
  | { ok: true; data?: Record<string, unknown> }
  | { ok: false; error: string };
