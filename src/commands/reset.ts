import { confirm } from '@inquirer/prompts';
import chalk from 'chalk';
import { getProgress, resetProgress, setLicenseKey } from '../lib/storage.js';
import { clearTerminal } from '../utils/clear.js';
import { renderSmallLogo } from '../utils/logo.js';
import { c } from '../lib/colors.js';

export async function resetCommand(): Promise<void> {
  clearTerminal();
  console.log(renderSmallLogo());
  console.log(c.separator);
  console.log();
  console.log(chalk.yellow.bold('  ⚠️  Reset Progress'));
  console.log();
  console.log(chalk.white('  This will permanently delete:'));
  console.log(chalk.gray('  • All lesson progress and completed lessons'));
  console.log(chalk.gray('  • Total XP and track XP'));
  console.log(chalk.gray('  • Streak and badge history'));
  console.log(chalk.gray('  • Daily challenge history'));
  console.log(chalk.gray('  • Spaced repetition review queue'));
  console.log();
  console.log(chalk.cyan('  Your license key (if any) will be preserved.'));
  console.log();

  const confirmed = await confirm({
    message: chalk.red('Are you sure you want to reset all progress? This cannot be undone.'),
    default: false,
  });

  if (!confirmed) {
    console.log(chalk.gray('\n  Reset cancelled. Your progress is safe.\n'));
    return;
  }

  // Preserve Pro license key before wiping
  const existing = getProgress();
  const licenseKey = existing.licenseKey;
  const isPro = existing.isPro;

  resetProgress();

  // Re-apply license so they don't lose Pro access
  if (licenseKey && isPro) {
    setLicenseKey(licenseKey);
    console.log(chalk.green('\n  ✓ Progress reset. Your Pro license has been kept.\n'));
  } else {
    console.log(chalk.green('\n  ✓ Progress reset. Starting fresh!\n'));
  }

  console.log(chalk.gray('  Run `codeshift start` to begin again.\n'));
}
