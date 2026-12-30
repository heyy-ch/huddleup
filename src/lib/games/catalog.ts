import { GameId, GameMeta } from '../types';

export const GAME_CATALOG: Record<GameId, GameMeta> = {
  sudoku: {
    id: 'sudoku',
    name: 'Speed Sudoku 6×6',
    shortName: 'Sudoku',
    emoji: '🔢',
    category: 'puzzle',
    description: 'Mini 6×6 Sudoku race on the exact same board.',
    rules: 'Fill every row, column, and 2×3 box with digits 1–6. Fastest solve wins!',
    durationSec: 75,
    isDuel: false,
  },
  tictactoe: {
    id: 'tictactoe',
    name: 'Fading Tic-Tac-Toe',
    shortName: 'Tic-Tac-Toe',
    emoji: '❌',
    category: 'duel',
    description: 'Zero-draw Tic-Tac-Toe: max 3 marks per player!',
    rules: 'Place your 4th mark and your oldest disappears. Best of 3 rounds wins the duel.',
    durationSec: 60,
    isDuel: true,
  },
  connect4: {
    id: 'connect4',
    name: 'Connect 4 Blitz',
    shortName: 'Connect 4',
    emoji: '🔴',
    category: 'duel',
    description: 'Classic 7×6 drop-in strategy duel.',
    rules: 'Connect 4 discs horizontally, vertically, or diagonally before your opponent.',
    durationSec: 75,
    isDuel: true,
  },
  wordsprint: {
    id: 'wordsprint',
    name: 'Word Sprint',
    shortName: 'Word Sprint',
    emoji: '🔤',
    category: 'puzzle',
    description: '5-letter word deduction race with shared target.',
    rules: 'Guess the secret 5-letter word in up to 6 tries. Fewer guesses & faster time = more points.',
    durationSec: 70,
    isDuel: false,
  },
  memory: {
    id: 'memory',
    name: 'Memory Grid',
    shortName: 'Memory',
    emoji: '🃏',
    category: 'puzzle',
    description: '4×4 emoji pair matching sprint.',
    rules: 'Flip and match all 8 pairs. Fewer moves and faster clear earns top points.',
    durationSec: 55,
    isDuel: false,
  },
  minesweeper: {
    id: 'minesweeper',
    name: 'Minesweeper Blitz',
    shortName: 'Minesweeper',
    emoji: '💣',
    category: 'puzzle',
    description: '6×6 minesweeper race with identical mine layout.',
    rules: 'Reveal safe tiles without hitting the 6 mines. Clear the board or survive with the most safe tiles!',
    durationSec: 65,
    isDuel: false,
  },
  rps: {
    id: 'rps',
    name: 'RPS Showdown',
    shortName: 'RPS',
    emoji: '✊',
    category: 'duel',
    description: 'Best-of-5 Rock-Paper-Scissors psychological battle.',
    rules: 'Pick fast! First to 3 round wins (or leader after 5 rounds) takes the match.',
    durationSec: 45,
    isDuel: true,
  },
  stopclock: {
    id: 'stopclock',
    name: 'Stop the Clock',
    shortName: 'Stop Clock',
    emoji: '⏱️',
    category: 'reflex',
    description: 'Blind timing test: hit exactly 5.00 seconds.',
    rules: 'The timer hides after 1.5s. Tap STOP as close to 5.00s as humanly possible!',
    durationSec: 25,
    isDuel: false,
  },
  stroop: {
    id: 'stroop',
    name: 'Color Clash',
    shortName: 'Color Clash',
    emoji: '🎨',
    category: 'reflex',
    description: '30-second Stroop reflex sprint.',
    rules: 'Tap the INK COLOR of the word, not what the word says! Streaks multiply your score.',
    durationSec: 35,
    isDuel: false,
  },
};

export const ALL_GAME_IDS: GameId[] = Object.keys(GAME_CATALOG) as GameId[];

export const PRESET_PLAYLISTS: Array<{
  id: string;
  label: string;
  subtitle: string;
  games: GameId[];
}> = [
  {
    id: 'quick',
    label: 'Quick Coffee Break (3)',
    subtitle: '~3 mins • Tic-Tac-Toe, Stop Clock, Sudoku',
    games: ['tictactoe', 'stopclock', 'sudoku'],
  },
  {
    id: 'olympics',
    label: 'Office Olympics (5)',
    subtitle: '~6 mins • Mix of puzzles, duels & reflexes',
    games: ['sudoku', 'tictactoe', 'wordsprint', 'connect4', 'stroop'],
  },
  {
    id: 'full',
    label: 'Full Arcade Medley (All 9)',
    subtitle: '~10 mins • Every game in the platform',
    games: ALL_GAME_IDS,
  },
];

export const AVATARS = [
  '🦊', '🐼', '🐸', '🦁', '🐙', '🦄', '🐝', '🐧',
  '🐯', '🐨', '🦉', '🦈', '🦖', '🚀', '⚡', '🎯',
];
