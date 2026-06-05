import { select, input as promptInput } from '@inquirer/prompts';

/** How many list rows fit in the current terminal, leaving room for the prompt line. */
function terminalPageSize(reservedLines = 6): number {
  const rows = process.stdout.rows ?? 24;
  return Math.max(8, rows - reservedLines);
}
import chalk from 'chalk';
import React from 'react';
import { render } from 'ink';
import {
  getProgress,
  getTrackProgress,
  updateTrackProgress,
  updatePreference,
  incrementLessonsSinceReview,
  addToReviewQueue,
  resetLessonsSinceReview,
  incrementConsecutiveCorrect,
  resetConsecutiveCorrect,
  markLessonComplete,
} from '../lib/storage.js';
import { checkAndUpdateStreak } from '../lib/streak.js';
import { checkBadges, type BadgeEvent } from '../lib/badges.js';
import { shouldTriggerReview, getNextReviewLesson, markReviewComplete } from '../lib/review.js';
import { getDailyStatus, markDailyComplete, getDailyBonusXP } from '../lib/daily.js';
import {
  getAvailableTracks,
  loadAllLessons,
  getLessonByPosition,
  getNextLesson,
} from '../lessons/loader.js';
import type { Lesson } from '../lessons/schema.js';
import { runLesson, type LessonOutcome } from './lesson.js';
import { showProgress } from './progress.js';
import { showChallengesMenu } from './challenges.js';
import { showCheatSheet } from './cheat.js';
import { clearTerminal } from '../utils/clear.js';
import { c } from '../lib/colors.js';
import { renderLogo, renderTagline } from '../utils/logo.js';
import { UpgradePrompt } from '../components/UpgradePrompt.js';
import type { Badge } from '../lib/storage.js';

// ─── Press Enter helper ───────────────────────────────────────────────────────

async function pressEnter(msg = 'Press [Enter] to continue...'): Promise<void> {
  await promptInput({ message: chalk.gray(`↵  ${msg}`), default: '' });
}

// ─── Badge notification ───────────────────────────────────────────────────────

function showBadgeNotification(badge: Badge): void {
  console.log();
  console.log(chalk.hex('#FFD700').bold('  ╔══════════════════════════════════╗'));
  console.log(chalk.hex('#FFD700').bold(`  ║  ${badge.emoji}  Badge Unlocked!               ║`));
  console.log(chalk.hex('#FFD700').bold(`  ║  ${chalk.white.bold(badge.name.padEnd(32))}║`));
  console.log(chalk.hex('#FFD700').bold(`  ║  ${chalk.gray(badge.description.padEnd(32))}║`));
  console.log(chalk.hex('#FFD700').bold('  ╚══════════════════════════════════╝'));
  console.log();
}

// ─── Lesson transition prompt ─────────────────────────────────────────────────

async function lessonTransitionPrompt(next: Lesson): Promise<boolean> {
  const typeIcons: Record<string, string> = {
    read: '📖', fill_blank: '✏️', multiple_choice: '🔘',
    write_code: '💻', fix_bug: '🐛', mini_project: '🏗️', explain_code: '🔍',
  };
  const icon = typeIcons[next.type] ?? '◆';

  console.log(chalk.gray('  ────────────────────────────────────────────────────────────────────'));
  console.log(
    chalk.gray('  Up next  ') +
    chalk.white.bold(`${icon}  ${next.title}`) +
    chalk.gray(`  (Level ${next.level} · Lesson ${next.lesson})`),
  );
  console.log();

  const answer = await promptInput({
    message:
      chalk.cyan('[Enter]') + chalk.gray(' next lesson') +
      chalk.gray('  ·  ') +
      chalk.cyan('[M]') + chalk.gray(' main menu  ›'),
    default: '',
  });

  return answer.trim().toLowerCase() !== 'm' && answer.trim().toLowerCase() !== 'q';
}

// ─── Post-lesson logic (badges, review, streak) ───────────────────────────────

