import { GAME_CATALOG } from './games/catalog';
import {
  Connect4State,
  DuelState,
  GameId,
  Match,
  Player,
  RoomState,
  RpsState,
  TicTacToeState,
} from './types';

const COUNTDOWN_MS = 3500;

export function createInitialDuelState(gameId: GameId): DuelState | null {
  if (gameId === 'tictactoe') {
    return {
      board: Array(9).fill(null),
      xQueue: [],
      oQueue: [],
      turn: 'X',
      scores: { X: 0, O: 0 },
      roundNumber: 1,
    } satisfies TicTacToeState;
  }
  if (gameId === 'connect4') {
    return {
      board: Array.from({ length: 6 }, () => Array(7).fill(null)),
      turn: 'R',
    } satisfies Connect4State;
  }
  if (gameId === 'rps') {
    return {
      round: 1,
      maxRounds: 5,
      p1Pick: null,
      p2Pick: null,
      scores: { p1: 0, p2: 0 },
      lastOutcome: null,
    } satisfies RpsState;
  }
  return null;
}

function pairKey(a: string, b: string): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

export function buildMatchesForRound(
  room: RoomState,
  gameId: GameId
): Match[] {
  const activePlayers = Object.values(room.players).filter(
    (p) => !p.eliminated
  );

  // Sort by score descending, with random tie-break
  const sorted = [...activePlayers].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return Math.random() - 0.5;
  });

  const used = new Set<string>();
  const matches: Match[] = [];
  const pastSet = new Set(room.pastPairings);

  for (let i = 0; i < sorted.length; i++) {
    const p1 = sorted[i];
    if (used.has(p1.id)) continue;
    used.add(p1.id);

    // Find best opponent not yet paired this round, preferring someone not played before
    let opponent: Player | null = null;
    for (let j = i + 1; j < sorted.length; j++) {
      const candidate = sorted[j];
      if (used.has(candidate.id)) continue;
      if (!pastSet.has(pairKey(p1.id, candidate.id))) {
        opponent = candidate;
        break;
      }
    }
    if (!opponent) {
      for (let j = i + 1; j < sorted.length; j++) {
        const candidate = sorted[j];
        if (!used.has(candidate.id)) {
          opponent = candidate;
          break;
        }
      }
    }

    if (opponent) {
      used.add(opponent.id);
      room.pastPairings.push(pairKey(p1.id, opponent.id));
      matches.push({
        id: `m-${room.currentRoundIndex}-${matches.length + 1}`,
        player1Id: p1.id,
        player2Id: opponent.id,
        winnerId: null,
        status: 'active',
        gameId,
        turnStartedAt: Date.now(),
        state: createInitialDuelState(gameId),
      });
    } else {
      // Bye
      matches.push({
        id: `m-${room.currentRoundIndex}-${matches.length + 1}`,
        player1Id: p1.id,
        player2Id: null,
        winnerId: p1.id,
        status: 'finished',
        gameId,
        turnStartedAt: Date.now(),
        state: null,
      });
    }
  }

  return matches;
}

export function startRound(room: RoomState, roundIndex: number): RoomState {
  if (roundIndex >= room.playlist.length) {
    room.phase = 'podium';
    return room;
  }

  const activePlayers = Object.values(room.players).filter(
    (p) => !p.eliminated
  );
  if (room.mode === 'bracket' && activePlayers.length <= 1 && roundIndex > 0) {
    room.phase = 'podium';
    return room;
  }

  const gameId = room.playlist[roundIndex];
  const meta = GAME_CATALOG[gameId];
  const now = Date.now();

  room.currentRoundIndex = roundIndex;
  room.seed = Math.floor(Math.random() * 1_000_000_000) + 1;
  room.submissions = {};
  room.matches = [];

  for (const p of Object.values(room.players)) {
    p.roundScore = 0;
  }

  if (meta.isDuel || room.mode === 'bracket') {
    room.matches = buildMatchesForRound(room, gameId);
  }

  room.phase = 'countdown';
  room.countdownEndsAt = now + COUNTDOWN_MS;
  room.roundStartedAt = room.countdownEndsAt;
  room.roundEndsAt = room.countdownEndsAt + meta.durationSec * 1000;
  return room;
}

