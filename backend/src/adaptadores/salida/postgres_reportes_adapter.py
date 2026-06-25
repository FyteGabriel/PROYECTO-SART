import os
import psycopg
from src.puertos.puerto_reportes import PuertoReportes
from src.dominio.reporte import ReporteDesastre
from src.dominio.coordenadas import CoordenadasGPS

class PostgresReportesAdapter(PuertoReportes):
    def __init__(self):
        # Leemos la variable que guardamos en tu .env
        self.db_url = os.environ.get("DATABASE_URL")
        if not self.db_url:
            raise ValueError("Error crítico: No se encontró DATABASE_URL en el entorno.")

    def guardar_reporte(self, reporte: ReporteDesastre) -> str:
        # Abrimos la conexión a PostgreSQL
        with psycopg.connect(self.db_url) as conn:
            with conn.cursor() as cur:
                # Aquí está la magia: NO hacemos INSERT INTO tablas.
                # Solo ejecutamos el Stored Procedure y le pasamos los datos protegidos (%s).
                cur.execute(
                    """
                    SELECT sp_registrar_reporte(%s, %s, %s, %s, %s);
                    """,
                    (
                        reporte.tipo_desastre,
                        reporte.descripcion_usuario,
                        reporte.ubicacion.latitud,
                        reporte.ubicacion.longitud,
                        reporte.ciudadano_id  # Si es anónimo pasará 'None', y Postgres lo vuelve 'NULL'
                    )
                )
                
                # Obtenemos el ID (UUID) que generó la base de datos
                resultado = cur.fetchone()
                nuevo_id = str(resultado[0])
                
                # Guardamos los cambios definitivamente
                conn.commit()
                
                return nuevo_id

    def obtener_todos_los_reportes(self) -> list[ReporteDesastre]:
        with psycopg.connect(self.db_url) as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT * FROM sp_obtener_todos_los_reportes();")
                filas = cur.fetchall()
                reportes = []
                
                for fila in filas:
                    coordenadas = CoordenadasGPS(latitud=float(fila[3]), longitud=float(fila[4]))
                    
                    reporte = ReporteDesastre(
                        id=str(fila[0]),
                        tipo_desastre=fila[1],
                        descripcion_usuario=fila[2],
                        ubicacion=coordenadas,
                        ciudadano_id=str(fila[5]) if fila[5] else None,
                        fecha_reporte=fila[6],
                        analisis_ia=fila[7] if len(fila) > 7 else None
                    )
                    reportes.append(reporte)
                    
                return reportes

    def guardar_analisis_ia(self, reporte_id: str, analisis_ia: str) -> bool:
        """Guarda el análisis técnico redactado por la IA usando sp_actualizar_reporte_ia."""
        with psycopg.connect(self.db_url) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT sp_actualizar_reporte_ia(%s, %s);",
                    (reporte_id, analisis_ia)
                )
                resultado = cur.fetchone()
                conn.commit()
                return bool(resultado[0]) if resultado else False