import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCw,
  Shuffle,
} from "lucide-react";
import { MathBlock } from "../components/MathBlock";
import { useAcademy } from "../context/AcademyContext";
import { FLASHCARDS } from "../data/flashcards";
import { LESSONS } from "../data/lessons";
import type { FlashcardItem, LessonTopic } from "../types/academy";

const TOPICS: Array<"All" | LessonTopic> = [
  "All",
  "Foundations",
  "Optimization",
  "QAOA",
  "Hybrid Execution",
];

export function FlashcardsPage() {
  const { progress, setFlashcardStatus } = useAcademy();
  const [topicFilter, setTopicFilter] = useState<"All" | LessonTopic>("All");
  const [lessonFilter, setLessonFilter] = useState<number | "all">("all");
  const [shuffleOrder, setShuffleOrder] = useState<string[] | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const filteredCards = useMemo(() => {
    const base = FLASHCARDS.filter((card) => {
      if (topicFilter !== "All" && card.topic !== topicFilter) return false;
      if (lessonFilter !== "all" && card.lessonId !== lessonFilter) return false;
      return true;
    });
    if (!shuffleOrder) return base;
    const orderMap = new Map(shuffleOrder.map((id, i) => [id, i]));
    return [...base].sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
  }, [topicFilter, lessonFilter, shuffleOrder]);

  const safeIdx = filteredCards.length > 0 ? Math.min(currentIdx, filteredCards.length - 1) : 0;
  const activeCard: FlashcardItem | undefined = filteredCards[safeIdx];

  const knownInDeck = filteredCards.filter(
    (c) => progress.flashcardStatus[c.id] === "known"
  ).length;
  const practiceInDeck = filteredCards.filter(
    (c) => progress.flashcardStatus[c.id] === "needs_practice"
  ).length;
  const deckPct =
    filteredCards.length > 0 ? Math.round((knownInDeck / filteredCards.length) * 100) : 0;

  const handleShuffle = () => {
    const ids = filteredCards.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffleOrder(ids);
    setCurrentIdx(0);
    setFlipped(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div className="page-header">
        <div className="page-eyebrow">Practise &bull; Active Recall</div>
        <h1 className="page-title">Quantum Scheduling Flashcards</h1>
        <p className="page-lead">
          One deck per lesson ({FLASHCARDS.length} total cards). Flip cards, filter by topic or
          lesson, and track what you know vs what needs practice.
        </p>
      </div>

      {/* Filters & Progress */}
      <section className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
          <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginRight: 4 }}>
            Topic:
          </span>
          {TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              className={`btn ${topicFilter === topic ? "btn-primary" : "btn-ghost"}`}
              style={{ padding: "0.4rem 0.75rem", fontSize: "0.82rem" }}
              onClick={() => {
                setTopicFilter(topic);
                setLessonFilter("all");
                setShuffleOrder(null);
                setCurrentIdx(0);
                setFlipped(false);
              }}
            >
              {topic}
            </button>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "1rem",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.88rem" }}>
            <span style={{ color: "var(--text-muted)" }}>Lesson Deck:</span>
            <select
              value={lessonFilter}
              onChange={(e) => {
                const v = e.target.value === "all" ? "all" : Number(e.target.value);
                setLessonFilter(v);
                setShuffleOrder(null);
                setCurrentIdx(0);
                setFlipped(false);
              }}
              style={{
                background: "var(--bg-elevated)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 8,
                padding: "0.4rem 0.65rem",
              }}
            >
              <option value="all">All Decks ({FLASHCARDS.length} cards)</option>
              {LESSONS.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>
                  Lesson {lesson.id}: {lesson.title}
                </option>
              ))}
            </select>
          </label>

          <button type="button" className="btn btn-cyan" onClick={handleShuffle}>
            <Shuffle size={15} /> Shuffle Deck
          </button>
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", marginBottom: 6 }}>
            <span>
              Deck mastery: <strong style={{ color: "var(--emerald)" }}>{knownInDeck} known</strong>{" "}
              &bull; <strong style={{ color: "var(--amber)" }}>{practiceInDeck} needs practice</strong>{" "}
              &bull; {filteredCards.length} total
            </span>
            <span className="mono">{deckPct}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${deckPct}%` }} />
          </div>
        </div>
      </section>

      {/* Active Flashcard */}
      {activeCard ? (
        <section style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="badge badge-violet">
              Card {safeIdx + 1} of {filteredCards.length} &bull; Lesson {activeCard.lessonId} (
              {activeCard.topic})
            </span>
            {progress.flashcardStatus[activeCard.id] && (
              <span
                className={`badge ${
                  progress.flashcardStatus[activeCard.id] === "known"
                    ? "badge-emerald"
                    : "badge-amber"
                }`}
              >
                {progress.flashcardStatus[activeCard.id] === "known" ? "Known" : "Needs Practice"}
              </span>
            )}
          </div>

          <div className="flashcard-stage">
            <button
              type="button"
              className="flashcard-button"
              aria-pressed={flipped}
              aria-label={flipped ? "Showing answer. Click to flip to question." : "Showing question. Click to reveal answer."}
              onClick={() => setFlipped((f) => !f)}
            >
              <div className={`flashcard-inner ${flipped ? "flipped" : ""}`}>
                <div className="flashcard-face">
                  <div style={{ fontSize: "0.78rem", color: "var(--cyan)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    Question &bull; Click to flip
                  </div>
                  <div style={{ fontSize: "1.28rem", fontWeight: 700 }}>{activeCard.front}</div>
                </div>

                <div className="flashcard-face flashcard-face-back">
                  <div style={{ fontSize: "0.78rem", color: "var(--emerald)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    Answer &bull; Click to flip back
                  </div>
                  <div style={{ fontSize: "1.08rem", color: "var(--text-primary)" }}>{activeCard.back}</div>
                  {activeCard.formulaLatex && <MathBlock latex={activeCard.formulaLatex} />}
                </div>
              </div>
            </button>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.75rem",
            }}
          >
            <div style={{ display: "flex", gap: "0.6rem" }}>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={safeIdx === 0}
                onClick={() => {
                  setCurrentIdx((i) => Math.max(0, i - 1));
                  setFlipped(false);
                }}
              >
                <ArrowLeft size={16} /> Previous
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setFlipped((f) => !f)}
              >
                <RotateCw size={15} /> Flip
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={safeIdx >= filteredCards.length - 1}
                onClick={() => {
                  setCurrentIdx((i) => Math.min(filteredCards.length - 1, i + 1));
                  setFlipped(false);
                }}
              >
                Next <ArrowRight size={16} />
              </button>
            </div>

            <div style={{ display: "flex", gap: "0.6rem" }}>
              <button
                type="button"
                className="btn btn-warn"
                onClick={() => {
                  setFlashcardStatus(activeCard.id, "needs_practice");
                  if (safeIdx < filteredCards.length - 1) {
                    setCurrentIdx(safeIdx + 1);
                    setFlipped(false);
                  }
                }}
              >
                <HelpCircle size={16} /> Needs Practice
              </button>
              <button
                type="button"
                className="btn btn-success"
                onClick={() => {
                  setFlashcardStatus(activeCard.id, "known");
                  if (safeIdx < filteredCards.length - 1) {
                    setCurrentIdx(safeIdx + 1);
                    setFlipped(false);
                  }
                }}
              >
                <CheckCircle2 size={16} /> Known
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="card">No flashcards match this filter.</div>
      )}
    </div>
  );
}
