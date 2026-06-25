from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware # <-- 1. Importamos CORS
from dotenv import load_dotenv 

# 1. PRIMERO: Cargamos las variables ocultas del .env
load_dotenv()

# 2. SEGUNDO: Ahora sí importamos nuestras rutas locales
from src.adaptadores.entrada.api_rest import router

# Inicializamos la aplicación FastAPI
app = FastAPI(
    title="SART-Junín API",
    description="Backend para el Sistema de Alerta y Reporte Temprano de Junín",
    version="1.0.0"
)

# 3. CONFIGURAMOS CORS (Esto elimina el bloqueo del navegador)
# Se permiten múltiples orígenes: frontend-ciudadano (5173) y frontend-monitoreo (5174/5175)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",   # frontend-ciudadano
        "http://localhost:5174",   # frontend-monitoreo (puerto alternativo)
        "http://localhost:5175",   # frontend-monitoreo (si 5174 también está ocupado)
    ],
    allow_credentials=True,
    allow_methods=["*"],   # Permite POST, GET, PUT, DELETE, OPTIONS (preflight)
    allow_headers=["*"],
)

# Conectamos nuestras rutas
app.include_router(router, prefix="/api/v1")

@app.get("/")
def estado_servidor():
    return {"estado": "Servidor SART-Junín operativo. Entorno seguro configurado."}
    