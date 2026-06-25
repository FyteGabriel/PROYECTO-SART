const API_URL = 'http://localhost:8000/api/v1';

export interface AuthResponse {
  access_token: string;
  token_type: string;
  ciudadano_id: string;
  nombre: string;
  email: string;
  etiquetas: string[];
  celular_verificado: boolean;
  otp_enviado?: boolean;
  ya_existia?: boolean;
  es_nuevo?: boolean;
  mensaje: string;
}

export interface PerfilCiudadano {
  ciudadano_id: string;
  nombre: string;
  email: string;
  celular: string | null;
  etiquetas: string[];
  celular_verificado: boolean;
  proveedor: string;
}

// ── Registro con email + contraseña
export async function registrar(
  nombre: string,
  email: string,
  password: string,
  celular: string,
  etiquetas: string[]
): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/auth/registrar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nombre, email, password, celular, etiquetas }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Error al registrarse');
  return data;
}

// ── Login con email + contraseña
export async function login(email: string, password: string): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Credenciales incorrectas');
  return data;
}

// ── Login / Registro con Google
export async function loginConGoogle(
  idToken: string,
  etiquetas: string[] = ['CIUDADANO']
): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id_token: idToken, etiquetas }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Error al autenticar con Google');
  return data;
}

// ── Verificar celular con OTP de WhatsApp
export async function verificarCelular(
  ciudadanoId: string,
  celular: string,
  codigoOtp: string
): Promise<{ verificado: boolean; mensaje: string }> {
  const res = await fetch(`${API_URL}/auth/verificar-celular`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ciudadano_id: ciudadanoId, celular, codigo_otp: codigoOtp }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'OTP incorrecto');
  return data;
}

// ── Reenviar OTP
export async function reenviarOTP(
  ciudadanoId: string,
  celular: string
): Promise<{ otp_enviado: boolean; mensaje: string }> {
  const res = await fetch(`${API_URL}/auth/reenviar-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ciudadano_id: ciudadanoId, celular }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Error al reenviar OTP');
  return data;
}

// ── Obtener perfil del usuario autenticado
export async function obtenerPerfil(token: string): Promise<PerfilCiudadano> {
  const res = await fetch(`${API_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Error al obtener perfil');
  return data;
}
