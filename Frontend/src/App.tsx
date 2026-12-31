import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute.tsx'
import { ToastProvider } from './components/ToastContext.tsx'
import { AuthProvider } from './context/AuthContext.tsx'
import { BankingProvider } from './context/BankingContext.tsx'
import { ActivatePinPage } from './pages/ActivatePinPage.tsx'
import { ApplyCardPage } from './pages/ApplyCardPage.tsx'
import { AuditLogPage } from './pages/AuditLogPage.tsx'
import { CardsPage } from './pages/CardsPage.tsx'
import { DashboardPage } from './pages/DashboardPage.tsx'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.tsx'
import { LandingPage } from './pages/LandingPage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { SignupPage } from './pages/SignupPage.tsx'

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BankingProvider>
          <div className="bz-grain">
            <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/cards"
                element={
                  <ProtectedRoute>
                    <CardsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/apply"
                element={
                  <ProtectedRoute>
                    <ApplyCardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/activate-pin"
                element={
                  <ProtectedRoute>
                    <ActivatePinPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/audit-log"
                element={
                  <ProtectedRoute>
                    <AuditLogPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          </div>
        </BankingProvider>
      </AuthProvider>
    </ToastProvider>
  )
}
