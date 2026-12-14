import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, RotateCcw, Trophy, XCircle } from "lucide-react";
import { useAcademy } from "../context/AcademyContext";
import { QUIZ_QUESTIONS } from "../data/quizzes";
import type { QuizDifficulty, QuizQuestion } from "../types/academy";
import {
  computeQuizSummary,
  gradeQuizQuestion,
  type GradedQuizItem,
  type QuizUserAnswer,
} from "../utils/quizScoring";

function buildInitialOrdering(correctOrder: string[]): string[] {
  if (correctOrder.length < 2) return [...correctOrder];
  return [correctOrder[correctOrder.length - 1], ...correctOrder.slice(0, -1)];
}

export function QuizzesPage() {
  const { progress, recordQuizScore } = useAcademy();
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("beginner");
  const [answers, setAnswers] = useState<Record<string, QuizUserAnswer>>({});
  const [graded, setGraded] = useState<Record<string, GradedQuizItem>>({});
  const [savedRunId, setSavedRunId] = useState<string | null>(null);

  const questions = useMemo(
    () => QUIZ_QUESTIONS.filter((q) => q.difficulty === difficulty),
    [difficulty]
  );

  const resetDifficulty = (nextDiff: QuizDifficulty) => {
    setDifficulty(nextDiff);
    setAnswers({});
    setGraded({});
    setSavedRunId(null);
  };

  const checkSingleQuestion = (question: QuizQuestion, answer: QuizUserAnswer) => {
    const nextAnswers = { ...answers, [question.id]: answer };
    const result = gradeQuizQuestion(question, answer);
    const nextGraded = { ...graded, [question.id]: result };
    setAnswers(nextAnswers);
    setGraded(nextGraded);

    if (Object.keys(nextGraded).length === questions.length && !savedRunId) {
      const summary = computeQuizSummary(questions.map((q) => nextGraded[q.id]));
      const runId = `quiz-${Date.now()}`;
      setSavedRunId(runId);
      recordQuizScore({
        id: runId,
        difficulty,
        score: summary.score,
        total: summary.total,
        percentage: summary.percentage,
        completedAt: new Date().toISOString(),
      });
    }
  };

  const retryQuestion = (qId: string) => {
    setGraded((prev) => {
      const copy = { ...prev };
      delete copy[qId];
      return copy;
    });
    setAnswers((prev) => {
      const copy = { ...prev };
      delete copy[qId];
      return copy;
    });
    setSavedRunId(null);
  };

  const gradedList = questions.map((q) => graded[q.id]).filter(Boolean);
  const allGraded = gradedList.length === questions.length;
  const summary = computeQuizSummary(gradedList);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div className="page-header">
        <div className="page-eyebrow">Practise &bull; 6 Question Formats</div>
        <h1 className="page-title">TwinLite Quantum Quizzes</h1>
        <p className="page-lead">
          Choose Beginner, Intermediate, or Advanced. Every question gives immediate feedback,
          explains why, shows the right answer, and lets you retry.
        </p>
      </div>

      {/* Difficulty Tabs */}
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
        {(["beginner", "intermediate", "advanced"] as QuizDifficulty[]).map((diff) => (
          <button
            key={diff}
            type="button"
            className={`btn ${difficulty === diff ? "btn-primary" : "btn-ghost"}`}
            style={{ textTransform: "capitalize" }}
            onClick={() => resetDifficulty(diff)}
          >
            {diff} ({QUIZ_QUESTIONS.filter((q) => q.difficulty === diff).length} Qs)
          </button>
        ))}

        <button
          type="button"
          className="btn btn-ghost"
          style={{ marginLeft: "auto" }}
          onClick={() => resetDifficulty(difficulty)}
        >
          <RotateCcw size={15} /> Restart Set
        </button>
      </div>

      {/* Score Banner */}
      {allGraded && (
        <section
          className="card"
          style={{
            borderColor: summary.percentage >= 80 ? "rgba(52, 211, 153, 0.5)" : "var(--border-accent)",
            background: "linear-gradient(135deg, rgba(139, 92, 246, 0.16), rgba(34, 211, 238, 0.1))",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Trophy size={26} color="var(--amber)" />
            <div>
              <div style={{ fontWeight: 800, fontSize: "1.15rem" }}>
                {difficulty.toUpperCase()} Score: {summary.score} / {summary.total} ({summary.percentage}%)
              </div>
              <div style={{ color: "var(--text-secondary)", fontSize: "0.86rem" }}>
                Score recorded locally. Review any item or switch difficulty!
              </div>
            </div>
          </div>
          {progress.quizScores.length > 0 && (
            <span className="badge badge-cyan">Attempts recorded: {progress.quizScores.length}</span>
          )}
        </section>
      )}

      {/* Questions */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        {questions.map((q, idx) => {
          const itemGrade = graded[q.id];
          const currentAnswer = answers[q.id];

          return (
            <article key={q.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                <span className="badge badge-violet">
                  Q{idx + 1} &bull; {q.type} &bull; {q.topic}
                </span>
                {itemGrade && (
                  <span className={`badge ${itemGrade.isCorrect ? "badge-emerald" : "badge-rose"}`}>
                    {itemGrade.isCorrect ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                    {itemGrade.isCorrect ? "Correct" : "Incorrect"}
                  </span>
                )}
              </div>

              <h2 style={{ margin: "0 0 0.75rem", fontSize: "1.08rem" }}>{q.prompt}</h2>

              {q.type === "bitstring" && (
                <div
                  className="mono"
                  style={{
                    display: "inline-block",
                    padding: "0.45rem 0.9rem",
                    borderRadius: 8,
                    background: "var(--bg-canvas)",
                    border: "1px solid var(--cyan)",
                    color: "var(--cyan)",
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    marginBottom: 12,
                  }}
                >
                  {q.qiskitBitstring}
                </div>
              )}

              {q.type === "scenario" && (
                <div className="analogy-box" style={{ marginTop: 0 }}>
                  {q.scenarioDetails}
                </div>
              )}

              {(q.type === "multiple-choice" || q.type === "bitstring" || q.type === "scenario") && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {q.options.map((opt, optIdx) => {
                    const selected =
                      currentAnswer?.type === q.type && currentAnswer.selectedIndex === optIdx;
                    const cls = [
                      "option-btn",
                      selected ? "selected" : "",
                      itemGrade && optIdx === q.correctIndex ? "correct" : "",
                      itemGrade && selected && optIdx !== q.correctIndex ? "incorrect" : "",
                    ]
                      .filter(Boolean)
                      .join(" ");

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={Boolean(itemGrade)}
                        className={cls}
                        onClick={() =>
                          checkSingleQuestion(q, { type: q.type, selectedIndex: optIdx })
                        }
                      >
                        <span className="mono" style={{ opacity: 0.75 }}>
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {q.type === "true-false" && (
                <div style={{ display: "flex", gap: 10 }}>
                  {[true, false].map((val) => {
                    const selected =
                      currentAnswer?.type === "true-false" && currentAnswer.selectedAnswer === val;
                    const cls = [
                      "option-btn",
                      selected ? "selected" : "",
                      itemGrade && val === q.correctAnswer ? "correct" : "",
                      itemGrade && selected && val !== q.correctAnswer ? "incorrect" : "",
                    ]
                      .filter(Boolean)
                      .join(" ");
                    return (
                      <button
                        key={String(val)}
                        type="button"
                        disabled={Boolean(itemGrade)}
                        className={cls}
                        onClick={() =>
                          checkSingleQuestion(q, { type: "true-false", selectedAnswer: val })
                        }
                      >
                        {val ? "True" : "False"}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.type === "matching" && (
                <MatchingInput
                  question={q}
                  disabled={Boolean(itemGrade)}
                  value={currentAnswer?.type === "matching" ? currentAnswer.mapping : {}}
                  onSubmit={(mapping) =>
                    checkSingleQuestion(q, { type: "matching", mapping })
                  }
                />
              )}

              {q.type === "ordering" && (
                <OrderingInput
                  disabled={Boolean(itemGrade)}
                  order={
                    currentAnswer?.type === "ordering"
                      ? currentAnswer.order
                      : buildInitialOrdering(q.correctOrder)
                  }
                  onChange={(order) =>
                    setAnswers((prev) => ({ ...prev, [q.id]: { type: "ordering", order } }))
                  }
                  onSubmit={(order) =>
                    checkSingleQuestion(q, { type: "ordering", order })
                  }
                />
              )}

              {itemGrade && (
                <div
                  style={{
                    marginTop: "1rem",
                    padding: "0.85rem 1rem",
                    borderRadius: 10,
                    background: itemGrade.isCorrect
                      ? "rgba(52, 211, 153, 0.1)"
                      : "rgba(251, 113, 133, 0.1)",
                    border: `1px solid ${
                      itemGrade.isCorrect ? "rgba(52, 211, 153, 0.4)" : "rgba(251, 113, 133, 0.4)"
                    }`,
                  }}
                >
                  <div style={{ fontWeight: 700, color: itemGrade.isCorrect ? "var(--emerald)" : "var(--rose)" }}>
                    {itemGrade.isCorrect ? "Correct!" : "Incorrect"}
                  </div>
                  <div style={{ fontSize: "0.88rem", marginTop: 4 }}>
                    <strong>Right answer:</strong> {itemGrade.rightAnswerSummary}
                  </div>
                  <div style={{ fontSize: "0.88rem", color: "var(--text-secondary)", marginTop: 4 }}>
                    {itemGrade.explanation}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ marginTop: 10, padding: "0.35rem 0.75rem", fontSize: "0.8rem" }}
                    onClick={() => retryQuestion(q.id)}
                  >
                    <RotateCcw size={13} /> Retry Question
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

function MatchingInput({
  question,
  disabled,
  value,
  onSubmit,
}: {
  question: Extract<QuizQuestion, { type: "matching" }>;
  disabled: boolean;
  value: Record<string, string>;
  onSubmit: (mapping: Record<string, string>) => void;
}) {
  const [localMap, setLocalMap] = useState<Record<string, string>>(value);
  const rightChoices = useMemo(
    () => [...question.pairs.map((p) => p.right)].sort(),
    [question.pairs]
  );

  const allChosen = question.pairs.every((p) => Boolean(localMap[p.left]));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {question.pairs.map((pair) => (
        <div
          key={pair.left}
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(140px, 1fr) minmax(200px, 1.4fr)",
            gap: 10,
            alignItems: "center",
          }}
        >
          <div style={{ fontWeight: 600, fontSize: "0.92rem" }}>{pair.left}</div>
          <select
            disabled={disabled}
            value={localMap[pair.left] ?? ""}
            onChange={(e) => setLocalMap((prev) => ({ ...prev, [pair.left]: e.target.value }))}
            aria-label={`Match for ${pair.left}`}
            style={{
              background: "var(--bg-elevated)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 8,
              padding: "0.5rem 0.65rem",
            }}
          >
            <option value="">Select match...</option>
            {rightChoices.map((choice) => (
              <option key={choice} value={choice}>
                {choice}
              </option>
            ))}
          </select>
        </div>
      ))}
      {!disabled && (
        <div>
          <button
            type="button"
            className="btn btn-cyan"
            disabled={!allChosen}
            onClick={() => onSubmit(localMap)}
          >
            Check Matching
          </button>
        </div>
      )}
    </div>
  );
}

function OrderingInput({
  disabled,
  order,
  onChange,
  onSubmit,
}: {
  disabled: boolean;
  order: string[];
  onChange: (nextOrder: string[]) => void;
  onSubmit: (finalOrder: string[]) => void;
}) {
  const move = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= order.length) return;
    const copy = [...order];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onChange(copy);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {order.map((step, idx) => (
        <div
          key={step}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "0.55rem 0.85rem",
            borderRadius: 8,
            background: "var(--bg-elevated)",
            border: "1px solid var(--border-subtle)",
            gap: 10,
          }}
        >
          <span>
            <strong className="mono" style={{ color: "var(--cyan)", marginRight: 8 }}>
              {idx + 1}.
            </strong>
            {step}
          </span>
          {!disabled && (
            <div style={{ display: "flex", gap: 4 }}>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: "0.3rem 0.45rem" }}
                disabled={idx === 0}
                aria-label={`Move "${step}" up`}
                onClick={() => move(idx, -1)}
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: "0.3rem 0.45rem" }}
                disabled={idx === order.length - 1}
                aria-label={`Move "${step}" down`}
                onClick={() => move(idx, 1)}
              >
                <ArrowDown size={14} />
              </button>
            </div>
          )}
        </div>
      ))}
      {!disabled && (
        <div style={{ marginTop: 4 }}>
          <button type="button" className="btn btn-cyan" onClick={() => onSubmit(order)}>
            Check Order
          </button>
        </div>
      )}
    </div>
  );
}
