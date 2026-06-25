import { useState } from 'react';
import { SelectorDesastre } from './componentes/SelectorDesastre';
import { CapturaMedia } from './componentes/CapturaMedia';
import { ReporteTerceros } from './componentes/ReporteTerceros';
import { AsistenteChat } from './componentes/AsistenteChat';
import { AuthModal } from './componentes/AuthModal';
import { useUbicacion } from './hooks/useUbicacion';
import { useAuth } from './hooks/useAuth';
import { Clock, Mail, AlertTriangle, Shield, FileText, MapPin, Loader2, Menu, Phone, LogOut, UserCircle2 } from 'lucide-react';
import type { AuthResponse } from './servicios/authService';

function App() {
  const [tipoDesastre, setTipoDesastre] = useState('Inundación');
  const [esParaTerceros, setEsParaTerceros] = useState(false);
  const [comentarioTerceros, setComentarioTerceros] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [authModalAbierto, setAuthModalAbierto] = useState(false);
  const [menuUsuarioAbierto, setMenuUsuarioAbierto] = useState(false);

  const { token, usuario, estaAutenticado, guardarSesion, cerrarSesion } = useAuth();

  // Evidencias del ciudadano
  const [fotoReporte, setFotoReporte] = useState<string | null>(null);
  const [tipoVisualReporte, setTipoVisualReporte] = useState<'foto' | 'video' | null>(null);
  const [audioReporte, setAudioReporte] = useState<Blob | null>(null);
  const [audioMimeType, setAudioMimeType] = useState<string>('audio/webm');
  const [fotoTercero, setFotoTercero] = useState<string | null>(null);
  const [tipoVisualTercero, setTipoVisualTercero] = useState<'foto' | 'video' | null>(null);

  // Chat y mensaje externo (análisis automático)
  const [chatAbierto, setChatAbierto] = useState(false);
  const [mensajeParaChat, setMensajeParaChat] = useState<string | null>(null);

  const { coordenadas, error, cargandoGPS, obtenerUbicacionActual } = useUbicacion();

  const hacerScrollAlFormulario = () => {
    document.getElementById('formulario-sos')?.scrollIntoView({ behavior: 'smooth' });
  };

  const manejarAuthExitosa = (respuesta: AuthResponse) => {
    guardarSesion(respuesta);
  };

  const manejarEnvioAlerta = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);

    const evidenciaVisualDisponible = fotoReporte || fotoTercero;
    if (!evidenciaVisualDisponible && !audioReporte) {
      alert('Adjunta una foto, video o audio para que SART Junior pueda orientar mejor la emergencia.');
      setEnviando(false);
      return;
    }

    // 1. GPS en una sola presión
    const coords = await obtenerUbicacionActual();
    if (!coords) {
      alert('No se pudo obtener tu ubicacion GPS. Activa los permisos de ubicacion para enviar el SOS al centro de monitoreo.');
      setEnviando(false);
      return;
    }

    // 2. Determinar qué foto usar (prioridad: foto propia, si no la del tercero)
    const fotoAEnviar = fotoReporte || fotoTercero;
    const tipoVisualAEnviar = fotoReporte ? tipoVisualReporte : tipoVisualTercero;

    if (!fotoAEnviar && !audioReporte) {
      alert('Adjunta una foto, video o audio para que SART Junior pueda orientar mejor la emergencia.');
      setEnviando(false);
      return;
    }

    const contextoMultimodal = esParaTerceros && comentarioTerceros
      ? `Reporte para terceros: ${comentarioTerceros}`
      : 'Reporte directo del ciudadano.';

    const audioBase64 = audioReporte
      ? await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve((ev.target?.result as string).split(',')[1]);
          reader.readAsDataURL(audioReporte);
        })
      : null;

    const extension = audioMimeType.includes('webm') ? 'webm' : 'ogg';
    const imagenBase64 = fotoAEnviar ? fotoAEnviar.split(',')[1] : null;
    let textoAudio = '';
    let recomendacionMultimodal = '';

    const respuestaMultimodal = await fetch('http://localhost:8000/api/v1/ia/analisis-multimodal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imagen_base64: imagenBase64,
        audio_base64: audioBase64,
        formato_audio: extension,
        tipo_desastre: tipoDesastre,
        contexto_usuario: contextoMultimodal,
        tipo_visual: tipoVisualAEnviar || 'foto o video',
      })
    }).catch((err) => {
      alert(`No se pudo conectar con el analisis de evidencia: ${err.message}`);
      return null;
    });

    if (!respuestaMultimodal) {
      setEnviando(false);
      return;
    }

    const dataMultimodal = await respuestaMultimodal.json().catch(() => ({}));
    if (!respuestaMultimodal.ok) {
      alert(dataMultimodal.detail || 'No se pudo analizar la evidencia enviada.');
      setEnviando(false);
      return;
    }

    textoAudio = dataMultimodal.transcripcion || '';
    recomendacionMultimodal = dataMultimodal.recomendacion || '';

    /*
    // Analizar foto solo si existe
    if (fotoAEnviar) {
      // Construir contexto: si es para terceros, incluir la descripción
      const contexto = esParaTerceros && comentarioTerceros
        ? `${tipoDesastre}. Descripción de la situación: ${comentarioTerceros}`
        : tipoDesastre;

      promesas.push(
        fetch('http://localhost:8000/api/v1/ia/analizar-foto', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imagen_base64: fotoAEnviar.split(',')[1],
            tipo_desastre: contexto,
          })
        })
          .then(async r => {
            if (!r.ok) {
              const err = await r.json().catch(() => ({}));
              throw new Error(err.detail || `Error ${r.status}`);
            }
            return r.json();
          })
          .then(data => { textoFoto = data.analisis; })
          .catch((err) => { textoFoto = `Error al analizar foto: ${err.message}`; })
      );
    }

    // Transcribir audio solo si existe
    if (audioReporte) {
      const audioBase64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => resolve((ev.target?.result as string).split(',')[1]);
        reader.readAsDataURL(audioReporte);
      });

      // Extraer la extensión del formato real
      const extension = audioMimeType.includes('webm') ? 'webm' : 'ogg';

      promesas.push(
        fetch('http://localhost:8000/api/v1/ia/transcribir-audio', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audio_base64: audioBase64, formato: extension })
        })
          .then(async r => {
            if (!r.ok) {
              const err = await r.json().catch(() => ({}));
              throw new Error(err.detail || `Error ${r.status}`);
            }
            return r.json();
          })
          .then(data => { textoAudio = data.transcripcion; })
          .catch((err) => { textoAudio = `Error al transcribir: ${err.message}`; })
      );
    }

    await Promise.all(promesas);
    */

    const descripcionOperativa = [
      contextoMultimodal,
      fotoAEnviar ? `Evidencia visual enviada: ${tipoVisualAEnviar || 'foto o video'}.` : null,
      textoAudio ? `Transcripcion de audio: ${textoAudio}` : null,
      recomendacionMultimodal ? `Recomendacion SART Junior: ${recomendacionMultimodal}` : null,
    ].filter(Boolean).join('\n\n');

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const respuestaReporte = await fetch('http://localhost:8000/api/v1/reportes/sos', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        tipo_desastre: tipoDesastre,
        descripcion_usuario: descripcionOperativa,
        latitud: coords.latitud,
        longitud: coords.longitud,
        ciudadano_id: usuario?.ciudadanoId ?? null,
      })
    }).catch((err) => {
      alert(`No se pudo conectar con el backend de monitoreo: ${err.message}`);
      return null;
    });

    if (!respuestaReporte) {
      setEnviando(false);
      return;
    }

    const dataReporte = await respuestaReporte.json().catch(() => ({}));
    if (!respuestaReporte.ok) {
      alert(dataReporte.detail || 'No se pudo registrar el SOS en el centro de monitoreo.');
      setEnviando(false);
      return;
    }

    const reporteId = dataReporte.id_reporte_bd || dataReporte.reporte_id || 'registrado';

    const recomendacionIA = dataReporte.borrador_tecnico || '';

    // 3. Mostrar en SART Junior una respuesta breve para el ciudadano
    let mensaje = `Alerta SOS registrada - ${tipoDesastre}\n`;
    mensaje += `ID de monitoreo: ${reporteId}\n`;
    if (esParaTerceros && comentarioTerceros) {
      mensaje += `Reporte por tercero: "${comentarioTerceros}"\n`;
    }
    mensaje += `GPS: ${coords.latitud.toFixed(6)}, ${coords.longitud.toFixed(6)}\n`;
    mensaje += `Evidencia enviada: ${fotoAEnviar ? (tipoVisualAEnviar || 'foto o video') : ''}${fotoAEnviar && audioReporte ? ' y ' : ''}${audioReporte ? 'audio' : ''}\n`;

    if (textoAudio) {
      mensaje += `\nAudio transcrito:\n"${textoAudio}"\n`;
    }
    if (recomendacionMultimodal) {
      mensaje += `\nRecomendacion de SART Junior:\n${recomendacionMultimodal}\n`;
    }
    if (!recomendacionMultimodal && recomendacionIA) {
      mensaje += `\nResumen tecnico para monitoreo:\n${recomendacionIA}\n`;
    }

    mensaje += '\nLa alerta ya fue enviada al centro de monitoreo. Permanezca en un lugar seguro y siga las indicaciones.';
    setMensajeParaChat(mensaje);
    setChatAbierto(true);

    setEnviando(false);
  };

  // Guarda el audio junto con su MIME type real
  const manejarAudioChange = (blob: Blob | null, mimeType: string) => {
    setAudioReporte(blob);
    if (mimeType) setAudioMimeType(mimeType);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 flex flex-col">

      {/* 1. TOP BAR */}
      <div className="bg-slate-900 text-slate-300 text-xs py-2 px-4 md:px-8 flex justify-between items-center z-50 relative">
        <div className="flex space-x-6">
          <span className="flex items-center font-bold text-emerald-400">
            <Phone size={14} className="mr-2" /> WhatsApp: 984 186 607
          </span>
          <span className="hidden md:flex items-center"><Clock size={14} className="mr-2 text-orange-500" /> Monitoreo Regional 24/7</span>
        </div>
        <div className="flex space-x-4">
          <span className="hidden sm:flex items-center"><Mail size={14} className="mr-2" /> emergencias@sartjunin.gob.pe</span>
        </div>
      </div>

      {/* 2. HEADER PRINCIPAL */}
      <header className="bg-white sticky top-0 z-40 shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {/* NUEVO LOGO SART JUNÍN */}
            <img
              src="/images/logo-sart.png"
              alt="Logo SART Junín"
              className="h-14 w-auto object-contain drop-shadow-sm transition-transform hover:scale-105"
            />
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tight text-slate-900 leading-none">SART JUNÍN</span>
              <span className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Centro de Operaciones</span>
            </div>
          </div>

          <nav className="hidden md:flex items-center space-x-8 font-semibold text-sm text-slate-600">
            <a href="#" className="text-orange-600 border-b-2 border-orange-600 pb-1">Inicio</a>
            <a href="#manuales" className="hover:text-orange-600 transition-colors">Manuales (PDF)</a>
            <button onClick={() => setChatAbierto(true)} className="hover:text-orange-600 transition-colors">SART Junior</button>
          </nav>

          <div className="flex items-center space-x-3">
            {estaAutenticado && usuario ? (
              <div className="relative hidden md:block">
                <button
                  id="btn-perfil-usuario"
                  onClick={() => setMenuUsuarioAbierto(!menuUsuarioAbierto)}
                  className="flex items-center space-x-2 bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 transition-colors shadow-md"
                >
                  <UserCircle2 size={18} className="text-orange-400" />
                  <span className="max-w-[120px] truncate">{usuario.nombre.split(' ')[0]}</span>
                  {usuario.etiquetas.length > 0 && (
                    <span className="bg-orange-500/20 text-orange-400 text-xs px-1.5 py-0.5 rounded font-bold">
                      {usuario.etiquetas[0].replace('_', ' ')}
                    </span>
                  )}
                </button>
                {menuUsuarioAbierto && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-2xl border border-slate-100 overflow-hidden z-50 animate-fadeIn">
                    <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                      <p className="font-bold text-slate-900 text-sm truncate">{usuario.nombre}</p>
                      <p className="text-slate-500 text-xs truncate">{usuario.email}</p>
                    </div>
                    <div className="p-2">
                      {usuario.etiquetas.map(etq => (
                        <span key={etq} className="inline-block bg-orange-50 text-orange-700 text-xs px-2 py-1 rounded-md font-semibold mr-1 mb-1">
                          {etq.replace('_', ' ')}
                        </span>
                      ))}
                    </div>
                    <button
                      onClick={() => { cerrarSesion(); setMenuUsuarioAbierto(false); }}
                      className="w-full flex items-center space-x-2 px-4 py-3 text-red-600 hover:bg-red-50 text-sm font-semibold transition-colors border-t border-slate-100"
                    >
                      <LogOut size={16} />
                      <span>Cerrar Sesión</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                id="btn-acceder"
                onClick={() => setAuthModalAbierto(true)}
                className="hidden md:block bg-slate-900 text-white px-6 py-2.5 rounded-lg text-sm font-bold hover:bg-orange-500 transition-all shadow-md"
              >
                Acceder
              </button>
            )}
            <button className="md:hidden text-slate-900" onClick={() => !estaAutenticado && setAuthModalAbierto(true)}>
              {estaAutenticado ? <UserCircle2 size={28} className="text-orange-500" /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </header>

      {/* 3. HERO SECTION */}
      <section className="relative w-full h-[600px] flex items-center justify-center">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1598685419141-863a70cb3e23?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center"></div>
        {/* Degradado adaptado a la nueva colorimetría */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900/95 via-slate-900/80 to-slate-800/70"></div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 w-full">
          <div className="max-w-2xl text-white">
            <div className="inline-block bg-orange-500 text-white px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-6 shadow-lg shadow-orange-500/30">
              SART Junin en linea
            </div>
            <h1 className="text-5xl md:text-6xl font-black tracking-tight mb-6 leading-[1.1]">
              Tu Alerta <br /><span className="text-orange-500 drop-shadow-md">Salva Vidas</span>
            </h1>
            <p className="text-lg md:text-xl text-slate-300 mb-10 leading-relaxed font-light">
              Conectando a las familias de Junín con las brigadas de rescate. Emite una alerta geolocalizada para desplegar ayuda inmediata en tu sector.
            </p>
            <button
              onClick={hacerScrollAlFormulario}
              className="bg-orange-500 text-white px-8 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-orange-600 transition-all shadow-lg shadow-orange-500/40 flex items-center hover:scale-105"
            >
              <AlertTriangle className="mr-2" size={20} />
              Reportar Incidente
            </button>
          </div>
        </div>
      </section>

      {/* 4. QUICK CARDS */}
      <section className="relative z-20 max-w-7xl mx-auto px-4 md:px-8 -mt-24 mb-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl shadow-xl p-8 border-t-4 border-orange-500">
            <div className="w-14 h-14 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center mb-6">
              <AlertTriangle size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">Respuesta Táctica</h3>
            <p className="text-slate-500 text-sm mb-0">
              Su reporte se envía en tiempo real al Centro de Operaciones. Por favor, asegúrese de estar en un lugar seguro antes de enviar fotografías.
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8 border-t-4 border-slate-900">
            <div className="w-14 h-14 bg-slate-100 text-slate-900 rounded-xl flex items-center justify-center mb-6">
              <Shield size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">SART Junior</h3>
            <p className="text-slate-500 text-sm mb-6">Consulte protocolos de supervivencia, contención y prevención con SART Junior.</p>
            <button
              onClick={() => setChatAbierto(true)}
              className="text-slate-900 font-bold text-sm flex items-center hover:text-slate-700"
            >
              Abrir SART Junior <span className="ml-2">→</span>
            </button>
          </div>

          <div id="manuales" className="bg-slate-900 rounded-2xl shadow-xl p-8 text-white relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 opacity-10">
              <FileText size={120} />
            </div>
            <div className="relative z-10">
              <div className="w-14 h-14 bg-slate-800 text-emerald-400 rounded-xl flex items-center justify-center mb-6">
                <FileText size={32} />
              </div>
              <h3 className="text-xl font-bold mb-3">Planes de Evacuación</h3>
              <p className="text-slate-400 text-sm mb-6">Documentación oficial en PDF con rutas seguras y protocolos para el Valle del Mantaro.</p>
              {/* ENLACE DIRECTO AL PDF */}
              <a href="/documentos/Plan_de_Evacuacion_SART_Junin.pdf" download className="text-emerald-400 font-bold text-sm flex items-center hover:text-emerald-300 transition-colors">
                Descargar Documento <span className="ml-2">↓</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SECCIÓN DEL FORMULARIO - DISEÑO MEJORADO */}
      <section id="formulario-sos" className="max-w-4xl mx-auto px-4 md:px-8 py-16 scroll-mt-24 flex-grow">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4">Emisión de Alerta Temprana</h2>
          <div className="w-20 h-1 bg-orange-500 mx-auto mb-6 rounded-full"></div>
          <p className="text-slate-500 font-medium">Sus datos son confidenciales y servirán para dirigir a los equipos de rescate con precisión.</p>
        </div>

        <div className="bg-white rounded-[2rem] shadow-2xl border border-slate-100 overflow-hidden relative">
          {/* Adorno visual en la esquina del formulario */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-orange-50 rounded-bl-[100px] -z-0 opacity-50"></div>

          <form onSubmit={manejarEnvioAlerta} className="relative z-10 p-6 md:p-10 space-y-10">

            <SelectorDesastre seleccionado={tipoDesastre} alCambiar={setTipoDesastre} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-100">
              <CapturaMedia
                tipoDesastre={tipoDesastre}
                onFotoChange={setFotoReporte}
                onTipoVisualChange={setTipoVisualReporte}
                onAudioChange={manejarAudioChange}
              />
              <ReporteTerceros
                esParaTerceros={esParaTerceros}
                alCambiarSwitch={setEsParaTerceros}
                comentario={comentarioTerceros}
                alCambiarComentario={setComentarioTerceros}
                onFotoTerceroChange={setFotoTercero}
                onTipoVisualTerceroChange={setTipoVisualTercero}
              />
            </div>

            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between shadow-inner mt-4">
              <div className="flex items-start space-x-4 mb-6 md:mb-0">
                <div className="bg-slate-800 p-3 rounded-full shadow-sm border border-slate-700 text-orange-500">
                  <MapPin size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">Geolocalización Activa</h3>
                  {cargandoGPS && <p className="text-amber-400 text-xs mt-1 flex items-center"><Loader2 size={12} className="animate-spin mr-1" /> Obteniendo satélites...</p>}
                  {coordenadas && <p className="text-emerald-400 text-xs mt-1 font-mono font-bold">LAT: {coordenadas.latitud.toFixed(6)} | LNG: {coordenadas.longitud.toFixed(6)}</p>}
                  {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
                  {!cargandoGPS && !coordenadas && <p className="text-slate-400 text-xs mt-1">El GPS cifrado se adjuntará al enviar.</p>}
                </div>
              </div>

              <button type="submit" disabled={enviando} className="w-full md:w-auto px-10 py-4 rounded-xl font-black uppercase tracking-widest text-sm bg-orange-500 text-white hover:bg-orange-600 shadow-lg shadow-orange-500/30 transition-all hover:-translate-y-1 disabled:opacity-50 disabled:hover:translate-y-0">
                {enviando ? 'Transmitiendo...' : 'Emitir SOS'}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* 6. FOOTER NUEVO */}
      <footer className="bg-slate-950 text-slate-400 py-10 border-t border-slate-900 mt-auto">
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center space-x-4 mb-6 md:mb-0">
            <img src="/images/logo-sart.png" alt="SART Logo Gris" className="h-10 grayscale opacity-40" />
            <div>
              <p className="font-bold text-slate-300">Sistema SART Junín</p>
              <p className="text-xs mt-1">© 2026 Defensa Civil. Todos los derechos reservados.</p>
            </div>
          </div>
          <div className="flex space-x-6 text-sm font-medium">
            <a href="#" className="hover:text-orange-500 transition-colors">Términos de Uso</a>
            <a href="#" className="hover:text-orange-500 transition-colors">Privacidad de Datos</a>
            <a href="#" className="hover:text-orange-500 transition-colors">Contacto Oficial</a>
          </div>
        </div>
      </footer>

      {/* Pasamos el estado al Asistente */}
      <AsistenteChat abierto={chatAbierto} setAbierto={setChatAbierto} mensajeExterno={mensajeParaChat} />

      {/* Modal de Autenticación */}
      <AuthModal
        abierto={authModalAbierto}
        onCerrar={() => setAuthModalAbierto(false)}
        onAuthExitosa={manejarAuthExitosa}
      />

      {/* Cerrar menú usuario al clickear fuera */}
      {menuUsuarioAbierto && (
        <div className="fixed inset-0 z-40" onClick={() => setMenuUsuarioAbierto(false)} />
      )}
    </div>
  );
}

export default App;
