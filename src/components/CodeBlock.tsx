import React from 'react';
import { Box, Text } from 'ink';
import hljs from 'highlight.js';
import chalk from 'chalk';

interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
}

function ansiHighlight(code: string, language: string): string {
  try {
    const result = hljs.highlight(code, { language, ignoreIllegals: true });
    return convertHljsToAnsi(result.value);
  } catch {
    return code;
  }
}

function convertHljsToAnsi(html: string): string {
  // Convert hljs HTML spans to chalk ANSI codes
  return html
    .replace(/<span class="hljs-keyword">(.*?)<\/span>/g, (_, s) => chalk.cyan(unescapeHtml(s)))
    .replace(/<span class="hljs-string">(.*?)<\/span>/g, (_, s) => chalk.green(unescapeHtml(s)))
    .replace(/<span class="hljs-number">(.*?)<\/span>/g, (_, s) => chalk.yellow(unescapeHtml(s)))
    .replace(/<span class="hljs-comment">(.*?)<\/span>/g, (_, s) => chalk.gray(unescapeHtml(s)))
    .replace(/<span class="hljs-built_in">(.*?)<\/span>/g, (_, s) => chalk.blue(unescapeHtml(s)))
    .replace(/<span class="hljs-function">(.*?)<\/span>/g, (_, s) => chalk.magenta(unescapeHtml(s)))
    .replace(/<span class="hljs-title">(.*?)<\/span>/g, (_, s) => chalk.magenta.bold(unescapeHtml(s)))
    .replace(/<span class="hljs-params">(.*?)<\/span>/g, (_, s) => chalk.white(unescapeHtml(s)))
    .replace(/<span class="hljs-literal">(.*?)<\/span>/g, (_, s) => chalk.yellow(unescapeHtml(s)))
    .replace(/<span class="hljs-attr">(.*?)<\/span>/g, (_, s) => chalk.cyan(unescapeHtml(s)))
    .replace(/<span class="hljs-variable">(.*?)<\/span>/g, (_, s) => chalk.white(unescapeHtml(s)))
    .replace(/<span class="hljs-operator">(.*?)<\/span>/g, (_, s) => chalk.red(unescapeHtml(s)))
    .replace(/<span[^>]*>(.*?)<\/span>/g, (_, s) => unescapeHtml(s))
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"');
}

function unescapeHtml(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export function CodeBlock({ code, language = 'text', title }: CodeBlockProps): React.ReactElement {
  const highlighted = language !== 'text' ? ansiHighlight(code, language) : code;
  const lines = highlighted.split('\n');

  return (
    <Box flexDirection="column" borderStyle="round" borderColor="gray" paddingX={1} marginY={1}>
      {title && (
        <Box>
          <Text color="gray">{title}</Text>
        </Box>
      )}
      {lines.map((line, i) => (
        <Text key={i}>{line || ' '}</Text>
      ))}
    </Box>
  );
}
