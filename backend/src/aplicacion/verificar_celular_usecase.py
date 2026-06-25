from src.puertos.puerto_ciudadanos import PuertoCiudadanos
from src.adaptadores.salida.twilio_whatsapp_adapter import TwilioWhatsappAdapter
from src.aplicacion import otp_store


class VerificarCelularUseCase:
    """
    Verifica el código OTP enviado por WhatsApp al celular del ciudadano.
    Si es correcto, marca el celular como verificado en la BD.
    """

    def __init__(self, repo_ciudadanos: PuertoCiudadanos, mensajeria: TwilioWhatsappAdapter):
        self.repo = repo_ciudadanos
        self.mensajeria = mensajeria

    def ejecutar(self, ciudadano_id: str, celular: str, codigo_otp: str) -> dict:
        # 1. Verificar OTP en el store
        es_valido = otp_store.verificar_otp(celular, codigo_otp)
        if not es_valido:
            raise ValueError("Código OTP incorrecto o expirado. Solicita uno nuevo.")

        # 2. Marcar celular como verificado en la BD
        actualizado = self.repo.actualizar_celular(ciudadano_id, celular)
        if not actualizado:
            raise ValueError("No se pudo actualizar el celular. El ciudadano no existe.")

        return {
            "verificado": True,
            "celular": celular,
            "mensaje": f"✅ Celular {celular} verificado correctamente. Ya puedes recibir alertas por WhatsApp."
        }

    def reenviar_otp(self, ciudadano_id: str, celular: str) -> dict:
        """Genera y reenvía un nuevo OTP al celular."""
        codigo = otp_store.generar_otp()
        otp_store.guardar_otp(celular, codigo)
        enviado = self.mensajeria.enviar_otp(celular, codigo)
        return {
            "otp_enviado": enviado,
            "mensaje": "Nuevo código enviado por WhatsApp." if enviado else
                       "No se pudo enviar el mensaje. Verifica el número de celular."
        }
