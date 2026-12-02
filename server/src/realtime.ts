// Live connections. Socket.IO keeps a connection open between each browser and
// the server (a WebSocket), so the server can push updates the moment something
// changes. This file decides who each connection is (DM, player or not yet
// known), checks every incoming message, runs it, and sends every screen its
// own filtered view of the game.

import type { Server as HttpServer } from 'node:http';
import QRCode from 'qrcode';
import { Server, type Socket } from 'socket.io';
import {
  allCommands,
  dmCommands,
  playerCommands,
  type ClientToServerEvents,
  type CommandName,
  type CommandReply,
  type ServerToClientEvents,
} from '@ur/shared/types';
import { checkDmToken, checkPassword, dmToken } from './auth.ts';
import type { Store } from './db.ts';
import { secureDice, type Dice } from './engine/dice.ts';
import { Game } from './engine/game.ts';
import { sha256 } from './engine/helpers.ts';
import { CommandError, type Actor } from './engine/tx.ts';
import { dmView, playerView, type ViewContext } from './engine/visibility.ts';

type Who = { role: 'guest' } | { role: 'dm' } | { role: 'player'; playerId: string };
type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, { who: Who }>;
export type GameIo = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, { who: Who }>;

export interface HubOptions {
  store: Store;
  /** scrypt hash of the DM password (from .env). Empty = DM sign-in disabled. */
  dmPasswordHash: string;
  /** The address players use to reach the game (tunnel, LAN or localhost). */
  publicUrl: () => string;
  dice?: Dice;
}

const ACTIVE_KEY = 'activeCampaignId';

export class Hub {
  readonly io: GameIo;
  game: Game;
  private qr = { url: '', dataUrl: '' };
  /** Called after every successful command (the bot runner listens here). */
  onChange: (() => void) | null = null;

  private readonly opts: HubOptions;

  constructor(httpServer: HttpServer, opts: HubOptions) {
    this.opts = opts;
    this.io = new Server(httpServer, {
      // Vite's live-reload also uses a WebSocket on this port; leave it alone.
      destroyUpgrade: false,
      // Phones on mobile data can stall for a while; be patient before dropping them.
      pingTimeout: 30000,
      connectionStateRecovery: {},
    });

    const store = opts.store;
    const active = store.getSetting(ACTIVE_KEY);
    const known = store.listCampaigns();
    const id = active && known.some((c) => c.id === active) ? active : known[0]?.id;
    this.game = id ? Game.load(store, id, opts.dice ?? secureDice) : Game.create(store, 'First Campaign', opts.dice ?? secureDice);
    store.setSetting(ACTIVE_KEY, this.game.campaignId);

    this.io.on('connection', (socket) => this.onConnection(socket));
  }

  // ---- Views ----------------------------------------------------------------

  private context(): ViewContext {
    const connected = new Set<string>();
    for (const s of this.io.of('/').sockets.values()) {
      const who = s.data.who;
      if (who?.role === 'player') connected.add(who.playerId);
    }
    return {
      connectedPlayerIds: connected,
      joinUrl: this.joinUrl(),
      qrDataUrl: this.qrFor(this.joinUrl()),
      campaigns: this.opts.store.listCampaigns().map((c) => ({ id: c.id, name: c.name })),
    };
  }

  joinUrl(): string {
    const code = this.game.state.session.open ? this.game.state.session.code : '';
    return `${this.opts.publicUrl()}/play${code ? `?s=${code}` : ''}`;
  }

  /** QR images are made in the background; the DM view updates when one is ready. */
  private qrFor(url: string): string {
    if (this.qr.url === url) return this.qr.dataUrl;
    this.qr = { url, dataUrl: '' };
    QRCode.toDataURL(url, { margin: 1, width: 320, color: { dark: '#1c1915', light: '#e8dcc0' } })
      .then((dataUrl) => {
        if (this.qr.url !== url) return;
        this.qr.dataUrl = dataUrl;
        this.broadcast();
      })
      .catch((err) => console.error('QR code failed:', err));
    return '';
  }

  private viewFor(who: Who, ctx: ViewContext) {
    if (who.role === 'dm') return dmView(this.game.state, ctx);
    if (who.role === 'player') return playerView(this.game.state, who.playerId, ctx);
    return null;
  }

  /** Send every connected screen its own view. */
  broadcast() {
    const ctx = this.context();
    for (const socket of this.io.of('/').sockets.values()) {
      socket.emit('state:sync', this.viewFor(socket.data.who ?? { role: 'guest' }, ctx));
    }
  }

  private sync(socket: GameSocket) {
    socket.emit('state:sync', this.viewFor(socket.data.who, this.context()));
  }

  // ---- Commands -------------------------------------------------------------

  /** Run a command as someone (used by sockets and by bots). */
  run(actor: Actor, name: CommandName, input: unknown): Record<string, unknown> | void {
    const data = this.game.dispatch(actor, name, input as never);
    this.afterChange(name, input);
    return data;
  }

