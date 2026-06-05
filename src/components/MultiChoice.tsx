import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import type { Lesson } from '../lessons/schema.js';
import { LessonHeader, ConceptBlock } from './LessonView.js';
import { CodeBlock } from './CodeBlock.js';
import { validateMultipleChoice } from '../lessons/validator.js';
import { SuccessScreen } from './SuccessScreen.js';
import { wrapText } from '../utils/wrap.js';

const LABELS = ['A', 'B', 'C', 'D'];

interface MultiChoiceProps {
  lesson: Lesson;
  totalXP: number;
  onComplete: (correct: boolean, xpEarned: number) => void;
}

export function MultiChoice({ lesson, totalXP, onComplete }: MultiChoiceProps): React.ReactElement {
  const [selected, setSelected] = useState(0);
  const [submitted, setSubmitted] = useState<number | null>(null);
  const [correct, setCorrect] = useState<boolean | null>(null);

  const choices = lesson.choices ?? [];

  useInput((input, key) => {
    if (submitted !== null) {
      if (key.return) onComplete(correct ?? false, correct ? lesson.xp : 0);
      return;
    }

    if (key.upArrow) setSelected((s) => Math.max(0, s - 1));
    if (key.downArrow) setSelected((s) => Math.min(choices.length - 1, s + 1));

    if (input === 'a' || input === '1') setSelected(0);
    if (input === 'b' || input === '2') setSelected(1);
    if (input === 'c' || input === '3') setSelected(2);
    if (input === 'd' || input === '4') setSelected(3);

    if (key.return) {
      const result = validateMultipleChoice(lesson, selected);
      setSubmitted(selected);
      setCorrect(result.correct);
    }
  });

  const questionLines = wrapText(lesson.question, 68);
  const correctIndex = choices.findIndex((c) => c.correct);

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

      <Box flexDirection="column" marginTop={1}>
        {choices.map((choice, i) => {
          const label = LABELS[i] ?? String(i + 1);
          const isSelected = i === selected;
          const isSubmitted = submitted !== null;
          const isChosen = submitted === i;
          const isCorrectAnswer = i === correctIndex;

          let color: string = 'white';
          let prefix = isSelected && !isSubmitted ? '› ' : '  ';

          if (isSubmitted) {
            if (isChosen && correct) color = 'green';
            else if (isChosen && !correct) color = 'red';
            else if (isCorrectAnswer && !correct) color = 'green';
            else color = 'gray';
          } else if (isSelected) {
            color = 'cyan';
          }

          return (
            <Box key={i}>
              <Text color={color as 'white'}>{prefix}<Text bold>[{label}]</Text> {choice.label}</Text>
              {isSubmitted && isCorrectAnswer && !isChosen && (
                <Text color="green"> ← correct</Text>
              )}
            </Box>
          );
        })}
      </Box>

      {submitted !== null && (
        <Box marginTop={1} flexDirection="column">
          {correct ? (
            <SuccessScreen xp={lesson.xp} totalXP={totalXP + lesson.xp} />
          ) : (
            <Box flexDirection="column">
              <Text color="red">✗ Not quite.</Text>
              {lesson.hint && <Text color="gray">Why: {lesson.hint}</Text>}
            </Box>
          )}
          <Text color="gray" dimColor>Press [Enter] to continue...</Text>
        </Box>
      )}

      {submitted === null && (
        <Text color="gray" dimColor marginTop={1}>↑↓ or A/B/C/D to select  ·  [Enter] to confirm</Text>
      )}
    </Box>
  );
}
