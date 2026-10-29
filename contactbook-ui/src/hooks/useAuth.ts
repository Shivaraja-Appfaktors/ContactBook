import { useAuthContext } from '../context/AuthContext.tsx';

export function useAuth() {
  const { token, setToken } = useAuthContext();
  return { token, setToken, isAuthenticated: token !== null };
}

export function useAuthGuard(): string | null {
  const { token } = useAuthContext();
  return token;
}
