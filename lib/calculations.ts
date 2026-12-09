export type GameMode = "classic" | "pay_per_miss";

export const GAME_MODE_LABELS: Record<GameMode, string> = {
  classic: "Classic",
  pay_per_miss: "Pay Per Miss",
};

/** Punishment presets for Pay Per Miss (multiples of 3 so each miss is a whole number). */
export const PAY_PER_MISS_PRESETS = [9, 15, 30];

export function parseGameMode(value: unknown): GameMode {
  return value === "pay_per_miss" ? "pay_per_miss" : "classic";
}

/**
 * Push-ups owed by a non-winner.
 * - classic: the full punishment.
 * - pay_per_miss: each missed regular shot costs 1/3 of the punishment
 *   (9 → 3 per miss, 15 → 5, 30 → 10), so hitting all 3 costs 0.
 */
export function getLoserPushups(mode: GameMode, punishmentAmount: number, regularScore: number): number {
  if (mode === "pay_per_miss") {
    const misses = Math.max(0, 3 - regularScore);
    return Math.round((punishmentAmount * misses) / 3);
  }
  return punishmentAmount;
}

export interface ShotInput {
  playerId: string;
  shot1: boolean;
  shot2: boolean;
  shot3: boolean;
}

export interface SuddenDeathInput {
  round: number;
  makers: string[]; // playerIds who scored in sudden death
  missers: string[]; // playerIds who missed in sudden death
}

export interface CalculatedGamePlayer {
  playerId: string;
  shot1: boolean;
  shot2: boolean;
  shot3: boolean;
  totalScore: number;
  rank: number;
  isWinner: boolean;
  isLoser: boolean;
  pushupAmount: number;
}

/**
 * Calculates results for a completed game.
 * - Each player gets a score (0-3).
 * - Highest score => Winner (if multiple share max, all are winners).
 * - Lowest score => Loser (if multiple share min, all are losers).
 * - Losers' push-ups depend on the mode (see getLoserPushups).
 * - If Sudden Death occurred (when all players scored 0 in regular shots),
 *   players who made the sudden death shot win, and those who missed lose.
 */
export function calculateGameResults(
  shots: ShotInput[],
  punishmentAmount: number,
  suddenDeath?: SuddenDeathInput,
  mode: GameMode = "classic"
): CalculatedGamePlayer[] {
  if (!shots || shots.length < 1) {
    throw new Error("Game must have at least 1 player");
  }

  // Handle Sudden Death outcome if provided
  if (suddenDeath && suddenDeath.makers && suddenDeath.makers.length > 0) {
    const makerSet = new Set(suddenDeath.makers);
    return shots.map((s) => {
      const isWinner = makerSet.has(s.playerId);
      const isLoser = !isWinner;
      const regularScore = (s.shot1 ? 1 : 0) + (s.shot2 ? 1 : 0) + (s.shot3 ? 1 : 0);
      const totalScore = isWinner ? regularScore + 1 : regularScore;
      const rank = isWinner ? 1 : 2;
      const pushupAmountFinal = isLoser ? getLoserPushups(mode, punishmentAmount, regularScore) : 0;

      return {
        playerId: s.playerId,
        shot1: s.shot1,
        shot2: s.shot2,
        shot3: s.shot3,
        totalScore,
        rank,
        isWinner,
        isLoser,
        pushupAmount: pushupAmountFinal,
      };
    });
  }

  // Calculate scores
  const withScores = shots.map((s) => {
    const score = (s.shot1 ? 1 : 0) + (s.shot2 ? 1 : 0) + (s.shot3 ? 1 : 0);
    return {
      ...s,
      totalScore: score,
    };
  });

  // Find max and min scores
  const maxScore = Math.max(...withScores.map((p) => p.totalScore));

  // Sort descending by score for ranking
  const sorted = [...withScores].sort((a, b) => b.totalScore - a.totalScore);

  // Assign ranks (standard competition ranking: 1, 2, 2, 4...)
  const rankMap = new Map<string, number>();
  let currentRank = 1;
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i].totalScore < sorted[i - 1].totalScore) {
      currentRank = i + 1;
    }
    rankMap.set(sorted[i].playerId, currentRank);
  }

  return withScores.map((p) => {
    // Only the player(s) with the highest score (and at least 1 make) win and are spared
    const isWinner = p.totalScore === maxScore && maxScore > 0;
    // Everyone else who did not get the highest score must do push-ups
    const isLoser = !isWinner;
    const rank = rankMap.get(p.playerId) || 1;
    const pushups = isLoser ? getLoserPushups(mode, punishmentAmount, p.totalScore) : 0;

    return {
      playerId: p.playerId,
      shot1: p.shot1,
      shot2: p.shot2,
      shot3: p.shot3,
      totalScore: p.totalScore,
      rank,
      isWinner,
      isLoser,
      pushupAmount: pushups,
    };
  });
}

