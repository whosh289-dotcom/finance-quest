// Shared round-level and round-length rules. Class 12 commerce is the minimum
// and only level; certificate grades are earned separately from accuracy.

export const MIN_ROUND_SIZE = 10;
export const DEFAULT_ROUND_SIZE = 10;
export const MAX_ROUND_SIZE = 30;
export const ROUND_SIZES = [10, 15, 20];

export const GRADES = [
  {
    id: 'master',
    label: 'Master',
    bankLevel: 'master',
    classes: 'Class 12 only',
    hardest: true,
    definition:
      'Class 12 commerce finance fundamentals from openly licensed external question sources.',
  },
];

// Earned certificate grades are based on accuracy, never fixed by the level.
export const PERFORMANCE_GRADES = [
  { id: 'master', label: 'Master', min: 90 },
  { id: 'expert', label: 'Expert', min: 70 },
  { id: 'intermediate', label: 'Intermediate', min: 55 },
  { id: 'beginner', label: 'Beginner', min: 40 },
];

const GRADE_BY_ID = new Map(GRADES.map((grade) => [grade.id, grade]));
const PERFORMANCE_BY_ID = new Map(PERFORMANCE_GRADES.map((grade) => [grade.id, grade]));
const LEGACY_ALIASES = {
  easy: 'master',
  medium: 'master',
  hard: 'master',
  beginner: 'master',
  intermediate: 'master',
  expert: 'master',
};

export function normalizeGrade(raw) {
  const value = String(raw || '').trim().toLowerCase();
  if (GRADE_BY_ID.has(value)) return value;
  return LEGACY_ALIASES[value] || GRADES[0].id;
}

export function gradeLabel(raw) {
  return GRADE_BY_ID.get(normalizeGrade(raw)).label;
}

export function gradeDefinition(raw) {
  return GRADE_BY_ID.get(normalizeGrade(raw)).definition;
}

export function bankLevelFor(raw) {
  return GRADE_BY_ID.get(normalizeGrade(raw)).bankLevel;
}

export function isHardestGrade(raw) {
  return Boolean(GRADE_BY_ID.get(normalizeGrade(raw))?.hardest);
}

export function performanceGrade(accuracy) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0)));
  return PERFORMANCE_GRADES.find((grade) => pct >= grade.min)?.id || 'not-passed';
}

export function performanceGradeLabel(rawOrAccuracy) {
  const value = String(rawOrAccuracy ?? '').trim().toLowerCase();
  if (value === 'not-passed') return 'Not passed';
  if (PERFORMANCE_BY_ID.has(value)) return PERFORMANCE_BY_ID.get(value).label;
  const numeric = Number(rawOrAccuracy);
  if (!Number.isFinite(numeric)) return 'Not passed';
  return numeric >= 40 ? performanceGradeLabel(performanceGrade(numeric)) : 'Not passed';
}

export function normalizeRoundSize(raw) {
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value)) return DEFAULT_ROUND_SIZE;
  return Math.min(MAX_ROUND_SIZE, Math.max(MIN_ROUND_SIZE, value));
}
