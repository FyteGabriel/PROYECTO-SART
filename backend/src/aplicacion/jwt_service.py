import os
from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import jwt, JWTError

# Clave secreta — en producción DEBE ser larga y aleatoria
SECRET_KEY = os.environ.get("SECRET_KEY", "sart-junin-dev-secret-key-cambiar-en-produccion")
ALGORITHM = "HS256"
EXPIRE_DIAS = 7  # Token válido por 7 días


def crear_token_acceso(
    ciudadano_id: str,
    email: str,
    nombre: str,
    etiquetas: list[str]
) -> str:
    """Genera un JWT firmado con los datos del ciudadano."""
    payload = {
        "sub": ciudadano_id,
        "email": email,
        "nombre": nombre,
        "etiquetas": etiquetas,
        "exp": datetime.now(timezone.utc) + timedelta(days=EXPIRE_DIAS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def verificar_token(token: str) -> Optional[dict]:
    """
    Decodifica y verifica el JWT.
    Retorna el payload si es válido, None si no lo es.
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None
