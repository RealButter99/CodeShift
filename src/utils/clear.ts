import { isWindows } from './platform.js';

export function clearTerminal(): void {
  if (isWindows()) {
    process.stdout.write('\x1Bc');
  } else {
    process.stdout.write('\x1B[2J\x1B[0f');
  }
}

export function clearLine(): void {
  process.stdout.write('\r\x1B[K');
}
