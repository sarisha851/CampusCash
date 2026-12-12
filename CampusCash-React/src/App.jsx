
import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import { Login, Register } from "./pages/Auth";

const Dashboard = lazy(() => import("./pages/Dashboard"));

function ProtectedRoute({ children }) {
  const user = localStorage.getItem("campusCashCurrentUser");

  return user
    ? children
    : <Navigate to="/login" replace />;
}

function App() {
  return (
    <Suspense fallback={<div className="loading-screen">Loading CampusCash...</div>}>
      <Routes>
        <Route path="/" element={<Navigate to="/app" replace />} />

        <Route path="/register" element={<Register />} />

        <Route path="/login" element={<Login />} />

        <Route
          path="/app/*"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
