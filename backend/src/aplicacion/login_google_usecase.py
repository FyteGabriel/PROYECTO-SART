import os
import logging
from typing import Optional
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from src.puertos.puerto_ciudadanos import PuertoCiudadanos
from src.aplicacion.jwt_service import crear_token_acceso

logger = logging.getLogger(__name__)

GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "")


class LoginGoogleUseCase:
    """
    Orquesta el login con Google OAuth2:
    1. Verifica el id_token con Google
    2. Si el ciudadano no existe, lo registra automáticamente
    3. Retorna JWT interno del sistema SART
    """

    def __init__(self, repo_ciudadanos: PuertoCiudadanos):
        self.repo = repo_ciudadanos

    def ejecutar(self, id_token_google: str, etiquetas: Optional[list[str]] = None) -> dict:
        if not GOOGLE_CLIENT_ID:
            raise ValueError(
                "GOOGLE_CLIENT_ID no configurado. "
                "Agrega tu Client ID de Google Cloud en el archivo .env"
            )

        # 1. Verificar el token con los servidores de Google
        try:
            info = id_token.verify_oauth2_token(
                id_token_google,
                google_requests.Request(),
                GOOGLE_CLIENT_ID
            )
        except ValueError as e:
            raise ValueError(f"Token de Google inválido: {str(e)}")

        # 2. Extraer datos del perfil de Google
        google_sub = info.get("sub")          # ID único de Google
        email = info.get("email", "")
        nombre = info.get("name", email.split("@")[0])
        
        if not google_sub or not email:
            raise ValueError("El token de Google no contiene la información necesaria.")

        # 3. Buscar si ya existe en nuestra BD
        ciudadano = self.repo.buscar_por_email(email)

        if ciudadano:
            # Ya existe → solo loggear y retornar JWT
            logger.info(f"Login Google exitoso para: {email}")
            ciudadano_id = ciudadano.id
            etiquetas_finales = ciudadano.etiquetas
        else:
            # Nuevo → registrar automáticamente
            etiquetas_finales = etiquetas or ["CIUDADANO"]
            etiquetas_finales = [e.strip().upper() for e in etiquetas_finales]

            ciudadano_id, _ = self.repo.registrar(
                nombre=nombre,
                email=email,
                password_hash=None,   # Sin contraseña (acceso solo por Google)
                celular=None,         # El usuario puede agregarlo después
                etiquetas=etiquetas_finales,
                proveedor="google"
            )
            logger.info(f"Nuevo ciudadano registrado vía Google: {email}")

        # 4. Retornar JWT del sistema SART
        token = crear_token_acceso(
            ciudadano_id=ciudadano_id,
            email=email,
            nombre=nombre,
            etiquetas=etiquetas_finales
        )

        return {
            "access_token": token,
            "token_type": "bearer",
            "ciudadano_id": ciudadano_id,
            "nombre": nombre,
            "email": email,
            "etiquetas": etiquetas_finales,
            "celular_verificado": ciudadano.celular_verificado if ciudadano else False,
            "es_nuevo": ciudadano is None,
            "mensaje": f"Bienvenido, {nombre.split()[0]}."
        }
