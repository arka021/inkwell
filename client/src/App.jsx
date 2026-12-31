import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import Navbar from './components/Navbar';
import Blogs from './pages/Blogs';
import { useAuth } from './context/AuthContext';

// Pages other than the home page are downloaded when first opened
const AuthPage = lazy(() => import('./pages/AuthPage'));
const PostDetail = lazy(() => import('./pages/PostDetail'));
const PostEditor = lazy(() => import('./pages/PostEditor'));
const Messenger = lazy(() => import('./pages/Messenger'));
const Feed = lazy(() => import('./pages/Feed'));
const Profile = lazy(() => import('./pages/Profile'));
const NotFound = lazy(() => import('./pages/NotFound'));

function RequireAuth({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  // Remember the page, so logging in returns to it
  return user ? children : <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
}

const loading = <Box display="flex" justifyContent="center" py={8}><CircularProgress /></Box>;

export default function App() {
  return (
    <>
      <Navbar />
      <Box component="main">
        <Suspense fallback={loading}>
          <Routes>
            <Route path="/login" element={<AuthPage key="login" />} />
            <Route path="/register" element={<AuthPage key="register" register />} />
            <Route path="/" element={<Blogs />} />
            <Route path="/posts/:id" element={<PostDetail />} />
            <Route path="/new" element={<RequireAuth><PostEditor key="new" /></RequireAuth>} />
            <Route path="/posts/:id/edit" element={<RequireAuth><PostEditor key="edit" /></RequireAuth>} />
            <Route path="/feed" element={<Feed />} />
            <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
            <Route path="/profile/:id" element={<Profile />} />
            <Route path="/messages" element={<RequireAuth><Messenger /></RequireAuth>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Box>
    </>
  );
}