async function handlePostLesson(outcome: LessonOutcome, lesson: Lesson): Promise<void> {
  if (outcome.result === 'menu') return;

  const completed = outcome.result === 'completed';

  // Consecutive correct streak
  if (completed) {
    const streak = incrementConsecutiveCorrect();
    if (streak >= 5) {
      const badges = checkBadges({ type: 'lesson_complete' });
      for (const b of badges) showBadgeNotification(b);
    }
  } else {
    resetConsecutiveCorrect();
    addToReviewQueue(lesson.id);
  }

  // Lesson-type specific badge events
  const events: BadgeEvent[] = [{ type: 'lesson_complete', lessonType: lesson.type }];
  if (lesson.type === 'fix_bug' && outcome.firstTry) {
    events.push({ type: 'fix_bug_first_try' });
  }
  if (lesson.type === 'explain_code' && completed) {
    events.push({ type: 'explain_code_correct' });
  }

  for (const event of events) {
    const newBadges = checkBadges(event);
    for (const b of newBadges) showBadgeNotification(b);
  }

  // Increment spaced repetition counter
  if (completed) incrementLessonsSinceReview();
}

// ─── Spaced repetition review ─────────────────────────────────────────────────

async function maybeRunReview(): Promise<void> {
  if (!shouldTriggerReview()) return;

  const reviewLesson = getNextReviewLesson();
  if (!reviewLesson) { resetLessonsSinceReview(); return; }

  console.log();
  console.log(chalk.cyan.bold('  🔄 Quick Review'));
  console.log(chalk.gray(`  You missed this one earlier. Let's try it again.`));
  console.log(chalk.gray(`  Lesson: ${reviewLesson.title}\n`));
  await pressEnter('Press [Enter] to start the review...');

  const outcome = await runLesson(reviewLesson);
  if (outcome.result === 'completed') {
    markReviewComplete(reviewLesson.id);
    const badges = checkBadges({ type: 'review_correct' });
    for (const b of badges) showBadgeNotification(b);
    console.log(chalk.green('\n  ✓ Review passed! Removed from your review queue.\n'));
  } else if (outcome.result !== 'menu') {
    resetLessonsSinceReview(); // try again later
    console.log(chalk.yellow('\n  Keep practicing — it will come back again soon.\n'));
  }

  if (outcome.result !== 'menu') {
    await pressEnter();
  }
}

// ─── App entry point ──────────────────────────────────────────────────────────

export async function startApp(): Promise<void> {
  const streakResult = checkAndUpdateStreak();
  const progress = getProgress();

  clearTerminal();
  console.log(chalk.cyan(renderLogo()));
  console.log(renderTagline());
  console.log(c.separator);
  console.log();

  if (streakResult.message) {
    console.log(chalk.hex('#FF6B35')(`  ${streakResult.message}`));
    if (streakResult.bonusXP > 0) {
      console.log(chalk.hex('#FFD700').bold(`  +${streakResult.bonusXP} streak bonus XP!`));
    }
    console.log();
  }

  // Streak badge check on launch
  const streakBadges = checkBadges({ type: 'lesson_complete' });
  for (const b of streakBadges) showBadgeNotification(b);

  const { streak } = streakResult;
  const streakLabel = streak.current > 0
    ? chalk.hex('#FF6B35')(`🔥 ${streak.current}-day streak`)
    : chalk.gray('No streak yet');
  console.log(
    `  ${streakLabel}  ·  ${chalk.hex('#FFD700').bold(progress.totalXP + ' XP')}` +
    (progress.isPro ? `  · ${chalk.hex('#A78BFA').bold('Pro')}` : ''),
  );
  console.log();

  await mainMenu();
}

// ─── Main menu ────────────────────────────────────────────────────────────────

