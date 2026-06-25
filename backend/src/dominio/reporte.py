from dataclasses import dataclass, field
from typing import Optional
from datetime import datetime
from src.dominio.coordenadas import CoordenadasGPS

@dataclass
class ReporteDesastre:
    id: str
    tipo_desastre: str # Ej. "Huaico", "Inundación"
    descripcion_usuario: str
    ubicacion: CoordenadasGPS
    
    # Si este campo está vacío (None), sabemos que fue el Botón SOS Anónimo
    ciudadano_id: Optional[str] = None 
    
    fecha_reporte: datetime = field(default_factory=datetime.now)
    analisis_ia: Optional[str] = None

    