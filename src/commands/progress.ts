import chalk from 'chalk';
import { getProgress } from '../lib/storage.js';
import { getAvailableTracks, loadAllLessons } from '../lessons/loader.js';
import { clearTerminal } from '../utils/clear.js';
import { renderSmallLogo } from '../utils/logo.js';
import { c, symbols } from '../lib/colors.js';

export function showProgress(): void {
  clearTerminal();
  const progress = getProgress();

  console.log(renderSmallLogo());
  console.log(c.separator);
  console.log();
  console.log(c.brandBold('  Progress Report'));
  console.log();

  // Streak
  const { streak } = progress;
  const streakColor = streak.current > 0 ? chalk.hex('#FF6B35') : chalk.gray;
  console.log(`  ${streakColor(`🔥 ${streak.current}-day streak`)}  (best: ${streak.longest} days)`);
  console.log(`  ${c.xpBold(`${progress.totalXP} total XP`)}`);
  console.log(`  ${progress.isPro ? c.proBold('✦ Pro member') : c.muted('Free tier')}`);
  console.log();
  console.log(c.separator);

  // Track progress
  const tracks = getAvailableTracks();
  if (tracks.length === 0) {
    console.log(c.muted('  No tracks found.'));
  } else {
    for (const track of tracks) {
      const tp = progress.tracks[track.id];
      const allLessons = loadAllLessons(track.id);
      const completed = tp ? tp.completedLessons.length : 0;
      const total = allLessons.length;
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

      const barWidth = 20;
      const filled = Math.round((pct / 100) * barWidth);
      const bar = chalk.cyan('█'.repeat(filled)) + chalk.gray('░'.repeat(barWidth - filled));

      const proTag = track.isPro && !progress.isPro ? c.muted(' [Pro]') : '';
      console.log(`  ${track.icon} ${c.bold(track.name)}${proTag}`);
      console.log(`     ${bar} ${pct}%  (${completed}/${total} lessons)`);
      if (tp) {
        console.log(`     ${c.muted(`Level ${tp.currentLevel}  ·  ${tp.xpEarned} XP`)}`);
      }
      console.log();
    }
  }

  console.log(c.separator);
  console.log(c.muted('  Run `codeshift start` to continue learning.'));
  console.log();
}
