import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { useAcademy } from "../context/AcademyContext";
import { LESSONS } from "../data/lessons";

export function LessonsIndexPage() {
  const { progress } = useAcademy();
  const completed = new Set(progress.completedLessons);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div className="page-header">
        <div className="page-eyebrow">Curriculum &bull; 10 Lessons</div>
        <h1 className="page-title">TwinLite Quantum Curriculum</h1>
        <p className="page-lead">
          Each lesson covers plain-language intuition, a real-world analogy, an interactive widget,
          the math, and a short knowledge check.
        </p>
      </div>

      <div className="grid-2">
        {LESSONS.map((lesson) => {
          const isDone = completed.has(lesson.id);
          return (
            <Link
              key={lesson.id}
              to={`/lessons/${lesson.slug}`}
              className="card card-interactive"
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "0.9rem",
                borderColor: isDone ? "rgba(52, 211, 153, 0.38)" : undefined,
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <span className="badge badge-violet">
                    Lesson {lesson.id} &bull; {lesson.topic}
                  </span>
                  {isDone ? (
                    <span className="badge badge-emerald">
                      <CheckCircle2 size={13} /> Completed
                    </span>
                  ) : (
                    <span style={{ color: "var(--text-muted)", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: 4 }}>
                      <Clock size={13} /> {lesson.estimatedMinutes} min
                    </span>
                  )}
                </div>
                <h2 style={{ margin: "0 0 0.4rem", fontSize: "1.15rem" }}>{lesson.title}</h2>
                <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                  {lesson.summary}
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--cyan)", fontWeight: 600, fontSize: "0.88rem" }}>
                <span>{isDone ? "Review lesson" : "Open lesson"}</span>
                <ArrowRight size={15} />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
