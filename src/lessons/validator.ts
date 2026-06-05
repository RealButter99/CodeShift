import type { Lesson } from './schema.js';

export interface ValidationResult {
  correct: boolean;
  message: string;
  correctAnswer?: string;
}

export function validateFillBlank(lesson: Lesson, userAnswers: string[]): ValidationResult {
  if (!lesson.blanks || lesson.blanks.length === 0) {
    return { correct: false, message: 'No blanks defined for this lesson.' };
  }

  const allCorrect = lesson.blanks.every((blank, i) => {
    const userAnswer = (userAnswers[i] ?? '').trim().toLowerCase();
    return userAnswer === blank.trim().toLowerCase();
  });

  if (allCorrect) {
    return { correct: true, message: 'Correct!' };
  }

  const correctDisplay = lesson.blanks.join(', ');
  return {
    correct: false,
    message: `Not quite. The correct answer is: ${correctDisplay}`,
    correctAnswer: correctDisplay,
  };
}

export function validateSingleBlank(lesson: Lesson, userAnswer: string): ValidationResult {
  return validateFillBlank(lesson, [userAnswer]);
}

export function validateMultipleChoice(lesson: Lesson, selectedIndex: number): ValidationResult {
  if (!lesson.choices || lesson.choices.length === 0) {
    return { correct: false, message: 'No choices defined for this lesson.' };
  }

  const selected = lesson.choices[selectedIndex];
  if (!selected) {
    return { correct: false, message: 'Invalid selection.' };
  }

  if (selected.correct) {
    return { correct: true, message: 'Correct!' };
  }

  const correctChoice = lesson.choices.find((c) => c.correct);
  return {
    correct: false,
    message: `Not quite. The correct answer is: ${correctChoice?.label ?? 'unknown'}`,
    correctAnswer: correctChoice?.label,
  };
}

export function normalizeAnswer(answer: string): string {
  return answer.trim().toLowerCase().replace(/\s+/g, ' ');
}
