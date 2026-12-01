import { Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { SsoCallbackPage } from './pages/auth/SsoCallbackPage';
import { InvitationPage } from './pages/dashboard/InvitationPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { ProjectDetailPage } from './pages/project/ProjectDetailPage';
import { WizardPage } from './pages/project/wizard/WizardPage';
import { DataModelPage } from './pages/project/data-model/DataModelPage';
import { ApiSpecPage } from './pages/project/api-spec/ApiSpecPage';
import { ScreensPage } from './pages/project/screens/ScreensPage';
import { ArchitecturePage } from './pages/project/architecture/ArchitecturePage';
import { TestingPage } from './pages/project/testing/TestingPage';
import { ReviewPage } from './pages/project/review/ReviewPage';
import { DocumentsPage } from './pages/project/documents/DocumentsPage';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { ScrollToTop } from './components/ScrollToTop';

export function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/auth/sso/callback" element={<SsoCallbackPage />} />
        <Route
          path="/invitations/:invitationId"
          element={
            <ProtectedRoute>
              <InvitationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/:projectId"
          element={
            <ProtectedRoute>
              <ProjectDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/:projectId/wizard"
          element={
            <ProtectedRoute>
              <WizardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/:projectId/data-model"
          element={
            <ProtectedRoute>
              <DataModelPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/:projectId/api-spec"
          element={
            <ProtectedRoute>
              <ApiSpecPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/:projectId/screens"
          element={
            <ProtectedRoute>
              <ScreensPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/:projectId/architecture"
          element={
            <ProtectedRoute>
              <ArchitecturePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/:projectId/testing"
          element={
            <ProtectedRoute>
              <TestingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/:projectId/review"
          element={
            <ProtectedRoute>
              <ReviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/projects/:projectId/documents"
          element={
            <ProtectedRoute>
              <DocumentsPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  );
}
