// The shape of the game. The server holds one GameState per campaign (the truth).
// Each client gets a filtered *view* of it (see server/src/engine/visibility.ts).

import type { AttributeKey } from '../content/attributes.ts';
import type { Advantage, CheckMode, Outcome } from '../rules/checks.ts';

export type Attributes = Record<AttributeKey, number>;

/** Who can see something. */
export type Visibility =
  | { kind: 'public' } // everyone at the table
  | { kind: 'dm' } // the DM only
  | { kind: 'players'; playerIds: string[] }; // the DM plus these players

export interface Injury {
  id: string;
  severity: 'minor' | 'serious' | 'permanent';
  text: string;
}

export interface Condition {
  key: string;
  /** Rounds left, counted down at the end of the creature's turn. null = until removed. */
  rounds: number | null;
}

export interface InventoryLine {
  id: string;
  itemKey: string | null; // null = a custom item the DM wrote in
  name: string;
  quantity: number;
  equipped: boolean;
}

export type CharacterStatus = 'active' | 'dying' | 'stable' | 'dead' | 'consumed';

export interface Character {
  id: string;
  ownerPlayerId: string | null;
  /** Hash of the 4-digit PIN. Never leaves the server. */
  pinHash: string;
  name: string;
  ancestry: string;
  origin: string;
  classKey: string;
  level: number;
  xp: number;
  attributes: Attributes;
  skills: string[]; // proficient skills
  expertise: string[];
  practiceMarks: Record<string, number>;
  /** Skills that already earned a practice mark this session (one per skill per session). */
  markedThisSession: string[];
  hpMax: number;
  hp: number;
  recoveryDiceSpent: number;
  injuries: Injury[];
  exhaustion: number;
  focusMax: number;
  focus: number;
  corruption: number;
  deathSaves: { successes: number; failures: number };
  status: CharacterStatus;
  humanRerollUsed: boolean;
  inventory: InventoryLine[];
  coins: { copper: number; silver: number; gold: number };
  look: string;
  bond: string;
  fear: string;
  /** Seen only by the owner and the DM. */
  secret: string;
  contact: string;
  isBot: boolean;
}

export interface Player {
  id: string;
  name: string;
  /** Hash of the device token that lets this phone rejoin. Never leaves the server. */
  tokenHash: string;
  characterId: string | null;
  kicked: boolean;
  isBot: boolean;
}

export interface Charter {
  pvp: 'off' | 'consent' | 'open';
  secretActions: boolean;
  lines: string[];
  veils: string[];
  /** Each player's private setting: can my character be killed or ruined by another player? */
  consent: Record<string, 'yes' | 'ask' | 'no'>;
  physicalDice: boolean;
  rareAncestries: boolean;
  confirmed: boolean;
}

export interface RollRequest {
  id: string;
  characterId: string;
  /** skill key, attribute key, or 'death' for a death save. */
  kind: 'skill' | 'attribute' | 'save' | 'death' | 'initiative';
  key: string;
  label: string;
  dc: number;
  mode: CheckMode;
  advantage: Advantage;
  /** Secret: only the DM and this player know it happened. Player isn't told why. */
  secret: boolean;
  /** DM-only reason, never sent to players. */
  reason: string;
  actionId: string | null;
  createdAt: number;
}

export interface RollResult {
  id: string;
  requestId: string | null;
  characterId: string;
  characterName: string;
  label: string;
  dice: number[];
  natural: number;
  modifier: number;
  total: number;
  dc: number | null;
  mode: CheckMode | 'attack' | 'damage' | 'death' | 'initiative' | 'free';
  outcome: Outcome | null;
  playerEntered: boolean;
  secret: boolean;
  visibleTo: string[]; // player ids allowed to see a secret result
  /** Cost or consequence the DM picked for a risky result. */
  cost: string;
  costResolved: boolean;
  at: number;
}

export interface ActionSubmission {
  id: string;
  playerId: string;
  characterId: string;
  kind: string; // a standard action, 'freeform', or 'ability:<key>'
  text: string;
  secret: boolean;
  targetCharacterId: string | null;
  status: 'pending' | 'awaiting-roll' | 'resolved' | 'rejected';
  dmNote: string;
  createdAt: number;
}

export interface LogEntry {
  id: string;
  at: number; // real time (ms)
  gameMinutes: number;
  text: string;
  visibility: Visibility;
  kind: 'event' | 'roll' | 'narration' | 'combat' | 'system';
}

