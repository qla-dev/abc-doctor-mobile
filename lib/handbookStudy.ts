export const studyKindLabels = {
  multiple: 'quiz.multipleChoice',
  truefalse: 'quiz.trueFalse',
  open: 'quiz.openQuestion',
  flashcards: 'quiz.flashcards',
} as const;

export type StudyKind = keyof typeof studyKindLabels;

export function isStudyKind(value?: string): value is StudyKind {
  return value !== undefined && Object.hasOwn(studyKindLabels, value);
}

export function studyKindFromContext(context?: string | null): StudyKind | undefined {
  if (context?.startsWith('handbook-quiz:')) return 'multiple';
  const match = context?.match(/^handbook-study:([^:]+):[^:]+$/);
  return isStudyKind(match?.[1]) ? match[1] : undefined;
}
