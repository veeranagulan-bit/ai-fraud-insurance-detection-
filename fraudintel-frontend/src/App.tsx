import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ClaimsList from './pages/ClaimsList';
import ClaimDetail from './pages/ClaimDetail';
import NewClaim from './pages/NewClaim';
import InvestigationQueue from './pages/InvestigationQueue';
import ModelPerformance from './pages/ModelPerformance';
import GenAI from './pages/GenAI';
import AgenticAI from './pages/AgenticAI';
import AuditLog from './pages/AuditLog';
import Analytics from './pages/Analytics';
import FraudNetwork from './pages/FraudNetwork';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}

function AppRoutes() {
  const { isAuthenticated } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="claims" element={<ClaimsList />} />
        <Route path="claims/new" element={<NewClaim />} />
        <Route path="claims/:claimId" element={<ClaimDetail />} />
        <Route path="investigations" element={<InvestigationQueue />} />
        <Route path="intelligence/models" element={<ModelPerformance />} />
        <Route path="intelligence/genai" element={<GenAI />} />
        <Route path="intelligence/agent" element={<AgenticAI />} />
        <Route path="network" element={<FraudNetwork />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="audit" element={<AuditLog />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter basename="/ai-fraud-insurance-detection-">
      <ErrorBoundary>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
