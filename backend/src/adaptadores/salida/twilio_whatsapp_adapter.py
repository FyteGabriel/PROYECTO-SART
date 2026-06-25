import os
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class TwilioWhatsappAdapter:
    """
    Adaptador para enviar mensajes de WhatsApp vía Twilio.
    
    En modo DEV (sin credenciales), imprime el OTP en los logs.
    En modo PRODUCCIÓN, envía el mensaje real por WhatsApp.
    """

    def __init__(self):
        self.account_sid = os.environ.get("TWILIO_ACCOUNT_SID")
        self.auth_token = os.environ.get("TWILIO_AUTH_TOKEN")
        self.whatsapp_from = os.environ.get("TWILIO_WHATSAPP_FROM", "whatsapp:+14155238886")
        self.modo_dev = not (self.account_sid and self.auth_token)

        if self.modo_dev:
            logger.warning(
                "⚠️  TWILIO no configurado. El OTP se mostrará en los logs del servidor."
                "\nPara habilitar WhatsApp real, agrega TWILIO_ACCOUNT_SID y TWILIO_AUTH_TOKEN en .env"
            )

    def enviar_otp(self, numero_celular: str, codigo_otp: str) -> bool:
        """
        Envía el código OTP al número de celular por WhatsApp.
        
        Args:
            numero_celular: El número en formato +51XXXXXXXXX
            codigo_otp: El código de 6 dígitos
            
        Returns:
            True si se envió correctamente (o en modo dev siempre True)
        """
        mensaje = (
            f"🔐 *SART Junín — Verificación de Celular*\n\n"
            f"Tu código de verificación es:\n\n"
            f"*{codigo_otp}*\n\n"
            f"⏰ Este código expira en *5 minutos*.\n"
            f"No compartas este código con nadie."
        )

        # Modo desarrollo: solo loggear
        if self.modo_dev:
            logger.info(f"\n{'='*50}\n🔑 OTP DEV MODE\n"
                       f"   Para: {numero_celular}\n"
                       f"   Código: {codigo_otp}\n"
                       f"{'='*50}")
            return True

        # Modo producción: enviar por Twilio
        try:
            from twilio.rest import Client
            client = Client(self.account_sid, self.auth_token)

            # Formatear número: asegurarse que empiece con whatsapp:+
            numero_destino = numero_celular
            if not numero_destino.startswith("whatsapp:"):
                if not numero_destino.startswith("+"):
                    numero_destino = f"+51{numero_destino}"  # Prefijo Perú por defecto
                numero_destino = f"whatsapp:{numero_destino}"

            message = client.messages.create(
                body=mensaje,
                from_=self.whatsapp_from,
                to=numero_destino
            )
            logger.info(f"WhatsApp OTP enviado. SID: {message.sid}")
            return True

        except Exception as e:
            logger.error(f"Error al enviar WhatsApp OTP: {str(e)}")
            return False
