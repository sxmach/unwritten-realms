// Shared types for messages between server and client.
// From Step 2 on, every socket message also gets a Zod schema here.

/** What the server's GET /api/health endpoint returns. */
export interface HealthResponse {
  ok: true;
  serverTime: string;
}
