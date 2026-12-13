import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Protected({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="container">
        <p className="muted">Загрузка...</p>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
