import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./lib/AuthContext";
import { TodayProvider } from "./lib/TodayContext";
import { ThemeProvider } from "./lib/ThemeContext";
import { LanguageProvider } from "./lib/LanguageContext";
import AppShell from "./components/AppShell";
import Login from "./screens/Login";
import VisitPass from "./screens/VisitPass";
import Home from "./screens/Home";
import DayPlanning from "./screens/DayPlanning";
import AskIssy from "./screens/AskIssy";
import Games from "./screens/Games";
import GamePlaceholder from "./screens/GamePlaceholder";
import IssyRunner from "./screens/IssyRunner";
import Game2048 from "./screens/Game2048";
import Sudoku from "./screens/Sudoku";
import WordSearch from "./screens/WordSearch";
import Meditation from "./screens/Meditation";
import SessionDetail from "./screens/SessionDetail";
import IssyPlaceholder from "./screens/IssyPlaceholder";

function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  if (status === "loading") return <p>Loading…</p>;
  if (status !== "signed-in") return <Navigate to="/login" replace />;
  return <>{children}</>;
}

// Bottom-tab screens and their sub-screens all get the persistent app
// shell; only the login and visit-pass screens don't.
function Tab({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <AppShell>{children}</AppShell>
    </RequireAuth>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <LanguageProvider>
            <TodayProvider>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route
                  path="/"
                  element={
                    <RequireAuth>
                      <VisitPass />
                    </RequireAuth>
                  }
                />
                <Route path="/home" element={<Tab><Home /></Tab>} />
                <Route path="/day-planning" element={<Tab><DayPlanning /></Tab>} />
                <Route path="/issy" element={<Tab><AskIssy /></Tab>} />
                <Route path="/games" element={<Tab><Games /></Tab>} />
                <Route path="/games/runner" element={<Tab><IssyRunner /></Tab>} />
                <Route path="/games/2048" element={<Tab><Game2048 /></Tab>} />
                <Route path="/games/sudoku" element={<Tab><Sudoku /></Tab>} />
                <Route path="/games/word-search" element={<Tab><WordSearch /></Tab>} />
                <Route path="/games/meditation" element={<Tab><Meditation /></Tab>} />
                <Route path="/games/:gameId" element={<Tab><GamePlaceholder /></Tab>} />
                <Route path="/session/:sessionId" element={<Tab><SessionDetail /></Tab>} />
                <Route path="/session/:sessionId/issy" element={<Tab><IssyPlaceholder /></Tab>} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </TodayProvider>
          </LanguageProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
