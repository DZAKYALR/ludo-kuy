
export enum PlayerColor {
  Red = 'RED',
  Green = 'GREEN',
  Yellow = 'YELLOW',
  Blue = 'BLUE'
}

export enum PowerUpType {
  ROCKET = 'ROCKET',      // Move forward random steps
  SHIELD = 'SHIELD',      // Protection from 1 kill
  TRAP = 'TRAP',          // Skip next turn (Freeze)
  DOUBLE = 'DOUBLE',      // Next roll is x2
  SWAP = 'SWAP',          // Swap with random opponent
  DICE_PLUS = 'DICE_PLUS', // Free Roll
  TELEPORT = 'TELEPORT',   // Jump to random spot
  SHIELD_BREAKER = 'SHIELD_BREAKER', // Remove opponent shields
  REVERSE = 'REVERSE',     // Opponent moves backwards next turn
  EXTRA_KILL = 'EXTRA_KILL', // Bonus steps on next kill
  MAGNET = 'MAGNET',       // Pull opponents closer
  SAFE_BOOST = 'SAFE_BOOST' // Jump forward
}

export enum BoardTheme {
  CLASSIC = 'CLASSIC',
  WOOD = 'WOOD',
  NEON = 'NEON',
  PAPER = 'PAPER',
  MIDNIGHT = 'MIDNIGHT',
  SPACE = 'SPACE',
  CANDY = 'CANDY'
}

export enum PawnTheme {
  STANDEE = 'STANDEE',       // Standard Body
  STANDEE_FACE = 'STANDEE_FACE', // Wide Face
  STANDEE_TALL = 'STANDEE_TALL', // Large/Tall Body
  STANDEE_BIG = 'STANDEE_BIG',   // Extra large standee
  MARBLE = 'MARBLE',   
  PIN = 'PIN',         
  VOXEL = 'VOXEL',     
  HOLO = 'HOLO',
  RING = 'RING',
  GEM = 'GEM'
}

export interface Player {
  id: number;
  color: PlayerColor;
  name: string;
  hex: string;
  emotes: {
      idle: string | null;
      happy: string | null;
      sad: string | null;
      mad: string | null;
      boss?: string | null;
      cameos?: (string | null)[];
  };
  pawns: number[]; 
  pawnEffects: {
      isShielded: boolean; 
      frozenTurns: number; // 0 = not frozen, >0 = turns remaining
  }[]; 
  hasDoubleStep: boolean; 
  isReversed: boolean; 
  hasExtraKillBuff: boolean; 
  finishedPawns: number;
  rank: number;
  stats: {
    kills: number;
    wins: number;
  };
}

export interface GameSettings {
  limitTripleSix: boolean;
  sixMoreTurn: boolean; // NEW: Roll again on 6
  movementStyle: 'STEP' | 'HOP';
  diceMode: DiceMode;
  disablePawnIdleAnim: boolean;
  enableCameo: boolean;
  disablePowerUpAnim: boolean;
  sfxEnabled: boolean;
  backsoundEnabled: boolean;
  diceRollSound: 'chip' | 'tap';
  activePowerUps: PowerUpType[]; 
  boardColor: string;
  boardBackground: string | null;
  bgmUrl: string;
  bgmVolume: number;
  bgmCustomName: string | null;
  allowKillStacked: boolean;
  theme: BoardTheme;
  pawnTheme: PawnTheme;
  disablePawnEmotes: boolean; 
  // Advanced Config
  freezeDuration: number;
  rocketMin: number;
  rocketMax: number;
  safeBoost: number;
}

export interface GameState {
  players: Player[];
  currentPlayerIndex: number;
  diceValue: number | null;
  diceRolled: boolean;
  waitingForMove: boolean;
  gameStarted: boolean;
  winner: Player | null;
  turnLog: string[];
  settings: GameSettings;
  consecutiveSixes: number;
  boardPowerUps: Record<number, PowerUpType>; 
}

export interface Coordinate {
  x: number;
  y: number;
}

export type DiceMode = 'AUTO' | 'MANUAL';

export interface LeaderboardEntry {
  name: string;
  wins: number;
  kills: number;
  score: number;
  lastPlayed: string;
}
