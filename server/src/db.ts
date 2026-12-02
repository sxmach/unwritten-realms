// Storage: SQLite (a database that lives in a single file on the laptop),
// reached through Drizzle (which lets us describe tables in TypeScript).
//
// Three tables:
//   campaigns  — one row per campaign
//   events     — every change ever made, in order (the event log: who, what, when, visibility)
//   snapshots  — the full game state saved every so often, so a restart only
//                needs to replay the events since the last snapshot
//   settings   — small key/value settings (which campaign is active)

import Database from 'better-sqlite3';
import { and, asc, desc, eq, gt } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const campaigns = sqliteTable('campaigns', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  createdAt: integer('created_at').notNull(),
});

export const events = sqliteTable('events', {
  seq: integer('seq').primaryKey({ autoIncrement: true }),
  campaignId: text('campaign_id').notNull(),
  type: text('type').notNull(),
  summary: text('summary').notNull(),
  actor: text('actor').notNull(),
  visibility: text('visibility').notNull(), // JSON
  ops: text('ops').notNull(), // JSON list of state changes
  at: integer('at').notNull(),
});

export const snapshots = sqliteTable('snapshots', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  campaignId: text('campaign_id').notNull(),
  /** The last event already included in this snapshot. */
  seq: integer('seq').notNull(),
  state: text('state').notNull(), // JSON
  at: integer('at').notNull(),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

// Tables are created here directly (rather than with a migration tool) to keep
// the setup to one file. Adding a column later means adding it here too.
const CREATE_SQL = `
CREATE TABLE IF NOT EXISTS campaigns (id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, campaign_id TEXT NOT NULL, type TEXT NOT NULL, summary TEXT NOT NULL,
  actor TEXT NOT NULL, visibility TEXT NOT NULL, ops TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS events_campaign ON events (campaign_id, seq);
CREATE TABLE IF NOT EXISTS snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT, campaign_id TEXT NOT NULL, seq INTEGER NOT NULL, state TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS snapshots_campaign ON snapshots (campaign_id, seq);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

export type Store = ReturnType<typeof openStore>;

/** Open (or create) the database. Pass ':memory:' for a throwaway database in tests. */
export function openStore(file: string) {
  const sqlite = new Database(file);
  // WAL mode: writes are safer if the laptop crashes mid-save.
  if (file !== ':memory:') sqlite.pragma('journal_mode = WAL');
  sqlite.exec(CREATE_SQL);
  const db = drizzle(sqlite);

  return {
    listCampaigns: () => db.select().from(campaigns).orderBy(asc(campaigns.createdAt)).all(),

    createCampaign: (row: typeof campaigns.$inferInsert) => db.insert(campaigns).values(row).run(),

    getSetting: (key: string) => db.select().from(settings).where(eq(settings.key, key)).get()?.value ?? null,

    setSetting: (key: string, value: string) =>
      db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } }).run(),

    /** Append one event; returns its sequence number. */
    appendEvent: (row: Omit<typeof events.$inferInsert, 'seq'>): number =>
      Number(db.insert(events).values(row).run().lastInsertRowid),

    latestSnapshot: (campaignId: string) =>
      db.select().from(snapshots).where(eq(snapshots.campaignId, campaignId)).orderBy(desc(snapshots.seq)).limit(1).get(),

    eventsAfter: (campaignId: string, seq: number) =>
      db.select().from(events).where(and(eq(events.campaignId, campaignId), gt(events.seq, seq))).orderBy(asc(events.seq)).all(),

    saveSnapshot: (campaignId: string, seq: number, state: unknown) =>
      db.insert(snapshots).values({ campaignId, seq, state: JSON.stringify(state), at: Date.now() }).run(),

    /** Run several writes as one all-or-nothing step. */
    transaction: <T>(fn: () => T): T => sqlite.transaction(fn)(),

    close: () => sqlite.close(),
  };
}
