import { defineConfig } from 'tsup';
import { cpSync, mkdirSync } from 'fs';
import { resolve } from 'path';

export default defineConfig({
  entry: ['src/cli.ts'],
  format: ['esm'],
  target: 'node18',
  banner: {
    js: '#!/usr/bin/env node',
  },
  outDir: 'dist',
  clean: true,
  sourcemap: false,
  minify: false,
  splitting: false,
  dts: false,
  jsx: 'transform',
  esbuildOptions(options) {
    options.jsx = 'transform';
    options.jsxFactory = 'React.createElement';
    options.jsxFragment = 'React.Fragment';
  },
  // Copy lesson JSON files into dist/tracks so the bundled loader can find them
  async onSuccess() {
    mkdirSync(resolve('dist/tracks'), { recursive: true });
    cpSync(resolve('src/lessons/tracks'), resolve('dist/tracks'), { recursive: true });
    console.log('[tsup] Copied lesson tracks → dist/tracks');
  },
  // Keep node_modules as external — they'll be installed alongside the package
  // Only bundle our own source files
  bundle: true,
  external: [
    'react',
    'react-dom',
    'ink',
    'ink-select-input',
    '@inquirer/prompts',
    'chalk',
    'figlet',
    'conf',
    'got',
    'highlight.js',
    'uuid',
    'wrap-ansi',
    'cli-progress',
    'react-devtools-core',
  ],
});
