import { select, input } from '@inquirer/prompts';
import chalk from 'chalk';
import { getProgress, markChallengeComplete } from '../lib/storage.js';
import { loadChallenges } from '../lessons/loader.js';
import { clearTerminal } from '../utils/clear.js';
import { c, symbols } from '../lib/colors.js';
import { renderSmallLogo } from '../utils/logo.js';
import { wrapText } from '../utils/wrap.js';
import { runTestCases, type TestCase } from '../lib/runner.js';
import { checkBadges } from '../lib/badges.js';
import type { Challenge } from '../lessons/schema.js';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

const DIFF_COLORS: Record<string, chalk.Chalk> = {
  beginner:     chalk.green,
  intermediate: chalk.yellow,
  advanced:     chalk.red,
};

const DIFF_ICONS: Record<string, string> = {
  beginner:     '🟢',
  intermediate: '🟡',
  advanced:     '🔴',
};

export async function showChallengesMenu(): Promise<void> {
  clearTerminal();
  const progress = getProgress();
  const trackId = progress.preferences.defaultTrack ?? 'python';
  const challenges = loadChallenges(trackId);

  console.log(renderSmallLogo());
  console.log();

  if (challenges.length === 0) {
    console.log(c.muted('  No challenges available for this track yet.'));
    console.log();
    await input({ message: chalk.gray('↵  Press [Enter] to go back...'), default: '' });
    return;
  }

  const completed = new Set(progress.completedChallenges);

  // Group by difficulty
  const groups: Record<string, Challenge[]> = { beginner: [], intermediate: [], advanced: [] };
  for (const ch of challenges) {
    (groups[ch.difficulty] ?? groups['beginner']).push(ch);
  }

  const choices: { name: string; value: string }[] = [];
  for (const diff of ['beginner', 'intermediate', 'advanced']) {
    const list = groups[diff];
    if (!list || list.length === 0) continue;

    choices.push({ name: chalk.gray(`── ${diff.toUpperCase()} ──`), value: `__header_${diff}` });
    for (const ch of list) {
      const done = completed.has(ch.id);
      const icon = DIFF_ICONS[ch.difficulty] ?? '⚪';
      const doneTag = done ? chalk.green(' ✓') : '';
      choices.push({
        name: `  ${done ? chalk.green('✓') : chalk.gray('○')}  ${icon} ${ch.title}${doneTag}  ${chalk.hex('#FFD700')('+' + ch.xp + ' XP')}`,
        value: ch.id,
      });
    }
  }
  choices.push({ name: chalk.gray('← Back to main menu'), value: '__back__' });

  const totalDone = challenges.filter((ch) => completed.has(ch.id)).length;
  console.log(
    chalk.white.bold('  🌍 Real-World Challenges') +
    chalk.gray(`  ·  ${totalDone}/${challenges.length} complete`),
  );
  console.log(chalk.gray('  Apply your skills to real problems. No hand-holding.\n'));

  const rows = process.stdout.rows ?? 24;
  const pageSize = Math.max(8, rows - 8);

  const choice = await select({
    message: 'Select a challenge',
    choices,
    pageSize,
  });

  if (choice === '__back__' || choice.startsWith('__header_')) return;

  const challenge = challenges.find((ch) => ch.id === choice);
  if (!challenge) return;

  await runChallenge(challenge, trackId);
}

async function runChallenge(challenge: Challenge, trackId: string): Promise<void> {
  clearTerminal();
  const progress = getProgress();
  const alreadyDone = progress.completedChallenges.includes(challenge.id);

  console.log(renderSmallLogo());
  console.log();
  console.log(
    chalk.white.bold(`  🌍 ${challenge.title}`) +
    '  ' +
    (DIFF_COLORS[challenge.difficulty] ?? chalk.white)(
      `${DIFF_ICONS[challenge.difficulty]} ${challenge.difficulty}`,
    ),
  );
  console.log(chalk.hex('#FFD700')(`  +${challenge.xp} XP`) + (alreadyDone ? chalk.green('  ✓ Completed') : ''));
  console.log(c.separator);
  console.log();

  // Print concept / description
  for (const line of wrapText(challenge.concept, 72)) console.log(line || '');
  console.log();

  // Print task
  console.log(chalk.white.bold('  Your task:'));
  for (const line of wrapText(challenge.question, 70)) console.log(chalk.white('  ' + line));
  console.log();

  // Write starter code to workspace
  const ext = (challenge.codeLanguage ?? trackId) === 'javascript' ? '.js' : '.py';
  const workspaceDir = path.join(os.homedir(), '.codeshift', 'workspace');
  if (!fs.existsSync(workspaceDir)) fs.mkdirSync(workspaceDir, { recursive: true });
  const filePath = path.join(workspaceDir, `challenge${ext}`);
  fs.writeFileSync(filePath, challenge.starterCode ?? `# Write your solution here\n`, 'utf-8');

  console.log(chalk.cyan.bold(`  File: ${filePath}`));
  console.log();
  console.log(chalk.gray('  1. Open the file in your editor'));
  console.log(chalk.gray('  2. Build your solution'));
  console.log(chalk.gray('  3. Save the file'));
  console.log(chalk.gray('  4. Press [Enter] to run the test suite'));
  console.log(chalk.gray('\n  Type [M] to return to the challenges menu.\n'));

  while (true) {
    const val = await input({
      message: chalk.gray('↵  Press [Enter] to test  ·  [M] back'),
      default: '',
    });

    if (val.trim().toLowerCase() === 'm' || val.trim().toLowerCase() === 'q') return;

    console.log(chalk.gray('\n  Running your solution...\n'));

    const testCases: TestCase[] = (challenge.testCases ?? []).map((tc) => ({
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      description: tc.description,
    }));

    if (testCases.length === 0) {
      markChallengeComplete(challenge.id, challenge.xp);
      console.log(chalk.green.bold(`\n  ${symbols.check} Challenge complete!`));
      console.log(chalk.hex('#FFD700').bold(`  +${challenge.xp} XP`));
      checkBadges({ type: 'challenge_complete' });
      break;
    }

    const result = await runTestCases(challenge.codeLanguage ?? trackId, filePath, testCases);

    for (const tr of result.results) {
      if (tr.passed) {
        console.log(chalk.green(`  ${symbols.check} ${tr.description}`));
      } else {
        console.log(chalk.red(`  ${symbols.cross} ${tr.description}`));
        console.log(chalk.gray(`      Expected: "${tr.expected}"`));
        console.log(chalk.red(`      Got:      "${tr.actual}"`));
      }
    }
    console.log();

    if (result.allPassed) {
      markChallengeComplete(challenge.id, challenge.xp);
      console.log(chalk.green.bold(`  ${symbols.check} All tests passed! Challenge complete!`));
      console.log(chalk.hex('#FFD700').bold(`  +${challenge.xp} XP  ·  Total: ${getProgress().totalXP} XP`));
      console.log();
      checkBadges({ type: 'challenge_complete' });
      break;
    }

    const passed = result.results.filter((r) => r.passed).length;
    console.log(chalk.yellow(`  ${passed}/${testCases.length} tests passing. Keep going!\n`));
  }

  await input({ message: chalk.gray('↵  Press [Enter] to return to challenges...'), default: '' });
}