/**
 * Sudden death is not stored separately: a sudden-death winner is saved with
 * totalScore = regular hits + 1. When a game is edited, re-apply that outcome
 * as long as the edited regular shots still leave everyone at 0/3 (the only
 * case where sudden death happens). Otherwise the edited shots decide normally.
 */
export function getEditSuddenDeath(
  storedPlayers: Array<{ playerId: string; shot1: boolean; shot2: boolean; shot3: boolean; totalScore: number }>,
  editedShots: ShotInput[]
): SuddenDeathInput | undefined {
  const hits = (s: { shot1: boolean; shot2: boolean; shot3: boolean }) =>
    (s.shot1 ? 1 : 0) + (s.shot2 ? 1 : 0) + (s.shot3 ? 1 : 0);
  if (editedShots.some((s) => hits(s) > 0)) return undefined;
  const makers = storedPlayers.filter((p) => p.totalScore > hits(p)).map((p) => p.playerId);
  if (makers.length === 0) return undefined;
  const makerSet = new Set(makers);
  return {
    round: 1,
    makers,
    missers: editedShots.map((s) => s.playerId).filter((id) => !makerSet.has(id)),
  };
}

export type Timeframe = "today" | "week" | "month" | "all";

export function getTimeframeDateRange(timeframe: Timeframe): Date | null {
  const now = new Date();
  if (timeframe === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return start;
  } else if (timeframe === "week") {
    const start = new Date(now);
    const day = start.getDay(); // 0 is Sunday
    const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Monday start
    start.setDate(diff);
    start.setHours(0, 0, 0, 0);
    return start;
  } else if (timeframe === "month") {
    return new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  }
  return null; // all time
}

export interface PlayerStats {
  id: string;
  name: string;
  nickname: string | null;
  avatar: string | null;
  active: boolean;
  totalGames: number;
  wins: number;
  losses: number;
  winRate: number; // percentage 0-100
  lossRate: number; // percentage 0-100
  totalPoints: number;
  averageScore: number;
  bestScore: number;
  totalShots: number;
  totalHits: number;
  totalMisses: number;
  accuracy: number; // percentage 0-100
  totalPushups: number;
  completedPushups: number;
  pendingPushups: number;
  avgPushupsPerGame: number;
  currentWinStreak: number;
  currentLossStreak: number;
  maxWinStreak: number;
}

export interface Achievement {
  id: string;
  title: string;
  icon: string;
  description: string;
  unlocked: boolean;
  progress?: string;
}

