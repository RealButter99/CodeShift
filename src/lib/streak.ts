import { getProgress, updateStreak, type StreakData } from './storage.js';

export interface StreakResult {
  streak: StreakData;
  isFirstActivityToday: boolean;
  bonusXP: number;
  message: string | null;
}

function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

function isYesterday(date: Date, today: Date): boolean {
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  return isSameDay(date, yesterday);
}

export function checkAndUpdateStreak(): StreakResult {
  const progress = getProgress();
  const today = new Date();
  const existing = progress.streak;

  if (!existing.lastActiveDate) {
    const newStreak: StreakData = {
      current: 1,
      longest: 1,
      lastActiveDate: today.toISOString(),
    };
    updateStreak(newStreak);
    return {
      streak: newStreak,
      isFirstActivityToday: true,
      bonusXP: 0,
      message: null,
    };
  }

  const lastActive = new Date(existing.lastActiveDate);

  if (isSameDay(lastActive, today)) {
    return {
      streak: existing,
      isFirstActivityToday: false,
      bonusXP: 0,
      message: null,
    };
  }

  if (isYesterday(lastActive, today)) {
    const newCurrent = existing.current + 1;
    const newLongest = Math.max(newCurrent, existing.longest);
    const bonusXP = newCurrent * 2;
    const newStreak: StreakData = {
      current: newCurrent,
      longest: newLongest,
      lastActiveDate: today.toISOString(),
    };
    updateStreak(newStreak);
    return {
      streak: newStreak,
      isFirstActivityToday: true,
      bonusXP,
      message: `${existing.current}-day streak continues! +${bonusXP} bonus XP`,
    };
  }

  // Streak broken
  const newStreak: StreakData = {
    current: 1,
    longest: existing.longest,
    lastActiveDate: today.toISOString(),
  };
  updateStreak(newStreak);
  return {
    streak: newStreak,
    isFirstActivityToday: true,
    bonusXP: 0,
    message: "Your streak is gone but your progress isn't. Keep going.",
  };
}

export function getStreakDisplay(streak: StreakData): string {
  if (streak.current === 0) return 'No streak yet';
  if (streak.current === 1) return '1 day streak';
  return `${streak.current} day streak`;
}
