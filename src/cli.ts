import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import * as path from 'path';
import * as fs from 'fs';
import chalk from 'chalk';
import { c } from './lib/colors.js';
import { renderSmallLogo } from './utils/logo.js';
import { checkRuntimes } from './utils/platform.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Read version from package.json bundled alongside
function getVersion(): string {
  try {
    const pkgPath = path.resolve(__dirname, '..', 'package.json');
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as { version: string };
      return pkg.version;
    }
  } catch { /* ignore */ }
  return '1.0.0';
}

const VERSION = getVersion();
const args = process.argv.slice(2);
const command = args[0];

function printHelp(): void {
  console.log(renderSmallLogo());
  console.log(c.separator);
  console.log();
  console.log(c.bold('  USAGE'));
  console.log(`    ${chalk.cyan('codeshift')} <command> [options]`);
  console.log();
  console.log(c.bold('  COMMANDS'));
  console.log(`    ${chalk.cyan('start')}              Start CodeShift (main menu)`);
  console.log(`    ${chalk.cyan('progress')}           View your learning progress`);
  console.log(`    ${chalk.cyan('activate <key>')}     Activate a Pro license key`);
  console.log(`    ${chalk.cyan('update')}             Check for updates`);
  console.log(`    ${chalk.cyan('cheat [lang]')}       Show language quick-reference card`);
  console.log(`    ${chalk.cyan('reset')}              Wipe all progress and start fresh`);
  console.log(`    ${chalk.cyan('help')}               Show this help message`);
  console.log(`    ${chalk.cyan('version')}            Show version number`);
  console.log();
  console.log(c.bold('  EXAMPLES'));
  console.log(`    ${chalk.gray('codeshift start')}`);
  console.log(`    ${chalk.gray('codeshift activate ABCD-1234-EFGH-5678')}`);
  console.log(`    ${chalk.gray('codeshift progress')}`);
  console.log();
  console.log(c.muted('  Learn more: codeshift.dev'));
  console.log();
}

async function main(): Promise<void> {
  if (!command || command === 'start') {
    // First run: check for runtimes
    const runtimes = await checkRuntimes();

    if (!runtimes.node) {
      console.log(chalk.yellow('  Warning: Node.js not detected in PATH.'));
      console.log(chalk.gray('  JavaScript exercises may not work.'));
      console.log(chalk.gray('  Install from: nodejs.org/downloads'));
      console.log();
    }

    const { startApp } = await import('./commands/start.js');
    await startApp();
    return;
  }

  switch (command) {
    case 'progress': {
      const { showProgress } = await import('./commands/progress.js');
      showProgress();
      break;
    }

    case 'activate': {
      const keyArg = args[1];
      const { activateLicense } = await import('./commands/activate.js');
      await activateLicense(keyArg);
      break;
    }

    case 'update': {
      const { checkForUpdates } = await import('./commands/update.js');
      await checkForUpdates(VERSION);
      break;
    }

    case 'cheat': {
      const trackArg = args[1];
      const { showCheatSheet } = await import('./commands/cheat.js');
      await showCheatSheet(trackArg);
      break;
    }

    case 'reset': {
      const { resetCommand } = await import('./commands/reset.js');
      await resetCommand();
      break;
    }

    case 'version':
    case '-v':
    case '--version': {
      console.log(`codeshift-learn v${VERSION}`);
      break;
    }

    case 'help':
    case '-h':
    case '--help': {
      printHelp();
      break;
    }

    default: {
      console.log(c.error(`  Unknown command: ${command}`));
      console.log(c.muted('  Run `codeshift help` for available commands.'));
      process.exit(1);
    }
  }
}

main().catch((err: unknown) => {
  if (err instanceof Error && err.message.includes('force closed')) {
    // User pressed Ctrl+C — exit cleanly
    process.exit(0);
  }
  console.error(chalk.red('  Unexpected error:'), err instanceof Error ? err.message : String(err));
  process.exit(1);
});
