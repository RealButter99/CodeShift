export type LessonType =
  | 'read'
  | 'fill_blank'
  | 'multiple_choice'
  | 'write_code'
  | 'fix_bug'
  | 'mini_project'
  | 'explain_code';

export interface Choice {
  label: string;
  correct: boolean;
}

export interface TestCase {
  input?: string;
  expectedOutput: string;
  description?: string;
}

export interface Lesson {
  id: string;
  track: string;
  level: number;
  lesson: number;
  title: string;
  type: LessonType;
  concept: string;
  codeExample?: string;
  codeLanguage?: string;
  question: string;
  blanks?: string[];
  choices?: Choice[];
  starterCode?: string;
  testCases?: TestCase[];
  hint?: string;
  xp: number;
  isPro?: boolean;
}

export interface Challenge {
  id: string;
  track: string;
  title: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  concept: string;
  question: string;
  starterCode?: string;
  testCases?: TestCase[];
  xp: number;
  codeLanguage?: string;
}

export interface TrackManifest {
  id: string;
  name: string;
  description: string;
  icon: string;
  levels: number;
  isPro?: boolean;
  levelFiles: string[];
}
