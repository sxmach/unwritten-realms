# The Unwritten Realms — Version 1 Build Plan

Build one step at a time, in order. Each step ends with something you can **see and test**, then a commit. Don't start the next step until the current one passes its "Done when" check.

Game content (class abilities, the starting region, enemies) is written in parallel. Until it's ready, the code uses clearly marked placeholder content in `shared/content/`.

---

## Stage A — Foundations: a live connection between laptop and phone

**Step 0. Install the tools** (once, on the laptop)
- Node.js LTS, Git, VS Code, Claude Code, and `cloudflared`.
- Done when: `node -v`, `git --version` and `cloudflared --version` all print versions.

**Step 1. Project skeleton**
- npm workspaces with `client/`, `server/`, `shared/`; TypeScript, Vite, Tailwind, Express, Vitest set up; one command (`npm run dev`) starts everything.
- Done when: the laptop browser shows a placeholder DM page and a placeholder player page, and `npm test` runs one sample test.

**Step 2. Real-time connection**
- Socket.IO between client and server. A shared test counter: a button on any screen increments it, and every connected screen updates instantly.
- Done when: two browser windows stay in sync.

**Step 3. Storage and the event log**
- SQLite + Drizzle. Tables for campaigns, sessions, players, characters and events. Every state change is written as an event; state rebuilds correctly after a server restart.
- Done when: the counter survives restarting the server.

**Step 4. DM login, campaign and session**
- DM password (set in `.env`, stored hashed). The DM creates a campaign and opens a session. The console shows a QR code and a short session code.
- Done when: only the DM password opens the console, and an open session shows its QR code.

**Step 5. Player join and reconnect**
- Scanning the QR code opens the player app; the player types a display name. The phone stores a device token so a reload rejoins automatically. The DM sees a live roster and can kick a player or lock the session.
- Done when: reloading the phone returns the player to the same session.

**Step 6. Play on real phones**
- Run a `cloudflared` quick tunnel; the QR code uses the public tunnel address.
- Done when: a real phone on mobile data joins the session.

**Step 7. Visibility layer**
- The server filters state per viewer (DM, each player). Add a DM-only note and a player-private note as test data.
- Done when: tests prove a player never receives the DM-only note or another player's private note.

## Stage B — Characters and the core roll

**Step 8. Rules engine core** (`shared/rules/`)
- Attribute modifiers, proficiency bonus by level, d20 checks, advantage and disadvantage, routine results with natural 20/1, risky graded bands with the natural 20/1 shift. Server-side dice service.
- Done when: unit tests cover every band and edge case.

**Step 9. Character model and sheet (read-only)**
- Character data: attributes, skills, proficiencies, HP, injuries, exhaustion, Focus, Corruption, inventory and secret. A phone character sheet with the themed attribute names, Devanagari labels and English subtitles.
- Done when: a seeded test character displays correctly on a phone.

**Step 10. Character creation**
- Phone flow: ancestry → origin → class → attributes (27-point buy or standard array) → skills → equipment → personal details and secret. The DM can turn rare ancestries on or off. The character gets a 4-digit PIN for reclaiming it on a new device.
- Done when: a new player can create a character from scratch on a phone, and the DM sees it.

**Step 11. Dice and roll requests**
- The DM asks a player for a check (skill, DC, routine or risky). The player taps to roll. The server rolls, and everyone sees an animated result with its band. Option for physical dice.
- Done when: a DM-requested Stealth check works end to end.

**Step 12. Actions**
- Player Act tab: standard action buttons plus a free-form text box. Typed actions go to the DM's action queue: approve (set check, DC, routine or risky), or reject with a reason. Approved actions resolve through the rules engine. Basic cost library for "success at a cost" and "failure with a consequence".
- Done when: "I climb the temple to take the statue's eye" can be submitted, approved as a risky check and resolved.

**Step 13. Secret actions and private messages**
- Secret toggle on actions and notes. The DM can ask a player for a roll without saying why.
- Done when: tests prove secret actions and their results reach only the actor and the DM.

## Stage C — Harm, magic and gear

**Step 14. Health tracks and rest**
- HP, injuries (minor, serious, permanent), exhaustion 0–6 with its effects, Focus, Corruption with Marks at 3/6/9 and the DM-villain hand-over at 10. Short and long rests. Dying and death saves.
- Done when: a character can drop to 0 HP, take an injury, make death saves and be stabilised.

**Step 15. Inventory and money**
- Slot-based inventory grid (10 + Bala modifier), stacking, equipped slots, Burdened state, copper/silver/gold.
- Done when: going over the slot limit marks the character Burdened.

**Step 16. Journal and event log views**
- Player journal: session log, quests, personal, party and secret notes, favours owed. DM view of the full event log.
- Done when: events from the session appear in the right journals with the right visibility.

**Step 17. Table charter**
- Session-zero screen: PvP (default Off), secret actions, each player's private consent setting, lines and veils, and an anonymous pause button on every phone.
- Done when: with PvP Off, the server rejects a player action that targets another player's character.

## Stage D — World and combat

**Step 18. Map**
- Painted map image with place pins. Party layer; the DM reveals places with an ink-wash fog reveal. The DM's view shows everything.
- Done when: the DM reveals a place and it appears on every player's map.

**Step 19. Calendar**
- In-game calendar (12 × 30 days, three seasons). The DM advances it manually or enters travel time; rest and training advance it automatically.
- Done when: a long rest moves the calendar forward by 8 hours.

**Step 20. Tactical combat**
- Square grid (1 square = 1.5 m) with tokens. Initiative (d20 + Phurti), turn order, Move / Action / Minor / Reaction, attacks against AC, damage, crits that inflict injuries, status effects with durations. Tap-to-move on phones.
- Done when: a full fight between two players and three enemies runs to the end.

**Step 21. Narrative mode**
- Switch a scene between narrative and tactical. In narrative mode, contested and group checks run without a grid.
- Done when: a scene switches modes without losing state.

**Step 22. DM overrides everywhere**
- Edit any value, roll or result from the console; every override is logged in the event log.
- Done when: an override shows up in the log with who, what and when.

## Stage E — Finish and playtest

**Step 23. Visual pass**
- Manuscript and miniature-painting theme across the DM console and the player app; dark mode; Devanagari typography; accessibility check (contrast, tap target size).
- Done when: every Version 1 screen uses the theme and passes the contrast check.

**Step 24. Playtest**
- A real session with 3–5 players. Record bugs and design problems; fix the critical ones.
- Done when: a full session runs without a server restart.

---

### Later (not Version 1)
- **Version 1.5:** route network with travel events, private map layers and rumours, factions with clocks and reputation, time skips, seasons, Paths and Disciplines, levels 6–12, milestone library.
- **Version 2:** approved procedural generation, optional AI panel for the DM, cloud hosting, Hindi localisation.
