import bcrypt
from src.puertos.puerto_ciudadanos import PuertoCiudadanos
from src.aplicacion.jwt_service import crear_token_acceso

def _verificar_password(password_plano: str, hash_guardado: str) -> bool:
    """Verifica contraseña usando bcrypt directamente (evita bug de passlib con bcrypt 4.x)."""
    try:
        return bcrypt.checkpw(password_plano.encode("utf-8"), hash_guardado.encode("utf-8"))
    except Exception:
        return False


class LoginCiudadanoUseCase:
    """
    Orquesta el login con email y contraseña:
    1. Busca al ciudadano por email
    2. Verifica la contraseña con bcrypt
    3. Retorna JWT con sus datos
    """

    def __init__(self, repo_ciudadanos: PuertoCiudadanos):
        self.repo = repo_ciudadanos

    def ejecutar(self, email: str, password: str) -> dict:
        # 1. Buscar ciudadano
        ciudadano = self.repo.buscar_por_email(email)
        if not ciudadano:
            raise ValueError("Credenciales incorrectas. Verifica tu email y contraseña.")

        # 2. Verificar contraseña
        if not ciudadano.password_hash:
            raise ValueError(
                "Esta cuenta fue creada con Google. "
                "Por favor inicia sesión con el botón de Google."
            )

        if not _verificar_password(password, ciudadano.password_hash):
            raise ValueError("Credenciales incorrectas. Verifica tu email y contraseña.")

        # 3. Retornar JWT
        token = crear_token_acceso(
            ciudadano_id=ciudadano.id,
            email=ciudadano.email,
            nombre=ciudadano.nombre,
            etiquetas=ciudadano.etiquetas
        )

        return {
            "access_token": token,
            "token_type": "bearer",
            "ciudadano_id": ciudadano.id,
            "nombre": ciudadano.nombre,
            "email": ciudadano.email,
            "etiquetas": ciudadano.etiquetas,
            "celular_verificado": True,
            "mensaje": f"Bienvenido de vuelta, {ciudadano.nombre.split()[0]}."
        }
