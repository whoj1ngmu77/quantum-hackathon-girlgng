import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { ACADEMY_CHALLENGES } from "../data/challenges";
import { FLASHCARDS } from "../data/flashcards";
import { LESSONS } from "../data/lessons";
import type {
  AcademyProgress,
  ChallengeRecord,
  FlashcardStatus,
  QuizScoreRecord,
} from "../types/academy";
import {
  loadProgress,
  resetProgress as clearStoredProgress,
  saveProgress,
} from "../utils/progressStorage";

interface AcademyContextValue {
  progress: AcademyProgress;
  challenges: ChallengeRecord[];
  markLessonVisited: (slug: string) => void;
  markLessonCompleted: (lessonId: number) => void;
  setFlashcardStatus: (cardId: string, status: FlashcardStatus) => void;
  recordQuizScore: (record: QuizScoreRecord) => void;
  markLabRunCompleted: () => void;
  resetAllProgress: () => void;
}

const AcademyContext = createContext<AcademyContextValue | null>(null);

function deriveChallenges(progress: AcademyProgress): ChallengeRecord[] {
  const knownCards = Object.values(progress.flashcardStatus).filter((s) => s === "known").length;
  const hasHighQuiz = progress.quizScores.some((q) => q.percentage >= 80);
  const completedSet = new Set(progress.completedLessons);

  const checkMap: Record<string, boolean> = {
    "chal-first-lesson": completedSet.size >= 1,
    "chal-five-lessons": [1, 2, 3, 4, 5].every((id) => completedSet.has(id)),
    "chal-all-lessons": LESSONS.every((l) => completedSet.has(l.id)),
    "chal-flashcards-15": knownCards >= Math.min(15, FLASHCARDS.length),
    "chal-quiz-80": hasHighQuiz,
    "chal-lab-run": progress.completedChallenges.includes("chal-lab-run"),
  };

  return ACADEMY_CHALLENGES.map((c) => ({
    ...c,
    completed: Boolean(checkMap[c.id] || progress.completedChallenges.includes(c.id)),
  }));
}

export function AcademyProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<AcademyProgress>(() => loadProgress());

  const updateAndPersist = useCallback(
    (updater: (prev: AcademyProgress) => AcademyProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        saveProgress(next);
        return next;
      });
    },
    []
  );

  const markLessonVisited = useCallback(
    (slug: string) => {
      updateAndPersist((prev) => {
        if (prev.lastLessonSlug === slug) return prev;
        return { ...prev, lastLessonSlug: slug };
      });
    },
    [updateAndPersist]
  );

  const markLessonCompleted = useCallback(
    (lessonId: number) => {
      updateAndPersist((prev) => {
        if (prev.completedLessons.includes(lessonId)) return prev;
        const completedLessons = [...prev.completedLessons, lessonId].sort((a, b) => a - b);
        return { ...prev, completedLessons };
      });
    },
    [updateAndPersist]
  );

  const setFlashcardStatus = useCallback(
    (cardId: string, status: FlashcardStatus) => {
      updateAndPersist((prev) => ({
        ...prev,
        flashcardStatus: { ...prev.flashcardStatus, [cardId]: status },
      }));
    },
    [updateAndPersist]
  );

  const recordQuizScore = useCallback(
    (record: QuizScoreRecord) => {
      updateAndPersist((prev) => ({
        ...prev,
        quizScores: [record, ...prev.quizScores].slice(0, 20),
      }));
    },
    [updateAndPersist]
  );

  const markLabRunCompleted = useCallback(() => {
    updateAndPersist((prev) => {
      if (prev.completedChallenges.includes("chal-lab-run")) return prev;
      return {
        ...prev,
        completedChallenges: [...prev.completedChallenges, "chal-lab-run"],
      };
    });
  }, [updateAndPersist]);

  const resetAllProgress = useCallback(() => {
    setProgress(clearStoredProgress());
  }, []);

  const challenges = useMemo(() => deriveChallenges(progress), [progress]);

  const value = useMemo<AcademyContextValue>(
    () => ({
      progress,
      challenges,
      markLessonVisited,
      markLessonCompleted,
      setFlashcardStatus,
      recordQuizScore,
      markLabRunCompleted,
      resetAllProgress,
    }),
    [
      progress,
      challenges,
      markLessonVisited,
      markLessonCompleted,
      setFlashcardStatus,
      recordQuizScore,
      markLabRunCompleted,
      resetAllProgress,
    ]
  );

  return <AcademyContext.Provider value={value}>{children}</AcademyContext.Provider>;
}

export function useAcademy(): AcademyContextValue {
  const ctx = useContext(AcademyContext);
  if (!ctx) {
    throw new Error("useAcademy must be used inside AcademyProvider.");
  }
  return ctx;
}
