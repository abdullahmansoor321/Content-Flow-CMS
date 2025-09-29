import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/context'
import RequireRole from './components/RequireRole'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import ProfileSetup from './pages/ProfileSetup'
import Dashboard from './pages/Dashboard'
import AdminUsers from './pages/AdminUsers'
import Profile from './pages/Profile'
import Settings from './pages/Settings'
import PostEditor from './pages/PostEditor'
import PostsFeed from './pages/PostsFeed'
import PostDetail from './pages/PostDetail'
import Categories from './pages/Categories'
import Tags from './pages/Tags'
import PagesList from './pages/PagesList'
import PageEditor from './pages/PageEditor'
import PageView from './pages/PageView'

function RequireAuth({ children }) {
  const { user, loading, profileExists } = useAuth();
  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  // if logged in but no profile
  if (!profileExists) return <Navigate to="/setup" replace />;
  return children;
}

function RequireUnauth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading...</div>;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

function RequireSetup({ children }) {
  const { user, loading, profileExists } = useAuth();
  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (profileExists) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<RequireUnauth><LoginPage /></RequireUnauth>} />
        <Route path="/setup" element={<RequireSetup><ProfileSetup /></RequireSetup>} />
  <Route path="/dashboard" element={<RequireAuth><Layout><Dashboard /></Layout></RequireAuth>} />
  <Route path="/profile" element={<RequireAuth><Layout><Profile /></Layout></RequireAuth>} />
  <Route path="/settings" element={<RequireAuth><Layout><Settings /></Layout></RequireAuth>} />
  <Route path="/posts" element={<RequireAuth><Layout><PostsFeed /></Layout></RequireAuth>} />
  <Route path="/posts/new" element={<RequireAuth><Layout><PostEditor /></Layout></RequireAuth>} />
  <Route path="/posts/:slug" element={<RequireAuth><Layout><PostDetail /></Layout></RequireAuth>} />
  <Route path="/admin/users" element={<RequireAuth><RequireRole role="admin"><Layout><AdminUsers /></Layout></RequireRole></RequireAuth>} />
  <Route path="/categories" element={<RequireAuth><RequireRole role="admin"><Layout><Categories /></Layout></RequireRole></RequireAuth>} />
  <Route path="/tags" element={<RequireAuth><RequireRole role="admin"><Layout><Tags /></Layout></RequireRole></RequireAuth>} />
  <Route path="/pages" element={<RequireAuth><RequireRole role="admin"><Layout><PagesList /></Layout></RequireRole></RequireAuth>} />
  <Route path="/pages/new" element={<RequireAuth><RequireRole role="admin"><Layout><PageEditor /></Layout></RequireRole></RequireAuth>} />
  <Route path="/pages/:id" element={<RequireAuth><RequireRole role="admin"><Layout><PageEditor /></Layout></RequireRole></RequireAuth>} />
  {/* Public page view route */}
  <Route path="/page/:slug" element={<PageView />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  )
}
