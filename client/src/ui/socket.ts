// The browser's single live connection to the game server.
// Every screen shares this one connection. Socket.IO reconnects on its own
// if the network drops, and the server re-sends the current state when it does.

import { useSyncExternalStore } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, CounterState, ServerToClientEvents } from '@ur/shared/types';

// The first type lists messages this browser *receives*, the second what it *sends*.
export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

// No address given: connect to the same address the page came from. That keeps
// working unchanged when the game is reached through the Cloudflare tunnel.
export const socket: GameSocket = io();

// ---- Remembering what the server sent ---------------------------------------
// The server sends the current state the instant a screen connects, which can
// be before any React component has started listening. So we listen here, at
// the moment the connection is created, and keep the latest values in memory.
// Components then read from this memory, and are told when it changes.

let connected = socket.connected;
let counter: CounterState | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

socket.on('connect', () => {
  connected = true;
  notify();
});
socket.on('disconnect', () => {
  connected = false;
  notify();
});
socket.on('counter:update', (state) => {
  counter = state;
  notify();
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** True while the live connection is up; re-renders the component when it changes. */
export function useConnected(): boolean {
  return useSyncExternalStore(subscribe, () => connected);
}

/** The shared test counter's latest value, or null before the server has sent one. */
export function useCounter(): CounterState | null {
  return useSyncExternalStore(subscribe, () => counter);
}
