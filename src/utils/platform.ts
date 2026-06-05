import { spawn } from 'child_process';

export type Platform = 'windows' | 'mac' | 'linux';

export function getPlatform(): Platform {
  switch (process.platform) {
    case 'win32': return 'windows';
    case 'darwin': return 'mac';
    default: return 'linux';
  }
}

export function isWindows(): boolean {
  return getPlatform() === 'windows';
}

async function commandExists(cmd: string): Promise<boolean> {
  return new Promise((resolve) => {
    const check = isWindows()
      ? spawn('where', [cmd], { shell: true })
      : spawn('which', [cmd], { shell: false });

    check.on('close', (code) => resolve(code === 0));
    check.on('error', () => resolve(false));
  });
}

export async function detectRuntime(language: string): Promise<string | null> {
  switch (language.toLowerCase()) {
    case 'python': {
      if (await commandExists('python3')) return 'python3';
      if (await commandExists('python')) return 'python';
      return null;
    }
    case 'javascript': {
      if (await commandExists('node')) return 'node';
      return null;
    }
    case 'java': {
      if (await commandExists('java')) return 'java';
      return null;
    }
    default:
      return null;
  }
}

export async function checkRuntimes(): Promise<Record<string, boolean>> {
  const [hasPython3, hasPython, hasNode] = await Promise.all([
    commandExists('python3'),
    commandExists('python'),
    commandExists('node'),
  ]);
  return {
    python: hasPython3 || hasPython,
    javascript: hasNode,
    node: hasNode,
  };
}