export function finalizeRound(room: RoomState): RoomState {
  if (room.phase !== 'playing') return room;

  const gameId = room.playlist[room.currentRoundIndex];
  const meta = GAME_CATALOG[gameId];
  const activePlayers = Object.values(room.players).filter(
    (p) => !p.eliminated
  );

  // 1. Score Duel matches
  if (meta.isDuel) {
    for (const m of room.matches) {
      if (m.status === 'active') {
        // Resolve by current tie-break scores on timer expiry
        if (m.gameId === 'tictactoe' && m.state) {
          const st = m.state as TicTacToeState;
          if (st.scores.X > st.scores.O) m.winnerId = m.player1Id;
          else if (st.scores.O > st.scores.X) m.winnerId = m.player2Id;
          else m.isDraw = true;
        } else if (m.gameId === 'rps' && m.state) {
          const st = m.state as RpsState;
          if (st.scores.p1 > st.scores.p2) m.winnerId = m.player1Id;
          else if (st.scores.p2 > st.scores.p1) m.winnerId = m.player2Id;
          else m.isDraw = true;
        } else {
          m.isDraw = true;
        }
        m.status = 'finished';
      }

      const p1 = room.players[m.player1Id];
      const p2 = m.player2Id ? room.players[m.player2Id] : null;

      if (!p2 && p1) {
        p1.roundScore = 100;
        p1.score += 100;
      } else if (p1 && p2) {
        if (m.isDraw || !m.winnerId) {
          p1.roundScore = 60;
          p2.roundScore = 60;
          p1.score += 60;
          p2.score += 60;
          // In bracket mode, break draw by higher cumulative score or p1
          if (room.mode === 'bracket') {
            m.winnerId = p1.score >= p2.score ? p1.id : p2.id;
            m.isDraw = false;
          }
        } else if (m.winnerId === p1.id) {
          p1.roundScore = 120;
          p2.roundScore = 25;
          p1.score += 120;
          p2.score += 25;
        } else {
          p2.roundScore = 120;
          p1.roundScore = 25;
          p2.score += 120;
          p1.score += 25;
        }

        if (room.mode === 'bracket' && m.winnerId) {
          const loserId = m.winnerId === p1.id ? p2.id : p1.id;
          if (room.players[loserId]) {
            room.players[loserId].eliminated = true;
          }
        }
      }
    }
  } else {
    // 2. Score All-Play / Puzzle / Reflex games
    const ranked = activePlayers
      .map((p) => ({
        player: p,
        sub: room.submissions[p.id],
      }))
      .sort((a, b) => {
        const sA = a.sub?.score ?? 0;
        const sB = b.sub?.score ?? 0;
        if (sB !== sA) return sB - sA;
        return (a.sub?.timeMs ?? 999999) - (b.sub?.timeMs ?? 999999);
      });

    const bonuses = [30, 20, 10];
    ranked.forEach((entry, idx) => {
      const base = entry.sub?.score ?? 0;
      const bonus = base > 0 && idx < 3 ? bonuses[idx] : 0;
      const total = base + bonus;
      entry.player.roundScore = total;
      entry.player.score += total;
    });

    // If bracket mode on a non-duel game, resolve 1v1 bracket pairs by submission score
    if (room.mode === 'bracket') {
      for (const m of room.matches) {
        if (!m.player2Id) {
          m.winnerId = m.player1Id;
          m.status = 'finished';
          continue;
        }
        const s1 = room.submissions[m.player1Id]?.score ?? 0;
        const s2 = room.submissions[m.player2Id]?.score ?? 0;
        const t1 = room.submissions[m.player1Id]?.timeMs ?? 999999;
        const t2 = room.submissions[m.player2Id]?.timeMs ?? 999999;

        const p1Wins = s1 !== s2 ? s1 > s2 : t1 <= t2;
        m.winnerId = p1Wins ? m.player1Id : m.player2Id;
        m.status = 'finished';
        const loserId = p1Wins ? m.player2Id : m.player1Id;
        if (room.players[loserId]) {
          room.players[loserId].eliminated = true;
        }
      }
    }
  }

  if (room.mode === 'bracket' && room.matches.length > 0) {
    room.bracketHistory.push({
      roundIndex: room.currentRoundIndex,
      gameId,
      matches: room.matches.map((m) => ({
        player1Id: m.player1Id,
        player2Id: m.player2Id,
        winnerId: m.winnerId,
        isDraw: m.isDraw,
      })),
    });
  }

  room.phase = 'round_results';
  return room;
}

export function advanceRoomIfTimerExpired(room: RoomState): boolean {
  const now = Date.now();
  let changed = false;

  if (room.phase === 'countdown' && now >= room.countdownEndsAt) {
    room.phase = 'playing';
    changed = true;
  }

  if (room.phase === 'playing') {
    const gameId = room.playlist[room.currentRoundIndex];
    const meta = GAME_CATALOG[gameId];
    const activePlayers = Object.values(room.players).filter(
      (p) => !p.eliminated
    );

    const allMatchesDone =
      meta.isDuel &&
      room.matches.length > 0 &&
      room.matches.every((m) => m.status === 'finished');

    const allSubmissionsDone =
      !meta.isDuel &&
      activePlayers.length > 0 &&
      activePlayers.every((p) => room.submissions[p.id]?.finished);

    if (now >= room.roundEndsAt || allMatchesDone || allSubmissionsDone) {
      finalizeRound(room);
      changed = true;
    }
  }

  return changed;
}

// ---------- Game Action Handlers ----------

const TTT_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkTttWinner(board: Array<'X' | 'O' | null>): 'X' | 'O' | null {
  for (const [a, b, c] of TTT_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return null;
}

function checkConnect4Winner(
  board: Array<Array<'R' | 'Y' | null>>
): 'R' | 'Y' | null {
  const rows = 6;
  const cols = 7;
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      for (const [dr, dc] of dirs) {
        let count = 1;
        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (
            nr >= 0 &&
            nr < rows &&
            nc >= 0 &&
            nc < cols &&
            board[nr][nc] === cell
          ) {
            count++;
          } else {
            break;
          }
        }
        if (count === 4) return cell;
      }
    }
  }
  return null;
}

