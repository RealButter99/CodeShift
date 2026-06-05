import React from 'react';
import { Box, Text } from 'ink';
import type { Lesson } from '../lessons/schema.js';
import { CodeBlock } from './CodeBlock.js';
import { wrapText } from '../utils/wrap.js';

interface LessonHeaderProps {
  lesson: Lesson;
  totalXP: number;
}

export function LessonHeader({ lesson, totalXP }: LessonHeaderProps): React.ReactElement {
  const trackName = lesson.track.charAt(0).toUpperCase() + lesson.track.slice(1);
  return (
    <Box flexDirection="column" marginBottom={1}>
      <Text color="gray">
        <Text color="cyan" bold>{trackName}</Text>
        {' · Level '}{lesson.level}{' · Lesson '}{lesson.lesson}
        {'  ·  '}
        <Text color="#FFD700">{totalXP} XP</Text>
      </Text>
      <Text bold color="white">{lesson.title}</Text>
      <Text color="gray">{'─'.repeat(72)}</Text>
    </Box>
  );
}

interface ConceptBlockProps {
  text: string;
}

export function ConceptBlock({ text }: ConceptBlockProps): React.ReactElement {
  const lines = wrapText(text, 72);
  return (
    <Box flexDirection="column" marginBottom={1}>
      {lines.map((line, i) => (
        <Text key={i} wrap="wrap">{line}</Text>
      ))}
    </Box>
  );
}

interface LessonViewProps {
  lesson: Lesson;
  totalXP: number;
}

export function LessonView({ lesson, totalXP }: LessonViewProps): React.ReactElement {
  return (
    <Box flexDirection="column">
      <LessonHeader lesson={lesson} totalXP={totalXP} />
      <ConceptBlock text={lesson.concept} />
      {lesson.codeExample && (
        <CodeBlock
          code={lesson.codeExample}
          language={lesson.codeLanguage ?? lesson.track}
          title={lesson.codeLanguage ?? lesson.track}
        />
      )}
    </Box>
  );
}
