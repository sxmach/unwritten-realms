// Visibility filtering (CLAUDE.md rule 4). Each client receives only what it may
// see. This is the one place that decides it, and it is tested in
// visibility.test.ts. When adding anything to the game state, decide here who
// can see it.

import type {
  Character,
  CharacterSheet,
  CharacterSummary,
  Combat,
  DmView,
  GameState,
  LogEntry,
  Note,
  PlayerView,
  RollResult,
  Visibility,
} from '@ur/shared/types';

export interface ViewContext {
  connectedPlayerIds: Set<string>;
  joinUrl: string;
  qrDataUrl: string;
  campaigns: { id: string; name: string }[];
}

const LOG_SENT = 250;
const RESULTS_SENT = 40;

/** Remove server-only secrets from a character. */
function sheet(c: Character): CharacterSheet {
  const { pinHash: _pin, ...rest } = c;
  return rest;
}

function canSee(v: Visibility, playerId: string): boolean {
  if (v.kind === 'public') return true;
  if (v.kind === 'dm') return false;
  return v.playerIds.includes(playerId);
}

function playersList(s: GameState, ctx: ViewContext) {
  return Object.values(s.players).map((p) => ({
    id: p.id,
    name: p.name,
    characterId: p.characterId,
    connected: p.isBot ? !p.kicked : ctx.connectedPlayerIds.has(p.id),
    isBot: p.isBot,
    kicked: p.kicked,
  }));
}

function placesFor(s: GameState, dm: boolean) {
  const all = Object.values(s.places);
  return dm ? all : all.filter((p) => p.revealed).map((p) => ({ ...p, dmNote: '' }));
}

export function dmView(s: GameState, ctx: ViewContext): DmView {
  return {
    role: 'dm',
    campaignName: s.campaign.name,
    session: s.session,
    charter: s.charter,
    players: playersList(s, ctx),
    characters: Object.values(s.characters).map(sheet),
    rollRequests: Object.values(s.rollRequests),
    rollResults: s.rollResults.slice(-RESULTS_SENT),
    actions: Object.values(s.actions).sort((a, b) => b.createdAt - a.createdAt).slice(0, 60),
    log: s.log.slice(-LOG_SENT),
    // The DM sees party and secret notes, but not players' personal notes.
    notes: s.notes.filter((n) => n.scope !== 'personal' || n.ownerPlayerId === null),
    quests: s.quests,
    favours: s.favours,
    combat: s.combat,
    scene: s.scene,
    places: placesFor(s, true),
    gameMinutes: s.gameMinutes,
    pausedAt: s.pausedAt,
    joinUrl: ctx.joinUrl,
    qrDataUrl: ctx.qrDataUrl,
    campaigns: ctx.campaigns,
    campaignId: s.campaign.id,
  };
}

/** Enemies' exact HP and AC stay hidden: players see a rough health bar (quarters). */
function combatForPlayer(combat: Combat): Combat {
  const combatants = Object.fromEntries(
    Object.entries(combat.combatants).map(([id, cb]) => {
      if (cb.kind !== 'enemy') return [id, cb];
      const quarters = cb.hp <= 0 ? 0 : Math.max(1, Math.ceil((cb.hp / cb.hpMax) * 4));
      return [id, { ...cb, hp: quarters, hpMax: 4, ac: 0, attackBonus: 0 }];
    }),
  );
  return { ...combat, combatants };
}

function noteVisible(n: Note, playerId: string): boolean {
  if (n.scope === 'party') return true;
  return n.ownerPlayerId === playerId; // personal and secret notes: owner only (secret also goes to the DM)
}

function resultVisible(r: RollResult, playerId: string): boolean {
  return !r.secret || r.visibleTo.includes(playerId);
}

export function playerView(s: GameState, playerId: string, ctx: ViewContext): PlayerView | null {
  const me = s.players[playerId];
  if (!me || me.kicked) return null;
  const mine = me.characterId ? s.characters[me.characterId] : undefined;

  const party: CharacterSummary[] = Object.values(s.characters)
    .filter((c) => c.id !== mine?.id && c.ownerPlayerId)
    .map((c) => ({
      id: c.id,
      name: c.name,
      ancestry: c.ancestry,
      classKey: c.classKey,
      level: c.level,
      hp: c.hp,
      hpMax: c.hpMax,
      status: c.status,
      injuries: c.injuries,
      exhaustion: c.exhaustion,
      isBot: c.isBot,
      ownerName: s.players[c.ownerPlayerId!]?.name ?? '',
    }));

  const { consent, ...charterPublic } = s.charter;

  return {
    role: 'player',
    me: { playerId, name: me.name },
    campaignName: s.campaign.name,
    session: s.session,
    charter: { ...charterPublic, myConsent: consent[playerId] ?? 'ask' },
    players: playersList(s, ctx),
    myCharacter: mine ? sheet(mine) : null,
    party,
    unclaimed: Object.values(s.characters)
      .filter((c) => !c.isBot && c.ownerPlayerId !== playerId && c.status !== 'dead' && c.status !== 'consumed')
      .map((c) => ({ id: c.id, name: c.name, classKey: c.classKey })),
    myRollRequests: Object.values(s.rollRequests)
      .filter((r) => r.characterId === mine?.id)
      .map(({ reason: _reason, ...r }) => r),
    myActions: Object.values(s.actions)
      .filter((a) => a.playerId === playerId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 20),
    rollResults: s.rollResults.filter((r) => resultVisible(r, playerId)).slice(-RESULTS_SENT),
    log: s.log.filter((e: LogEntry) => canSee(e.visibility, playerId)).slice(-LOG_SENT),
    notes: s.notes.filter((n) => noteVisible(n, playerId)),
    quests: s.quests,
    favours: s.favours,
    combat: combatForPlayer(s.combat),
    scene: { mode: s.scene.mode, title: s.scene.title, narration: s.scene.narration },
    places: placesFor(s, false),
    gameMinutes: s.gameMinutes,
    pausedAt: s.pausedAt,
  };
}
