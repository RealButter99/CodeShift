import figlet from 'figlet';
import chalk from 'chalk';

export function renderLogo(): string {
  try {
    const ascii = figlet.textSync('CodeShift', {
      font: 'Standard',
      horizontalLayout: 'default',
      verticalLayout: 'default',
    });
    return chalk.cyan(ascii);
  } catch {
    return chalk.cyan.bold('  CodeShift');
  }
}

export function renderSmallLogo(): string {
  return chalk.cyan.bold('◆ CodeShift') + chalk.gray(' — Learn to code. Never leave the terminal.');
}

export function renderTagline(): string {
  return chalk.gray('  Learn to code. Never leave the terminal.');
}
