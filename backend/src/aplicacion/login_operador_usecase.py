import bcrypt
import hmac
from src.adaptadores.salida.postgres_ciudadanos_adapter import PostgresCiudadanosAdapter
from src.aplicacion.jwt_service import crear_token_acceso

def _verificar_password(password_plano: str, hash_guardado: str) -> bool:
    """Verifica contraseña usando bcrypt directamente (evita bug de passlib con bcrypt 4.x)."""
    if not hash_guardado:
        return False

    hash_guardado = hash_guardado.strip()
    if not hash_guardado.startswith(("$2a$", "$2b$", "$2y$")):
        return hmac.compare_digest(password_plano, hash_guardado)

    if hash_guardado.startswith("$2y$"):
        hash_guardado = "$2b$" + hash_guardado[4:]

    try:
        return bcrypt.checkpw(password_plano.encode("utf-8"), hash_guardado.encode("utf-8"))
    except Exception:
        return False

class LoginOperadorUseCase:
    """
    Caso de Uso: Validar credenciales de operador de monitoreo y generar JWT.
    """
    
    def __init__(self, repo_ciudadanos: PostgresCiudadanosAdapter):
        self.repo = repo_ciudadanos

    def ejecutar(self, email: str, password: str) -> dict:
        operador = self.repo.buscar_operador_por_email(email)
        if not operador:
            raise ValueError("Credenciales de operador incorrectas.")

        if not _verificar_password(password, operador["password_hash"]):
            raise ValueError("Credenciales de operador incorrectas.")

        # Retornar JWT con su rol/etiqueta correspondiente
        token = crear_token_acceso(
            ciudadano_id=operador["id"],
            email=operador["email"],
            nombre=operador["nombre"],
            etiquetas=[operador["rol"]]
        )

        return {
            "access_token": token,
            "token_type": "bearer",
            "operador_id": operador["id"],
            "nombre": operador["nombre"],
            "email": operador["email"],
            "rol": operador["rol"],
            "mensaje": f"Acceso concedido. Bienvenido, {operador['nombre']}."
        }
