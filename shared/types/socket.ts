// Every real-time message between server and client is defined here, once.
// Each has a name in `domain:action` form and a Zod schema. The server checks
// every incoming message against its schema before acting on it, because a
// client can send anything (a bug, an old tab, or someone tinkering).

import { z } from 'zod';

// ---- Test counter (Step 2) ----------------------------------------------
// A throwaway shared number used to prove the live connection works.
// Who can see it: everyone connected.

/** Client → server: "please add one to the counter". Carries no data. */
export const CounterIncrementSchema = z.object({}).strict();
export type CounterIncrement = z.infer<typeof CounterIncrementSchema>;

/** Server → clients: the counter's current value. */
export const CounterStateSchema = z.object({
  value: z.number().int().nonnegative(),
});
export type CounterState = z.infer<typeof CounterStateSchema>;

// ---- Event maps ----------------------------------------------------------
// These tell TypeScript which messages exist in each direction, so a typo in
// an event name or a wrong payload is caught before the code ever runs.

export interface ClientToServerEvents {
  'counter:increment': (payload: CounterIncrement) => void;
}

export interface ServerToClientEvents {
  'counter:update': (payload: CounterState) => void;
}
