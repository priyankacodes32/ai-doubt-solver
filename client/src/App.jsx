import { lazy, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { AuthContext } from './context/contexts';
import { ChatProvider } from './context/ChatContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Landing from './pages/Landing';
import AppShell from './components/Layout/AppShell';
import LoadingSpinner from './components/common/LoadingSpinner';

// Loaded on demand: it pulls in the markdown and code-highlighting libraries
const ChatPage = lazy(() => import('./pages/ChatPage'));

const PrivateRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return <LoadingSpinner fullScreen />;
  return user ? children : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return <LoadingSpinner fullScreen />;
  return user ? <Navigate to="/dashboard" replace /> : children;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
    <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
    <Route element={<PrivateRoute><ChatProvider><AppShell /></ChatProvider></PrivateRoute>}>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/chat/:id" element={<ChatPage />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

const TOAST_OPTIONS = {
  duration: 4000,
  className: '!rounded-2xl !bg-ink-900 !text-mint-100 !text-sm',
  success: { iconTheme: { primary: '#74C5BB', secondary: '#06292B' } },
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={TOAST_OPTIONS} />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
