// Shared types for messages between server and client.

export * from './socket.ts';

/** What the server's GET /api/health endpoint returns. */
export interface HealthResponse {
  ok: true;
  serverTime: string;
}
