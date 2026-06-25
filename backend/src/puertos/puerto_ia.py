from abc import ABC, abstractmethod

class PuertoIA(ABC):
    """
    Contrato que define las operaciones permitidas para la Inteligencia Artificial.
    """
    
    @abstractmethod
    def generar_informe_tecnico(self, tipo_desastre: str, descripcion: str) -> str:
        """
        Recibe los datos del desastre y devuelve un borrador en texto.
        """
        pass
    