import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, AdminRoute, ProtectedRoute } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ApplyPage } from './pages/ApplyPage';
import { SubmittedPage } from './pages/SubmittedPage';
import { StatusPage } from './pages/StatusPage';
import { ActivatePage } from './pages/ActivatePage';
import { ActivationSuccessPage } from './pages/ActivationSuccessPage';
import { DashboardLayout } from './pages/DashboardLayout';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { CardsPage } from './pages/CardsPage';
import { ProfilePage } from './pages/ProfilePage';
import { ActivityPage } from './pages/ActivityPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SupportPage } from './pages/SupportPage';
import { AdminPage } from './pages/AdminPage';

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route
                path="/apply"
                element={
                  <ProtectedRoute>
                    <ApplyPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/applications/submitted/:id"
                element={
                  <ProtectedRoute>
                    <SubmittedPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/status"
                element={
                  <ProtectedRoute>
                    <StatusPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/activate"
                element={
                  <ProtectedRoute>
                    <ActivatePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/activate/success"
                element={
                  <ProtectedRoute>
                    <ActivationSuccessPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/dashboard/applications" replace />} />
                <Route path="applications" element={<ApplicationsPage />} />
                <Route path="cards" element={<CardsPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="activity" element={<ActivityPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="support" element={<SupportPage />} />
              </Route>
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminPage />
                  </AdminRoute>
                }
              />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
