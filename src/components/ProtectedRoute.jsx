import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");

  const activeTabId = localStorage.getItem("activeTabId");
  const currentTabId = sessionStorage.getItem("tabId");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Agar ye active tab nahi hai to login page
  if (!currentTabId || currentTabId !== activeTabId) {
    return <Navigate to="/login" replace />;
  }

  return children;
}