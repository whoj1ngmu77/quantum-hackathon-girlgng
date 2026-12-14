import { beforeEach, describe, expect, it } from "vitest";
import {
  createDefaultProgress,
  loadProgress,
  PROGRESS_STORAGE_KEY,
  resetProgress,
  saveProgress,
} from "../progressStorage";

describe("progressStorage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("saves and loads valid progress safely", () => {
    const sample = {
      completedLessons: [3, 1, 1],
      lastLessonSlug: "measurement",
      flashcardStatus: { "fc-1-1": "known" as const },
      quizScores: [
        {
          id: "q1",
          difficulty: "beginner" as const,
          score: 5,
          total: 6,
          percentage: 83,
          completedAt: "2026-12-14T00:00:00.000Z",
        },
      ],
      completedChallenges: ["chal-first-lesson"],
    };

    expect(saveProgress(sample)).toBe(true);
    const loaded = loadProgress();
    expect(loaded.completedLessons).toEqual([1, 3]);
    expect(loaded.lastLessonSlug).toBe("measurement");
    expect(loaded.flashcardStatus["fc-1-1"]).toBe("known");
    expect(loaded.quizScores).toHaveLength(1);
    expect(loaded.completedChallenges).toEqual(["chal-first-lesson"]);
  });

  it("recovers cleanly from corrupted JSON or invalid field types", () => {
    localStorage.setItem(PROGRESS_STORAGE_KEY, "{not valid json!!!");
    expect(loadProgress()).toEqual(createDefaultProgress());

    localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        completedLessons: ["bad", -5, 2],
        lastLessonSlug: 123,
        flashcardStatus: { "fc-1-1": "unknown_status", "fc-1-2": "known" },
        quizScores: [{ bad: true }],
        completedChallenges: "not-an-array",
      })
    );

    const recovered = loadProgress();
    expect(recovered.completedLessons).toEqual([]);
    expect(recovered.lastLessonSlug).toBeNull();
    expect(recovered.flashcardStatus).toEqual({ "fc-1-2": "known" });
    expect(recovered.quizScores).toEqual([]);
    expect(recovered.completedChallenges).toEqual([]);

    const cleared = resetProgress();
    expect(cleared).toEqual(createDefaultProgress());
  });
});
