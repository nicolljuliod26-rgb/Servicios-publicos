import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Sin sesión, cualquier pantalla interna redirige al inicio de sesión. */
export default function RutaProtegida({ children }) {
  const { autenticado } = useAuth();
  return autenticado ? children : <Navigate to="/login" replace />;
}
