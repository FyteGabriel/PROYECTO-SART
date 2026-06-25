import bcrypt
from src.puertos.puerto_ciudadanos import PuertoCiudadanos
from src.aplicacion.jwt_service import crear_token_acceso

def _hashear_password(password_plano: str) -> str:
    """Hashea contraseña usando bcrypt directamente (evita bug de passlib con bcrypt 4.x)."""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password_plano.encode("utf-8"), salt).decode("utf-8")

ETIQUETAS_VALIDAS = {"CIUDADANO", "TRANSPORTISTA", "JEFE_COMUNIDAD"}


class RegistrarCiudadanoUseCase:
    """
    Orquesta el registro de un nuevo ciudadano:
    1. Valida etiquetas
    2. Hashea la contraseña
    3. Guarda en la BD (SP)
    4. Retorna JWT + si ya existía
    """

    def __init__(self, repo_ciudadanos: PuertoCiudadanos):
        self.repo = repo_ciudadanos

    def ejecutar(
        self,
        nombre: str,
        email: str,
        password: str,
        celular: str,
        etiquetas: list[str]
    ) -> dict:
        # 1. Validar etiquetas
        etiquetas_normalizadas = [e.strip().upper() for e in etiquetas]
        etiquetas_invalidas = set(etiquetas_normalizadas) - ETIQUETAS_VALIDAS
        if etiquetas_invalidas:
            raise ValueError(f"Etiquetas no válidas: {etiquetas_invalidas}. Use: {ETIQUETAS_VALIDAS}")
        if not etiquetas_normalizadas:
            etiquetas_normalizadas = ["CIUDADANO"]

        # 2. Hashear contraseña
        hash_pass = _hashear_password(password)

        # 3. Guardar en base de datos
        ciudadano_id, ya_existia = self.repo.registrar(
            nombre=nombre,
            email=email,
            password_hash=hash_pass,
            celular=celular,
            etiquetas=etiquetas_normalizadas,
            proveedor="email"
        )

        # 4. Retornar JWT sin verificacion por WhatsApp.
        token = crear_token_acceso(
            ciudadano_id=ciudadano_id,
            email=email,
            nombre=nombre,
            etiquetas=etiquetas_normalizadas
        )

        return {
            "access_token": token,
            "token_type": "bearer",
            "ciudadano_id": ciudadano_id,
            "nombre": nombre,
            "email": email,
            "etiquetas": etiquetas_normalizadas,
            "ya_existia": ya_existia,
            "celular_verificado": True,
            "otp_enviado": False,
            "mensaje": (
                "Esta cuenta ya existe. Por favor inicia sesión." if ya_existia
                else "Cuenta creada correctamente."
            )
        }
