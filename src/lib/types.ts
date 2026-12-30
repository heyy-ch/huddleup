export type GameId =
  | 'sudoku'
  | 'tictactoe'
  | 'connect4'
  | 'wordsprint'
  | 'memory'
  | 'minesweeper'
  | 'rps'
  | 'stopclock'
  | 'stroop';

export type GameCategory = 'puzzle' | 'duel' | 'reflex';

export interface GameMeta {
  id: GameId;
  name: string;
  shortName: string;
  emoji: string;
  category: GameCategory;
  description: string;
  rules: string;
  durationSec: number;
  isDuel: boolean;
}

export type TournamentMode = 'gauntlet' | 'bracket';

export type RoomPhase =
  | 'lobby'
  | 'countdown'
  | 'playing'
  | 'round_results'
  | 'podium';

export interface Player {
  id: string;
  name: string;
  avatar: string;
  score: number;
  roundScore: number;
  isHost: boolean;
  eliminated: boolean;
  joinedAt: number;
  lastSeenAt: number;
}

export interface TicTacToeState {
  board: Array<'X' | 'O' | null>;
  xQueue: number[];
  oQueue: number[];
  turn: 'X' | 'O';
  scores: { X: number; O: number };
  roundNumber: number;
}

export interface Connect4State {
  board: Array<Array<'R' | 'Y' | null>>; // 6 rows x 7 cols
  turn: 'R' | 'Y';
  lastMove?: { row: number; col: number };
}

export interface RpsState {
  round: number;
  maxRounds: number;
  p1Pick: 'rock' | 'paper' | 'scissors' | null;
  p2Pick: 'rock' | 'paper' | 'scissors' | null;
  scores: { p1: number; p2: number };
  lastOutcome: string | null;
}

export type DuelState = TicTacToeState | Connect4State | RpsState;

export interface Match {
  id: string;
  player1Id: string;
  player2Id: string | null; // null = bye
  winnerId: string | null;
  isDraw?: boolean;
  status: 'active' | 'finished';
  gameId: GameId;
  turnStartedAt: number;
  state: DuelState | null;
}

export interface Submission {
  playerId: string;
  score: number;
  timeMs: number;
  detail: string;
  finished: boolean;
  updatedAt: number;
}

export interface BracketRoundSummary {
  roundIndex: number;
  gameId: GameId;
  matches: Array<{
    player1Id: string;
    player2Id: string | null;
    winnerId: string | null;
    isDraw?: boolean;
  }>;
}

export interface RoomState {
  code: string;
  version: number;
  mode: TournamentMode;
  phase: RoomPhase;
  playlist: GameId[];
  currentRoundIndex: number;
  countdownEndsAt: number;
  roundStartedAt: number;
  roundEndsAt: number;
  seed: number;
  players: Record<string, Player>;
  matches: Match[];
  submissions: Record<string, Submission>;
  bracketHistory: BracketRoundSummary[];
  pastPairings: string[]; // "idA:idB" sorted pairs to avoid repeat Swiss matchups
  createdAt: number;
}
