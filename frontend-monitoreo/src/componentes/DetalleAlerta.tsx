import { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import { 
  MapPin, Calendar, User, CheckCircle, Mail, 
  FileText, Download, Send, RefreshCw, AlertCircle, Sparkles, Check
} from 'lucide-react';
import type { Alerta } from './MapComponent';


interface DetalleAlertaProps {
  alerta: Alerta | null;
  token: string | null;
  onActualizarAlerta: (alerta: Alerta) => void;
}

interface CiudadanoInfo {
  nombre: string;
  email: string;
  celular: string;
  etiquetas: string[];
  celular_verificado: boolean;
}

export function DetalleAlerta({ alerta, token, onActualizarAlerta }: DetalleAlertaProps) {
  const [ciudadano, setCiudadano] = useState<CiudadanoInfo | null>(null);
  const [cargandoCiudadano, setCargandoCiudadano] = useState(false);
  const [generandoIA, setGenerandoIA] = useState(false);
  const [informeIA, setInformeIA] = useState<string>('');
  
  // Estados para Modal de Correo
  const [mostrarModalCorreo, setMostrarModalCorreo] = useState(false);
  const [correoDestinatario, setCorreoDestinatario] = useState('bomberos.junin@gmail.com');
  const [asuntoCorreo, setAsuntoCorreo] = useState('');
  const [cuerpoCorreo, setCuerpoCorreo] = useState('');
  const [enviandoCorreo, setEnviandoCorreo] = useState(false);
  const [envioExitoso, setEnvioExitoso] = useState(false);

  // Cargar ciudadano si existe
  useEffect(() => {
    if (!alerta) {
      setCiudadano(null);
      setInformeIA('');
      return;
    }

    setInformeIA(alerta.analisis_ia || '');

    if (alerta.ciudadano_id) {
      setCargandoCiudadano(true);
      fetch(`http://localhost:8000/api/v1/operador/ciudadano/${alerta.ciudadano_id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
        .then(res => {
          if (!res.ok) throw new Error('No se pudo cargar la información');
          return res.json();
        })
        .then(data => {
          setCiudadano(data);
        })
        .catch(err => {
          console.error(err);
          setCiudadano(null);
        })
        .finally(() => {
          setCargandoCiudadano(false);
        });
    } else {
      setCiudadano(null);
    }
  }, [alerta]);

  // Pre-cargar asunto y cuerpo del correo al abrir el modal
  useEffect(() => {
    if (alerta) {
      setAsuntoCorreo(`[SART JUNÍN] Solicitud de Auxilio - Alerta de ${alerta.tipo_desastre}`);
      setCuerpoCorreo(
        `Estimados Bomberos de Junín,\n\n` +
        `Por medio del presente, les hacemos llegar el expediente oficial de auxilio emitido por el sistema SART Junín.\n\n` +
        `DETALLES DE LA EMERGENCIA:\n` +
        `- Tipo de desastre: ${alerta.tipo_desastre}\n` +
        `- Ubicación: Latitud ${alerta.ubicacion.latitud}, Longitud ${alerta.ubicacion.longitud}\n` +
        `- Reportado por: ${ciudadano ? ciudadano.nombre : 'Botón SOS Anónimo'}\n` +
        `- Celular de contacto: ${ciudadano ? ciudadano.celular : 'No disponible'}\n` +
        `- Descripción del ciudadano: "${alerta.descripcion_usuario}"\n\n` +
        `Se adjunta el documento PDF formal con la evaluación preliminar generada por el sistema y Defensa Civil.\n\n` +
        `Agradecemos su atención inmediata.`
      );
    }
  }, [mostrarModalCorreo, alerta, ciudadano]);

  if (!alerta) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center text-slate-500 bg-slate-950/20 border border-slate-800/40 rounded-2xl">
        <AlertCircle size={40} className="text-slate-700 mb-3" />
        <p className="text-sm font-medium">Selecciona una alerta en el mapa o en la lista para ver su expediente y gestionar la respuesta técnica.</p>
      </div>
    );
  }

  // Generar borrador técnico con IA
  const handleGenerarInformeIA = async () => {
    setGenerandoIA(true);
    try {
      const response = await fetch('http://localhost:8000/api/v1/ia/generar-informe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          reporte_id: alerta.id,
          tipo_desastre: alerta.tipo_desastre,
          descripcion_usuario: alerta.descripcion_usuario
        })
      });

      if (!response.ok) throw new Error('Error al generar el borrador');
      const data = await response.json();
      
      setInformeIA(data.borrador);
      
      // Actualizar el estado de la alerta en la app principal
      onActualizarAlerta({
        ...alerta,
        analisis_ia: data.borrador
      });
    } catch (e) {
      console.error(e);
      alert('Ocurrió un error al generar el informe con la IA.');
    } finally {
      setGenerandoIA(false);
    }
  };

  // Crear el archivo PDF oficial
  const crearDocumentoPDF = () => {
    const doc = new jsPDF();
    const margin = 20;
    let yPos = 20;

    // Header del Gobierno
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, 210, 35, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text("GOBIERNO REGIONAL DE JUNÍN", 105, 15, { align: 'center' });
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text("DEFENSA CIVIL - SISTEMA DE ALERTA Y REPORTE TEMPRANO (SART)", 105, 22, { align: 'center' });
    doc.setTextColor(249, 115, 22); // orange-500
    doc.setFont('helvetica', 'bold');
    doc.text("EXPEDIENTE TÉCNICO DE INCIDENTE OFICIAL", 105, 29, { align: 'center' });

    yPos = 48;
    doc.setTextColor(15, 23, 42);

    // Tabla de metadatos
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text("DETALLES DE LA ALERTA:", margin, yPos);
    yPos += 7;

    doc.setFont('helvetica', 'normal');
    const tableData = [
      ["ID Expediente:", alerta.id],
      ["Tipo de Emergencia:", alerta.tipo_desastre],
      ["Fecha de Reporte:", new Date(alerta.fecha_reporte).toLocaleString('es-PE')],
      ["Ubicación GPS:", `Lat: ${alerta.ubicacion.latitud}, Lon: ${alerta.ubicacion.longitud}`],
      ["Informante:", ciudadano ? ciudadano.nombre : "SOS Anónimo (Botón de Pánico)"],
      ["Celular de Contacto:", ciudadano ? ciudadano.celular : "No registrado"]
    ];

    tableData.forEach(([label, val]) => {
      doc.setFont('helvetica', 'bold');
      doc.text(label, margin, yPos);
      doc.setFont('helvetica', 'normal');
      doc.text(String(val), margin + 50, yPos);
      yPos += 6;
    });

    yPos += 5;
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.line(margin, yPos, 210 - margin, yPos);
    yPos += 10;

    // Sección: Descripción
    doc.setFont('helvetica', 'bold');
    doc.text("DESCRIPCIÓN PROPORCIONADA POR EL CIUDADANO:", margin, yPos);
    yPos += 6;
    doc.setFont('helvetica', 'normal');
    const descSplitted = doc.splitTextToSize(alerta.descripcion_usuario, 170);
    doc.text(descSplitted, margin, yPos);
    yPos += descSplitted.length * 5 + 8;

    doc.line(margin, yPos, 210 - margin, yPos);
    yPos += 10;

    // Sección: Borrador de Evaluación IA
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(249, 115, 22); // orange-500
    doc.text("EVALUACIÓN TÉCNICA Y PROTOCOLO DE DEFENSA CIVIL (IA SART):", margin, yPos);
    yPos += 7;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);

    const txtIA = informeIA || "Evaluación pendiente de generación.";
    const linesIA = doc.splitTextToSize(txtIA, 170);
    
    // Si excede la página actual, crear nueva
    linesIA.forEach((line: string) => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
      doc.text(line, margin, yPos);
      yPos += 5.5;
    });

    yPos += 15;
    if (yPos > 250) {
      doc.addPage();
      yPos = 30;
    }

    // Firmas
    doc.setFontSize(9);
    doc.setDrawColor(15, 23, 42);
    doc.line(40, yPos, 90, yPos);
    doc.line(120, yPos, 170, yPos);
    yPos += 5;
    doc.setFont('helvetica', 'bold');
    doc.text("Evaluador de Guardia", 65, yPos, { align: 'center' });
    doc.text("Dirección Regional Defensa Civil", 145, yPos, { align: 'center' });
    yPos += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text("SART JUNÍN", 65, yPos, { align: 'center' });
    doc.text("Provías / COER Junín", 145, yPos, { align: 'center' });

    return doc;
  };

  const handleDescargarPDF = () => {
    const doc = crearDocumentoPDF();
    doc.save(`Expediente_SART_${alerta.id.slice(0, 8)}.pdf`);
  };

  // Enviar correo a los Bomberos
  const handleEnviarCorreo = async () => {
    setEnviandoCorreo(true);
    try {
      const doc = crearDocumentoPDF();
      const pdfBase64 = doc.output('datauristring'); // Retorna data:application/pdf;filename=generated.pdf;base64,....

      const response = await fetch('http://localhost:8000/api/v1/reportes/enviar-correo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          reporte_id: alerta.id,
          email_destinatario: correoDestinatario,
          asunto: asuntoCorreo,
          cuerpo: cuerpoCorreo,
          pdf_base64: pdfBase64
        })
      });

      if (!response.ok) throw new Error('Error al enviar el correo');
      
      setEnvioExitoso(true);
      setTimeout(() => {
        setMostrarModalCorreo(false);
        setEnvioExitoso(false);
      }, 2000);
    } catch (e) {
      console.error(e);
      alert('Error al enviar el correo.');
    } finally {
      setEnviandoCorreo(false);
    }
  };

  const obtenerColorCategoria = (tipo: string) => {
    const t = tipo.toLowerCase();
    if (t.includes('huaico') || t.includes('deslave') || t.includes('derrumb')) return 'bg-red-500/10 text-red-400 border-red-500/20';
    if (t.includes('inundac') || t.includes('desbord') || t.includes('lluvia')) return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
    if (t.includes('helada') || t.includes('frio') || t.includes('frí') || t.includes('nevada')) return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
    if (t.includes('incendio')) return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
    return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
      {/* Header Ficha */}
      <div className="p-4 bg-slate-950 border-b border-slate-800 flex justify-between items-center">
        <div>
          <span className={`px-2.5 py-0.5 text-xs font-semibold rounded border ${obtenerColorCategoria(alerta.tipo_desastre)}`}>
            {alerta.tipo_desastre}
          </span>
          <h2 className="text-base font-bold text-slate-100 mt-1">Expediente Oficial de Auxilio</h2>
        </div>
        <span className="text-xs font-mono text-slate-500">ID: {alerta.id.slice(0, 8)}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Metadatos en Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-slate-950/60 border border-slate-800/60 rounded-xl flex items-start gap-2.5">
            <MapPin className="text-orange-500 mt-0.5" size={16} />
            <div>
              <p className="text-slate-500 font-medium">Ubicación GPS</p>
              <p className="text-slate-300 font-semibold mt-0.5">Lat: {alerta.ubicacion.latitud.toFixed(4)}</p>
              <p className="text-slate-300 font-semibold">Lon: {alerta.ubicacion.longitud.toFixed(4)}</p>
            </div>
          </div>
          <div className="p-3 bg-slate-950/60 border border-slate-800/60 rounded-xl flex items-start gap-2.5">
            <Calendar className="text-orange-500 mt-0.5" size={16} />
            <div>
              <p className="text-slate-500 font-medium">Fecha y Hora</p>
              <p className="text-slate-300 font-semibold mt-0.5">
                {new Date(alerta.fecha_reporte).toLocaleDateString('es-PE')}
              </p>
              <p className="text-slate-300 font-semibold">
                {new Date(alerta.fecha_reporte).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        </div>

        {/* Informante */}
        <div className="p-4 bg-slate-950/60 border border-slate-800/60 rounded-xl">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
            <User size={14} className="text-orange-500" />
            Información del Ciudadano
          </h3>
          {alerta.ciudadano_id ? (
            cargandoCiudadano ? (
              <div className="flex items-center gap-2 text-xs text-slate-500 py-1">
                <RefreshCw className="animate-spin" size={14} />
                Cargando datos del ciudadano...
              </div>
            ) : ciudadano ? (
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Nombre:</span>
                  <span className="text-slate-200 font-medium">{ciudadano.nombre}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Email:</span>
                  <span className="text-slate-200 font-mono">{ciudadano.email}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Celular:</span>
                  <span className="text-slate-200 font-mono flex items-center gap-1">
                    {ciudadano.celular}
                    {ciudadano.celular_verificado && (
                      <CheckCircle size={12} className="text-green-500 fill-green-500/10" />
                    )}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1 mt-1 pt-1 border-t border-slate-800/40">
                  {ciudadano.etiquetas.map((t, idx) => (
                    <span key={idx} className="bg-slate-800 text-[10px] text-slate-400 px-2 py-0.5 rounded font-mono uppercase">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-xs text-red-400">Error al cargar datos del informante.</div>
            )
          ) : (
            <div className="text-xs text-slate-400 bg-slate-900 border border-slate-800/40 px-3 py-2 rounded-lg italic">
              🚨 Reportado de forma Anónima (Botón de pánico SOS sin inicio de sesión).
            </div>
          )}
        </div>

        {/* Descripción del Hecho */}
        <div className="p-4 bg-slate-950/60 border border-slate-800/60 rounded-xl">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <FileText size={14} className="text-orange-500" />
            Incidente Detallado
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed italic bg-slate-900/60 border border-slate-800/30 p-2.5 rounded-lg">
            "{alerta.descripcion_usuario}"
          </p>
        </div>

        {/* Informe Técnico de la IA */}
        <div className="p-4 bg-slate-950/60 border border-slate-800/60 rounded-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-orange-500/5 blur-2xl rounded-full"></div>
          <div className="flex justify-between items-center mb-2.5">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={14} className="text-orange-500" />
              Evaluación Técnica IA (Borrador)
            </h3>
            <button
              onClick={handleGenerarInformeIA}
              disabled={generandoIA}
              className="text-[10px] bg-slate-800 hover:bg-slate-700 text-orange-400 px-2.5 py-1 rounded-md font-semibold transition flex items-center gap-1.5 disabled:opacity-50 border border-orange-500/10"
            >
              {generandoIA ? (
                <>
                  <RefreshCw className="animate-spin" size={10} />
                  Generando...
                </>
              ) : (
                <>
                  <RefreshCw size={10} />
                  {informeIA ? 'Regenerar' : 'Redactar con IA'}
                </>
              )}
            </button>
          </div>

          {informeIA ? (
            <div className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap font-mono p-3 bg-slate-950 border border-slate-800 rounded-lg max-h-48 overflow-y-auto">
              {informeIA}
            </div>
          ) : (
            <div className="text-center py-6 text-xs text-slate-500 bg-slate-900/40 border border-dashed border-slate-800 rounded-lg">
              Evaluación preliminar ausente. Presiona el botón para redactar el borrador con IA.
            </div>
          )}
        </div>
      </div>

      {/* Botones de acción inferior */}
      <div className="p-4 bg-slate-950 border-t border-slate-800 grid grid-cols-2 gap-3">
        <button
          onClick={handleDescargarPDF}
          className="w-full py-2.5 bg-slate-900 hover:bg-slate-850 text-slate-200 border border-slate-800 rounded-xl font-semibold text-xs transition flex items-center justify-center gap-2"
        >
          <Download size={14} />
          Exportar PDF
        </button>
        <button
          onClick={() => setMostrarModalCorreo(true)}
          className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20"
        >
          <Send size={14} />
          Enviar a Bomberos
        </button>
      </div>

      {/* Modal de envío de correo */}
      {mostrarModalCorreo && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Mail size={16} className="text-orange-500" />
                Oficializar Pedido de Auxilio
              </h3>
              <button 
                onClick={() => setMostrarModalCorreo(false)}
                className="text-slate-400 hover:text-slate-200 text-xs font-semibold px-2 py-1 rounded bg-slate-800 hover:bg-slate-700"
              >
                Cerrar
              </button>
            </div>

            <div className="p-4 space-y-3.5">
              {envioExitoso ? (
                <div className="py-8 flex flex-col items-center justify-center text-center space-y-2">
                  <div className="w-12 h-12 bg-green-500/10 border border-green-500/30 rounded-full flex items-center justify-center">
                    <Check className="text-green-500" size={24} />
                  </div>
                  <h4 className="text-sm font-bold text-green-400">Expediente Enviado</h4>
                  <p className="text-xs text-slate-400">El correo de emergencia y el PDF adjunto han sido enviados exitosamente.</p>
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Correo de Bomberos (Destino)</label>
                    <input
                      type="email"
                      value={correoDestinatario}
                      onChange={(e) => setCorreoDestinatario(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:border-orange-500 text-xs"
                      placeholder="correo@bomberos.gob.pe"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Asunto Oficial</label>
                    <input
                      type="text"
                      value={asuntoCorreo}
                      onChange={(e) => setAsuntoCorreo(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-orange-500 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Cuerpo de Pedido (Formulario)</label>
                    <textarea
                      rows={8}
                      value={cuerpoCorreo}
                      onChange={(e) => setCuerpoCorreo(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-300 focus:outline-none focus:border-orange-500 text-xs font-sans leading-relaxed"
                    />
                  </div>

                  <div className="p-2.5 bg-orange-500/5 border border-orange-500/10 rounded-lg text-[10px] text-slate-400 flex items-start gap-2">
                    <FileText className="text-orange-500 flex-shrink-0 mt-0.5" size={14} />
                    <span>Se generará y adjuntará automáticamente el expediente PDF con firma y membrete oficial del SART Junín.</span>
                  </div>

                  <button
                    onClick={handleEnviarCorreo}
                    disabled={enviandoCorreo}
                    className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-55 text-white rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20"
                  >
                    {enviandoCorreo ? (
                      <>
                        <RefreshCw className="animate-spin" size={14} />
                        Enviando Expediente...
                      </>
                    ) : (
                      <>
                        <Send size={14} />
                        Enviar Correo Formal
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
