// The real-time message map. Clients send commands (see commands.ts), each with
// an acknowledgement callback that carries the server's reply. The server pushes
// each client its own filtered view of the game whenever anything changes.

import type { CommandInput, CommandName, CommandReply } from './commands.ts';
import type { View } from './state.ts';

export type ClientToServerEvents = {
  [K in CommandName]: (payload: CommandInput<K>, ack: (reply: CommandReply) => void) => void;
};

export interface ServerToClientEvents {
  /** Your current view of the game. Sent on connect, on login/join, and after every change. */
  'state:sync': (view: View | null) => void;
  /** You were removed from the session by the DM. */
  'session:kicked': (payload: { reason: string }) => void;
}
