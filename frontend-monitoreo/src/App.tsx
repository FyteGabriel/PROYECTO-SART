import { useState, useEffect, Component } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from './hooks/useAuth';
import { MapComponent } from './componentes/MapComponent';
import type { Alerta } from './componentes/MapComponent';
import { AlertasPanel } from './componentes/AlertasPanel';
import { DetalleAlerta } from './componentes/DetalleAlerta';
import { DifusionPanel } from './componentes/DifusionPanel';
import { LogOut, Shield, MapPin, Activity, RefreshCw } from 'lucide-react';
import './App.css';

// ── Error Boundary: evita pantalla blanca si un componente crashea ──
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem', color: '#f97316', background: '#0b0f19', borderRadius: '12px', margin: '1rem' }}>
          <h3>⚠️ Error en el componente</h3>
          <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>{this.state.error}</p>
          <button onClick={() => { localStorage.removeItem('sart_operator_token'); window.location.reload(); }}
            style={{ marginTop: '1rem', padding: '0.5rem 1rem', background: '#f97316', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
            Limpiar sesión y recargar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  const { token, operator, isAuthenticated, login, logout } = useAuth();
  
  // Estados de datos
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [alertaSeleccionada, setAlertaSeleccionada] = useState<Alerta | null>(null);
  const [cargandoAlertas, setCargandoAlertas] = useState(false);

  // Estados de formulario de login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cargandoLogin, setCargandoLogin] = useState(false);
  const [errorLogin, setErrorLogin] = useState<string | null>(null);

  // Cargar y refrescar alertas
  const cargarAlertas = async (silencioso = false) => {
    if (!silencioso) setCargandoAlertas(true);
    try {
      const response = await fetch('http://localhost:8000/api/v1/reportes');
      if (!response.ok) throw new Error('Error al conectar con el servidor.');
      const data = await response.json();

      // Sanitizar datos: garantizar que cada alerta tenga la estructura correcta
      const alertasSaneadas: Alerta[] = (Array.isArray(data) ? data : []).map((a: any) => ({
        id: a.id ?? '',
        tipo_desastre: a.tipo_desastre ?? 'Desconocido',
        descripcion_usuario: a.descripcion_usuario ?? a.descripcion ?? '',
        ubicacion: a.ubicacion ?? { latitud: a.latitud ?? -12.0, longitud: a.longitud ?? -75.2 },
        ciudadano_id: a.ciudadano_id ?? null,
        fecha_reporte: a.fecha_reporte ?? new Date().toISOString(),
        analisis_ia: a.analisis_ia ?? null,
      }));

      setAlertas(alertasSaneadas);

      // Si hay una alerta seleccionada, actualizarla con los nuevos datos recibidos
      if (alertaSeleccionada) {
        const actualizada = alertasSaneadas.find((a: Alerta) => a.id === alertaSeleccionada.id);
        if (actualizada) {
          setAlertaSeleccionada(actualizada);
        }
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      if (!silencioso) setCargandoAlertas(false);
    }
  };


  // Polling de alertas en tiempo real (cada 5 segundos)
  useEffect(() => {
    if (isAuthenticated) {
      cargarAlertas();
      const interval = setInterval(() => {
        cargarAlertas(true);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated]);

  // Manejo de actualización de alerta local tras generar reporte IA
  const handleActualizarAlerta = (alertaActualizada: Alerta) => {
    setAlertas((prev) =>
      prev.map((a) => (a.id === alertaActualizada.id ? alertaActualizada : a))
    );
    setAlertaSeleccionada(alertaActualizada);
  };

  // Formulario de login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargandoLogin(true);
    setErrorLogin(null);

    try {
      const response = await fetch('http://localhost:8000/api/v1/auth/operador/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || 'Error de autenticación.');
      }

      const data = await response.json();
      login(data.access_token);
    } catch (err: any) {
      setErrorLogin(err.message || 'Error en las credenciales.');
    } finally {
      setCargandoLogin(false);
    }
  };

  // Vista de autenticación
  if (!isAuthenticated) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <img src="/images/logo-sart.png" alt="SART Logo" className="login-logo" />
            <h1 className="login-title">SART JUNÍN</h1>
            <p className="login-subtitle">Panel Operativo de Monitoreo y Control</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="login-form">
            {errorLogin && (
              <div className="error-alert">
                <AlertCircle className="error-icon" size={16} />
                <span>{errorLogin}</span>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="email">Correo Institucional</label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ejemplo@sart.gob.pe"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Contraseña de Operador</label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
              />
            </div>

            <button type="submit" disabled={cargandoLogin} className="login-btn">
              {cargandoLogin ? 'Verificando Operador...' : 'Acceder al Centro de Mando'}
            </button>
          </form>

          <div className="login-footer">
            <p>Acceso restringido para personal autorizado del COER Junín y Defensa Civil.</p>
          </div>
        </div>
      </div>
    );
  }

  // Vista principal del Dashboard
  return (
    <div className="dashboard-layout">
      {/* Header General */}
      <header className="dashboard-header">
        <div className="header-left">
          <div className="logo-wrapper">
            <img src="/images/logo-sart.png" alt="SART Logo" className="header-logo" />
            <img src="/images/logo-junin.png" alt="Junín Logo" className="header-logo-second" />
          </div>
          <div className="header-text">
            <h1 className="header-title">SART JUNÍN</h1>
            <p className="header-subtitle">Sistema de Alerta y Reporte Temprano - Centro de Control Regional</p>
          </div>
        </div>

        <div className="header-right">
          {/* Indicadores de Estado */}
          <div className="status-indicators">
            <div className="indicator">
              <span className="dot dot-green animate-pulse"></span>
              <span className="indicator-label">Canal Activo</span>
            </div>
            <div className="indicator">
              <Activity size={14} className="text-orange-500" />
              <span className="indicator-label">Frecuencia: {alertas.length} Incidentes</span>
            </div>
          </div>

          {/* Perfil del Operador */}
          <div className="operator-profile">
            <div className="operator-avatar">
              <Shield size={16} className="text-orange-500" />
            </div>
            <div className="operator-info">
              <p className="operator-name">{operator?.nombre}</p>
              <span className="operator-role">{operator?.rol}</span>
            </div>
            <button onClick={logout} className="logout-btn" title="Cerrar Sesión">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Grid Principal — envuelto en ErrorBoundary para evitar pantalla blanca */}
      <main className="dashboard-main">
        {/* Columna Izquierda: Listado */}
        <section className="col-listado">
          <ErrorBoundary>
            <AlertasPanel
              alertas={alertas}
              alertaSeleccionada={alertaSeleccionada}
              onSeleccionarAlerta={setAlertaSeleccionada}
            />
          </ErrorBoundary>
        </section>

        {/* Columna Central: Mapa + Difusión */}
        <section className="col-central">
          <div className="mapa-container">
            <div className="section-title-overlay">
              <MapPin size={14} className="text-orange-500" />
              <span>Mapa Regional de Junín en Tiempo Real</span>
              {cargandoAlertas && <RefreshCw size={12} className="animate-spin text-orange-500 ml-2" />}
            </div>
            <ErrorBoundary>
              <MapComponent
                alertas={alertas}
                alertaSeleccionada={alertaSeleccionada}
                onSeleccionarAlerta={setAlertaSeleccionada}
              />
            </ErrorBoundary>
          </div>
          <div className="difusion-container">
            <ErrorBoundary>
              <DifusionPanel token={token} />
            </ErrorBoundary>
          </div>
        </section>

        {/* Columna Derecha: Detalles */}
        <section className="col-detalles">
          <ErrorBoundary>
            <DetalleAlerta
              alerta={alertaSeleccionada}
              token={token}
              onActualizarAlerta={handleActualizarAlerta}
            />
          </ErrorBoundary>
        </section>
      </main>
    </div>
  );
}

// Icono simple de alerta para usar inline
function AlertCircle({ size = 16, className = '' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

export default App;
