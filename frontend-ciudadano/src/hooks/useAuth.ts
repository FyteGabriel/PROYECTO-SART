import { useState, useCallback } from 'react';
import type { AuthResponse } from '../servicios/authService';

const TOKEN_KEY = 'sart_token';
const USUARIO_KEY = 'sart_usuario';

export interface UsuarioSesion {
  ciudadanoId: string;
  nombre: string;
  email: string;
  etiquetas: string[];
  celularVerificado: boolean;
}

export function useAuth() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(() => {
    try {
      const raw = localStorage.getItem(USUARIO_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const estaAutenticado = !!token && !!usuario;

  const guardarSesion = useCallback((respuesta: AuthResponse) => {
    const sesion: UsuarioSesion = {
      ciudadanoId: respuesta.ciudadano_id,
      nombre: respuesta.nombre,
      email: respuesta.email,
      etiquetas: respuesta.etiquetas,
      celularVerificado: respuesta.celular_verificado,
    };
    localStorage.setItem(TOKEN_KEY, respuesta.access_token);
    localStorage.setItem(USUARIO_KEY, JSON.stringify(sesion));
    setToken(respuesta.access_token);
    setUsuario(sesion);
  }, []);

  const cerrarSesion = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USUARIO_KEY);
    setToken(null);
    setUsuario(null);
  }, []);

  const marcarCelularVerificado = useCallback(() => {
    if (!usuario) return;
    const actualizado = { ...usuario, celularVerificado: true };
    localStorage.setItem(USUARIO_KEY, JSON.stringify(actualizado));
    setUsuario(actualizado);
  }, [usuario]);

  // Header de autorización listo para usar en fetch
  const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

  return {
    token,
    usuario,
    estaAutenticado,
    guardarSesion,
    cerrarSesion,
    marcarCelularVerificado,
    authHeader,
  };
}
