import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import RequireAuth from "./RequireAuth";
import RequireOnboarded from "./RequireOnboarded";
import AppShell from "./AppShell";
import Login from "../pages/Login";
import Register from "../pages/Register";
import OtpLogin from "../pages/OtpLogin";
import Onboarding from "../pages/Onboarding";
import Home from "../pages/Home";
import Transactions from "../pages/Transactions";
import Insights from "../pages/Insights";
import Settings from "../pages/Settings";

export default function Router() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/otp" element={<OtpLogin />} />

        {/* Protected routes */}
        <Route element={<RequireAuth />}>
          {/* Onboarding wizard — full-screen, no AppShell/bottom-nav */}
          <Route path="/onboarding" element={<Onboarding />} />

          {/* App routes — require both auth AND completed onboarding */}
          <Route element={<RequireOnboarded />}>
            <Route element={<AppShell />}>
              <Route path="/" element={<Home />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/insights" element={<Insights />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