  private afterChange(name: CommandName, input: unknown) {
    if (name === 'player:kick') {
      const playerId = (input as { playerId: string }).playerId;
      for (const s of this.io.of('/').sockets.values()) {
        if (s.data.who?.role === 'player' && s.data.who.playerId === playerId) {
          s.emit('session:kicked', { reason: 'The DM removed you from this session.' });
          s.data.who = { role: 'guest' };
        }
      }
    }
    this.broadcast();
    this.onChange?.();
  }

  private switchCampaign(game: Game) {
    this.game.snapshot();
    this.game = game;
    this.opts.store.setSetting(ACTIVE_KEY, game.campaignId);
    // Players belong to a campaign; send them back to the join screen.
    for (const s of this.io.of('/').sockets.values()) {
      if (s.data.who?.role === 'player') s.data.who = { role: 'guest' };
    }
    this.broadcast();
    this.onChange?.();
  }

  private onConnection(socket: GameSocket) {
    socket.data.who = { role: 'guest' };
    socket.emit('state:sync', null);

    for (const name of Object.keys(allCommands) as CommandName[]) {
      // Socket.IO's types can't follow a loop over event names, hence the cast.
      (socket as unknown as { on: (ev: string, fn: (p: unknown, a: unknown) => void) => void }).on(name, (payload, ack) => {
        const reply = typeof ack === 'function' ? (ack as (r: CommandReply) => void) : () => {};
        try {
          reply(this.handle(socket, name, payload));
        } catch (err) {
          if (err instanceof CommandError) return reply({ ok: false, error: err.message });
          console.error(`Command ${name} failed:`, err);
          reply({ ok: false, error: 'Something went wrong on the server. The DM can check the server window.' });
        }
      });
    }

    socket.on('disconnect', () => {
      // Let the others see this player go grey in the roster.
      if (socket.data.who.role === 'player') this.broadcast();
    });
  }

  private handle(socket: GameSocket, name: CommandName, payload: unknown): CommandReply {
    // Never trust the client: check the message's shape first.
    const parsed = allCommands[name].safeParse(payload);
    if (!parsed.success) return { ok: false, error: 'That message was not understood.' };
    const input = parsed.data as Record<string, unknown>;
    const who = socket.data.who;
    const hash = this.opts.dmPasswordHash;

    switch (name) {
      case 'dm:login': {
        if (!hash) return { ok: false, error: 'No DM password is set. On the laptop run: npm run dm-password -- yourpassword' };
        if (!checkPassword(String(input.password), hash)) return { ok: false, error: 'Wrong password.' };
        socket.data.who = { role: 'dm' };
        this.sync(socket);
        return { ok: true, data: { token: dmToken(hash) } };
      }
      case 'dm:resume': {
        if (!hash || !checkDmToken(String(input.token), hash)) return { ok: false, error: 'Please sign in again.' };
        socket.data.who = { role: 'dm' };
        this.sync(socket);
        return { ok: true };
      }
      case 'player:resume': {
        const tokenHash = sha256(String(input.token));
        const p = Object.values(this.game.state.players).find((pl) => pl.tokenHash === tokenHash && !pl.isBot);
        if (!p || p.kicked) return { ok: false, error: 'Please join again.' };
        socket.data.who = { role: 'player', playerId: p.id };
        this.broadcast(); // others see them come back online
        return { ok: true, data: { playerId: p.id } };
      }
      case 'session:join': {
        const data = this.game.dispatch({ role: 'system' }, 'session:join', input as never) as { token: string; playerId: string };
        socket.data.who = { role: 'player', playerId: data.playerId };
        this.afterChange(name, input);
        return { ok: true, data };
      }
      case 'campaign:create': {
        if (who.role !== 'dm') return { ok: false, error: 'Only the DM can do that.' };
        this.switchCampaign(Game.create(this.opts.store, String(input.name), this.opts.dice ?? secureDice));
        return { ok: true };
      }
      case 'campaign:open': {
        if (who.role !== 'dm') return { ok: false, error: 'Only the DM can do that.' };
        if (!this.opts.store.listCampaigns().some((c) => c.id === input.campaignId)) return { ok: false, error: 'No such campaign.' };
        this.switchCampaign(Game.load(this.opts.store, String(input.campaignId), this.opts.dice ?? secureDice));
        return { ok: true };
      }
    }

    if (name in dmCommands) {
      if (who.role !== 'dm') return { ok: false, error: 'Only the DM can do that.' };
      return { ok: true, data: this.run({ role: 'dm' }, name, input) ?? undefined };
    }
    if (name in playerCommands) {
      if (who.role !== 'player') return { ok: false, error: 'Join the session first.' };
      const p = this.game.state.players[who.playerId];
      if (!p || p.kicked) return { ok: false, error: 'You are not in this session.' };
      return { ok: true, data: this.run({ role: 'player', playerId: who.playerId }, name, input) ?? undefined };
    }
    return { ok: false, error: 'Unknown command.' };
  }

  close() {
    this.game.snapshot();
    return this.io.close();
  }
}
