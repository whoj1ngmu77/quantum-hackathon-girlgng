import { describe, expect, it } from "vitest";
import { QUIZ_QUESTIONS } from "../../data/quizzes";
import { computeQuizSummary, gradeQuizQuestion } from "../quizScoring";

describe("quizScoring", () => {
  it("grades all 6 question types accurately", () => {
    const mc = QUIZ_QUESTIONS.find((q) => q.type === "multiple-choice")!;
    const tf = QUIZ_QUESTIONS.find((q) => q.type === "true-false")!;
    const bs = QUIZ_QUESTIONS.find((q) => q.type === "bitstring")!;
    const sc = QUIZ_QUESTIONS.find((q) => q.type === "scenario")!;
    const mt = QUIZ_QUESTIONS.find((q) => q.type === "matching")!;
    const ord = QUIZ_QUESTIONS.find((q) => q.type === "ordering")!;

    if (mc.type !== "multiple-choice" || tf.type !== "true-false" || bs.type !== "bitstring" || sc.type !== "scenario" || mt.type !== "matching" || ord.type !== "ordering") {
      throw new Error("Missing expected quiz question types");
    }

    const correctResults = [
      gradeQuizQuestion(mc, { type: "multiple-choice", selectedIndex: mc.correctIndex }),
      gradeQuizQuestion(tf, { type: "true-false", selectedAnswer: tf.correctAnswer }),
      gradeQuizQuestion(bs, { type: "bitstring", selectedIndex: bs.correctIndex }),
      gradeQuizQuestion(sc, { type: "scenario", selectedIndex: sc.correctIndex }),
      gradeQuizQuestion(mt, {
        type: "matching",
        mapping: Object.fromEntries(mt.pairs.map((p) => [p.left, p.right])),
      }),
      gradeQuizQuestion(ord, { type: "ordering", order: [...ord.correctOrder] }),
    ];

    expect(correctResults.every((r) => r.isCorrect)).toBe(true);
    expect(computeQuizSummary(correctResults)).toEqual({
      score: 6,
      total: 6,
      percentage: 100,
    });

    const wrongOrd = gradeQuizQuestion(ord, {
      type: "ordering",
      order: [...ord.correctOrder].reverse(),
    });
    expect(wrongOrd.isCorrect).toBe(false);
    expect(wrongOrd.rightAnswerSummary).toContain(ord.correctOrder[0]);
  });
});
