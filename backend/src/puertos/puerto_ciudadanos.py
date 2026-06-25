from abc import ABC, abstractmethod
from typing import Optional
from src.dominio.ciudadano import Ciudadano


class PuertoCiudadanos(ABC):
    """Puerto abstracto para operaciones de ciudadanos en la base de datos."""

    @abstractmethod
    def registrar(
        self,
        nombre: str,
        email: str,
        password_hash: Optional[str],
        celular: Optional[str],
        etiquetas: list[str],
        proveedor: str
    ) -> tuple[str, bool]:
        """
        Registra un ciudadano.
        Retorna (ciudadano_id, ya_existia)
        """
        ...

    @abstractmethod
    def obtener_contactos_difusion(self, etiqueta_filtro: str) -> list[dict]:
        """Obtiene contactos para difusion usando procedimientos almacenados."""
        ...

    @abstractmethod
    def buscar_por_email(self, email: str) -> Optional[Ciudadano]:
        """Busca un ciudadano por su email. Retorna None si no existe."""
        ...

    @abstractmethod
    def buscar_por_id(self, ciudadano_id: str) -> Optional[Ciudadano]:
        """Busca un ciudadano por su ID."""
        ...

    @abstractmethod
    def actualizar_celular(self, ciudadano_id: str, celular: str) -> bool:
        """Marca el celular como verificado. Retorna True si se actualizó."""
        ...
