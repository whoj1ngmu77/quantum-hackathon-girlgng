import type { QuizQuestion } from "../types/academy";

export type QuizUserAnswer =
  | { type: "multiple-choice" | "bitstring" | "scenario"; selectedIndex: number }
  | { type: "true-false"; selectedAnswer: boolean }
  | { type: "matching"; mapping: Record<string, string> }
  | { type: "ordering"; order: string[] };

export interface GradedQuizItem {
  isCorrect: boolean;
  rightAnswerSummary: string;
  explanation: string;
}

export function gradeQuizQuestion(
  question: QuizQuestion,
  answer: QuizUserAnswer
): GradedQuizItem {
  switch (question.type) {
    case "multiple-choice":
    case "bitstring":
    case "scenario": {
      if (answer.type !== question.type) {
        return {
          isCorrect: false,
          rightAnswerSummary: question.options[question.correctIndex],
          explanation: question.explanation,
        };
      }
      return {
        isCorrect: answer.selectedIndex === question.correctIndex,
        rightAnswerSummary: question.options[question.correctIndex],
        explanation: question.explanation,
      };
    }
    case "true-false": {
      if (answer.type !== "true-false") {
        return {
          isCorrect: false,
          rightAnswerSummary: question.correctAnswer ? "True" : "False",
          explanation: question.explanation,
        };
      }
      return {
        isCorrect: answer.selectedAnswer === question.correctAnswer,
        rightAnswerSummary: question.correctAnswer ? "True" : "False",
        explanation: question.explanation,
      };
    }
    case "matching": {
      if (answer.type !== "matching") {
        return {
          isCorrect: false,
          rightAnswerSummary: question.pairs.map((p) => `${p.left} -> ${p.right}`).join("; "),
          explanation: question.explanation,
        };
      }
      const allMatched = question.pairs.every(
        (pair) => answer.mapping[pair.left] === pair.right
      );
      return {
        isCorrect: allMatched,
        rightAnswerSummary: question.pairs.map((p) => `${p.left} -> ${p.right}`).join("; "),
        explanation: question.explanation,
      };
    }
    case "ordering": {
      if (answer.type !== "ordering") {
        return {
          isCorrect: false,
          rightAnswerSummary: question.correctOrder.join(" -> "),
          explanation: question.explanation,
        };
      }
      const matches =
        answer.order.length === question.correctOrder.length &&
        question.correctOrder.every((step, idx) => answer.order[idx] === step);
      return {
        isCorrect: matches,
        rightAnswerSummary: question.correctOrder.join(" -> "),
        explanation: question.explanation,
      };
    }
  }
}

export function computeQuizSummary(results: GradedQuizItem[]): {
  score: number;
  total: number;
  percentage: number;
} {
  const total = results.length;
  const score = results.filter((r) => r.isCorrect).length;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  return { score, total, percentage };
}
