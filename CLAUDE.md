# CLAUDE.md — The Unwritten Realms (अनलिखे लोक)

Read this file at the start of every session. It is the standing brief for building this project.

## What this is

An online multiplayer tabletop RPG set in a dark, folklore-first fantasy version of the Indian subcontinent, influenced by D&D.

- The **DM** runs the game from a **laptop** browser (the DM console).
- **Players** join by scanning a **QR code** and play in their **phone browser**. No app install, no player accounts.
- The laptop runs the game server. A **Cloudflare Tunnel** exposes it to the players' phones.
- The design must allow cloud hosting later without rewriting game logic.

## Source of truth

- **`docs/GDD.md`** is the Game Design Document. Every game rule comes from it.
- **`docs/BUILD_PLAN.md`** is the step-by-step build order. Work on one step at a time, in order.
- **Never invent a game rule.** If the GDD doesn't cover something, stop and ask Sai. Don't guess.
- Names of classes, ancestries, attributes, coins and months are provisional. Keep them in content files (`shared/content/`), never hard-coded in logic, so they can be renamed in one place.

## Working with Sai

Sai is a visual designer and creative-computation student who is still building programming skills.

- Work in **small steps**. Finish one build step, show how to test it, then stop and wait.
- After each step, explain **in plain language** what you built, which files changed, and how to try it (exact commands, and what to click on the laptop and phone).
- Explain new concepts briefly when they first appear (for example "a WebSocket keeps a live connection open so the server can push updates").
- Ask before adding a new dependency, changing the folder structure or changing the database schema.
- Prefer clear, readable code over clever code. Comment the *why*, not the *what*.
- If a step turns out bigger than expected, split it and say so.

## Tech stack (locked)

| Layer | Choice |
|---|---|
| Language | TypeScript everywhere |
| Client | React + Vite, Tailwind CSS |
| Server | Node.js (LTS) + Express |
| Real-time | Socket.IO |
| Database | SQLite via `better-sqlite3`, with Drizzle ORM |
| Validation | Zod (every message from a client is validated) |
| Tests | Vitest |
| QR codes | `qrcode` (server generates; client shows) |
| Tunnel | `cloudflared` (quick tunnel for development) |
| Repo layout | npm workspaces: `client/`, `server/`, `shared/` |

## Architecture rules (non-negotiable)

1. **Server-authoritative.** The server holds the true game state. Clients send *intents* ("I want to attack", "roll Stealth"); the server validates, resolves and broadcasts results. A client never decides an outcome.
2. **All dice are rolled on the server** (unless the DM has enabled physical dice, in which case the player's typed result is recorded as player-entered).
3. **Rules live in `shared/rules/` as pure functions** (no I/O, no randomness inside; pass the dice results in). This keeps them easy to test and lets the client preview rules without trusting them.
4. **Visibility filtering on the server.** Each client receives only what it may see. Secrets, private map layers, the DM's notes, character secrets, hidden reputation and other players' private journals must never be sent to a client that shouldn't see them. Every new feature must answer "who can see this?" and have a test for it.
5. **Event log.** Every state change is stored as an event (who, what, when, visibility). The current state is built from events plus periodic snapshots. This is how the world remembers, how DM overrides are recorded, and how the DM can rewind time.
6. **The DM can override anything.** Every automated value (HP, rolls, results, time, clocks) has a DM override path, and overrides are logged.
7. **AI is optional and DM-only.** Nothing in core gameplay may depend on an AI API. (AI is not part of Version 1.)
8. **Mobile first for players.** Player screens are designed for a 375 px wide phone first. The DM console is designed for a laptop.
9. **Reconnect safely.** A phone that drops or reloads must return to the same state without losing anything.
10. **Hosting-agnostic.** No laptop-specific paths in game logic. Configuration comes from environment variables (`.env`), with an `.env.example` committed and `.env` never committed.

## Folder structure

```
unwritten-realms/
  CLAUDE.md
  docs/            GDD.md, BUILD_PLAN.md
  shared/
    rules/         pure rules functions + tests
    content/       classes, ancestries, origins, skills, items (JSON/TS data)
    types/         shared types and Zod schemas for socket messages
  server/
    src/           Express app, Socket.IO handlers, persistence, visibility
    data/          SQLite database file (git-ignored)
  client/
    src/
      dm/          DM console (laptop)
      player/      player app (phone)
      ui/          shared components and the manuscript theme
```

## Conventions

- Socket event names: `domain:action` (for example `session:join`, `roll:request`, `action:submit`).
- Every socket payload has a Zod schema in `shared/types/`.
- Run `npm test` before saying a step is done. Rules and visibility code always get tests.
- Commit at the end of each build step with a message naming the step (for example `Step 5: player join and reconnect`).
- Visual direction: illuminated manuscript and Indian miniature painting; aged parchment, charcoal, muted gold, restrained vermilion; dark mode by default. Devanagari font: Noto Serif Devanagari or Tiro Devanagari Hindi. Numbers and rules text use a clear modern sans-serif.

## Key game facts to remember (details in the GDD)

- Core roll: d20 + attribute modifier + proficiency vs a DC. Advantage and disadvantage use two d20s.
- Routine checks: pass/fail + natural 20/1. Risky checks: graded bands (exceptional / success / success at a cost / failure with a consequence). The DM picks the cost.
- Attributes: Bala, Phurti, Dum, Buddhi, Soojh, Prabhav (Strength, Dexterity, Constitution, Intelligence, Wisdom, Charisma roles).
- Tracks on every character: HP, injuries, exhaustion 0–6, Focus, Corruption 0–10.
- Table charter: PvP defaults to **Off**.
- Version 1 covers levels 1–5. Factions, routes, rumours and time skips are Version 1.5.
