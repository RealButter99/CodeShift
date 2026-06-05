import { input as promptInput, confirm } from '@inquirer/prompts';
import chalk from 'chalk';
import * as fs from 'fs';
import type { Lesson } from '../lessons/schema.js';
import { markLessonComplete, getProgress } from '../lib/storage.js';
import { validateSingleBlank, validateMultipleChoice } from '../lessons/validator.js';
import { runTestCases, type TestCase } from '../lib/runner.js';
import { clearTerminal } from '../utils/clear.js';
import { c, symbols } from '../lib/colors.js';
import { wrapText } from '../utils/wrap.js';
import { renderSmallLogo } from '../utils/logo.js';
import * as path from 'path';
import * as os from 'os';

const LABELS = ['A', 'B', 'C', 'D'];

const TYPE_LABELS: Record<string, string> = {
  read:            '📖  READ',
  fill_blank:      '✏️   FILL IN THE BLANK',
  multiple_choice: '🔘  MULTIPLE CHOICE',
  write_code:      '💻  WRITE CODE',
  fix_bug:         '🐛  FIX THE BUG',
  mini_project:    '🏗️   MINI PROJECT',
  explain_code:    '🔍  EXPLAIN THIS CODE',
};

// ─── Outcome ─────────────────────────────────────────────────────────────────

export interface LessonOutcome {
  result: 'completed' | 'failed' | 'menu';
  firstTry: boolean;
}

const MENU_INPUTS = new Set(['m', 'menu', ':q', 'quit', 'exit', 'q']);

function isMenuInput(val: string): boolean {
  return MENU_INPUTS.has(val.trim().toLowerCase());
}

// ─── Print helpers ────────────────────────────────────────────────────────────

function printHeader(lesson: Lesson, totalXP: number): void {
  const trackName = lesson.track.charAt(0).toUpperCase() + lesson.track.slice(1);
  console.log(
    chalk.cyan(trackName) +
    chalk.gray(` · Level ${lesson.level} · Lesson ${lesson.lesson}  ·  `) +
    chalk.hex('#FFD700')(`${totalXP} XP`),
  );
  console.log(chalk.white.bold(lesson.title));
  console.log(chalk.bgGray.black(` ${TYPE_LABELS[lesson.type] ?? lesson.type} `));
  console.log(c.separator);
  console.log();
}

function printConcept(concept: string): void {
  for (const line of wrapText(concept, 72)) console.log(line || '');
  console.log();
}

function printCodeExample(code: string, language?: string): void {
  const lang = language ?? 'code';
  console.log(chalk.gray(`  ┌─ ${lang} ${'─'.repeat(Math.max(0, 66 - lang.length))}`));
  for (const line of code.split('\n')) console.log(chalk.gray('  │ ') + line);
  console.log(chalk.gray('  └' + '─'.repeat(69)));
  console.log();
}

function printSuccess(xp: number, totalXP: number, explanation?: string): void {
  console.log(chalk.green.bold(`\n  ${symbols.check} Correct!`));
  if (explanation) {
    for (const line of wrapText(`  Why this works: ${explanation}`, 70))
      console.log(chalk.gray(line));
  }
  console.log();
  console.log(
    chalk.hex('#FFD700').bold(`  +${xp} XP`) +
    chalk.gray(`  ·  Total: ${totalXP + xp} XP`),
  );
  console.log();
}

function printWrong(message: string, hint?: string, showHint = true): void {
  console.log(chalk.red.bold(`\n  ${symbols.cross} ${message}`));
  if (hint && showHint) console.log(chalk.yellow(`  💡 Hint: ${hint}`));
  console.log();
}

function printMenuTip(): void {
  console.log(chalk.gray('  Type [M] at any prompt to return to the main menu.\n'));
}

async function pressEnter(msg = 'Press [Enter] to continue...'): Promise<void> {
  await promptInput({ message: chalk.gray(`↵  ${msg}`), default: '' });
}

// ─── Main entry point ─────────────────────────────────────────────────────────

