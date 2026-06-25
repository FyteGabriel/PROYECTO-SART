from src.puertos.puerto_reportes import PuertoReportes

class ListarReportesUseCase:
    def __init__(self, repo_reportes: PuertoReportes):
        self.repo_reportes = repo_reportes

    def ejecutar(self) -> list:
        # El caso de uso solo le pide al puerto los datos y los retorna
        reportes_dominio = self.repo_reportes.obtener_todos_los_reportes()
        
        # Transformamos al formato exacto que espera el frontend (interfaz Alerta en MapComponent.tsx)
        return [
            {
                "id": r.id,
                "tipo_desastre": r.tipo_desastre,
                "descripcion_usuario": r.descripcion_usuario,       # frontend usa "descripcion_usuario"
                "ubicacion": {                                        # frontend espera objeto anidado
                    "latitud": r.ubicacion.latitud,
                    "longitud": r.ubicacion.longitud,
                },
                "ciudadano_id": r.ciudadano_id,
                "fecha_reporte": r.fecha_reporte.isoformat() if r.fecha_reporte else None,
                "analisis_ia": r.analisis_ia,                        # frontend lo usa para el badge IA
            }
            for r in reportes_dominio
        ]