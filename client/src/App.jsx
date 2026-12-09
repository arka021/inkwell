import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import AuthPage from './pages/AuthPage';
import Blogs from './pages/Blogs';
import PostDetail from './pages/PostDetail';
import PostEditor from './pages/PostEditor';
import Messenger from './pages/Messenger';
import { useAuth } from './context/AuthContext';

function RequireAuth({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage register />} />
        <Route path="/" element={<Blogs />} />
        <Route path="/posts/:id" element={<PostDetail />} />
        <Route path="/new" element={<RequireAuth><PostEditor /></RequireAuth>} />
        <Route path="/posts/:id/edit" element={<RequireAuth><PostEditor /></RequireAuth>} />
        <Route path="/messages" element={<RequireAuth><Messenger /></RequireAuth>} />
      </Routes>
    </>
  );
}
