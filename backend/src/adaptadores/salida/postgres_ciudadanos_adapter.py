import os
import psycopg
from typing import Optional
from src.puertos.puerto_ciudadanos import PuertoCiudadanos
from src.dominio.ciudadano import Ciudadano


class PostgresCiudadanosAdapter(PuertoCiudadanos):
    """
    Adaptador PostgreSQL para operaciones de ciudadanos.
    Usa SOLO Stored Procedures, nunca SQL directo.
    """

    def __init__(self):
        self.db_url = os.environ.get("DATABASE_URL")
        if not self.db_url:
            raise ValueError("Error crítico: No se encontró DATABASE_URL en el entorno.")

    def registrar(
        self,
        nombre: str,
        email: str,
        password_hash: Optional[str],
        celular: Optional[str],
        etiquetas: list[str],
        proveedor: str
    ) -> tuple[str, bool]:
        """Registra un nuevo ciudadano usando sp_registrar_ciudadano."""
        with psycopg.connect(self.db_url) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT ciudadano_id, ya_existia
                    FROM sp_registrar_ciudadano(
                        %s::character varying,
                        %s::character varying,
                        %s::character varying,
                        %s::character varying,
                        %s::text[],
                        %s::character varying
                    );
                    """,
                    (nombre, email, password_hash, celular, etiquetas, proveedor)
                )
                fila = cur.fetchone()
                conn.commit()
                return str(fila[0]), bool(fila[1])

    def buscar_por_email(self, email: str) -> Optional[Ciudadano]:
        """Busca ciudadano por email usando sp_buscar_ciudadano_por_email."""
        with psycopg.connect(self.db_url) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT * FROM sp_buscar_ciudadano_por_email(%s);",
                    (email,)
                )
                fila = cur.fetchone()
                if not fila:
                    return None
                return self._mapear_fila(fila)

    def buscar_por_id(self, ciudadano_id: str) -> Optional[Ciudadano]:
        """Busca ciudadano directamente por ID usando sp_buscar_ciudadano_por_id."""
        with psycopg.connect(self.db_url) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT * FROM sp_buscar_ciudadano_por_id(%s);",
                    (ciudadano_id,)
                )
                fila = cur.fetchone()
                if not fila:
                    return None
                return self._mapear_fila(fila)

    def buscar_operador_por_email(self, email: str) -> Optional[dict]:
        """Busca un operador por su email usando sp_buscar_operador_por_email."""
        with psycopg.connect(self.db_url) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT * FROM sp_buscar_operador_por_email(%s);",
                    (email,)
                )
                fila = cur.fetchone()
                if not fila:
                    return None
                return {
                    "id": str(fila[0]),
                    "nombre": fila[1],
                    "email": fila[2],
                    "password_hash": fila[3],
                    "rol": fila[4],
                    "fecha_registro": fila[5]
                }


    def actualizar_celular(self, ciudadano_id: str, celular: str) -> bool:
        """Marca el celular como verificado usando sp_actualizar_celular_ciudadano."""
        with psycopg.connect(self.db_url) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT sp_actualizar_celular_ciudadano(%s, %s);",
                    (ciudadano_id, celular)
                )
                resultado = cur.fetchone()
                conn.commit()
                return bool(resultado[0]) if resultado else False

    def obtener_contactos_difusion(self, etiqueta_filtro: str) -> list[dict]:
        """Obtiene contactos con celular usando sp_obtener_contactos_difusion."""
        with psycopg.connect(self.db_url) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT * FROM sp_obtener_contactos_difusion(%s);",
                    (etiqueta_filtro.upper(),)
                )
                filas = cur.fetchall()
                return [
                    {
                        "id": str(fila[0]),
                        "nombre": fila[1],
                        "email": fila[2],
                        "celular": fila[3],
                        "etiquetas": list(fila[4]) if fila[4] else ["CIUDADANO"],
                    }
                    for fila in filas
                ]

    def _mapear_fila(self, fila: tuple) -> Ciudadano:
        """Mapea una fila de la BD al modelo de dominio Ciudadano."""
        return Ciudadano(
            id=str(fila[0]),
            nombre=fila[1],
            email=fila[2],
            password_hash=fila[3],
            celular=fila[4],
            etiquetas=list(fila[5]) if fila[5] else ["CIUDADANO"],
            celular_verificado=bool(fila[6]) if fila[6] is not None else False,
            proveedor=str(fila[7]) if fila[7] else "email",
        )
