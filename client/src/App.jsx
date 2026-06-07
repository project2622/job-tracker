import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LoginPage          from './pages/LoginPage';
import RegisterPage       from './pages/RegisterPage';
import VerifyAccountPage  from './pages/VerifyAccountPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage  from './pages/ResetPasswordPage';
import LandingPage        from './pages/LandingPage';
import ClientDashboard    from './pages/ClientDashboard';
import ClientJobDetail    from './pages/ClientJobDetail';
import PostJobPage        from './pages/PostJobPage';
import UserDashboard      from './pages/UserDashboard';
import UserTracker        from './pages/UserTracker';
import ProfilePage        from './pages/ProfilePage';
import AdminDashboard     from './pages/AdminDashboard';
import './App.css';

const Spinner = () => (
  <div style={{ display:'flex', alignItems:'center', justifyContent:'center',
    minHeight:'100vh', background:'var(--bg)' }}>
    <div className="spinner" style={{ width:28, height:28 }} />
  </div>
);

const ProtectedRoute = ({ children, requiredRole }) => {
  const { token, user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!token)  return <Navigate to="/login" replace />;
  if (requiredRole && user?.role !== requiredRole)
    return <Navigate to={user?.role === 'client' ? '/client' : user?.role === 'admin' ? '/admin' : '/user'} replace />;
  return children;
};

const RootRedirect = () => {
  const { token, user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!token)  return <LandingPage />;
  if (user?.role === 'admin')  return <Navigate to="/admin"  replace />;
  if (user?.role === 'client') return <Navigate to="/client" replace />;
  return <Navigate to="/user" replace />;
};

export default function App() {
  return (
    <Routes>
      <Route path="/"                  element={<RootRedirect />} />
      <Route path="/login"             element={<LoginPage />} />
      <Route path="/register"          element={<RegisterPage />} />
      <Route path="/verify-account"    element={<VerifyAccountPage />} />
      <Route path="/forgot-password"   element={<ForgotPasswordPage />} />
      <Route path="/reset-password"    element={<ResetPasswordPage />} />

      <Route path="/admin" element={
        <ProtectedRoute requiredRole="admin"><AdminDashboard /></ProtectedRoute>
      }/>

      <Route path="/profile" element={
        <ProtectedRoute><ProfilePage /></ProtectedRoute>
      }/>

      <Route path="/client" element={
        <ProtectedRoute requiredRole="client"><ClientDashboard /></ProtectedRoute>
      }/>
      <Route path="/client/post-job" element={
        <ProtectedRoute requiredRole="client"><PostJobPage /></ProtectedRoute>
      }/>
      <Route path="/client/job/:jobId" element={
        <ProtectedRoute requiredRole="client"><ClientJobDetail /></ProtectedRoute>
      }/>

      <Route path="/user" element={
        <ProtectedRoute requiredRole="user"><UserDashboard /></ProtectedRoute>
      }/>
      <Route path="/user/smart-match" element={
        <ProtectedRoute requiredRole="user"><UserDashboard smartMatch /></ProtectedRoute>
      }/>
      <Route path="/user/tracker" element={
        <ProtectedRoute requiredRole="user"><UserTracker /></ProtectedRoute>
      }/>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}