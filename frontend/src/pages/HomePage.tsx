import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Cpu,
  FlaskConical,
  HelpCircle,
  Layers,
  RotateCcw,
  Sliders,
} from "lucide-react";
import { useAcademy } from "../context/AcademyContext";
import { FLASHCARDS } from "../data/flashcards";
import { LESSONS } from "../data/lessons";
import type { LessonTopic } from "../types/academy";

const TOPICS: LessonTopic[] = ["Foundations", "Optimization", "QAOA", "Hybrid Execution"];

export function HomePage() {
  const { progress, challenges, resetAllProgress } = useAcademy();

  const completedSet = new Set(progress.completedLessons);
  const nextIncomplete = LESSONS.find((l) => !completedSet.has(l.id)) ?? LESSONS[0];
  const continueLesson =
    LESSONS.find((l) => l.slug === progress.lastLessonSlug) ?? nextIncomplete;

  const knownCards = Object.values(progress.flashcardStatus).filter((s) => s === "known").length;
  const practiceCards = Object.values(progress.flashcardStatus).filter(
    (s) => s === "needs_practice"
  ).length;

  const overallPct = Math.round((completedSet.size / LESSONS.length) * 100);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      {/* Hero & Continue where you left off */}
      <section
        className="card"
        style={{
          background:
            "linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(13, 20, 41, 0.95) 55%, rgba(34, 211, 238, 0.14))",
          borderColor: "var(--border-accent)",
        }}
      >
        <div className="page-eyebrow">TwinLite Quantum Academy</div>
        <h1 className="page-title">From &ldquo;What is a Qubit?&rdquo; to Real QAOA Scheduling</h1>
        <p className="page-lead">
          Learn quantum optimization step by step using TwinLite&apos;s real problem: assigning{" "}
          <strong>3 cloud-processing jobs</strong> across <strong>2 workers</strong> (6 binary
          variables, 64 raw states, 8 feasible schedules).
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.85rem",
            marginTop: "1.35rem",
            alignItems: "center",
          }}
        >
          <Link to={`/lessons/${continueLesson.slug}`} className="btn btn-primary">
            <BookOpen size={17} />
            <span>
              {progress.lastLessonSlug ? "Continue where you left off:" : "Start Lesson 1:"}{" "}
              {continueLesson.title}
            </span>
            <ArrowRight size={16} />
          </Link>

          <Link to="/lab" className="btn btn-cyan">
            <FlaskConical size={17} />
            <span>Open Guided Aer Lab</span>
          </Link>

          <Link to="/optimizer" className="btn btn-ghost">
            <Layers size={17} />
            <span>Open 3D Asset Optimizer</span>
          </Link>
        </div>
      </section>

      {/* Top stats row */}
      <section className="grid-4" aria-label="Learning progress summary">
        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>Lessons Completed</div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800, margin: "0.25rem 0" }}>
            {completedSet.size} / {LESSONS.length}
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${overallPct}%` }} />
          </div>
        </div>

        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>Flashcards Mastered</div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800, margin: "0.25rem 0", color: "var(--emerald)" }}>
            {knownCards} / {FLASHCARDS.length}
          </div>
          <div style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>
            {practiceCards} marked needs practice
          </div>
        </div>

        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>Quizzes Taken</div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800, margin: "0.25rem 0", color: "var(--cyan)" }}>
            {progress.quizScores.length}
          </div>
          <div style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>
            {progress.quizScores.length > 0
              ? `Latest: ${progress.quizScores[0].percentage}% (${progress.quizScores[0].difficulty})`
              : "No quiz attempts yet"}
          </div>
        </div>

        <div className="card">
          <div style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>Challenges Unlocked</div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800, margin: "0.25rem 0", color: "var(--violet-soft)" }}>
            {challenges.filter((c) => c.completed).length} / {challenges.length}
          </div>
          <div style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>
            Saved automatically in browser
          </div>
        </div>
      </section>

      {/* Interactive Modules */}
      <section>
        <h2 style={{ margin: "0 0 1rem", fontSize: "1.25rem" }}>Learning &amp; Lab Modules</h2>
        <div className="grid-3">
          <Link to="/lessons" className="card card-interactive">
            <span className="badge badge-violet">Learn</span>
            <h3 style={{ margin: "0.7rem 0 0.35rem", display: "flex", alignItems: "center", gap: 8 }}>
              <BookOpen size={18} color="var(--violet-soft)" /> 10 Guided Lessons
            </h3>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
              Short, visual lessons from qubits and superposition to QUBO, Ising, and COBYLA.
            </p>
          </Link>

          <Link to="/playground" className="card card-interactive">
            <span className="badge badge-cyan">Experiment</span>
            <h3 style={{ margin: "0.7rem 0 0.35rem", display: "flex", alignItems: "center", gap: 8 }}>
              <Sliders size={18} color="var(--cyan)" /> QUBO Playground
            </h3>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
              Toggle the 6 variables, inspect worker loads, and watch live penalties using real backend weights.
            </p>
          </Link>

          <Link to="/circuit" className="card card-interactive">
            <span className="badge badge-cyan">Experiment</span>
            <h3 style={{ margin: "0.7rem 0 0.35rem", display: "flex", alignItems: "center", gap: 8 }}>
              <Cpu size={18} color="var(--cyan)" /> Circuit Explorer
            </h3>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
              Step through Hadamard, RZZ cost, RX mixer, and measurement gates on 6 qubits.
            </p>
          </Link>

          <Link to="/flashcards" className="card card-interactive">
            <span className="badge badge-emerald">Practise</span>
            <h3 style={{ margin: "0.7rem 0 0.35rem", display: "flex", alignItems: "center", gap: 8 }}>
              <Layers size={18} color="var(--emerald)" /> Flashcard Decks
            </h3>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
              One deck per lesson ({FLASHCARDS.length} cards) with shuffle, topic filters, and mastery tracking.
            </p>
          </Link>

          <Link to="/quizzes" className="card card-interactive">
            <span className="badge badge-emerald">Practise</span>
            <h3 style={{ margin: "0.7rem 0 0.35rem", display: "flex", alignItems: "center", gap: 8 }}>
              <HelpCircle size={18} color="var(--emerald)" /> Multi-Format Quizzes
            </h3>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
              Beginner, Intermediate, and Advanced sets with bitstring decoding, matching, and ordering.
            </p>
          </Link>

          <Link to="/lab" className="card card-interactive" style={{ borderColor: "rgba(34, 211, 238, 0.35)" }}>
            <span className="badge badge-cyan">Real Backend</span>
            <h3 style={{ margin: "0.7rem 0 0.35rem", display: "flex", alignItems: "center", gap: 8 }}>
              <FlaskConical size={18} color="var(--cyan)" /> Guided Aer Lab
            </h3>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
              Execute TwinLite&apos;s real Qiskit Aer + COBYLA solver and compare with all 64 classical states.
            </p>
          </Link>
        </div>
      </section>

      {/* Pathway by topic + Recent Quiz Scores & Challenges */}
      <section className="grid-2">
        <div className="card">
          <h2 style={{ margin: "0 0 1rem", fontSize: "1.15rem" }}>Curriculum Pathway</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {TOPICS.map((topic) => {
              const topicLessons = LESSONS.filter((l) => l.topic === topic);
              const doneCount = topicLessons.filter((l) => completedSet.has(l.id)).length;
              const pct = Math.round((doneCount / topicLessons.length) * 100);
              return (
                <div key={topic}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem", marginBottom: 4 }}>
                    <strong>{topic}</strong>
                    <span style={{ color: "var(--text-muted)" }}>
                      {doneCount}/{topicLessons.length} lessons
                    </span>
                  </div>
                  <div className="progress-track" style={{ marginBottom: 8 }}>
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                    {topicLessons.map((lesson) => {
                      const done = completedSet.has(lesson.id);
                      return (
                        <Link
                          key={lesson.id}
                          to={`/lessons/${lesson.slug}`}
                          className={`badge ${done ? "badge-emerald" : "badge-violet"}`}
                          style={{ padding: "0.3rem 0.65rem" }}
                        >
                          {done && <CheckCircle2 size={12} />}
                          {lesson.id}. {lesson.title}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <div className="card">
            <h2 style={{ margin: "0 0 0.85rem", fontSize: "1.15rem" }}>Recent Quiz Scores</h2>
            {progress.quizScores.length === 0 ? (
              <p style={{ color: "var(--text-muted)", margin: 0, fontSize: "0.9rem" }}>
                No quizzes completed yet.{" "}
                <Link to="/quizzes" style={{ color: "var(--cyan)", textDecoration: "underline" }}>
                  Take a quiz
                </Link>{" "}
                to test your understanding.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                {progress.quizScores.slice(0, 5).map((q) => (
                  <div
                    key={q.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "0.55rem 0.75rem",
                      borderRadius: "var(--radius-sm)",
                      background: "var(--bg-elevated)",
                    }}
                  >
                    <div>
                      <span style={{ textTransform: "capitalize", fontWeight: 600 }}>
                        {q.difficulty}
                      </span>{" "}
                      <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                        &bull; {new Date(q.completedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <span className={`badge ${q.percentage >= 80 ? "badge-emerald" : "badge-amber"}`}>
                      {q.score}/{q.total} ({q.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
              <h2 style={{ margin: 0, fontSize: "1.15rem", display: "flex", alignItems: "center", gap: 8 }}>
                <Award size={18} color="var(--amber)" /> Challenges
              </h2>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: "0.35rem 0.7rem", fontSize: "0.78rem" }}
                onClick={resetAllProgress}
              >
                <RotateCcw size={13} /> Reset Progress
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              {challenges.map((ch) => (
                <div
                  key={ch.id}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.65rem",
                    padding: "0.55rem 0.75rem",
                    borderRadius: "var(--radius-sm)",
                    background: ch.completed ? "rgba(52, 211, 153, 0.08)" : "var(--bg-elevated)",
                    border: `1px solid ${ch.completed ? "rgba(52, 211, 153, 0.35)" : "transparent"}`,
                  }}
                >
                  <CheckCircle2
                    size={16}
                    color={ch.completed ? "var(--emerald)" : "var(--text-muted)"}
                    style={{ marginTop: 3, flexShrink: 0 }}
                  />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{ch.title}</div>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                      {ch.description}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