export interface Note {
  id: string;
  ownerPlayerId: string | null; // null = the DM
  scope: 'personal' | 'party' | 'secret';
  text: string;
  at: number;
}

export interface Quest {
  id: string;
  title: string;
  text: string;
  done: boolean;
}

export interface Favour {
  id: string;
  /** Who owes it (NPC or spirit). */
  from: string;
  /** Which character it is owed to; null = the party. */
  characterId: string | null;
  text: string;
  called: boolean;
}

export interface Combatant {
  id: string;
  kind: 'pc' | 'enemy';
  characterId: string | null;
  enemyKey: string | null;
  name: string;
  hp: number; // enemies only; PCs use their character's HP
  hpMax: number;
  ac: number;
  attackBonus: number;
  initiative: number;
  x: number;
  y: number;
  conditions: Condition[];
  movedSquares: number;
  actionUsed: boolean;
  minorUsed: boolean;
  reactionUsed: boolean;
  defeated: boolean;
}

export interface Combat {
  active: boolean;
  round: number;
  turnIndex: number;
  /** Combatant ids in initiative order. */
  order: string[];
  combatants: Record<string, Combatant>;
  grid: { width: number; height: number };
}

export interface Place {
  id: string;
  name: string;
  x: number;
  y: number;
  description: string;
  revealed: boolean;
  dmNote: string;
}

export interface Scene {
  mode: 'narrative' | 'tactical';
  title: string;
  narration: string;
  /** DM-only. */
  dmNotes: string;
}

export interface GameState {
  campaign: { id: string; name: string; createdAt: number };
  session: { code: string; open: boolean; locked: boolean; number: number };
  players: Record<string, Player>;
  characters: Record<string, Character>;
  charter: Charter;
  rollRequests: Record<string, RollRequest>;
  rollResults: RollResult[];
  actions: Record<string, ActionSubmission>;
  log: LogEntry[];
  notes: Note[];
  quests: Quest[];
  favours: Favour[];
  combat: Combat;
  scene: Scene;
  places: Record<string, Place>;
  gameMinutes: number;
  /** Real time the anonymous pause button was pressed, or null. */
  pausedAt: number | null;
}

// ---- What clients receive -------------------------------------------------

/** Another character, as a player who doesn't own it sees it. */
export interface CharacterSummary {
  id: string;
  name: string;
  ancestry: string;
  classKey: string;
  level: number;
  hp: number;
  hpMax: number;
  status: CharacterStatus;
  injuries: Injury[];
  exhaustion: number;
  isBot: boolean;
  ownerName: string;
}

/** A character as its owner (or the DM) sees it: everything except the PIN hash. */
export type CharacterSheet = Omit<Character, 'pinHash'>;

export interface PlayerSummary {
  id: string;
  name: string;
  characterId: string | null;
  connected: boolean;
  isBot: boolean;
  kicked: boolean;
}

interface ViewBase {
  campaignName: string;
  session: { code: string; open: boolean; locked: boolean; number: number };
  charter: Omit<Charter, 'consent'> & { myConsent?: 'yes' | 'ask' | 'no'; consent?: Charter['consent'] };
  players: PlayerSummary[];
  rollResults: RollResult[];
  log: LogEntry[];
  notes: Note[];
  quests: Quest[];
  favours: Favour[];
  combat: Combat;
  scene: Omit<Scene, 'dmNotes'> & { dmNotes?: string };
  places: Place[];
  gameMinutes: number;
  pausedAt: number | null;
}

export interface DmView extends ViewBase {
  role: 'dm';
  characters: CharacterSheet[];
  rollRequests: RollRequest[];
  actions: ActionSubmission[];
  joinUrl: string;
  qrDataUrl: string;
  campaigns: { id: string; name: string }[];
  campaignId: string;
}

export interface PlayerView extends ViewBase {
  role: 'player';
  me: { playerId: string; name: string };
  myCharacter: CharacterSheet | null;
  party: CharacterSummary[];
  /** Characters with no owner that this player could claim with a PIN. */
  unclaimed: { id: string; name: string; classKey: string }[];
  myRollRequests: Omit<RollRequest, 'reason'>[];
  myActions: ActionSubmission[];
}

export type View = DmView | PlayerView;
