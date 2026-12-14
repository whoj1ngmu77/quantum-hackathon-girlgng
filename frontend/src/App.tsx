import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AcademyProvider } from "./context/AcademyContext";
import { CircuitExplorerPage } from "./pages/CircuitExplorerPage";
import { FlashcardsPage } from "./pages/FlashcardsPage";
import { GuidedLabPage } from "./pages/GuidedLabPage";
import { HomePage } from "./pages/HomePage";
import { LessonDetailPage } from "./pages/LessonDetailPage";
import { LessonsIndexPage } from "./pages/LessonsIndexPage";
import { OptimizerPage } from "./pages/OptimizerPage";
import { PlaygroundPage } from "./pages/PlaygroundPage";
import { QuizzesPage } from "./pages/QuizzesPage";

export function App() {
  return (
    <AcademyProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/optimizer" element={<OptimizerPage />} />
            <Route path="/lessons" element={<LessonsIndexPage />} />
            <Route path="/lessons/:slug" element={<LessonDetailPage />} />
            <Route path="/flashcards" element={<FlashcardsPage />} />
            <Route path="/quizzes" element={<QuizzesPage />} />
            <Route path="/playground" element={<PlaygroundPage />} />
            <Route path="/circuit" element={<CircuitExplorerPage />} />
            <Route path="/lab" element={<GuidedLabPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AcademyProvider>
  );
}

export default App;
