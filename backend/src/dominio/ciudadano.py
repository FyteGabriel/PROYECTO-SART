from typing import List, Optional
from dataclasses import dataclass, field
import re

@dataclass
class Ciudadano:
    id: str                 # UUID generado por PostgreSQL o sub de Google
    nombre: str
    email: str
    dni: Optional[str] = None
    celular: Optional[str] = None
    etiquetas: List[str] = field(default_factory=lambda: ["CIUDADANO"])
    password_hash: Optional[str] = None        # None si se registró con Google
    celular_verificado: bool = False
    proveedor: str = "email"                   # 'email' | 'google'

    def __post_init__(self):
        """Validaciones de negocio que se ejecutan al crear el objeto"""
        if self.dni and not re.fullmatch(r'\d{8}', self.dni):
            raise ValueError("Regla de Negocio (RF01): El DNI debe tener exactamente 8 dígitos.")
        
    def agregar_etiqueta(self, nueva_etiqueta: str):
        etiqueta_limpia = nueva_etiqueta.strip().upper()
        if etiqueta_limpia not in self.etiquetas:
            self.etiquetas.append(etiqueta_limpia)

    def tiene_etiqueta(self, etiqueta: str) -> bool:
        return etiqueta.strip().upper() in self.etiquetas