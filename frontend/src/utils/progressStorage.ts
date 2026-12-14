import type {
  AcademyProgress,
  FlashcardStatus,
  QuizDifficulty,
  QuizScoreRecord,
} from "../types/academy";

export const PROGRESS_STORAGE_KEY = "twinlite_quantum_academy_progress_v1";

export function createDefaultProgress(): AcademyProgress {
  return {
    completedLessons: [],
    lastLessonSlug: null,
    flashcardStatus: {},
    quizScores: [],
    completedChallenges: [],
  };
}

function isStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.every((item) => typeof item === "string");
}

function isNumberArray(val: unknown): val is number[] {
  return (
    Array.isArray(val) &&
    val.every((item) => typeof item === "number" && Number.isInteger(item) && item >= 1)
  );
}

function sanitizeQuizScores(val: unknown): QuizScoreRecord[] {
  if (!Array.isArray(val)) return [];
  const validDifficulties = new Set<QuizDifficulty>(["beginner", "intermediate", "advanced"]);
  const cleaned: QuizScoreRecord[] = [];
  for (const item of val) {
    if (
      item &&
      typeof item === "object" &&
      typeof (item as QuizScoreRecord).id === "string" &&
      validDifficulties.has((item as QuizScoreRecord).difficulty) &&
      typeof (item as QuizScoreRecord).score === "number" &&
      typeof (item as QuizScoreRecord).total === "number" &&
      typeof (item as QuizScoreRecord).percentage === "number" &&
      typeof (item as QuizScoreRecord).completedAt === "string"
    ) {
      cleaned.push(item as QuizScoreRecord);
    }
  }
  return cleaned.slice(0, 25);
}

function sanitizeFlashcards(val: unknown): Record<string, FlashcardStatus> {
  if (!val || typeof val !== "object" || Array.isArray(val)) return {};
  const result: Record<string, FlashcardStatus> = {};
  for (const [key, status] of Object.entries(val as Record<string, unknown>)) {
    if (status === "known" || status === "needs_practice") {
      result[key] = status;
    }
  }
  return result;
}

export function loadProgress(storage: Storage | undefined = globalThis?.localStorage): AcademyProgress {
  if (!storage) return createDefaultProgress();
  try {
    const raw = storage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return createDefaultProgress();
    }
    const obj = parsed as Record<string, unknown>;
    return {
      completedLessons: isNumberArray(obj.completedLessons)
        ? Array.from(new Set(obj.completedLessons)).sort((a, b) => a - b)
        : [],
      lastLessonSlug: typeof obj.lastLessonSlug === "string" ? obj.lastLessonSlug : null,
      flashcardStatus: sanitizeFlashcards(obj.flashcardStatus),
      quizScores: sanitizeQuizScores(obj.quizScores),
      completedChallenges: isStringArray(obj.completedChallenges)
        ? Array.from(new Set(obj.completedChallenges))
        : [],
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(
  progress: AcademyProgress,
  storage: Storage | undefined = globalThis?.localStorage
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function resetProgress(storage: Storage | undefined = globalThis?.localStorage): AcademyProgress {
  const empty = createDefaultProgress();
  saveProgress(empty, storage);
  return empty;
}
