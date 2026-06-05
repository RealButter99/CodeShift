import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getStreakDisplay } from '../lib/streak.js';
import type { StreakData } from '../lib/storage.js';

describe('getStreakDisplay', () => {
  it('shows no streak message when current is 0', () => {
    const streak: StreakData = { current: 0, longest: 0, lastActiveDate: '' };
    expect(getStreakDisplay(streak)).toBe('No streak yet');
  });

  it('shows singular day for 1-day streak', () => {
    const streak: StreakData = { current: 1, longest: 1, lastActiveDate: new Date().toISOString() };
    expect(getStreakDisplay(streak)).toBe('1 day streak');
  });

  it('shows plural days for multi-day streak', () => {
    const streak: StreakData = { current: 7, longest: 14, lastActiveDate: new Date().toISOString() };
    expect(getStreakDisplay(streak)).toBe('7 day streak');
  });
});
