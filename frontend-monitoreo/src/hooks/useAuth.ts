import { useCallback, useMemo, useState } from 'react';

const TOKEN_KEY = 'sart_operator_token';

export interface OperadorSesion {
  id: string;
  nombre: string;
  email: string;
  rol: string;
}

function decodificarPayload(token: string): any | null {
  try {
    const [, payload] = token.split('.');
    if (!payload) return null;
    const normalizado = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(normalizado)
        .split('')
        .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function obtenerOperadorDesdeToken(token: string | null): OperadorSesion | null {
  if (!token) return null;
  const payload = decodificarPayload(token);
  if (!payload) return null;

  const expiraEn = typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  if (expiraEn && Date.now() > expiraEn) {
    localStorage.removeItem(TOKEN_KEY);
    return null;
  }

  return {
    id: String(payload.sub ?? ''),
    nombre: String(payload.nombre ?? 'Operador SART'),
    email: String(payload.email ?? ''),
    rol: Array.isArray(payload.etiquetas) && payload.etiquetas.length > 0
      ? String(payload.etiquetas[0])
      : 'OPERADOR',
  };
}

export function useAuth() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));

  const operator = useMemo(() => obtenerOperadorDesdeToken(token), [token]);
  const isAuthenticated = Boolean(token && operator);

  const login = useCallback((accessToken: string) => {
    localStorage.setItem(TOKEN_KEY, accessToken);
    setToken(accessToken);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
  }, []);

  return {
    token,
    operator,
    isAuthenticated,
    login,
    logout,
  };
}