export function calculateAchievements(stats: PlayerStats, gameHistory: Array<{ isWinner: boolean; isLoser: boolean; totalScore: number; shot1: boolean; shot2: boolean; shot3: boolean }>): Achievement[] {
  // Sniper: shooting accuracy >= 70% with at least 9 shots (3 games)
  const isSniper = stats.totalShots >= 9 && stats.accuracy >= 70;
  
  // Hot Hand: 3 consecutive wins at any point or current
  const hasHotHand = stats.maxWinStreak >= 3;

  // Unbeatable: 5 consecutive wins
  const isUnbeatable = stats.maxWinStreak >= 5;

  // Push-up King: 100+ total push-ups
  const isPushupKing = stats.totalPushups >= 100;

  // Regular Victim: 3 consecutive losses
  let maxLossStreak = 0;
  let currentLoss = 0;
  for (const g of gameHistory) {
    if (g.isLoser) {
      currentLoss++;
      if (currentLoss > maxLossStreak) maxLossStreak = currentLoss;
    } else {
      currentLoss = 0;
    }
  }
  const isRegularVictim = maxLossStreak >= 3;

  // Office Legend: 50+ games played
  const isOfficeLegend = stats.totalGames >= 50;

  // Brick Master: Miss count >= 20
  const isBrickMaster = stats.totalMisses >= 20;

  // Clutch: Has at least one 3/3 perfect game
  const hasClutch = gameHistory.some((g) => g.totalScore === 3);

  return [
    {
      id: "clutch",
      title: "⚡ CLUTCH SHOOTER",
      icon: "🎯",
      description: "Hit a perfect 3/3 in a single game",
      unlocked: hasClutch,
    },
    {
      id: "sniper",
      title: "🎯 SNIPER",
      icon: "🎯",
      description: "Shooting accuracy 70%+ (min. 9 shots)",
      unlocked: isSniper,
      progress: `${stats.accuracy.toFixed(0)}% accuracy (${stats.totalShots} shots)`,
    },
    {
      id: "hot_hand",
      title: "🔥 HOT HAND",
      icon: "🔥",
      description: "3 consecutive wins in a row",
      unlocked: hasHotHand,
      progress: `Best streak: ${stats.maxWinStreak} wins`,
    },
    {
      id: "unbeatable",
      title: "👑 UNBEATABLE",
      icon: "👑",
      description: "5 consecutive wins in a row",
      unlocked: isUnbeatable,
      progress: `Best streak: ${stats.maxWinStreak}/5`,
    },
    {
      id: "pushup_king",
      title: "💀 PUSH-UP KING",
      icon: "💪",
      description: "Accumulated 100+ push-ups",
      unlocked: isPushupKing,
      progress: `${stats.totalPushups}/100 push-ups`,
    },
    {
      id: "regular_victim",
      title: "😂 REGULAR VICTIM",
      icon: "💀",
      description: "Suffered 3 consecutive losses",
      unlocked: isRegularVictim,
    },
    {
      id: "brick_master",
      title: "🧱 BRICK MASTER",
      icon: "🧱",
      description: "Accumulated 20+ missed shots",
      unlocked: isBrickMaster,
      progress: `${stats.totalMisses}/20 bricks`,
    },
    {
      id: "office_legend",
      title: "🏆 OFFICE LEGEND",
      icon: "🏆",
      description: "Played 50+ coffee break games",
      unlocked: isOfficeLegend,
      progress: `${stats.totalGames}/50 games`,
    },
  ];
}

/**
 * Extra achievements shown on a player's Pay Per Miss profile.
 * gameHistory must contain only Pay Per Miss games.
 */
export function calculatePayPerMissAchievements(
  gameHistory: Array<{
    isLoser: boolean;
    pushupAmount: number;
    shot1: boolean;
    shot2: boolean;
    shot3: boolean;
    game: { punishmentAmount: number };
  }>
): Achievement[] {
  // Discount Hunter: push-ups saved by making shots while losing
  const saved = gameHistory.reduce(
    (sum, g) => sum + (g.isLoser ? Math.max(0, g.game.punishmentAmount - g.pushupAmount) : 0),
    0
  );

  // Full Price: 3 Pay Per Miss games in a row with 0/3 (paying the full tax)
  let maxZeroStreak = 0;
  let zeroStreak = 0;
  for (const g of gameHistory) {
    const hits = (g.shot1 ? 1 : 0) + (g.shot2 ? 1 : 0) + (g.shot3 ? 1 : 0);
    if (g.isLoser && hits === 0) {
      zeroStreak++;
      maxZeroStreak = Math.max(maxZeroStreak, zeroStreak);
    } else {
      zeroStreak = 0;
    }
  }

  return [
    {
      id: "discount_hunter",
      title: "🏷️ DISCOUNT HUNTER",
      icon: "🏷️",
      description: "Save 50+ push-ups by making shots in Pay Per Miss",
      unlocked: saved >= 50,
      progress: `${saved}/50 push-ups saved`,
    },
    {
      id: "full_price",
      title: "💸 FULL PRICE",
      icon: "💸",
      description: "Pay the full tax (0/3) in 3 Pay Per Miss games in a row",
      unlocked: maxZeroStreak >= 3,
      progress: `Worst streak: ${maxZeroStreak}/3`,
    },
  ];
}
