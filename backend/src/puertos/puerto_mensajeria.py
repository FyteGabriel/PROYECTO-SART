from abc import ABC, abstractmethod

class PuertoMensajeria(ABC):
    """Contrato para el envío de alertas y códigos (OTP)"""
    
    @abstractmethod
    def enviar_codigo_verificacion(self, numero_celular: str, codigo: str) -> bool:
        pass

    @abstractmethod
    def enviar_alerta_masiva(self, numeros_celulares: list[str], mensaje: str) -> dict:
        pass
    