export async function runLesson(lesson: Lesson): Promise<LessonOutcome> {
  const { totalXP } = getProgress();

  clearTerminal();
  console.log(renderSmallLogo());
  printHeader(lesson, totalXP);
  printConcept(lesson.concept);
  if (lesson.codeExample) {
    printCodeExample(lesson.codeExample, lesson.codeLanguage ?? lesson.track);
  }

  switch (lesson.type) {
    case 'read':            return runReadLesson(lesson, totalXP);
    case 'fill_blank':      return runFillBlank(lesson, totalXP);
    case 'multiple_choice': return runMultipleChoice(lesson, totalXP);
    case 'write_code':      return runWriteCode(lesson, totalXP);
    case 'fix_bug':         return runFixBug(lesson, totalXP);
    case 'mini_project':    return runMiniProject(lesson, totalXP);
    case 'explain_code':    return runExplainCode(lesson, totalXP);
    default:
      await pressEnter();
      return { result: 'completed', firstTry: true };
  }
}

// ─── Lesson type runners ──────────────────────────────────────────────────────

async function runReadLesson(lesson: Lesson, totalXP: number): Promise<LessonOutcome> {
  printMenuTip();
  const val = await promptInput({ message: chalk.gray('↵  Press [Enter] to continue...'), default: '' });
  if (isMenuInput(val)) return { result: 'menu', firstTry: false };
  markLessonComplete(lesson.track, lesson.id, lesson.xp);
  printSuccess(lesson.xp, totalXP);
  return { result: 'completed', firstTry: true };
}

async function runFillBlank(lesson: Lesson, totalXP: number): Promise<LessonOutcome> {
  for (const line of wrapText(lesson.question, 70)) console.log(chalk.white(line));
  console.log();
  printMenuTip();

  let attempts = 0;

  while (true) {
    const raw = await promptInput({
      message: chalk.cyan('›'),
      default: '',
    });

    if (isMenuInput(raw)) return { result: 'menu', firstTry: false };
    if (!raw.trim()) continue; // ignore empty

    const result = validateSingleBlank(lesson, raw.trim());
    const isFirstTry = attempts === 0;
    attempts++;

    if (result.correct) {
      markLessonComplete(lesson.track, lesson.id, lesson.xp);
      printSuccess(
        lesson.xp, totalXP,
        lesson.blanks?.[0] ? `"${lesson.blanks[0]}" is the correct answer.` : undefined,
      );
      return { result: 'completed', firstTry: isFirstTry };
    }

    // Show hint only after the first wrong attempt
    printWrong('Not quite — try again.', lesson.hint, attempts >= 1);
  }
}

async function runMultipleChoice(lesson: Lesson, totalXP: number): Promise<LessonOutcome> {
  const choices = lesson.choices ?? [];
  for (const line of wrapText(lesson.question, 70)) console.log(chalk.white(line));
  console.log();
  choices.forEach((choice, i) => {
    console.log(chalk.cyan(`  [${LABELS[i] ?? i + 1}]`) + `  ${choice.label}`);
  });
  console.log();
  printMenuTip();

  let attempts = 0;

  while (true) {
    const raw = await promptInput({
      message: chalk.cyan('›') + chalk.gray(' (A/B/C/D)'),
      default: '',
    });

    if (isMenuInput(raw)) return { result: 'menu', firstTry: false };
    const upper = raw.trim().toUpperCase();
    if (!LABELS.slice(0, choices.length).includes(upper)) {
      console.log(chalk.gray(`  Please type ${LABELS.slice(0, choices.length).join(', ')}\n`));
      continue;
    }

    const idx = LABELS.indexOf(upper);
    const result = validateMultipleChoice(lesson, idx);
    const correctIdx = choices.findIndex((ch) => ch.correct);
    const isFirstTry = attempts === 0;
    attempts++;

    if (result.correct) {
      markLessonComplete(lesson.track, lesson.id, lesson.xp);
      printSuccess(lesson.xp, totalXP);
      return { result: 'completed', firstTry: isFirstTry };
    }

    printWrong(
      `Not quite. Correct: ${chalk.white.bold(LABELS[correctIdx] ?? '')} — ${choices[correctIdx]?.label ?? ''}`,
      lesson.hint,
      attempts >= 1,
    );
  }
}

