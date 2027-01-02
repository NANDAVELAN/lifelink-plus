import React, { lazy } from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Layout from './components/Layout';
import type { Role } from './lib/types';

// Downloaded only when opened. Layout shows the loading state.
const VolunteerDashboard = lazy(() => import('./pages/VolunteerDashboard'));
const NGODashboard = lazy(() => import('./pages/NGODashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const CasesPage = lazy(() => import('./pages/CasesPage'));
const EventsPage = lazy(() => import('./pages/EventsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

export function Spinner() {
  return (
    <div className="h-screen w-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-primary-100 border-t-primary-600 rounded-full animate-spin" />
    </div>
  );
}

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: Role[] }) {
  const { user, role, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (!role) return <Navigate to="/register" replace />;
  if (allowedRoles && !allowedRoles.includes(role)) return <Navigate to={`/dashboard/${role}`} replace />;
  return <>{children}</>;
}

function HomeRoute() {
  const { user, role, loading } = useAuth();
  if (loading) return <Spinner />;
  if (user && role) return <Navigate to={`/dashboard/${role}`} replace />;
  return <Landing />;
}

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-4xl font-display font-bold text-slate-900">Page not found</h1>
      <p className="text-slate-500">The page you are looking for does not exist.</p>
      <Link to="/" className="text-primary-600 font-bold hover:underline">Go home</Link>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route path="/dashboard/volunteer" element={<ProtectedRoute allowedRoles={['volunteer']}><VolunteerDashboard /></ProtectedRoute>} />
          <Route path="/dashboard/ngo" element={<ProtectedRoute allowedRoles={['ngo']}><NGODashboard /></ProtectedRoute>} />
          <Route path="/dashboard/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/cases" element={<CasesPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthProvider>
  );
}
