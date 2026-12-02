// Every change to the game is recorded as a list of small operations ("ops") on
// the state, such as "set characters.c1.hp to 7". Replaying the same ops always
// gives the same state, which is how the game rebuilds itself after a restart:
// load the latest snapshot, then replay every event recorded after it.
// Dice are rolled *before* ops are written, so the rolled numbers are in the ops.

export type Path = (string | number)[];

export type Op =
  | { op: 'set'; path: Path; value: unknown }
  | { op: 'push'; path: Path; value: unknown }
  | { op: 'delete'; path: Path }
  | { op: 'trim'; path: Path; keepLast: number };

type Container = Record<string | number, unknown>;

function parentOf(root: unknown, path: Path): Container {
  let node = root as Container;
  for (const key of path.slice(0, -1)) {
    const next = node[key];
    if (next === undefined || next === null || typeof next !== 'object') {
      throw new Error(`Bad path ${path.join('.')}: ${String(key)} is missing`);
    }
    node = next as Container;
  }
  return node;
}

function at(root: unknown, path: Path): unknown {
  return path.reduce<unknown>((node, key) => (node as Container)?.[key], root);
}

/** Apply one op to the state, changing it in place. */
export function applyOp(state: unknown, op: Op): void {
  switch (op.op) {
    case 'set': {
      const parent = parentOf(state, op.path);
      // Copy the value so later changes to it can't leak into the recorded op.
      parent[op.path[op.path.length - 1]!] = structuredClone(op.value);
      return;
    }
    case 'push': {
      const list = at(state, op.path);
      if (!Array.isArray(list)) throw new Error(`Bad push path ${op.path.join('.')}`);
      list.push(structuredClone(op.value));
      return;
    }
    case 'delete': {
      const parent = parentOf(state, op.path);
      const key = op.path[op.path.length - 1]!;
      if (Array.isArray(parent)) parent.splice(Number(key), 1);
      else delete parent[key];
      return;
    }
    case 'trim': {
      const list = at(state, op.path);
      if (!Array.isArray(list)) throw new Error(`Bad trim path ${op.path.join('.')}`);
      if (list.length > op.keepLast) list.splice(0, list.length - op.keepLast);
      return;
    }
  }
}

export function applyOps(state: unknown, ops: Op[]): void {
  for (const op of ops) applyOp(state, op);
}
