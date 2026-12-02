// The browser's single live connection to the game server.
//
// The server pushes this screen its own view of the game ("state:sync") after
// every change; we keep the latest one in memory and React components read it.
// Commands go the other way with `send(...)`, which waits for the server's reply.
// After a reload or a dropped connection, we sign back in automatically with the
// token saved in this browser (CLAUDE.md rule 9: reconnect safely).

import { useSyncExternalStore } from 'react';
import { io, type Socket } from 'socket.io-client';
import type {
  ClientToServerEvents,
  CommandInput,
  CommandName,
  CommandReply,
  DmView,
  PlayerView,
  ServerToClientEvents,
  View,
} from '@ur/shared/types';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const DM_TOKEN = 'ur.dmToken';
const PLAYER_TOKEN = 'ur.playerToken';

type Identity = 'dm' | 'player';

interface Store {
  connected: boolean;
  view: View | null;
  /** True once we've tried to sign back in after connecting (so screens don't flash the login). */
  ready: boolean;
  kicked: string | null;
}

let store: Store = { connected: false, view: null, ready: false, kicked: null };
const listeners = new Set<() => void>();
let identity: Identity = 'player';

function update(patch: Partial<Store>) {
  store = { ...store, ...patch };
  listeners.forEach((l) => l());
}

// No address given: connect to the address the page came from. That keeps
// working unchanged through the Cloudflare tunnel.
export const socket: GameSocket = io({ autoConnect: false });

socket.on('state:sync', (view) => update({ view }));
socket.on('session:kicked', ({ reason }) => {
  localStorage.removeItem(PLAYER_TOKEN);
  update({ kicked: reason, view: null });
});
socket.on('disconnect', () => update({ connected: false }));
socket.on('connect', async () => {
  update({ connected: true });
  const token = localStorage.getItem(identity === 'dm' ? DM_TOKEN : PLAYER_TOKEN);
  if (token) {
    const reply = await send(identity === 'dm' ? 'dm:resume' : 'player:resume', { token });
    // Forget the token only when the server itself refused it. A dropped or slow
    // connection must never cost a player their seat (CLAUDE.md: reconnect safely).
    if (!reply.ok && NETWORK_ERRORS.has(reply.error)) {
      // Keep showing "Connecting…" and try again shortly with a fresh connection.
      setTimeout(() => socket.disconnect().connect(), 2000);
      return;
    }
    if (!reply.ok) localStorage.removeItem(identity === 'dm' ? DM_TOKEN : PLAYER_TOKEN);
  }
  update({ ready: true });
});

/** Call once at start-up: which kind of screen this is. */
export function start(as: Identity) {
  identity = as;
  socket.connect();
}

export function saveToken(kind: Identity, token: string) {
  localStorage.setItem(kind === 'dm' ? DM_TOKEN : PLAYER_TOKEN, token);
}

export function forgetToken(kind: Identity) {
  localStorage.removeItem(kind === 'dm' ? DM_TOKEN : PLAYER_TOKEN);
}

const OFFLINE = 'Not connected to the game. Reconnecting…';
const TIMED_OUT = 'The server did not answer in time. Try again.';
const NETWORK_ERRORS = new Set([OFFLINE, TIMED_OUT]);

/** Send a command and wait for the server's answer (or a timeout). */
export async function send<K extends CommandName>(name: K, payload: CommandInput<K>): Promise<CommandReply> {
  if (!socket.connected) return { ok: false, error: OFFLINE };
  try {
    // Socket.IO's types can't follow a generic event name, hence the cast.
    const timed = socket.timeout(10000) as unknown as { emitWithAck: (ev: string, p: unknown) => Promise<CommandReply> };
    return await timed.emitWithAck(name, payload);
  } catch {
    return { ok: false, error: TIMED_OUT };
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useStore(): Store {
  return useSyncExternalStore(subscribe, () => store);
}

export function useConnected(): boolean {
  return useStore().connected;
}

export function useDmView(): DmView | null {
  const v = useStore().view;
  return v?.role === 'dm' ? v : null;
}

export function usePlayerView(): PlayerView | null {
  const v = useStore().view;
  return v?.role === 'player' ? v : null;
}
