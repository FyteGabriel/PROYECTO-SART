import { useEffect, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { X, Eye, EyeOff, Shield, User, Mail, Lock, Phone, CheckCircle2, AlertCircle, Loader2, ChevronRight } from 'lucide-react';
import * as authService from '../servicios/authService';
import type { AuthResponse } from '../servicios/authService';

type Vista = 'seleccionar' | 'login' | 'registro';

const ETIQUETAS = [
  { valor: 'CIUDADANO', label: 'Ciudadano', desc: 'Residente o miembro de la comunidad' },
  { valor: 'TRANSPORTISTA', label: 'Transportista', desc: 'Conductor o empresa de transporte' },
  { valor: 'JEFE_COMUNIDAD', label: 'Jefe de Comunidad', desc: 'Autoridad comunal o local' },
];

interface AuthModalProps {
  abierto: boolean;
  onCerrar: () => void;
  onAuthExitosa: (respuesta: AuthResponse) => void;
}

export const AuthModal = ({ abierto, onCerrar, onAuthExitosa }: AuthModalProps) => {
  const [vista, setVista] = useState<Vista>('seleccionar');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mostrarPass, setMostrarPass] = useState(false);
  const [celular, setCelular] = useState('');
  const [etiquetasSeleccionadas, setEtiquetasSeleccionadas] = useState<string[]>(['CIUDADANO']);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [mostrarLoginPass, setMostrarLoginPass] = useState(false);

  useEffect(() => {
    if (abierto) {
      setVista('seleccionar');
      setError('');
      setCargando(false);
    }
  }, [abierto]);

  if (!abierto) return null;

  const limpiarEstado = () => setError('');

  const toggleEtiqueta = (valor: string) => {
    setEtiquetasSeleccionadas(prev =>
      prev.includes(valor) ? prev.filter(e => e !== valor) : [...prev, valor]
    );
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    limpiarEstado();
    setCargando(true);
    try {
      const res = await authService.login(loginEmail, loginPass);
      onAuthExitosa(res);
      onCerrar();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  const handleRegistro = async (e: React.FormEvent) => {
    e.preventDefault();
    limpiarEstado();
    if (etiquetasSeleccionadas.length === 0) {
      setError('Selecciona al menos un tipo de cuenta.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Las contrasenas no coinciden.');
      return;
    }

    setCargando(true);
    try {
      const res = await authService.registrar(nombre, email, password, celular, etiquetasSeleccionadas);
      onAuthExitosa(res);
      onCerrar();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    limpiarEstado();
    setCargando(true);
    try {
      const res = await authService.loginConGoogle(credentialResponse.credential, etiquetasSeleccionadas);
      onAuthExitosa(res);
      onCerrar();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" onClick={onCerrar} />

      <div className="relative w-full max-w-[26rem] max-h-[calc(100dvh-1rem)] bg-gradient-to-b from-slate-900 to-slate-950 rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-700/50 overflow-y-auto animate-slideUp">
        <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-br from-orange-500/18 via-transparent to-transparent pointer-events-none" />

        <div className="relative flex items-center justify-between px-4 pt-4 pb-3 sm:px-6 sm:pt-6 sm:pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/30">
              <Shield size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-white font-black text-lg leading-none">SART Junin</h2>
              <p className="text-slate-400 text-xs mt-0.5">Acceso ciudadano</p>
            </div>
          </div>
          <button
            onClick={onCerrar}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-all"
          >
            <X size={16} />
          </button>
        </div>

        <div className="relative px-4 pb-4 sm:px-6 sm:pb-6 space-y-4">
          {error && (
            <div className="flex items-start space-x-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 animate-fadeIn">
              <AlertCircle size={16} className="text-red-400 mt-0.5 flex-shrink-0" />
              <p className="text-red-300 text-sm">{error}</p>
            </div>
          )}

          {vista === 'seleccionar' && (
            <div className="space-y-4 animate-fadeIn">
              <div className="text-center">
                <h3 className="text-white font-bold text-xl">Accede a SART</h3>
                <p className="text-slate-400 text-sm mt-1">Registra reportes y recibe alertas informativas.</p>
              </div>

              <div className="flex justify-center">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => setError('Error al conectar con Google. Intenta de nuevo.')}
                  text="continue_with"
                  shape="rectangular"
                  theme="filled_black"
                  size="large"
                  width="368"
                />
              </div>

              <div className="flex items-center space-x-3">
                <div className="flex-1 h-px bg-slate-700" />
                <span className="text-slate-500 text-xs font-medium">O continua con</span>
                <div className="flex-1 h-px bg-slate-700" />
              </div>

              <button
                onClick={() => { limpiarEstado(); setVista('login'); }}
                className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-orange-500/50 text-white rounded-xl p-4 flex items-center justify-between group transition-all"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 bg-slate-700 group-hover:bg-orange-500/20 rounded-lg flex items-center justify-center transition-colors">
                    <Mail size={18} className="text-orange-400" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-sm">Iniciar Sesion</p>
                    <p className="text-slate-400 text-xs">Con email y contrasena</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-slate-500 group-hover:text-orange-400 transition-colors" />
              </button>

              <button
                onClick={() => { limpiarEstado(); setVista('registro'); }}
                className="w-full bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 hover:border-orange-500/60 text-white rounded-xl p-4 flex items-center justify-between group transition-all"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 bg-orange-500/20 rounded-lg flex items-center justify-center">
                    <User size={18} className="text-orange-400" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-sm">Crear Cuenta Nueva</p>
                    <p className="text-slate-400 text-xs">Registro ciudadano directo</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-slate-500 group-hover:text-orange-400 transition-colors" />
              </button>
            </div>
          )}

          {vista === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4 animate-fadeIn">
              <button type="button" onClick={() => setVista('seleccionar')} className="text-slate-400 hover:text-white text-sm transition-colors">
                Volver
              </button>
              <div>
                <h3 className="text-white font-bold text-xl">Iniciar Sesion</h3>
                <p className="text-slate-400 text-sm mt-1">Ingresa tus credenciales.</p>
              </div>

              <InputIcon icon={<Mail size={16} />} label="Correo Electronico" type="email" value={loginEmail} onChange={setLoginEmail} placeholder="tu@correo.com" required />
              <PasswordInput label="Contrasena" value={loginPass} onChange={setLoginPass} mostrar={mostrarLoginPass} setMostrar={setMostrarLoginPass} />

              <button type="submit" disabled={cargando}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center space-x-2">
                {cargando ? <Loader2 size={18} className="animate-spin" /> : null}
                <span>{cargando ? 'Verificando...' : 'Ingresar'}</span>
              </button>

              <p className="text-center text-slate-400 text-sm">
                No tienes cuenta?{' '}
                <button type="button" onClick={() => setVista('registro')} className="text-orange-400 hover:text-orange-300 font-semibold">
                  Registrate
                </button>
              </p>
            </form>
          )}

          {vista === 'registro' && (
            <form onSubmit={handleRegistro} className="space-y-4 animate-fadeIn">
              <button type="button" onClick={() => setVista('seleccionar')} className="text-slate-400 hover:text-white text-sm transition-colors">
                Volver
              </button>
              <div>
                <h3 className="text-white font-bold text-xl">Crear Cuenta</h3>
                <p className="text-slate-400 text-sm mt-1">Tus datos se registran directamente en SART.</p>
              </div>

              <InputIcon icon={<User size={16} />} label="Nombre Completo" type="text" value={nombre} onChange={setNombre} placeholder="Juan Perez Quispe" required />
              <InputIcon icon={<Mail size={16} />} label="Correo Electronico" type="email" value={email} onChange={setEmail} placeholder="tu@correo.com" required />
              <PasswordInput label="Contrasena" value={password} onChange={setPassword} mostrar={mostrarPass} setMostrar={setMostrarPass} />
              <InputIcon icon={<Lock size={16} />} label="Confirmar Contrasena" type={mostrarPass ? 'text' : 'password'} value={confirmPassword} onChange={setConfirmPassword} placeholder="Repite tu contrasena" required minLength={6} />
              <InputIcon icon={<Phone size={16} />} label="Celular" type="tel" value={celular} onChange={setCelular} placeholder="+51 999 888 777" required />
              <p className="text-slate-500 text-xs -mt-2">Este numero se guardara junto con tu cuenta para alertas informativas cuando corresponda.</p>

              <div>
                <label className="block text-slate-300 text-xs font-semibold mb-2 uppercase tracking-wide">Tipo de Cuenta</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {ETIQUETAS.map(et => (
                    <button key={et.valor} type="button" onClick={() => toggleEtiqueta(et.valor)}
                      className={`w-full rounded-xl p-2.5 flex items-center sm:flex-col sm:items-start gap-2 border transition-all text-left
                        ${etiquetasSeleccionadas.includes(et.valor)
                          ? 'bg-orange-500/15 border-orange-500/60 text-white'
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'}`}>
                      <div className="flex-1 min-w-0">
                        <p className={`font-semibold text-sm ${etiquetasSeleccionadas.includes(et.valor) ? 'text-orange-300' : ''}`}>{et.label}</p>
                        <p className="hidden sm:block text-[11px] leading-snug text-slate-500">{et.desc}</p>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all
                        ${etiquetasSeleccionadas.includes(et.valor) ? 'bg-orange-500 border-orange-500' : 'border-slate-600'}`}>
                        {etiquetasSeleccionadas.includes(et.valor) && <CheckCircle2 size={12} className="text-white" />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <button type="submit" disabled={cargando || etiquetasSeleccionadas.length === 0}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center space-x-2">
                {cargando ? <Loader2 size={18} className="animate-spin" /> : null}
                <span>{cargando ? 'Creando cuenta...' : 'Crear cuenta'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

interface InputIconProps {
  icon: React.ReactNode;
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  required?: boolean;
  minLength?: number;
}

function InputIcon({ icon, label, type, value, onChange, placeholder, required, minLength }: InputIconProps) {
  return (
    <div>
      <label className="block text-slate-300 text-xs font-semibold mb-1.5 uppercase tracking-wide">{label}</label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">{icon}</span>
        <input
          type={type}
          required={required}
          minLength={minLength}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-slate-800 border border-slate-700 focus:border-orange-500 text-white placeholder-slate-500 rounded-xl py-3 pl-10 pr-4 text-sm outline-none transition-colors"
        />
      </div>
    </div>
  );
}

interface PasswordInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  mostrar: boolean;
  setMostrar: (value: boolean) => void;
}

function PasswordInput({ label, value, onChange, mostrar, setMostrar }: PasswordInputProps) {
  return (
    <div>
      <label className="block text-slate-300 text-xs font-semibold mb-1.5 uppercase tracking-wide">{label}</label>
      <div className="relative">
        <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          type={mostrar ? 'text' : 'password'}
          required
          minLength={6}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder="Minimo 6 caracteres"
          className="w-full bg-slate-800 border border-slate-700 focus:border-orange-500 text-white placeholder-slate-500 rounded-xl py-3 pl-10 pr-12 text-sm outline-none transition-colors"
        />
        <button type="button" onClick={() => setMostrar(!mostrar)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
          {mostrar ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}
