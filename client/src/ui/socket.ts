// The browser's single live connection to the game server.
// Every screen shares this one connection. Socket.IO reconnects on its own
// if the network drops, and the server re-sends the current state when it does.

import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@ur/shared/types';

// The first type lists messages this browser *receives*, the second what it *sends*.
export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

// No address given: connect to the same address the page came from. That keeps
// working unchanged when the game is reached through the Cloudflare tunnel.
export const socket: GameSocket = io();

/** True while the live connection is up; re-renders the component when it changes. */
export function useConnected(): boolean {
  const [connected, setConnected] = useState(socket.connected);

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    // The connection may have opened between the first render and this point,
    // in which case its 'connect' signal has already gone by. Catch up now.
    setConnected(socket.connected);
    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  return connected;
}
