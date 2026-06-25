from dataclasses import dataclass

@dataclass(frozen=True) # frozen=True lo hace inmutable (Objeto de Valor puro)
class CoordenadasGPS:
    latitud: float
    longitud: float

    def __post_init__(self):
        # Coordenadas aproximadas del recuadro geográfico de Junín
        # (Latitud: entre -10.5 y -12.5 | Longitud: entre -73.5 y -76.5)
        if not (-12.5 <= self.latitud <= -10.5):
            raise ValueError("Las coordenadas están fuera de la latitud de la Región Junín.")
        if not (-76.5 <= self.longitud <= -73.5):
            raise ValueError("Las coordenadas están fuera de la longitud de la Región Junín.")
            