async function mainMenu(): Promise<void> {
  const progress = getProgress();
  const defaultTrack = progress.preferences.defaultTrack || 'python';
  const tp = getTrackProgress(defaultTrack);
  const tracks = getAvailableTracks();
  const manifest = tracks.find((t) => t.id === defaultTrack);

  // Daily challenge status
  const daily = getDailyStatus();
  const dailyLabel = daily.available
    ? daily.completed
      ? chalk.gray('⚡ Daily Challenge  (✓ done for today)')
      : chalk.hex('#FFD700')('⚡ Daily Challenge  — bonus XP available!')
    : chalk.gray('⚡ Daily Challenge  (complete more lessons to unlock)');

  // Review queue
  const reviewQueueLen = progress.reviewQueue.length;
  const reviewLabel = reviewQueueLen > 0
    ? chalk.yellow(`🔄 Review Queue  (${reviewQueueLen} lesson${reviewQueueLen > 1 ? 's' : ''} to review)`)
    : chalk.gray('🔄 Review Queue  (empty — keep it that way!)');

  const continueLabel =
    `Continue — ${manifest?.name ?? defaultTrack} · Level ${tp.currentLevel} · Lesson ${tp.currentLesson}`;

  const action = await select({
    message: 'What would you like to do?',
    pageSize: terminalPageSize(4),
    choices: [
      { name: continueLabel, value: 'continue' },
      { name: '🌍 Real-World Challenges', value: 'challenges' },
      { name: dailyLabel, value: 'daily' },
      { name: reviewLabel, value: 'review' },
      { name: '📋 Cheat Sheet', value: 'cheat' },
      { name: 'Browse all lessons', value: 'browse' },
      { name: 'Switch language track', value: 'switch' },
      { name: 'View my progress & badges', value: 'progress' },
      { name: 'Settings', value: 'settings' },
      ...(!progress.isPro
        ? [{ name: chalk.hex('#A78BFA')('✦ Upgrade to Pro'), value: 'upgrade' }]
        : []),
      { name: 'Exit', value: 'exit' },
    ],
  });

  switch (action) {
    case 'continue':    await continueLesson(defaultTrack); break;
    case 'challenges':  await showChallengesMenu(); break;
    case 'daily':       await runDailyChallenge(); break;
    case 'review':      await runManualReview(); break;
    case 'cheat':       await showCheatSheet(defaultTrack); break;
    case 'browse':      await browseLessons(defaultTrack); break;
    case 'switch':      await switchTrack(); break;
    case 'progress':
      showProgress();
      await showBadgesScreen();
      break;
    case 'settings':    await showSettings(); break;
    case 'upgrade':     await showUpgradeInfo(); break;
    case 'exit':
      console.log();
      console.log(chalk.cyan('  See you next time! Keep coding. 👋'));
      console.log();
      process.exit(0);
  }

  clearTerminal();
  console.log(chalk.cyan(renderLogo()));
  await mainMenu();
}

// ─── Continue lesson loop ─────────────────────────────────────────────────────

async function continueLesson(trackId: string): Promise<void> {
  const tp = getTrackProgress(trackId);
  let lesson = getLessonByPosition(trackId, tp.currentLevel, tp.currentLesson);

  if (!lesson) {
    const all = loadAllLessons(trackId);
    const remaining = all.filter((l) => !tp.completedLessons.includes(l.id));
    if (remaining.length === 0) {
      clearTerminal();
      console.log(chalk.cyan.bold('\n  🏆 Track Complete!'));
      console.log(chalk.gray("  You've completed every lesson in this track."));
      await pressEnter();
      return;
    }
    lesson = remaining[0];
    updateTrackProgress(trackId, { currentLevel: lesson.level, currentLesson: lesson.lesson });
  }

  await runLessonLoop(trackId, lesson);
}

