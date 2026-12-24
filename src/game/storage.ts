import { HighScoreEntry } from '../types/game';
import { MAX_HIGH_SCORES, STORAGE_KEY_PLAYER_NAME, STORAGE_KEY_SCORES } from './constants';

export function loadHighScores(): HighScoreEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SCORES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is HighScoreEntry =>
          item &&
          typeof item.id === 'string' &&
          typeof item.playerName === 'string' &&
          typeof item.score === 'number'
      )
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_HIGH_SCORES);
  } catch {
    return [];
  }
}

export function saveHighScore(entry: HighScoreEntry): HighScoreEntry[] {
  const existing = loadHighScores();
  const updated = [...existing, entry]
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_HIGH_SCORES);
  try {
    window.localStorage.setItem(STORAGE_KEY_SCORES, JSON.stringify(updated));
  } catch {
    // Ignore storage quota issues
  }
  return updated;
}

export function clearHighScores(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY_SCORES);
  } catch {
    // Ignore
  }
}

export function loadSavedPlayerName(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY_PLAYER_NAME) || '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_PLAYER_NAME, name.trim());
  } catch {
    // Ignore
  }
}
