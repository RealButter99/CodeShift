import { getProgress, setDailyChallenge, type DailyChallenge } from './storage.js';
import { loadAllLessons } from '../lessons/loader.js';
import type { Lesson } from '../lessons/schema.js';

const QUESTION_TYPES = ['fill_blank', 'multiple_choice', 'explain_code', 'fix_bug'];

function todayString(): string {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

export function getDailyStatus(): { available: boolean; completed: boolean; lesson: Lesson | null } {
  const p = getProgress();
  const today = todayString();

  // No daily set yet, or it's a new day
  if (!p.daily || p.daily.date !== today) {
    const lesson = pickDailyLesson();
    if (!lesson) return { available: false, completed: false, lesson: null };

    const newDaily: DailyChallenge = {
      date: today,
      lessonId: lesson.id,
      completed: false,
      xpEarned: 0,
    };
    setDailyChallenge(newDaily);
    return { available: true, completed: false, lesson };
  }

  if (p.daily.completed) {
    return { available: true, completed: true, lesson: null };
  }

  // Find today's lesson
  const lesson = findDailyLesson(p.daily.lessonId);
  return { available: true, completed: false, lesson };
}

export function markDailyComplete(xpEarned: number): void {
  const p = getProgress();
  if (!p.daily) return;
  setDailyChallenge({ ...p.daily, completed: true, xpEarned });
}

export function getDailyBonusXP(): number {
  const p = getProgress();
  return Math.max(10, p.streak.current * 3);
}

function pickDailyLesson(): Lesson | null {
  const p = getProgress();
  const defaultTrack = p.preferences.defaultTrack || 'python';
  const tp = p.tracks[defaultTrack];

  // Need at least some completed lessons
  if (!tp || tp.completedLessons.length === 0) return null;

  const all = loadAllLessons(defaultTrack);
  const pool = all.filter(
    (l) =>
      tp.completedLessons.includes(l.id) &&
      QUESTION_TYPES.includes(l.type),
  );

  if (pool.length === 0) return null;

  // Avoid repeating yesterday's if possible
  const previousId = p.daily?.lessonId;
  const filtered = pool.filter((l) => l.id !== previousId);
  const source = filtered.length > 0 ? filtered : pool;

  return source[Math.floor(Math.random() * source.length)];
}

function findDailyLesson(lessonId: string): Lesson | null {
  const p = getProgress();
  const defaultTrack = p.preferences.defaultTrack || 'python';
  const all = loadAllLessons(defaultTrack);
  return all.find((l) => l.id === lessonId) ?? null;
}
