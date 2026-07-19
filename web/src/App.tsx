import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./lib/AuthContext";
import { TodayProvider } from "./lib/TodayContext";
import Login from "./screens/Login";
import Landing from "./screens/Landing";
import Today from "./screens/Today";
import SessionDetail from "./screens/SessionDetail";
import IssyPlaceholder from "./screens/IssyPlaceholder";

function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  if (status === "loading") return <p>Loading…</p>;
  if (status !== "signed-in") return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TodayProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <RequireAuth>
                  <Landing />
                </RequireAuth>
              }
            />
            <Route
              path="/today"
              element={
                <RequireAuth>
                  <Today />
                </RequireAuth>
              }
            />
            <Route
              path="/session/:sessionId"
              element={
                <RequireAuth>
                  <SessionDetail />
                </RequireAuth>
              }
            />
            <Route
              path="/session/:sessionId/issy"
              element={
                <RequireAuth>
                  <IssyPlaceholder />
                </RequireAuth>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </TodayProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
