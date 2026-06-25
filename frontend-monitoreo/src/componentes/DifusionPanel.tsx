import { useState } from 'react';
import { Send, Users, CheckCircle, RefreshCw, Smartphone } from 'lucide-react';


interface DifusionPanelProps {
  token: string | null;
}

export function DifusionPanel({ token }: DifusionPanelProps) {
  const [grupo, setGrupo] = useState('TODOS');
  const [mensaje, setMensaje] = useState(
    '🚨 ALERTA DE HELADA - SART JUNÍN 🚨\n\n' +
    'Estimado ciudadano, se pronostican temperaturas inferiores a 0°C en las próximas 48 horas en tu zona.\n\n' +
    'Recomendaciones:\n' +
    '1. Resguardar el ganado en cobertizos.\n' +
    '2. Usar ropa abrigadora en capas.\n' +
    '3. Reportar cualquier emergencia presionando el botón SOS de SART.'
  );
  
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<{
    mensaje: string;
    contactos_notificados: number;
    status: string;
    contactos?: any[];
  } | null>(null);

  const plantillas = [
    {
      titulo: "Alerta de Helada / Frío Extremo",
      texto: "🚨 ALERTA DE HELADA - SART JUNÍN 🚨\n\n" +
             "Estimado ciudadano, se pronostican temperaturas inferiores a 0°C en las próximas 48 horas en tu zona.\n\n" +
             "Recomendaciones:\n" +
             "1. Resguardar el ganado en cobertizos.\n" +
             "2. Usar ropa abrigadora en capas.\n" +
             "3. Reportar cualquier emergencia presionando el botón SOS de SART."
    },
    {
      titulo: "Advertencia de Huaico / Lluvias Intensas",
      texto: "⚠️ ALERTA DE HUAICO - SART JUNÍN ⚠️\n\n" +
             "Se registran lluvias de alta intensidad con riesgo de activación de quebradas en tu provincia.\n\n" +
             "Acciones obligatorias:\n" +
             "1. Evacuar hacia zonas altas y seguras designadas.\n" +
             "2. No intentar cruzar cauces de ríos ni quebradas activas.\n" +
             "3. Estar atento a las sirenas comunitarias."
    },
    {
      titulo: "Información General y Prevención",
      texto: "SART Junín te informa: Recuerda mantener tu mochila de emergencia equipada con linterna, radio a pilas, alimentos no perecibles y agua. La prevención salva vidas."
    }
  ];

  const handleEnviarDifusion = async () => {
    setEnviando(true);
    setResultado(null);
    try {
      const response = await fetch('http://localhost:8000/api/v1/alertas/enviar-difusion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          etiqueta_filtro: grupo,
          mensaje_alerta: mensaje
        })
      });

      if (!response.ok) throw new Error('Error al enviar la difusión');
      const data = await response.json();
      setResultado(data);
    } catch (e) {
      console.error(e);
      alert('Error al procesar la difusión.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl h-full flex flex-col space-y-4 shadow-2xl">
      <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
        <Users className="text-orange-500" size={20} />
        <div>
          <h2 className="text-sm font-bold text-slate-100">Difusión Masiva de Alertas (n8n Webhook)</h2>
          <p className="text-[10px] text-slate-500">Notificar a los ciudadanos del sistema por WhatsApp Business API</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 flex-shrink-0">
        {/* Selector de Grupo */}
        <div className="col-span-1 space-y-1">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Grupo Destino</label>
          <select
            value={grupo}
            onChange={(e) => setGrupo(e.target.value)}
            className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 text-xs focus:outline-none focus:border-orange-500 font-semibold"
          >
            <option value="TODOS">Todos ({grupo === 'TODOS' ? 'Ciudadanos' : 'Filtro'})</option>
            <option value="JEFE_COMUNIDAD">Jefes de Comunidad</option>
            <option value="TRANSPORTISTA">Transportistas</option>
            <option value="CIUDADANO">Ciudadanos Comunes</option>
          </select>
        </div>

        {/* Selector de Plantilla */}
        <div className="col-span-2 space-y-1">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Cargar Plantilla</label>
          <div className="flex gap-2 overflow-x-auto pb-1 text-[10px]">
            {plantillas.map((p, idx) => (
              <button
                key={idx}
                onClick={() => setMensaje(p.texto)}
                className="px-2.5 py-1 bg-slate-950 border border-slate-800 hover:bg-slate-850 text-orange-400 hover:text-orange-300 font-semibold rounded-lg transition whitespace-nowrap"
              >
                {p.titulo.split(' ')[0] + ' ' + (p.titulo.split(' ')[1] || '')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Editor de mensaje */}
      <div className="flex-1 flex flex-col min-h-0 space-y-1">
        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Mensaje de WhatsApp</label>
        <textarea
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          className="flex-1 w-full p-3.5 bg-slate-950 border border-slate-800 rounded-2xl text-slate-200 text-xs focus:outline-none focus:border-orange-500 font-mono leading-relaxed resize-none"
        />
      </div>

      {/* Botón enviar */}
      <button
        onClick={handleEnviarDifusion}
        disabled={enviando}
        className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 flex-shrink-0"
      >
        {enviando ? (
          <>
            <RefreshCw className="animate-spin" size={14} />
            Despachando Webhook...
          </>
        ) : (
          <>
            <Send size={14} />
            Lanzar Difusión WhatsApp
          </>
        )}
      </button>

      {/* Caja de Resultados */}
      {resultado && (
        <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2 max-h-36 overflow-y-auto flex-shrink-0 text-xs">
          <div className="flex items-center gap-1.5 text-green-400 font-bold">
            <CheckCircle size={14} />
            <span>{resultado.status === 'simulado' ? 'Simulado' : 'Webhook Disparado'}</span>
          </div>
          <p className="text-slate-300 text-[11px] leading-relaxed font-semibold">{resultado.mensaje}</p>

          {/* Listado de contactos simulados */}
          {resultado.contactos && resultado.contactos.length > 0 && (
            <div className="pt-1.5 border-t border-slate-800/40 text-[10px]">
              <p className="text-slate-500 mb-1 font-bold">Destinatarios:</p>
              <div className="space-y-1 font-mono text-slate-400">
                {resultado.contactos.map((c, idx) => (
                  <div key={idx} className="flex justify-between items-center bg-slate-900 px-2 py-1 rounded">
                    <span>{c.nombre}</span>
                    <span className="text-slate-500 flex items-center gap-0.5">
                      <Smartphone size={10} />
                      {c.celular}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