export function applyDuelMove(
  room: RoomState,
  playerId: string,
  payload: { matchId: string; move: unknown }
): { ok: boolean; error?: string } {
  if (room.phase !== 'playing') {
    return { ok: false, error: 'Round is not active' };
  }
  const match = room.matches.find((m) => m.id === payload.matchId);
  if (!match || match.status !== 'active') {
    return { ok: false, error: 'Match not active' };
  }
  const isP1 = match.player1Id === playerId;
  const isP2 = match.player2Id === playerId;
  if (!isP1 && !isP2) {
    return { ok: false, error: 'Not in this match' };
  }

  if (match.gameId === 'tictactoe') {
    const st = match.state as TicTacToeState;
    const myMark = isP1 ? 'X' : 'O';
    if (st.turn !== myMark) return { ok: false, error: 'Not your turn' };

    const cellIdx = Number((payload.move as { index: number }).index);
    if (
      Number.isNaN(cellIdx) ||
      cellIdx < 0 ||
      cellIdx > 8 ||
      st.board[cellIdx] !== null
    ) {
      return { ok: false, error: 'Invalid cell' };
    }

    const queue = myMark === 'X' ? st.xQueue : st.oQueue;
    if (queue.length >= 3) {
      const oldest = queue.shift()!;
      st.board[oldest] = null;
    }
    st.board[cellIdx] = myMark;
    queue.push(cellIdx);

    const roundWinner = checkTttWinner(st.board);
    if (roundWinner) {
      st.scores[roundWinner] += 1;
      if (st.scores[roundWinner] >= 2) {
        match.winnerId =
          roundWinner === 'X' ? match.player1Id : match.player2Id;
        match.status = 'finished';
      } else {
        // Reset board for next round in best-of-3
        st.board = Array(9).fill(null);
        st.xQueue = [];
        st.oQueue = [];
        st.roundNumber += 1;
        st.turn = st.roundNumber % 2 === 1 ? 'X' : 'O';
      }
    } else {
      st.turn = myMark === 'X' ? 'O' : 'X';
    }
    match.turnStartedAt = Date.now();
    return { ok: true };
  }

  if (match.gameId === 'connect4') {
    const st = match.state as Connect4State;
    const myDisc = isP1 ? 'R' : 'Y';
    if (st.turn !== myDisc) return { ok: false, error: 'Not your turn' };

    const col = Number((payload.move as { col: number }).col);
    if (Number.isNaN(col) || col < 0 || col > 6) {
      return { ok: false, error: 'Invalid column' };
    }

    let targetRow = -1;
    for (let r = 5; r >= 0; r--) {
      if (st.board[r][col] === null) {
        targetRow = r;
        break;
      }
    }
    if (targetRow === -1) return { ok: false, error: 'Column full' };

    st.board[targetRow][col] = myDisc;
    st.lastMove = { row: targetRow, col };

    const winner = checkConnect4Winner(st.board);
    if (winner) {
      match.winnerId = winner === 'R' ? match.player1Id : match.player2Id;
      match.status = 'finished';
    } else {
      const boardFull = st.board[0].every((c) => c !== null);
      if (boardFull) {
        match.isDraw = true;
        match.status = 'finished';
      } else {
        st.turn = myDisc === 'R' ? 'Y' : 'R';
      }
    }
    match.turnStartedAt = Date.now();
    return { ok: true };
  }

  if (match.gameId === 'rps') {
    const st = match.state as RpsState;
    const pick = (payload.move as { pick: 'rock' | 'paper' | 'scissors' }).pick;
    if (!['rock', 'paper', 'scissors'].includes(pick)) {
      return { ok: false, error: 'Invalid pick' };
    }

    if (isP1) st.p1Pick = pick;
    if (isP2) st.p2Pick = pick;

    if (st.p1Pick && st.p2Pick) {
      const p1 = st.p1Pick;
      const p2 = st.p2Pick;
      if (p1 === p2) {
        st.lastOutcome = `Tie! Both picked ${p1}`;
      } else if (
        (p1 === 'rock' && p2 === 'scissors') ||
        (p1 === 'paper' && p2 === 'rock') ||
        (p1 === 'scissors' && p2 === 'paper')
      ) {
        st.scores.p1 += 1;
        st.lastOutcome = `${p1} beats ${p2}!`;
      } else {
        st.scores.p2 += 1;
        st.lastOutcome = `${p2} beats ${p1}!`;
      }

      if (st.scores.p1 >= 3 || st.scores.p2 >= 3 || st.round >= st.maxRounds) {
        if (st.scores.p1 > st.scores.p2) match.winnerId = match.player1Id;
        else if (st.scores.p2 > st.scores.p1) match.winnerId = match.player2Id;
        else match.isDraw = true;
        match.status = 'finished';
      } else {
        st.round += 1;
        st.p1Pick = null;
        st.p2Pick = null;
      }
    }
    return { ok: true };
  }

  return { ok: false, error: 'Unsupported duel game' };
}
