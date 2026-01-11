import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { SettingsProvider, useSettings } from "./context/SettingsContext";

import LoginPage from "./pages/Login";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";

import Dashboard from "./pages/Dashboard";
import HOME from "./pages/Billing";
import InventoryManagement from "./pages/MenuItemsPage";
import PayrollManagement from "./pages/PayRoll";
import ExpensesPage from "./pages/expenses";
import PurchaseManagementSystem from "./pages/purchase";
import ReturnsPage from "./pages/Returns";
import SettingsPage from "./pages/SettingsPage";
import ReportsPage from "./pages/ReportsPage";

function ThemedApp() {
  const { theme } = useSettings();
  const user = localStorage.getItem("user");

  return (
    <div className={`theme-${theme || 'dark'} min-h-screen transition-colors duration-300`}>
      <Router>
        <Routes>
          {/* Public Login Route */}
          <Route
            path="/login"
            element={user ? <Navigate to="/home" replace /> : <LoginPage />}
          />

          {/* Protected Layout Routes */}
          <Route
            element={
              <ProtectedRoute>
                <Layout
                  shopName="OneCafe" // This will eventually come from context/settings too if Layout uses it
                />
              </ProtectedRoute>
            }
          >
            {/* Default route for logged-in users */}
            <Route index element={<Navigate to="/home" replace />} />

            <Route path="/home" element={<HOME />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/inventory" element={<InventoryManagement />} />
            <Route path="/payroll" element={<PayrollManagement />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/purchasing" element={<PurchaseManagementSystem />} />
            <Route path="/returns" element={<ReturnsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
          </Route>

          {/* Catch-all route for unknown paths */}
          <Route
            path="*"
            element={<Navigate to={user ? "/home" : "/login"} replace />}
          />
        </Routes>
      </Router>
    </div>
  );
}

function App() {
  return (
    <SettingsProvider>
      <ThemedApp />
    </SettingsProvider>
  );
}

export default App;
