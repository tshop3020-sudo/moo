export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type ItemKind = 'pork_rind' | 'golden_rind' | 'chili' | 'hot_wok';

export interface FallingItem {
  id: number;
  kind: ItemKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  rotationSpeed: number;
  wobblePhase: number;
  scale: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'circle' | 'spark' | 'crumb';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  outline: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface PlayerRank {
  title: string;
  description: string;
  tier: 'legend' | 'master' | 'pro' | 'rookie';
}

export interface HighScoreEntry {
  id: string;
  playerName: string;
  score: number;
  caughtCount: number;
  rankTitle: string;
  playedAt: string;
  reachedBonus: boolean;
}

export interface HudSnapshot {
  score: number;
  timeLeft: number;
  lives: number;
  maxLives: number;
  caughtCount: number;
  goldenCount: number;
  hitsTaken: number;
  combo: number;
  bonusTriggered: boolean;
  goldenRushRemaining: number;
  endReason: 'TIME_UP' | 'OUT_OF_LIVES' | null;
}
