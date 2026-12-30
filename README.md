# HuddleUp — Quick Games with Your Team

**HuddleUp** is a mobile-first, browser-based multiplayer game hub built for team coffee breaks and whole-office tournaments. Coworkers join from their own phones with a 4-letter room code or QR code—no app install or sign-up needed.

## The 9-Game Lineup

All games are tuned to finish in **25–75 seconds** so tournaments stay fast and energetic:

| Game | Type | Mechanic |
| :--- | :--- | :--- |
| **Speed Sudoku 6×6** | Shared-Seed Puzzle | Everyone solves the same 6×6 Sudoku board; fastest solve wins. |
| **Fading Tic-Tac-Toe** | 1v1 Duel | Max 3 marks per player—your 4th move removes your oldest. Zero draws! |
| **Connect 4 Blitz** | 1v1 Duel | Classic 7×6 drop-in strategy duel. |
| **Word Sprint** | Shared-Seed Puzzle | 5-letter word deduction race on a shared target word. |
| **Memory Grid** | Shared-Seed Puzzle | 4×4 emoji pair matching sprint; fewest moves + fastest time wins. |
| **Minesweeper Blitz** | Shared-Seed Puzzle | 6×6 board with 6 mines on an identical layout. |
| **RPS Showdown** | 1v1 Duel | Best-of-5 Rock-Paper-Scissors psychological battle. |
| **Stop the Clock** | All-Play Reflex | Timer hides after 1.5s; tap STOP as close to `5.00s` as possible. |
| **Color Clash** | All-Play Reflex | 30-second Stroop test—tap the *ink color*, not the word. |

---

## Small Team & Whole-Office Tournament Support

One **Tournament Room** supports two modes selectable by the host:

1. **Office Gauntlet (Default — 3 to 100+ players):**
   - Host picks a preset playlist (*Quick Coffee Break*, *Office Olympics*, *Full Arcade Medley*) or customizes any subset of the 9 games.
   - Everyone plays every round—nobody sits out.
   - For 1v1 duel games, the server auto-pairs players using **Swiss matchmaking** (sorted by cumulative score, avoiding repeat opponents, with automatic +100 pt byes for odd counts).
2. **Elimination Bracket:**
   - 1v1 knockout rounds until a single champion remains.
   - Eliminated players automatically transition into **Spectator Mode** to follow live matches.

---

## Architecture & Choices Made

- **Next.js 14 (App Router) + TypeScript + Tailwind CSS:** Single deployable full-stack app optimized for mobile portrait screens.
- **Vercel-Native Real-Time Sync (Adaptive Versioned Polling + Clock Offset):**
  - Vercel serverless functions do not host persistent WebSocket servers. Instead, the client polls `/api/rooms/[code]?v=<version>` every `500ms` during active rounds (returning a tiny `unchanged: true` payload when nothing changed) and computes `serverNow - Date.now()` so countdowns stay synchronized across phones.
  - This also works reliably behind strict corporate Wi-Fi/firewalls and survives mobile screen locks.
- **Dual-Mode Room Store (`src/lib/store.ts`):**
  - **Local Development:** Uses an in-memory `Map` with zero configuration.
  - **Production (Vercel):** Automatically uses **Upstash Redis / Vercel KV** (`UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`) with a 6-hour room TTL so state persists across serverless instances.
- **Deterministic Shared Seeds (`src/lib/games/rng.ts`):**
  - Puzzle games use a seeded PRNG (`mulberry32`) from `room.seed` so every player's phone generates the exact same Sudoku, Minesweeper, Memory, and Word Sprint challenge without sending large board payloads.

---

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` on your computer and phone (on the same network) to test!

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the project into **Vercel**.
3. Add a free **Upstash Redis** integration from the Vercel Marketplace (sets `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` automatically).
4. Deploy!
