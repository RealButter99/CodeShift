import {
  getProgress,
  removeFromReviewQueue,
  resetLessonsSinceReview,
} from './storage.js';
import { getLesson } from '../lessons/loader.js';
import type { Lesson } from '../lessons/schema.js';

const REVIEW_INTERVAL = 5; // lessons between review prompts

export function shouldTriggerReview(): boolean {
  const p = getProgress();
  return p.lessonsSinceReview >= REVIEW_INTERVAL && p.reviewQueue.length > 0;
}

export function getNextReviewLesson(): Lesson | null {
  const p = getProgress();
  if (p.reviewQueue.length === 0) return null;

  // Try each item in the queue until we find a valid lesson
  for (const lessonId of p.reviewQueue) {
    // Figure out which track this lesson belongs to
    for (const trackId of Object.keys(p.tracks)) {
      const lesson = getLesson(trackId, lessonId);
      if (lesson) return lesson;
    }
  }
  return null;
}

export function markReviewComplete(lessonId: string): void {
  removeFromReviewQueue(lessonId);
  resetLessonsSinceReview();
}

export function getReviewQueueLength(): number {
  return getProgress().reviewQueue.length;
}
