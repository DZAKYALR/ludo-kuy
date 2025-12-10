import { LeaderboardEntry, GameState } from '../types';

const LB_KEY = 'ludo_leaderboard';
const GAME_KEY = 'ludo_autosave';

export const getLeaderboard = (): LeaderboardEntry[] => {
  try {
    const data = localStorage.getItem(LB_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

export const saveGameResult = (winnerName: string, kills: number) => {
  const current = getLeaderboard();
  const existing = current.find(e => e.name === winnerName);
  
  if (existing) {
    existing.wins += 1;
    existing.kills += kills;
    existing.score += 100 + (kills * 10); // 100 per win, 10 per kill
    existing.lastPlayed = new Date().toISOString();
  } else {
    current.push({
      name: winnerName,
      wins: 1,
      kills: kills,
      score: 100 + (kills * 10),
      lastPlayed: new Date().toISOString()
    });
  }
  
  // Sort by score
  current.sort((a, b) => b.score - a.score);
  
  localStorage.setItem(LB_KEY, JSON.stringify(current));
};

export const saveCurrentGame = (state: GameState) => {
    try {
        localStorage.setItem(GAME_KEY, JSON.stringify(state));
    } catch (e) {
        console.error("Failed to save game", e);
    }
};

export const loadCurrentGame = (): GameState | null => {
    try {
        const data = localStorage.getItem(GAME_KEY);
        return data ? JSON.parse(data) : null;
    } catch (e) {
        return null;
    }
};

export const clearSavedGame = () => {
    localStorage.removeItem(GAME_KEY);
};