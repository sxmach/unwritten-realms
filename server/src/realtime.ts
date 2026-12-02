// Live connections. Socket.IO keeps a connection open between each browser and
// the server (a WebSocket), so the server can *push* updates the moment
// something changes, instead of every screen asking "anything new?" over and over.

import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import {
  CounterIncrementSchema,
  type ClientToServerEvents,
  type CounterState,
  type ServerToClientEvents,
} from '@ur/shared/types';

export type GameIo = Server<ClientToServerEvents, ServerToClientEvents>;

/**
 * Attach Socket.IO to an HTTP server and wire up the message handlers.
 * The state is passed in (not a global) so each test can start from a clean slate.
 */
export function attachRealtime(httpServer: HttpServer, counter: CounterState = { value: 0 }): GameIo {
  const io: GameIo = new Server(httpServer, {
    // Vite's live-reload also uses a WebSocket on this same port. By default
    // Socket.IO closes any WebSocket that isn't its own, which would break
    // live-reload, so we tell it to leave the others alone.
    destroyUpgrade: false,
  });

  io.on('connection', (socket) => {
    // A screen that has just connected (or reconnected after a drop) gets the
    // current value straight away, so it never shows stale data.
    socket.emit('counter:update', counter);

    socket.on('counter:increment', (payload) => {
      // Never trust the client: check the message's shape first.
      const parsed = CounterIncrementSchema.safeParse(payload);
      if (!parsed.success) {
        console.warn(`Rejected counter:increment from ${socket.id}: invalid payload`);
        return;
      }

      // The server decides the new value, then tells everyone (including the sender).
      counter.value += 1;
      io.emit('counter:update', counter);
    });
  });

  return io;
}
