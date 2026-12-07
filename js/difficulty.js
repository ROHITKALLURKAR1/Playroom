export const MAX_LEVEL = 100;

export function getLevel(gameId, results, age = 8) {
  const recent = results.filter((result) => result.game === gameId && result.completed).slice(0, 2);
  if (recent.length < 2) {
    if (recent.length === 1) return Math.max(1, Math.min(MAX_LEVEL, Number(recent[0].level) || 1));
    return Math.max(1, Math.min(4, Math.ceil((Math.max(5, Math.min(12, age)) - 5) / 2)));
  }

  const average = recent.reduce((total, result) => total + result.accuracy, 0) / recent.length;
  const previousLevel = Math.max(1, Math.min(MAX_LEVEL, Number(recent[0].level) || 1));
  if (average >= 85) return Math.min(MAX_LEVEL, previousLevel + 1);
  if (average < 50) return Math.max(1, previousLevel - 1);
  return previousLevel;
}

export function scoreGame(level, accuracy) {
  const boundedAccuracy = Math.max(0, Math.min(100, accuracy));
  return Math.round(300 + boundedAccuracy * 5 + (level - 1) * 40);
}
