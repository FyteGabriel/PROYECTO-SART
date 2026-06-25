import os
import secrets
import time
from typing import Dict

# OTP en memoria: { celular: { "code": "123456", "expires": float } }
_otp_store: Dict[str, dict] = {}

# Tiempo de vida del OTP en segundos (5 minutos)
OTP_TTL = 300


def generar_otp() -> str:
    """Genera un código OTP de 6 dígitos seguro."""
    return f"{secrets.randbelow(1_000_000):06d}"


def guardar_otp(celular: str, codigo: str, ttl: int = OTP_TTL) -> None:
    """Guarda el OTP en memoria con su tiempo de expiración."""
    _otp_store[celular] = {
        "code": codigo,
        "expires": time.time() + ttl
    }


def verificar_otp(celular: str, codigo: str) -> bool:
    """
    Verifica si el OTP es correcto y no expiró.
    Si es correcto, lo elimina del store (de un solo uso).
    """
    entrada = _otp_store.get(celular)
    if not entrada:
        return False
    if time.time() > entrada["expires"]:
        del _otp_store[celular]
        return False
    if entrada["code"] == codigo:
        del _otp_store[celular]
        return True
    return False


def limpiar_otps_expirados() -> None:
    """Limpia OTPs expirados del store (mantenimiento)."""
    ahora = time.time()
    expirados = [k for k, v in _otp_store.items() if ahora > v["expires"]]
    for k in expirados:
        del _otp_store[k]
