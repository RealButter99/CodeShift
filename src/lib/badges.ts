import type { UserProgress, Badge } from './storage.js';
import { awardBadge, getProgress } from './storage.js';

export interface BadgeEvent {
  type:
    | 'lesson_complete'
    | 'lesson_failed'
    | 'fix_bug_first_try'
    | 'explain_code_correct'
    | 'daily_complete'
    | 'challenge_complete'
    | 'track_started'
    | 'review_correct';
  lessonType?: string;
  trackId?: string;
}

interface BadgeDefinition {
  id: string;
  name: string;
  emoji: string;
  description: string;
  check: (p: UserProgress, event: BadgeEvent) => boolean;
}

function totalCompleted(p: UserProgress): number {
  return Object.values(p.tracks).reduce((s, t) => s + t.completedLessons.length, 0);
}

const DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first_lesson',
    name: 'Hello World',
    emoji: '🖥️',
    description: 'Complete your first lesson',
    check: (p) => totalCompleted(p) >= 1,
  },
  {
    id: 'ten_lessons',
    name: 'Committed',
    emoji: '💾',
    description: 'Complete 10 lessons',
    check: (p) => totalCompleted(p) >= 10,
  },
  {
    id: 'twenty_five_lessons',
    name: 'Deployed',
    emoji: '🚀',
    description: 'Complete 25 lessons',
    check: (p) => totalCompleted(p) >= 25,
  },
  {
    id: 'fifty_lessons',
    name: 'Senior Dev',
    emoji: '⚙️',
    description: 'Complete 50 lessons',
    check: (p) => totalCompleted(p) >= 50,
  },
  {
    id: 'level_1_complete',
    name: 'Syntax Learned',
    emoji: '⚡',
    description: 'Complete Level 1 of any track',
    check: (p) => Object.values(p.tracks).some((t) => t.currentLevel >= 2),
  },
  {
    id: 'level_2_complete',
    name: 'Data Structures',
    emoji: '📊',
    description: 'Complete Level 2 of any track',
    check: (p) => Object.values(p.tracks).some((t) => t.currentLevel >= 3),
  },
  {
    id: 'level_3_complete',
    name: 'Architect',
    emoji: '🏗️',
    description: 'Complete Level 3 of any track',
    check: (p) => Object.values(p.tracks).some((t) => t.currentLevel >= 4),
  },
  {
    id: 'streak_3',
    name: 'Hot Streak',
    emoji: '🔥',
    description: '3-day coding streak',
    check: (p) => p.streak.current >= 3,
  },
  {
    id: 'streak_7',
    name: 'Star Developer',
    emoji: '⭐',
    description: '7-day coding streak',
    check: (p) => p.streak.current >= 7,
  },
  {
    id: 'streak_30',
    name: 'Elite Coder',
    emoji: '🏆',
    description: '30-day coding streak',
    check: (p) => p.streak.current >= 30,
  },
  {
    id: 'xp_100',
    name: 'Lightbulb',
    emoji: '💡',
    description: 'Earn 100 XP',
    check: (p) => p.totalXP >= 100,
  },
  {
    id: 'xp_500',
    name: 'Senior Engineer',
    emoji: '⚙️',
    description: 'Earn 500 XP',
    check: (p) => p.totalXP >= 500,
  },
  {
    id: 'xp_1000',
    name: '10x Engineer',
    emoji: '🖤',
    description: 'Earn 1000 XP',
    check: (p) => p.totalXP >= 1000,
  },
  {
    id: 'debugger',
    name: 'Debugger',
    emoji: '🔧',
    description: 'Fix a bug on the first try',
    check: (_, e) => e.type === 'fix_bug_first_try',
  },
  {
    id: 'code_reader',
    name: 'Code Reader',
    emoji: '🔍',
    description: 'Get an Explain This Code lesson right',
    check: (_, e) => e.type === 'explain_code_correct',
  },
  {
    id: 'sharp',
    name: 'Sharp',
    emoji: '🎯',
    description: '5 correct answers in a row',
    check: (p) => p.consecutiveCorrect >= 5,
  },
  {
    id: 'polyglot',
    name: 'Polyglot',
    emoji: '🌐',
    description: 'Start a second language track',
    check: (p) => Object.keys(p.tracks).length >= 2,
  },
  {
    id: 'daily_done',
    name: 'Coffee++',
    emoji: '☕',
    description: 'Complete a daily challenge',
    check: (_, e) => e.type === 'daily_complete',
  },
  {
    id: 'challenge_complete',
    name: 'Real World Ready',
    emoji: '🌍',
    description: 'Complete a real-world challenge',
    check: (_, e) => e.type === 'challenge_complete',
  },
  {
    id: 'review_master',
    name: 'Review Master',
    emoji: '🔄',
    description: 'Pass a spaced repetition review',
    check: (_, e) => e.type === 'review_correct',
  },
];

/**
 * Check for newly earned badges after an event.
 * Returns any badges that were just earned (not previously held).
 */
export function checkBadges(event: BadgeEvent): Badge[] {
  const p = getProgress();
  const newlyEarned: Badge[] = [];

  for (const def of DEFINITIONS) {
    if (p.earnedBadgeIds.includes(def.id)) continue;
    if (def.check(p, event)) {
      const badge: Badge = {
        id: def.id,
        name: def.name,
        emoji: def.emoji,
        description: def.description,
        earnedAt: new Date().toISOString(),
      };
      awardBadge(badge);
      newlyEarned.push(badge);
    }
  }

  return newlyEarned;
}

export function getAllBadgeDefinitions(): BadgeDefinition[] {
  return DEFINITIONS;
}
