import { createServer, type Server as HttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, CounterState, ServerToClientEvents } from '@ur/shared/types';
import { attachRealtime, type GameIo } from './realtime.ts';

type TestClient = Socket<ServerToClientEvents, ClientToServerEvents>;

// Each test gets a fresh server on a random free port, with no Vite and no web pages.
let httpServer: HttpServer;
let io: GameIo;
let url: string;
const clients: TestClient[] = [];

beforeEach(async () => {
  httpServer = createServer();
  io = attachRealtime(httpServer);
  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  url = `http://localhost:${(httpServer.address() as AddressInfo).port}`;
});

afterEach(async () => {
  clients.splice(0).forEach((c) => c.disconnect());
  await io.close();
});

/** Connect a client and wait for its first counter update (sent on connect). */
async function connectClient(): Promise<{ client: TestClient; first: CounterState }> {
  const client: TestClient = connect(url, { transports: ['websocket'], forceNew: true });
  clients.push(client);
  const first = await nextUpdate(client);
  return { client, first };
}

function nextUpdate(client: TestClient): Promise<CounterState> {
  return new Promise((resolve) => client.once('counter:update', resolve));
}

describe('shared counter', () => {
  it('sends the current value to a screen as soon as it connects', async () => {
    const { first } = await connectClient();
    expect(first).toEqual({ value: 0 });
  });

  it('updates every connected screen when any one of them increments', async () => {
    const a = await connectClient();
    const b = await connectClient();

    const aSees = nextUpdate(a.client);
    const bSees = nextUpdate(b.client);
    a.client.emit('counter:increment', {});

    expect(await aSees).toEqual({ value: 1 });
    expect(await bSees).toEqual({ value: 1 });
  });

  it('gives a screen that connects later the latest value', async () => {
    const a = await connectClient();
    const update = nextUpdate(a.client);
    a.client.emit('counter:increment', {});
    await update;

    const late = await connectClient();
    expect(late.first).toEqual({ value: 1 });
  });

  it('ignores a message that fails validation', async () => {
    const a = await connectClient();

    // A malformed message (extra data the schema doesn't allow) must change nothing.
    // The cast stands in for a misbehaving client that ignores our types.
    a.client.emit('counter:increment', { value: 999 } as never);
    // Then a valid one, to prove the counter went from 0 to 1 and not further.
    const update = nextUpdate(a.client);
    a.client.emit('counter:increment', {});

    expect(await update).toEqual({ value: 1 });
  });
});
