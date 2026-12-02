import type { CommandInput, CommandName } from '@ur/shared/types';
import type { Tx } from '../tx.ts';

/** A command handler changes the game through the transaction and may return data for the reply. */
export type Handler<K extends CommandName> = (tx: Tx, input: CommandInput<K>) => Record<string, unknown> | void;

export type HandlerMap = { [K in CommandName]?: Handler<K> };
