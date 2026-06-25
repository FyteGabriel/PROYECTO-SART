import { useState } from 'react';
import { Search, Flame, Droplet, Wind, ShieldAlert, AlertTriangle, HelpCircle } from 'lucide-react';
import type { Alerta } from './MapComponent';


interface AlertasPanelProps {
  alertas: Alerta[];
  alertaSeleccionada: Alerta | null;
  onSeleccionarAlerta: (alerta: Alerta) => void;
}

export function AlertasPanel({ alertas, alertaSeleccionada, onSeleccionarAlerta }: AlertasPanelProps) {
  const [filtro, setFiltro] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState('TODOS');

  // Obtener icono correspondiente al tipo de desastre
  const obtenerIconoDesastre = (tipo: string) => {
    const t = tipo.toLowerCase();
    if (t.includes('huaico') || t.includes('deslave') || t.includes('derrumb')) {
      return <ShieldAlert className="icono-desastre texto-rojo" size={18} />;
    } else if (t.includes('inundac') || t.includes('desbord') || t.includes('lluvia')) {
      return <Droplet className="icono-desastre texto-azul" size={18} />;
    } else if (t.includes('helada') || t.includes('frio') || t.includes('frí') || t.includes('nevada')) {
      return <Wind className="icono-desastre texto-cyan" size={18} />;
    } else if (t.includes('incendio')) {
      return <Flame className="icono-desastre texto-naranja" size={18} />;
    } else if (t.includes('sismo') || t.includes('terremoto') || t.includes('temblor')) {
      return <AlertTriangle className="icono-desastre texto-purpura" size={18} />;
    }
    return <HelpCircle className="icono-desastre texto-amarillo" size={18} />;
  };

  const formatearFecha = (fechaStr: string) => {
    try {
      const fecha = new Date(fechaStr);
      // Formato: 23 de Jun, 05:30 AM
      return fecha.toLocaleDateString('es-PE', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return fechaStr;
    }
  };

  // Filtrar las alertas
  const alertasFiltradas = alertas.filter((alerta) => {
    const cumpleBusqueda = alerta.descripcion_usuario.toLowerCase().includes(filtro.toLowerCase()) ||
      alerta.tipo_desastre.toLowerCase().includes(filtro.toLowerCase());

    if (tipoFiltro === 'TODOS') return cumpleBusqueda;
    
    // Filtros de categoría simplificados
    const t = alerta.tipo_desastre.toLowerCase();
    if (tipoFiltro === 'HUAICO') return cumpleBusqueda && (t.includes('huaico') || t.includes('deslave') || t.includes('derrumb'));
    if (tipoFiltro === 'INUNDACION') return cumpleBusqueda && (t.includes('inundac') || t.includes('desbord') || t.includes('lluvia'));
    if (tipoFiltro === 'HELADA') return cumpleBusqueda && (t.includes('helada') || t.includes('frio') || t.includes('frí'));
    if (tipoFiltro === 'INCENDIO') return cumpleBusqueda && t.includes('incendio');
    
    return cumpleBusqueda;
  });

  return (
    <div className="alertas-panel flex flex-col h-full bg-slate-900 border-r border-slate-800">
      {/* Buscador */}
      <div className="p-4 border-b border-slate-800 flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-slate-500" size={18} />
          <input
            type="text"
            placeholder="Buscar alertas..."
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:border-orange-500 text-sm"
          />
        </div>

        {/* Filtros Rápidos */}
        <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide text-xs">
          {['TODOS', 'HUAICO', 'INUNDACION', 'HELADA', 'INCENDIO'].map((tipo) => (
            <button
              key={tipo}
              onClick={() => setTipoFiltro(tipo)}
              className={`px-3 py-1.5 rounded-full whitespace-nowrap font-medium transition ${
                tipoFiltro === tipo
                  ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
                  : 'bg-slate-950 text-slate-400 border border-slate-800 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {tipo}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de Alertas */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2-5">
        {alertasFiltradas.length === 0 ? (

          <div className="text-center py-8 text-slate-500 text-sm">
            No se encontraron alertas registradas.
          </div>
        ) : (
          alertasFiltradas.map((alerta) => {
            const esActiva = alertaSeleccionada?.id === alerta.id;
            return (
              <div
                key={alerta.id}
                onClick={() => onSeleccionarAlerta(alerta)}
                className={`p-3.5 rounded-xl border cursor-pointer transition flex flex-col gap-1.5 ${
                  esActiva
                    ? 'bg-slate-850 border-orange-500/60 shadow-lg shadow-orange-500/5'
                    : 'bg-slate-950/40 border-slate-800 hover:bg-slate-850 hover:border-slate-700'
                }`}
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    {obtenerIconoDesastre(alerta.tipo_desastre)}
                    <span className="font-semibold text-slate-100 text-sm">
                      {alerta.tipo_desastre}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium">
                    {formatearFecha(alerta.fecha_reporte)}
                  </span>
                </div>

                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {alerta.descripcion_usuario}
                </p>

                <div className="flex items-center justify-between mt-1 pt-1.5 border-t border-slate-800/40 text-[10px] text-slate-500">
                  <span className="font-mono">
                    ID: {alerta.id.slice(0, 8)}
                  </span>
                  <span className="flex items-center gap-1 font-medium">
                    <span className={`w-1.5 h-1.5 rounded-full ${alerta.analisis_ia ? 'bg-green-500' : 'bg-amber-500'}`}></span>
                    {alerta.analisis_ia ? 'Reporte IA Listo' : 'Pendiente IA'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
