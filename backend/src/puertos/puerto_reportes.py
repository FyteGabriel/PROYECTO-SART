from abc import ABC, abstractmethod
from src.dominio.reporte import ReporteDesastre
from typing import List

class PuertoReportes(ABC):
    
    @abstractmethod
    def guardar_reporte(self, reporte: ReporteDesastre) -> str:
        pass

    # --- NUEVO MÉTODO ---
    @abstractmethod
    def obtener_todos_los_reportes(self) -> List[ReporteDesastre]:
        """
        Recupera todos los reportes de la base de datos convertidos en entidades de dominio.
        """
        pass

    @abstractmethod
    def guardar_analisis_ia(self, reporte_id: str, analisis_ia: str) -> bool:
        """
        Guarda el borrador del reporte técnico generado por la IA.
        """
        pass

    