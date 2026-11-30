import type { ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function ProtectedRoute({ children }: { children: ReactElement }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // Se recuerda a donde iba, para volver ahi despues del login. Hace falta
    // para el enlace de una invitacion: sin esto, abrir el enlace sin sesion
    // mandaba a /login y de ahi al dashboard, perdiendo la invitacion que la
    // persona estaba intentando abrir.
    const destino = `${location.pathname}${location.search}`;
    return <Navigate to="/login" replace state={{ from: destino }} />;
  }

  return children;
}
