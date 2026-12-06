import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Renders child routes only for logged-in users; everyone else goes to /login. */
export default function ProtectedRoute() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ notice: 'Please log in to continue.' }} />;
  }
  return <Outlet />;
}
