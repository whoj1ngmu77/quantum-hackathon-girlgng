import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  Atom,
  BookOpen,
  Box,
  Cpu,
  FlaskConical,
  HelpCircle,
  Home,
  Layers,
  Menu,
  Sliders,
  X,
} from "lucide-react";
import { LESSONS } from "../data/lessons";
import { useAcademy } from "../context/AcademyContext";

const NAV_ITEMS = [
  { to: "/", label: "Academy Home", icon: Home, end: true },
  { to: "/optimizer", label: "3D Asset Optimizer", icon: Box, end: false },
  { to: "/lessons", label: "10 Lessons", icon: BookOpen, end: false },
  { to: "/flashcards", label: "Flashcards", icon: Layers, end: false },
  { to: "/quizzes", label: "Quizzes", icon: HelpCircle, end: false },
  { to: "/playground", label: "QUBO Playground", icon: Sliders, end: false },
  { to: "/circuit", label: "Circuit Explorer", icon: Cpu, end: false },
  { to: "/lab", label: "Guided Aer Lab", icon: FlaskConical, end: false },
];

export function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { progress } = useAcademy();
  const completionPct = Math.round((progress.completedLessons.length / LESSONS.length) * 100);

  return (
    <>
      <header className="mobile-topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Atom size={20} />
          </div>
          <div>
            <div className="brand-title">TwinLite Academy</div>
            <div className="brand-sub">Quantum Scheduling Lab</div>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </header>

      <div className="app-shell">
        <aside className={`sidebar ${mobileOpen ? "open" : ""}`} aria-label="Main navigation">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <Atom size={20} />
            </div>
            <div>
              <div className="brand-title">TwinLite Academy</div>
              <div className="brand-sub">Learn &rarr; Practise &rarr; Lab</div>
            </div>
          </div>

          <nav className="nav-list">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="sidebar-footer">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: "var(--text-secondary)", fontWeight: 600 }}>Pathway</span>
              <span style={{ color: "var(--cyan)", fontWeight: 700 }}>
                {progress.completedLessons.length}/{LESSONS.length}
              </span>
            </div>
            <div className="progress-track" aria-label={`Course progress ${completionPct}%`}>
              <div className="progress-fill" style={{ width: `${completionPct}%` }} />
            </div>
            <div style={{ marginTop: 8, color: "var(--text-muted)", fontSize: "0.76rem" }}>
              3 jobs &bull; 2 workers &bull; 6 qubits
            </div>
          </div>
        </aside>

        <main className="main-content" id="main-content">
          <Outlet />
        </main>
      </div>
    </>
  );
}
