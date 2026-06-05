import { describe, it, expect } from 'vitest';
import { validateSingleBlank, validateMultipleChoice } from '../lessons/validator.js';
import type { Lesson } from '../lessons/schema.js';

const baseFillLesson: Lesson = {
  id: 'test-1',
  track: 'python',
  level: 1,
  lesson: 1,
  title: 'Test',
  type: 'fill_blank',
  concept: 'Test concept',
  question: 'What is the answer?',
  blanks: ['print'],
  xp: 10,
};

const baseChoiceLesson: Lesson = {
  id: 'test-2',
  track: 'python',
  level: 1,
  lesson: 2,
  title: 'Test Choice',
  type: 'multiple_choice',
  concept: 'Test concept',
  question: 'Which is correct?',
  choices: [
    { label: 'Wrong A', correct: false },
    { label: 'Correct B', correct: true },
    { label: 'Wrong C', correct: false },
    { label: 'Wrong D', correct: false },
  ],
  xp: 10,
};

describe('validateSingleBlank', () => {
  it('returns correct for exact match', () => {
    const result = validateSingleBlank(baseFillLesson, 'print');
    expect(result.correct).toBe(true);
  });

  it('returns correct for case-insensitive match', () => {
    const result = validateSingleBlank(baseFillLesson, 'PRINT');
    expect(result.correct).toBe(true);
  });

  it('returns correct with extra whitespace trimmed', () => {
    const result = validateSingleBlank(baseFillLesson, '  print  ');
    expect(result.correct).toBe(true);
  });

  it('returns incorrect for wrong answer', () => {
    const result = validateSingleBlank(baseFillLesson, 'input');
    expect(result.correct).toBe(false);
    expect(result.message).toContain('print');
  });
});

describe('validateMultipleChoice', () => {
  it('returns correct when selecting the right index', () => {
    const result = validateMultipleChoice(baseChoiceLesson, 1);
    expect(result.correct).toBe(true);
  });

  it('returns incorrect for wrong selection', () => {
    const result = validateMultipleChoice(baseChoiceLesson, 0);
    expect(result.correct).toBe(false);
    expect(result.correctAnswer).toBe('Correct B');
  });

  it('returns incorrect with answer for index 2', () => {
    const result = validateMultipleChoice(baseChoiceLesson, 2);
    expect(result.correct).toBe(false);
  });
});
