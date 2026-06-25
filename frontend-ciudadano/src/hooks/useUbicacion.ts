import { useState, useCallback } from 'react';

export interface Coordenadas {
    latitud: number;
    longitud: number;
}

export const useUbicacion = () => {
    const [coordenadas, setCoordenadas] = useState<Coordenadas | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [cargandoGPS, setCargandoGPS] = useState(false);

    // Ahora retorna una Promise con las coordenadas para poder usar await
    const obtenerUbicacionActual = useCallback((): Promise<Coordenadas | null> => {
        return new Promise((resolve) => {
            if (!navigator.geolocation) {
                setError("La geolocalización no es soportada por tu navegador/celular.");
                resolve(null);
                return;
            }

            setCargandoGPS(true);
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const coords: Coordenadas = {
                        latitud: position.coords.latitude,
                        longitud: position.coords.longitude,
                    };
                    setCoordenadas(coords);
                    setError(null);
                    setCargandoGPS(false);
                    resolve(coords);
                },
                (err) => {
                    setError(`Error al obtener GPS: ${err.message}. Asegúrate de dar permisos.`);
                    setCargandoGPS(false);
                    resolve(null);
                },
                { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
            );
        });
    }, []);

    return { coordenadas, error, cargandoGPS, obtenerUbicacionActual };
};
