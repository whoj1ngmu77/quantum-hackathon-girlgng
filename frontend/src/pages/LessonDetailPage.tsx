import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, Sparkles } from "lucide-react";
import { LessonInteractiveWidget } from "../components/LessonInteractiveWidget";
import { MathBlock } from "../components/MathBlock";
import { useAcademy } from "../context/AcademyContext";
import { LESSONS } from "../data/lessons";

export function LessonDetailPage() {
  const { slug } = useParams();
  const lesson = LESSONS.find((l) => l.slug === slug) ?? LESSONS[0];
  const lessonIndex = LESSONS.findIndex((l) => l.id === lesson.id);
  const prevLesson = lessonIndex > 0 ? LESSONS[lessonIndex - 1] : null;
  const nextLesson = lessonIndex < LESSONS.length - 1 ? LESSONS[lessonIndex + 1] : null;

  const { progress, markLessonVisited, markLessonCompleted } = useAcademy();
  const isCompleted = progress.completedLessons.includes(lesson.id);

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<string, boolean>>({});

  useEffect(() => {
    markLessonVisited(lesson.slug);
    setSelectedAnswers({});
    setCheckedQuestions({});
  }, [lesson.slug, markLessonVisited]);

  const allCorrect = lesson.knowledgeCheck.every(
    (q) => checkedQuestions[q.id] && selectedAnswers[q.id] === q.correctIndex
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <Link to="/lessons" className="btn btn-ghost">
          <ArrowLeft size={16} /> All 10 Lessons
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="badge badge-violet">
            Lesson {lesson.id} of {LESSONS.length} &bull; {lesson.topic}
          </span>
          {isCompleted && (
            <span className="badge badge-emerald">
              <CheckCircle2 size={14} /> Completed
            </span>
          )}
        </div>
      </div>

      <div className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">{lesson.title}</h1>
        <p className="page-lead">{lesson.summary}</p>
      </div>

      {/* Plain-language explanation & analogy */}
      <section className="card">
        <h2 style={{ margin: "0 0 0.75rem", fontSize: "1.15rem" }}>1. Plain-Language Intuition</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", color: "var(--text-secondary)" }}>
          {lesson.plainExplanation.map((p, idx) => (
            <p key={idx} style={{ margin: 0 }}>
              {p}
            </p>
          ))}
        </div>

        <div className="analogy-box">
          <strong style={{ color: "var(--violet-soft)" }}>
            Real-World Analogy: {lesson.analogyTitle}
          </strong>
          <p style={{ margin: "0.35rem 0 0", color: "var(--text-secondary)", fontSize: "0.94rem" }}>
            {lesson.analogyText}
          </p>
        </div>
      </section>

      {/* Interactive element */}
      <section className="card" style={{ borderColor: "rgba(34, 211, 238, 0.32)" }}>
        <h2 style={{ margin: "0 0 0.35rem", fontSize: "1.15rem", display: "flex", alignItems: "center", gap: 8 }}>
          <Sparkles size={18} color="var(--cyan)" /> 2. Interactive Exploration
        </h2>
        <p style={{ margin: "0 0 1rem", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
          {lesson.widgetPrompt}
        </p>
        <LessonInteractiveWidget type={lesson.widgetType} />
      </section>

      {/* Intuition first, then math */}
      <section className="card">
        <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.15rem" }}>3. From Intuition to Math</h2>
        <p style={{ margin: "0 0 0.75rem", color: "var(--text-secondary)" }}>
          {lesson.intuitionBeforeMath}
        </p>
        <MathBlock latex={lesson.mathLatex} />
        <p style={{ margin: "0.5rem 0 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
          {lesson.mathBreakdown}
        </p>
      </section>

      {/* Knowledge check */}
      <section className="card">
        <h2 style={{ margin: "0 0 1rem", fontSize: "1.15rem" }}>
          4. Knowledge Check ({lesson.knowledgeCheck.length} Questions)
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {lesson.knowledgeCheck.map((q, qIdx) => {
            const picked = selectedAnswers[q.id];
            const isChecked = Boolean(checkedQuestions[q.id]);
            const isRight = isChecked && picked === q.correctIndex;

            return (
              <div
                key={q.id}
                style={{
                  padding: "1rem",
                  borderRadius: "var(--radius-md)",
                  background: "rgba(6, 10, 23, 0.55)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: "0.75rem" }}>
                  Q{qIdx + 1}. {q.prompt}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {q.options.map((opt, optIdx) => {
                    const cls = [
                      "option-btn",
                      picked === optIdx ? "selected" : "",
                      isChecked && optIdx === q.correctIndex ? "correct" : "",
                      isChecked && picked === optIdx && optIdx !== q.correctIndex ? "incorrect" : "",
                    ]
                      .filter(Boolean)
                      .join(" ");
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        className={cls}
                        onClick={() => {
                          setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                          setCheckedQuestions((prev) => ({ ...prev, [q.id]: true }));
                        }}
                      >
                        <span className="mono" style={{ opacity: 0.75 }}>
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {isChecked && (
                  <div
                    style={{
                      marginTop: "0.75rem",
                      padding: "0.65rem 0.85rem",
                      borderRadius: 8,
                      background: isRight ? "rgba(52, 211, 153, 0.12)" : "rgba(251, 113, 133, 0.12)",
                      fontSize: "0.88rem",
                    }}
                  >
                    <strong style={{ color: isRight ? "var(--emerald)" : "var(--rose)" }}>
                      {isRight ? "Correct!" : `Not quite — right answer: ${q.options[q.correctIndex]}`}
                    </strong>
                    <div style={{ color: "var(--text-secondary)", marginTop: 4 }}>{q.explanation}</div>
                    {!isRight && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ marginTop: 8, padding: "0.35rem 0.7rem", fontSize: "0.8rem" }}
                        onClick={() => {
                          setCheckedQuestions((prev) => ({ ...prev, [q.id]: false }));
                          setSelectedAnswers((prev) => {
                            const copy = { ...prev };
                            delete copy[q.id];
                            return copy;
                          });
                        }}
                      >
                        <RotateCcw size={13} /> Retry question
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: "1.25rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <button
            type="button"
            className={`btn ${isCompleted ? "btn-success" : "btn-primary"}`}
            onClick={() => markLessonCompleted(lesson.id)}
          >
            <CheckCircle2 size={17} />
            <span>
              {isCompleted
                ? "Lesson Completed"
                : allCorrect
                  ? "All Correct! Mark Lesson Complete"
                  : "Mark Lesson Complete"}
            </span>
          </button>

          <div style={{ display: "flex", gap: 8 }}>
            {prevLesson && (
              <Link to={`/lessons/${prevLesson.slug}`} className="btn btn-ghost">
                <ArrowLeft size={16} /> Lesson {prevLesson.id}
              </Link>
            )}
            {nextLesson ? (
              <Link to={`/lessons/${nextLesson.slug}`} className="btn btn-cyan">
                Lesson {nextLesson.id}: {nextLesson.title} <ArrowRight size={16} />
              </Link>
            ) : (
              <Link to="/lab" className="btn btn-cyan">
                Go to Guided Aer Lab <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
