import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';


export interface Alerta {
  id: string;
  tipo_desastre: string;
  descripcion_usuario: string;
  ubicacion: {
    latitud: number;
    longitud: number;
  };
  ciudadano_id: string | null;
  fecha_reporte: string;
  analisis_ia: string | null;
}

interface MapComponentProps {
  alertas: Alerta[];
  alertaSeleccionada: Alerta | null;
  onSeleccionarAlerta: (alerta: Alerta) => void;
}

export function MapComponent({ alertas, alertaSeleccionada, onSeleccionarAlerta }: MapComponentProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [key: string]: L.Marker }>({});

  // Iconos personalizados con animación de pulso y colores representativos
  const obtenerIconoPersonalizado = (tipo: string, esSeleccionada: boolean) => {
    let color = '#ef4444'; // Rojo por defecto (Huaicos, emergencias)
    let shadowColor = 'rgba(239, 68, 68, 0.6)';
    const t = tipo.toLowerCase();

    if (t.includes('huaico') || t.includes('deslave') || t.includes('derrumb')) {
      color = '#ef4444'; // Rojo brillante
      shadowColor = 'rgba(239, 68, 68, 0.7)';
    } else if (t.includes('inundac') || t.includes('desbord') || t.includes('lluvia')) {
      color = '#3b82f6'; // Azul eléctrico
      shadowColor = 'rgba(59, 130, 246, 0.7)';
    } else if (t.includes('helada') || t.includes('frio') || t.includes('frí') || t.includes('nevada')) {
      color = '#06b6d4'; // Cyan
      shadowColor = 'rgba(6, 182, 212, 0.7)';
    } else if (t.includes('incendio')) {
      color = '#f97316'; // Naranja fuego
      shadowColor = 'rgba(249, 115, 22, 0.7)';
    } else if (t.includes('sismo') || t.includes('terremoto') || t.includes('temblor')) {
      color = '#a855f7'; // Púrpura
      shadowColor = 'rgba(168, 85, 247, 0.7)';
    } else {
      color = '#eab308'; // Amarillo (Otros)
      shadowColor = 'rgba(234, 179, 8, 0.7)';
    }

    const size = esSeleccionada ? '24px' : '16px';
    const border = esSeleccionada ? '4px solid #ffffff' : '2px solid #ffffff';
    const ringSize = esSeleccionada ? '14px' : '10px';

    return L.divIcon({
      html: `
        <div style="
          position: relative;
          width: ${size};
          height: ${size};
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="
            position: absolute;
            background-color: ${color};
            width: ${size};
            height: ${size};
            border-radius: 50%;
            border: ${border};
            box-shadow: 0 0 12px ${shadowColor};
            z-index: 2;
            transition: all 0.3s ease;
          "></div>
          <div style="
            position: absolute;
            width: calc(${size} + ${ringSize});
            height: calc(${size} + ${ringSize});
            border-radius: 50%;
            background-color: ${color};
            opacity: 0.4;
            animation: pulse 1.8s infinite ease-out;
            z-index: 1;
          "></div>
        </div>
      `,
      className: 'custom-marker-wrapper',
      iconSize: esSeleccionada ? [24, 24] : [16, 16],
      iconAnchor: esSeleccionada ? [12, 12] : [8, 8]
    });
  };

  // Inicializar el mapa
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Centrar el mapa en la Región Junín, Huancayo (Aproximadamente -12.067, -75.210)
    const map = L.map(mapContainerRef.current, {
      center: [-11.8, -75.0], // Una vista que abarca Huancayo, Tarma, Jauja y Chanchamayo
      zoom: 8,
      zoomControl: true
    });

    // Capa de mapa oscuro premium de CartoDB (perfecto para la estética moderna)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      maxZoom: 19
    }).addTo(map);

    mapRef.current = map;

    // Estilos de animación en el DOM
    const style = document.createElement('style');
    style.innerHTML = `
      @keyframes pulse {
        0% { transform: scale(0.6); opacity: 0.7; }
        50% { opacity: 0.2; }
        100% { transform: scale(2.2); opacity: 0; }
      }
      .custom-marker-wrapper {
        background: transparent !important;
        border: none !important;
      }
    `;
    document.head.appendChild(style);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      document.head.removeChild(style);
    };
  }, []);

  // Actualizar marcadores cuando cambien las alertas
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Eliminar marcadores huérfanos que ya no están en la lista de alertas
    Object.keys(markersRef.current).forEach((id) => {
      if (!alertas.find((a) => a.id === id)) {
        markersRef.current[id].remove();
        delete markersRef.current[id];
      }
    });

    // Agregar o actualizar marcadores para alertas vigentes
    alertas.forEach((alerta) => {
      const lat = alerta.ubicacion.latitud;
      const lon = alerta.ubicacion.longitud;
      const id = alerta.id;
      const esSeleccionada = alertaSeleccionada?.id === id;

      const icono = obtenerIconoPersonalizado(alerta.tipo_desastre, esSeleccionada);

      if (markersRef.current[id]) {
        // Actualizar icono y posición si ya existe
        markersRef.current[id].setLatLng([lat, lon]);
        markersRef.current[id].setIcon(icono);
      } else {
        // Crear nuevo marcador
        const marker = L.marker([lat, lon], { icon: icono })
          .addTo(map)
          .on('click', () => {
            onSeleccionarAlerta(alerta);
          });
        
        // Popup breve al pasar el cursor
        marker.bindTooltip(`<strong>${alerta.tipo_desastre}</strong><br>${alerta.descripcion_usuario.slice(0, 30)}...`, {
          direction: 'top',
          className: 'custom-map-tooltip'
        });

        markersRef.current[id] = marker;
      }

      // Si es la alerta seleccionada, centrar suavemente en ella
      if (esSeleccionada) {
        map.panTo([lat, lon]);
      }
    });
  }, [alertas, alertaSeleccionada]);

  return (
    <div 
      ref={mapContainerRef} 
      style={{ 
        width: '100%', 
        height: '100%', 
        borderRadius: '10px',
        border: '1px solid rgba(15, 23, 42, 0.12)',
        boxShadow: '0 18px 38px rgba(15, 23, 42, 0.12)'
      }} 
    />
  );
}