async function runExplainCode(lesson: Lesson, totalXP: number): Promise<LessonOutcome> {
  // explain_code uses choices (multiple choice) or blanks (fill blank)
  if (lesson.choices && lesson.choices.length > 0) {
    return runMultipleChoice(lesson, totalXP);
  }
  return runFillBlank(lesson, totalXP);
}

async function runWriteCode(lesson: Lesson, totalXP: number): Promise<LessonOutcome> {
  const ext = lesson.codeLanguage === 'javascript' ? '.js' : '.py';
  const workspaceDir = path.join(os.homedir(), '.codeshift', 'workspace');
  if (!fs.existsSync(workspaceDir)) fs.mkdirSync(workspaceDir, { recursive: true });
  const filePath = path.join(workspaceDir, `current${ext}`);
  fs.writeFileSync(filePath, lesson.starterCode ?? `# Write your solution here\n`, 'utf-8');

  for (const line of wrapText(lesson.question, 70)) console.log(chalk.white(line));
  console.log();
  console.log(chalk.cyan.bold(`  File: ${filePath}`));
  console.log();
  console.log(chalk.gray('  1. Open that file in your editor'));
  console.log(chalk.gray('  2. Write your solution'));
  console.log(chalk.gray('  3. Save the file'));
  console.log(chalk.gray('  4. Come back here and press [Enter] to run tests'));
  printMenuTip();

  while (true) {
    const val = await promptInput({
      message: chalk.gray('↵  Press [Enter] when ready  ·  [M] main menu'),
      default: '',
    });
    if (isMenuInput(val)) return { result: 'menu', firstTry: false };

    console.log(chalk.gray('\n  Running test cases...\n'));

    const testCases: TestCase[] = (lesson.testCases ?? []).map((tc) => ({
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      description: tc.description,
    }));

    if (testCases.length === 0) {
      markLessonComplete(lesson.track, lesson.id, lesson.xp);
      printSuccess(lesson.xp, totalXP, 'No test cases — marked complete.');
      return { result: 'completed', firstTry: true };
    }

    const result = await runTestCases(lesson.codeLanguage ?? 'python', filePath, testCases);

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
      markLessonComplete(lesson.track, lesson.id, lesson.xp);
      printSuccess(lesson.xp, totalXP, 'All test cases passed!');
      return { result: 'completed', firstTry: true };
    }

    const passed = result.results.filter((r) => r.passed).length;
    printWrong(`${passed}/${testCases.length} tests passed. Fix the failing tests and try again.`);
    console.log(chalk.gray('  Edit the file, save it, then press [Enter] to test again.\n'));
  }
}

async function runFixBug(lesson: Lesson, totalXP: number): Promise<LessonOutcome> {
  for (const line of wrapText(lesson.question, 70)) console.log(chalk.white(line));
  console.log();
  printMenuTip();

  let attempts = 0;

  while (true) {
    const raw = await promptInput({ message: chalk.cyan('Fix ›') });
    if (isMenuInput(raw)) return { result: 'menu', firstTry: false };
    if (!raw.trim()) continue;

    const result = validateSingleBlank(lesson, raw.trim());
    const isFirstTry = attempts === 0;
    attempts++;

    if (result.correct) {
      markLessonComplete(lesson.track, lesson.id, lesson.xp);
      printSuccess(lesson.xp, totalXP, `"${raw.trim()}" is the correct fix.`);
      return { result: 'completed', firstTry: isFirstTry };
    }

    printWrong(
      `Not quite. The fix is: ${chalk.white.bold(lesson.blanks?.[0] ?? '')}`,
      lesson.hint,
      attempts >= 1,
    );
  }
}

async function runMiniProject(lesson: Lesson, totalXP: number): Promise<LessonOutcome> {
  if (lesson.isPro && !getProgress().isPro) {
    console.log(chalk.hex('#A78BFA').bold('  🔒 This is a Pro lesson.'));
    console.log(chalk.gray('  Upgrade at: codeshift.dev/upgrade'));
    console.log();
    await pressEnter();
    return { result: 'failed', firstTry: false };
  }
  return runWriteCode(lesson, totalXP);
}
