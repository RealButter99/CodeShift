import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import type { Lesson } from '../lessons/schema.js';
import { LessonHeader, ConceptBlock } from './LessonView.js';
import { CodeBlock } from './CodeBlock.js';
import { validateSingleBlank } from '../lessons/validator.js';
import { SuccessScreen } from './SuccessScreen.js';
import { wrapText } from '../utils/wrap.js';

interface FillBlankProps {
  lesson: Lesson;
  totalXP: number;
  onComplete: (correct: boolean, xpEarned: number) => void;
}

export function FillBlank({ lesson, totalXP, onComplete }: FillBlankProps): React.ReactElement {
  const [input, setInput] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string; answer?: string } | null>(null);
  const [done, setDone] = useState(false);

  useInput((char, key) => {
    if (done) {
      if (key.return) onComplete(feedback?.correct ?? false, feedback?.correct ? lesson.xp : 0);
      return;
    }

    if (feedback) {
      if (key.return) {
        if (attempts >= 2 || feedback.correct) {
          setDone(true);
        } else {
          setFeedback(null);
          setInput('');
        }
      }
      return;
    }

    if (key.return) {
      if (!input.trim()) return;
      const result = validateSingleBlank(lesson, input.trim());
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);

      if (result.correct) {
        setFeedback({ correct: true, message: 'Correct!' });
        setDone(true);
      } else if (newAttempts >= 2) {
        setFeedback({
          correct: false,
          message: `The correct answer is: ${lesson.blanks?.[0] ?? ''}`,
          answer: lesson.blanks?.[0],
        });
        setDone(true);
      } else {
        setFeedback({
          correct: false,
          message: `Not quite. Try again. ${lesson.hint ? `Hint: ${lesson.hint}` : ''}`,
        });
      }
      return;
    }

    if (key.backspace || key.delete) {
      setInput((prev) => prev.slice(0, -1));
      return;
    }

    if (char && !key.ctrl && !key.meta) {
      setInput((prev) => prev + char);
    }
  });

  const questionLines = wrapText(lesson.question, 68);

  return (
    <Box flexDirection="column">
      <LessonHeader lesson={lesson} totalXP={totalXP} />
      <ConceptBlock text={lesson.concept} />

      {lesson.codeExample && (
        <CodeBlock
          code={lesson.codeExample}
          language={lesson.codeLanguage ?? lesson.track}
        />
      )}

      <Box marginTop={1} flexDirection="column">
        {questionLines.map((line, i) => (
          <Text key={i} color="white">{line}</Text>
        ))}
      </Box>

      {!feedback && (
        <Box marginTop={1}>
          <Text color="cyan">› </Text>
          <Text>{input}</Text>
          <Text color="cyan" dimColor>█</Text>
        </Box>
      )}

      {feedback && (
        <Box marginTop={1} flexDirection="column">
          {feedback.correct ? (
            <SuccessScreen
              xp={lesson.xp}
              totalXP={totalXP + lesson.xp}
              explanation={`Why this works: ${lesson.blanks?.[0] ?? 'correct'} is the right answer.`}
            />
          ) : (
            <Box flexDirection="column">
              <Text color="red">✗ {feedback.message}</Text>
              {done && lesson.hint && (
                <Text color="gray" dimColor>Hint: {lesson.hint}</Text>
              )}
            </Box>
          )}
          <Text color="gray" dimColor marginTop={1}>Press [Enter] to continue...</Text>
        </Box>
      )}

      {!feedback && (
        <Text color="gray" dimColor marginTop={1}>Type your answer and press [Enter]  ·  Attempts: {attempts}/2</Text>
      )}
    </Box>
  );
}
