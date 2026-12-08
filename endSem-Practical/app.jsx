
import React, { lazy, Suspense } from "react";
import {
  BrowserRouter, Routes, Route,
  Navigate
} from "react-router-dom";

const Admin = lazy(() => import("./Admin"));
const User = lazy(() => import("./User"));

function ProtectedRoute({ role, children }) {
  const currentRole = localStorage.getItem("role");

  if (!currentRole) return <Navigate to="/login" />;

  if (currentRole !== role) {
    return <Navigate to={currentRole === "admin" ? "/admin" : "/user"} />;
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<h2>Loading...</h2>}>
        <Routes>
          <Route path="/admin" element={
            <ProtectedRoute role="admin">
              <Admin />
            </ProtectedRoute>
          } />

          <Route path="/user" element={
            <ProtectedRoute role="user">
              <User />
            </ProtectedRoute>
          } />

          <Route path="/login" element={<h2>Login Page</h2>} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
