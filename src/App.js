import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import CEODashboard from "./pages/CEODashboard";
import SalesDashboard from "./pages/SalesDashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import ProductionDashboard from "./pages/ProductionDashboard";

function App() {
  return (
    <Router>
      <Routes>
        {/* Login page */}
        <Route path="/login" element={<Login />} />
        <Route path="/reset-password/:token" element={<Login />} />
        {/* CEO Dashboard */}
        <Route
          path="/dashboard/ceo"
          element={
            <ProtectedRoute>
              <CEODashboard />
            </ProtectedRoute>
          }
        />

        {/* Sales Dashboard */}
        <Route
          path="/dashboard/sales"
          element={
            <ProtectedRoute>
              <SalesDashboard />
            </ProtectedRoute>
          }
        />

        {/* Production Dashboard */}
        <Route
          path="/dashboard/production"
          element={
            <ProtectedRoute>
              <ProductionDashboard />
            </ProtectedRoute>
          }
        />

        {/* Redirect any unknown path to login */}
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;