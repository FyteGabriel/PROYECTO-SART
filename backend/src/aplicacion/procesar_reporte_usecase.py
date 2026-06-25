from src.dominio.reporte import ReporteDesastre
from src.dominio.coordenadas import CoordenadasGPS
from src.puertos.puerto_reportes import PuertoReportes
# Asumo que tu puerto de IA se llama algo así. Ajústalo a tu nombre real si es distinto.
from src.puertos.puerto_ia import PuertoIA 

class ProcesarReporteUseCase:
    # Inyectamos nuestras dependencias (La BD y la IA)
    def __init__(self, repo_reportes: PuertoReportes, servicio_ia: PuertoIA):
        self.repo_reportes = repo_reportes
        self.servicio_ia = servicio_ia

    def ejecutar(self, tipo_desastre: str, descripcion: str, lat: float, lon: float, ciudadano_id: str = None) -> dict:
        
        # PASO 1: Validar las reglas de negocio usando nuestras Entidades
        # Si la lat/lon están fuera de Junín, el dominio lanzará un error automáticamente
        coordenadas = CoordenadasGPS(latitud=lat, longitud=lon)
        
        nuevo_reporte = ReporteDesastre(
            id="",  # Lo dejamos vacío porque la BD generará el UUID
            tipo_desastre=tipo_desastre,
            descripcion_usuario=descripcion,
            ubicacion=coordenadas,
            ciudadano_id=ciudadano_id
        )

        # PASO 2: Guardar en PostgreSQL
        # Solo le pasamos el objeto y el adaptador hace el trabajo sucio
        reporte_id = self.repo_reportes.guardar_reporte(nuevo_reporte)

        # PASO 3: Generar el informe/respuesta con Groq (IA)
        # Esto usará el prompt que configuraste en tu adaptador de Groq
        try:
            respuesta_ia = self.servicio_ia.generar_informe_tecnico(tipo_desastre, descripcion)
            self.repo_reportes.guardar_analisis_ia(reporte_id, respuesta_ia)
        except Exception as exc:
            respuesta_ia = (
                "Reporte registrado. No se pudo generar el analisis IA automatico "
                f"en este momento: {str(exc)}"
            )
            try:
                self.repo_reportes.guardar_analisis_ia(reporte_id, respuesta_ia)
            except Exception:
                pass

        # PASO 4: Retornar el resultado exitoso
        return {
            "mensaje": "Alerta registrada correctamente",
            "id_reporte_bd": reporte_id,
            "borrador_tecnico": respuesta_ia
        }
        