async function runLessonLoop(trackId: string, startLesson: Lesson): Promise<void> {
  let current: Lesson | null = startLesson;

  while (current !== null) {
    const outcome = await runLesson(current);

    if (outcome.result === 'menu') break;

    // Handle badges, review queue, consecutive correct
    await handlePostLesson(outcome, current);

    // Maybe surface a spaced repetition review
    if (outcome.result !== 'menu') {
      await maybeRunReview();
    }

    const next = getNextLesson(trackId, current.id);

    if (!next) {
      console.log(chalk.cyan.bold('\n  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
      console.log(chalk.hex('#FFD700').bold('  🎉  Track Complete!'));
      console.log(chalk.cyan.bold('  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
      console.log(chalk.green("\n  You've finished every lesson in this track!"));
      console.log(chalk.hex('#FFD700')(`  Total XP: ${getProgress().totalXP}`));
      await pressEnter('\nPress [Enter] to return to the main menu...');
      current = null;
      break;
    }

    updateTrackProgress(trackId, { currentLevel: next.level, currentLesson: next.lesson });

    if (next.level > current.level) {
      console.log();
      console.log(chalk.cyan.bold('  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
      console.log(chalk.hex('#FFD700').bold(`  🏆  Level ${current.level} Complete!`));
      console.log(chalk.cyan.bold('  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
      console.log(chalk.green(`\n  Level ${next.level} unlocked!`));
      console.log(chalk.hex('#FFD700')(`  Total XP: ${getProgress().totalXP}`));

      // Level-complete badge check
      const lvlBadges = checkBadges({ type: 'lesson_complete' });
      for (const b of lvlBadges) showBadgeNotification(b);
    }

    const continueFlow = await lessonTransitionPrompt(next);
    if (!continueFlow) { current = null; break; }

    current = next;
  }
}

// ─── Daily challenge ──────────────────────────────────────────────────────────

async function runDailyChallenge(): Promise<void> {
  clearTerminal();
  const status = getDailyStatus();

  if (!status.available) {
    console.log(chalk.gray('\n  Complete more lessons to unlock daily challenges.\n'));
    await pressEnter();
    return;
  }

  if (status.completed) {
    console.log(chalk.green('\n  ✓ You already completed today\'s daily challenge!'));
    console.log(chalk.gray('  Come back tomorrow for a new one.\n'));
    await pressEnter();
    return;
  }

  if (!status.lesson) {
    console.log(chalk.gray('\n  No daily challenge available right now.\n'));
    await pressEnter();
    return;
  }

  const bonusXP = getDailyBonusXP();
  console.log(chalk.hex('#FFD700').bold('\n  ⚡ Daily Challenge'));
  console.log(chalk.gray(`  Answer correctly to earn ${bonusXP} bonus XP.\n`));
  await pressEnter('Press [Enter] to start...');

  const outcome = await runLesson(status.lesson);

  if (outcome.result === 'completed') {
    markDailyComplete(bonusXP);
    // Award the bonus XP manually
    markLessonComplete(status.lesson.track, '__daily_bonus__', bonusXP);
    const badges = checkBadges({ type: 'daily_complete' });
    for (const b of badges) showBadgeNotification(b);
    console.log(chalk.hex('#FFD700').bold(`\n  ⚡ Daily bonus: +${bonusXP} XP!\n`));
    await pressEnter();
  } else if (outcome.result !== 'menu') {
    console.log(chalk.gray('\n  Better luck tomorrow!\n'));
    await pressEnter();
  }
}

// ─── Manual review ────────────────────────────────────────────────────────────

async function runManualReview(): Promise<void> {
  clearTerminal();
  const p = getProgress();

  if (p.reviewQueue.length === 0) {
    console.log(chalk.green('\n  ✓ Review queue is empty — nothing to review!\n'));
    await pressEnter();
    return;
  }

  console.log(chalk.cyan.bold(`\n  🔄 Review Mode — ${p.reviewQueue.length} lesson${p.reviewQueue.length > 1 ? 's' : ''} queued\n`));

  const reviewLesson = getNextReviewLesson();
  if (!reviewLesson) {
    await pressEnter();
    return;
  }

  console.log(chalk.gray(`  Reviewing: ${reviewLesson.title}\n`));
  await pressEnter('Press [Enter] to start review...');

  const outcome = await runLesson(reviewLesson);
  if (outcome.result === 'completed') {
    markReviewComplete(reviewLesson.id);
    const badges = checkBadges({ type: 'review_correct' });
    for (const b of badges) showBadgeNotification(b);
    console.log(chalk.green('\n  ✓ Review passed! Removed from queue.\n'));
  } else if (outcome.result !== 'menu') {
    resetLessonsSinceReview();
    console.log(chalk.yellow('\n  Keep practicing — it will come back again.\n'));
  }

  if (outcome.result !== 'menu') await pressEnter();
}

// ─── Badges screen ────────────────────────────────────────────────────────────

async function showBadgesScreen(): Promise<void> {
  clearTerminal();
  const p = getProgress();
  const { getAllBadgeDefinitions } = await import('../lib/badges.js');
  const all = getAllBadgeDefinitions();

  console.log(chalk.white.bold('\n  🏅 Your Badges\n'));
  console.log(chalk.gray('  ────────────────────────────────────────────────────────────────────'));

  for (const def of all) {
    const earned = p.earnedBadgeIds.includes(def.id);
    if (earned) {
      console.log(
        chalk.hex('#FFD700')(` ${def.emoji} `) +
        chalk.white.bold(def.name.padEnd(20)) +
        chalk.gray(def.description),
      );
    } else {
      console.log(
        chalk.gray(` ░  ${'???'.padEnd(20)}${def.description}`),
      );
    }
  }

  console.log(chalk.gray('\n  ────────────────────────────────────────────────────────────────────'));
  console.log(chalk.gray(`  ${p.earnedBadgeIds.length}/${all.length} badges earned\n`));
  await pressEnter();
}

// ─── Browse ───────────────────────────────────────────────────────────────────

async function browseLessons(trackId: string): Promise<void> {
  clearTerminal();
  const progress = getProgress();
  const tp = getTrackProgress(trackId);
  const allLessons = loadAllLessons(trackId);

  if (allLessons.length === 0) {
    console.log(c.error('  No lessons found for this track.'));
    await pressEnter();
    return;
  }

  const typeIcons: Record<string, string> = {
    read: '📖', fill_blank: '✏️', multiple_choice: '🔘',
    write_code: '💻', fix_bug: '🐛', mini_project: '🏗️', explain_code: '🔍',
  };

  const choices = allLessons.map((l) => {
    const done = tp.completedLessons.includes(l.id);
    const icon = typeIcons[l.type] ?? '◆';
    const proTag = l.isPro && !progress.isPro ? chalk.hex('#A78BFA')(' [Pro]') : '';
    return {
      name: `${done ? chalk.green('✓') : chalk.gray('○')} L${l.level}.${l.lesson}  ${icon} ${l.title}${proTag}`,
      value: l.id,
    };
  });
  choices.push({ name: chalk.gray('← Back to menu'), value: '__back__' });

  const choice = await select({
    message: 'Browse lessons (↑↓ to scroll, Enter to select)',
    choices,
    pageSize: terminalPageSize(4),
  });

  if (choice === '__back__') return;
  const lesson = allLessons.find((l) => l.id === choice);
  if (!lesson) return;

  if (lesson.isPro && !progress.isPro) {
    clearTerminal();
    console.log(chalk.hex('#A78BFA').bold('  🔒 Pro Lesson'));
    console.log(chalk.gray('  Upgrade at: codeshift.dev/upgrade'));
    await pressEnter();
    return;
  }

  updateTrackProgress(trackId, { currentLesson: lesson.lesson, currentLevel: lesson.level });
  await runLessonLoop(trackId, lesson);
}

// ─── Switch track ─────────────────────────────────────────────────────────────

async function switchTrack(): Promise<void> {
  const tracks = getAvailableTracks();
  const progress = getProgress();

  const choices = tracks.map((t) => ({
    name: `${t.icon}  ${t.name}${t.isPro && !progress.isPro ? chalk.hex('#A78BFA')(' [Pro]') : ''}`,
    value: t.id,
  }));
  choices.push({ name: chalk.gray('← Cancel'), value: '__cancel__' });

  const choice = await select({ message: 'Select a language track', choices, pageSize: terminalPageSize(4) });
  if (choice === '__cancel__') return;

  const track = tracks.find((t) => t.id === choice);
  if (!track) return;

  if (track.isPro && !progress.isPro) {
    clearTerminal();
    console.log(chalk.hex('#A78BFA').bold(`  🔒 ${track.name} is a Pro track`));
    console.log(chalk.gray('  Upgrade at: codeshift.dev/upgrade'));
    await pressEnter();
    return;
  }

  updatePreference('defaultTrack', choice);

  // Polyglot badge check
  const badges = checkBadges({ type: 'track_started', trackId: choice });
  for (const b of badges) showBadgeNotification(b);

  console.log(chalk.green(`\n  Switched to ${track.name}.\n`));
}

// ─── Settings ─────────────────────────────────────────────────────────────────

async function showSettings(): Promise<void> {
  clearTerminal();
  const progress = getProgress();
  const action = await select({
    message: 'Settings',
    choices: [
      {
        name: `Show hints after first wrong answer: ${progress.preferences.showHints ? 'On' : 'Off'}`,
        value: 'hints',
      },
      { name: chalk.gray('← Back'), value: '__back__' },
    ],
  });
  if (action === 'hints') {
    updatePreference('showHints', !progress.preferences.showHints);
    console.log(chalk.green('\n  Setting saved.\n'));
  }
}

// ─── Upgrade ──────────────────────────────────────────────────────────────────

async function showUpgradeInfo(): Promise<void> {
  clearTerminal();
  const { instance } = render(React.createElement(UpgradePrompt, {}));
  await new Promise<void>((r) => setTimeout(r, 300));
  instance.unmount();
  await pressEnter('Press [Enter] to return to the menu...');
}
