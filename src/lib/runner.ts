import { spawn } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { detectRuntime } from '../utils/platform.js';

export interface TestCase {
  input?: string;
  expectedOutput: string;
  description?: string;
}

export interface TestResult {
  passed: boolean;
  description: string;
  expected: string;
  actual: string;
}

export interface RunResult {
  success: boolean;
  stdout: string;
  stderr: string;
  exitCode: number;
  error?: string;
}

export interface TestSuiteResult {
  allPassed: boolean;
  results: TestResult[];
  stdout: string;
  stderr: string;
}

const workspaceDir = path.join(os.homedir(), '.codeshift', 'workspace');

export function ensureWorkspace(): void {
  if (!fs.existsSync(workspaceDir)) {
    fs.mkdirSync(workspaceDir, { recursive: true });
  }
}

export function getWorkspaceFile(language: string): string {
  ensureWorkspace();
  const ext = languageExtension(language);
  return path.join(workspaceDir, `current${ext}`);
}

export function writeWorkspaceFile(language: string, code: string): string {
  const filePath = getWorkspaceFile(language);
  fs.writeFileSync(filePath, code, 'utf-8');
  return filePath;
}

function languageExtension(language: string): string {
  switch (language.toLowerCase()) {
    case 'python': return '.py';
    case 'javascript': return '.js';
    case 'java': return '.java';
    case 'rust': return '.rs';
    case 'go': return '.go';
    default: return '.txt';
  }
}

async function runProcess(
  command: string,
  args: string[],
  input?: string,
  timeoutMs = 10000,
): Promise<RunResult> {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';

    const proc = spawn(command, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    });

    const timer = setTimeout(() => {
      proc.kill();
      resolve({
        success: false,
        stdout,
        stderr,
        exitCode: -1,
        error: 'Execution timed out (10s). Make sure your code doesn\'t have infinite loops.',
      });
    }, timeoutMs);

    proc.stdout.on('data', (data: Buffer) => {
      stdout += data.toString();
    });

    proc.stderr.on('data', (data: Buffer) => {
      stderr += data.toString();
    });

    if (input) {
      proc.stdin.write(input);
      proc.stdin.end();
    }

    proc.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        success: code === 0,
        stdout: stdout.trim(),
        stderr: stderr.trim(),
        exitCode: code ?? -1,
      });
    });

    proc.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        success: false,
        stdout,
        stderr,
        exitCode: -1,
        error: err.message,
      });
    });
  });
}

export async function runCode(language: string, filePath: string, input?: string): Promise<RunResult> {
  const runtime = await detectRuntime(language);
  if (!runtime) {
    const installHelp = getInstallHelp(language);
    return {
      success: false,
      stdout: '',
      stderr: '',
      exitCode: -1,
      error: installHelp,
    };
  }

  const args = getRuntimeArgs(language, filePath);
  return runProcess(runtime, args, input);
}

export async function runTestCases(
  language: string,
  filePath: string,
  testCases: TestCase[],
): Promise<TestSuiteResult> {
  const results: TestResult[] = [];
  let allPassed = true;
  let lastStdout = '';
  let lastStderr = '';

  for (const tc of testCases) {
    const result = await runCode(language, filePath, tc.input);
    lastStdout = result.stdout;
    lastStderr = result.stderr;

    if (result.error) {
      results.push({
        passed: false,
        description: tc.description ?? 'Test case',
        expected: tc.expectedOutput,
        actual: result.error,
      });
      allPassed = false;
      continue;
    }

    const actual = result.stdout.trim();
    const expected = tc.expectedOutput.trim();
    const passed = actual === expected;

    if (!passed) allPassed = false;

    results.push({
      passed,
      description: tc.description ?? 'Test case',
      expected,
      actual,
    });
  }

  return { allPassed, results, stdout: lastStdout, stderr: lastStderr };
}

function getRuntimeArgs(language: string, filePath: string): string[] {
  switch (language.toLowerCase()) {
    case 'python': return [filePath];
    case 'javascript': return [filePath];
    default: return [filePath];
  }
}

function getInstallHelp(language: string): string {
  switch (language.toLowerCase()) {
    case 'python':
      if (process.platform === 'win32') {
        return 'Python not found. Install from python.org/downloads or run: winget install Python.Python.3';
      }
      return 'Python not found. Install with: brew install python3 (Mac) or sudo apt install python3 (Linux)';
    case 'javascript':
      return 'Node.js not found. Install from nodejs.org/downloads';
    default:
      return `Runtime for ${language} not found. Please install it and ensure it is in your PATH.`;
  }
}
