from src.puertos.puerto_ia import PuertoIA

class GenerarInformeUseCase:
    """
    Caso de Uso: Redactar un informe técnico basado en el reporte del ciudadano (RF07).
    """
    
    def __init__(self, ia_service: PuertoIA):
        self.ia_service = ia_service

    def ejecutar(self, tipo_desastre: str, descripcion_usuario: str) -> str:
        informe_formal = self.ia_service.generar_informe_tecnico(
            tipo_desastre=tipo_desastre,
            descripcion=descripcion_usuario
        )
        return informe_formal

        