import Conf from 'conf';
import { v4 as uuidv4 } from 'uuid';

export interface TrackProgress {
  trackId: string;
  completedLessons: string[];
  currentLevel: number;
  currentLesson: number;
  xpEarned: number;
  startedAt: string;
  lastActiveAt: string;
}

export interface StreakData {
  current: number;
  longest: number;
  lastActiveDate: string;
}

export interface UserPreferences {
  theme: 'dark' | 'light';
  showHints: boolean;
  defaultTrack: string;
}

export interface Badge {
  id: string;
  name: string;
  emoji: string;
  description: string;
  earnedAt: string;
}

export interface DailyChallenge {
  date: string;       // YYYY-MM-DD
  lessonId: string;
  completed: boolean;
  xpEarned: number;
}

export interface UserProgress {
  userId: string;
  licenseKey?: string;
  isPro: boolean;
  tracks: Record<string, TrackProgress>;
  totalXP: number;
  streak: StreakData;
  preferences: UserPreferences;
  // Spaced repetition
  reviewQueue: string[];
  incorrectLessons: string[];
  lessonsSinceReview: number;
  // Badges
  badges: Badge[];
  earnedBadgeIds: string[];
  // Daily challenge
  daily: DailyChallenge | null;
  // Streaks / combos
  consecutiveCorrect: number;
  // Challenges
  completedChallenges: string[];
  // Session flag
  upgradePromptShownThisSession: boolean;
}

const defaultProgress: UserProgress = {
  userId: uuidv4(),
  isPro: false,
  tracks: {},
  totalXP: 0,
  streak: { current: 0, longest: 0, lastActiveDate: '' },
  preferences: { theme: 'dark', showHints: true, defaultTrack: 'python' },
  reviewQueue: [],
  incorrectLessons: [],
  lessonsSinceReview: 0,
  badges: [],
  earnedBadgeIds: [],
  daily: null,
  consecutiveCorrect: 0,
  completedChallenges: [],
  upgradePromptShownThisSession: false,
};

const store = new Conf<UserProgress>({
  projectName: 'codeshift',
  defaults: defaultProgress,
});

export function getProgress(): UserProgress {
  // Merge defaults for any missing fields added in updates
  return { ...defaultProgress, ...store.store };
}

export function saveProgress(update: Partial<UserProgress>): void {
  for (const [key, value] of Object.entries(update)) {
    (store as Conf<Record<string, unknown>>).set(key, value);
  }
}

export function getTrackProgress(trackId: string): TrackProgress {
  const p = getProgress();
  if (!p.tracks[trackId]) {
    const t: TrackProgress = {
      trackId,
      completedLessons: [],
      currentLevel: 1,
      currentLesson: 1,
      xpEarned: 0,
      startedAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
    };
    store.set('tracks', { ...p.tracks, [trackId]: t });
    return t;
  }
  return p.tracks[trackId];
}

export function updateTrackProgress(trackId: string, update: Partial<TrackProgress>): void {
  const p = getProgress();
  const existing = getTrackProgress(trackId);
  store.set('tracks', {
    ...p.tracks,
    [trackId]: { ...existing, ...update, lastActiveAt: new Date().toISOString() },
  });
}

export function markLessonComplete(trackId: string, lessonId: string, xp: number): void {
  const p = getProgress();
  const t = getTrackProgress(trackId);
  if (!t.completedLessons.includes(lessonId)) {
    updateTrackProgress(trackId, {
      completedLessons: [...t.completedLessons, lessonId],
      xpEarned: t.xpEarned + xp,
    });
    store.set('totalXP', p.totalXP + xp);
  }
}

export function addToReviewQueue(lessonId: string): void {
  const p = getProgress();
  if (!p.reviewQueue.includes(lessonId)) {
    store.set('reviewQueue', [...p.reviewQueue, lessonId]);
  }
  if (!p.incorrectLessons.includes(lessonId)) {
    store.set('incorrectLessons', [...p.incorrectLessons, lessonId]);
  }
}

export function removeFromReviewQueue(lessonId: string): void {
  const p = getProgress();
  store.set('reviewQueue', p.reviewQueue.filter((id) => id !== lessonId));
}

export function incrementLessonsSinceReview(): void {
  const p = getProgress();
  store.set('lessonsSinceReview', p.lessonsSinceReview + 1);
}

export function resetLessonsSinceReview(): void {
  store.set('lessonsSinceReview', 0);
}

export function awardBadge(badge: Badge): void {
  const p = getProgress();
  if (!p.earnedBadgeIds.includes(badge.id)) {
    store.set('badges', [...p.badges, badge]);
    store.set('earnedBadgeIds', [...p.earnedBadgeIds, badge.id]);
  }
}

export function incrementConsecutiveCorrect(): number {
  const p = getProgress();
  const next = p.consecutiveCorrect + 1;
  store.set('consecutiveCorrect', next);
  return next;
}

export function resetConsecutiveCorrect(): void {
  store.set('consecutiveCorrect', 0);
}

export function markChallengeComplete(challengeId: string, xp: number): void {
  const p = getProgress();
  if (!p.completedChallenges.includes(challengeId)) {
    store.set('completedChallenges', [...p.completedChallenges, challengeId]);
    store.set('totalXP', p.totalXP + xp);
  }
}

export function setDailyChallenge(daily: DailyChallenge): void {
  store.set('daily', daily);
}

export function setLicenseKey(key: string): void {
  store.set('licenseKey', key);
  store.set('isPro', true);
}

export function updateStreak(streak: StreakData): void {
  store.set('streak', streak);
}

export function updatePreference<K extends keyof UserPreferences>(
  key: K,
  value: UserPreferences[K],
): void {
  const p = getProgress();
  store.set('preferences', { ...p.preferences, [key]: value });
}

export function resetProgress(): void {
  store.clear();
  store.set('userId', uuidv4());
}
