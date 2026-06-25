from fastapi import APIRouter, Depends, HTTPException, Header
from pydantic import BaseModel, EmailStr
from typing import Optional, List

# Casos de uso existentes
from src.aplicacion.listar_reportes_usecase import ListarReportesUseCase
from src.aplicacion.procesar_reporte_usecase import ProcesarReporteUseCase

# Casos de uso de autenticación
from src.aplicacion.registrar_ciudadano_usecase import RegistrarCiudadanoUseCase
from src.aplicacion.login_ciudadano_usecase import LoginCiudadanoUseCase
from src.aplicacion.login_google_usecase import LoginGoogleUseCase
from src.aplicacion.verificar_celular_usecase import VerificarCelularUseCase
from src.aplicacion.login_operador_usecase import LoginOperadorUseCase
from src.aplicacion.generar_informe_usecase import GenerarInformeUseCase

# Adaptadores de salida
from src.adaptadores.salida.groq_ia_adapter import GroqIAAdapter
from src.adaptadores.salida.postgres_reportes_adapter import PostgresReportesAdapter
from src.adaptadores.salida.postgres_ciudadanos_adapter import PostgresCiudadanosAdapter
from src.adaptadores.salida.twilio_whatsapp_adapter import TwilioWhatsappAdapter

# JWT
from src.aplicacion.jwt_service import verificar_token


router = APIRouter()


# ═══════════════════════════════════════════════════════════
# MODELOS PYDANTIC — REPORTES
# ═══════════════════════════════════════════════════════════

class ReporteSOSRequest(BaseModel):
    tipo_desastre: str
    descripcion_usuario: str
    latitud: float
    longitud: float
    ciudadano_id: Optional[str] = None

class ChatRequest(BaseModel):
    mensaje: str

class AnalizarFotoRequest(BaseModel):
    imagen_base64: str
    tipo_desastre: str = "Emergencia"

class TranscribirAudioRequest(BaseModel):
    audio_base64: str
    formato: str = "ogg"

class AnalisisMultimodalRequest(BaseModel):
    imagen_base64: Optional[str] = None
    audio_base64: Optional[str] = None
    formato_audio: str = "ogg"
    tipo_desastre: str = "Emergencia"
    contexto_usuario: str = ""
    tipo_visual: str = "foto o video"


# ═══════════════════════════════════════════════════════════
# MODELOS PYDANTIC — AUTENTICACIÓN
# ═══════════════════════════════════════════════════════════

class RegistroRequest(BaseModel):
    nombre: str
    email: str
    password: str
    celular: str
    etiquetas: List[str] = ["CIUDADANO"]

class LoginRequest(BaseModel):
    email: str
    password: str

class LoginGoogleRequest(BaseModel):
    id_token: str
    etiquetas: Optional[List[str]] = ["CIUDADANO"]

class VerificarCelularRequest(BaseModel):
    ciudadano_id: str
    celular: str
    codigo_otp: str

class ReenviarOTPRequest(BaseModel):
    ciudadano_id: str
    celular: str


# ═══════════════════════════════════════════════════════════
# INYECCIÓN DE DEPENDENCIAS
# ═══════════════════════════════════════════════════════════

def obtener_caso_de_uso_orquestador() -> ProcesarReporteUseCase:
    try:
        adaptador_groq = GroqIAAdapter()
        adaptador_pg = PostgresReportesAdapter()
        return ProcesarReporteUseCase(repo_reportes=adaptador_pg, servicio_ia=adaptador_groq)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error iniciando servicios: {str(e)}")

def obtener_caso_de_uso_listar() -> ListarReportesUseCase:
    adaptador_pg = PostgresReportesAdapter()
    return ListarReportesUseCase(repo_reportes=adaptador_pg)

def obtener_repo_ciudadanos() -> PostgresCiudadanosAdapter:
    return PostgresCiudadanosAdapter()

def obtener_mensajeria() -> TwilioWhatsappAdapter:
    return TwilioWhatsappAdapter()

def obtener_caso_de_uso_login_operador() -> LoginOperadorUseCase:
    repo = PostgresCiudadanosAdapter()
    return LoginOperadorUseCase(repo_ciudadanos=repo)

def obtener_caso_de_uso_generar_informe() -> GenerarInformeUseCase:
    adaptador_groq = GroqIAAdapter()
    return GenerarInformeUseCase(ia_service=adaptador_groq)


def obtener_ciudadano_actual(authorization: Optional[str] = Header(None)) -> Optional[dict]:
    """Extrae el ciudadano autenticado del JWT (opcional — no bloquea si no hay token)."""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.replace("Bearer ", "")
    payload = verificar_token(token)
    return payload

def requerir_ciudadano_autenticado(authorization: Optional[str] = Header(None)) -> dict:
    """Extrae el ciudadano autenticado del JWT (OBLIGATORIO — lanza 401 si no hay token)."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Se requiere autenticación. Inicia sesión.")
    token = authorization.replace("Bearer ", "")
    payload = verificar_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Token inválido o expirado. Vuelve a iniciar sesión.")
    return payload


# ═══════════════════════════════════════════════════════════
# ENDPOINTS — AUTENTICACIÓN
# ═══════════════════════════════════════════════════════════

@router.post("/auth/registrar", summary="Registrar nuevo ciudadano con email y contraseña")
def registrar_ciudadano_endpoint(
    datos: RegistroRequest,
    repo: PostgresCiudadanosAdapter = Depends(obtener_repo_ciudadanos)
):
    """
    Registra un nuevo ciudadano. Envía OTP de verificación por WhatsApp.
    Retorna un JWT de acceso si el registro fue exitoso.
    """
    try:
        caso_uso = RegistrarCiudadanoUseCase(repo_ciudadanos=repo)
        resultado = caso_uso.ejecutar(
            nombre=datos.nombre,
            email=datos.email,
            password=datos.password,
            celular=datos.celular,
            etiquetas=datos.etiquetas
        )
        if resultado.get("ya_existia"):
            raise HTTPException(
                status_code=409,
                detail="Ya existe una cuenta con ese correo. Por favor inicia sesión."
            )
        return resultado
    except HTTPException:
        raise
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al registrar ciudadano: {str(e)}")


@router.post("/auth/login", summary="Iniciar sesión con email y contraseña")
def login_ciudadano_endpoint(
    datos: LoginRequest,
    repo: PostgresCiudadanosAdapter = Depends(obtener_repo_ciudadanos)
):
    """Login con email y contraseña. Retorna JWT."""
    try:
        caso_uso = LoginCiudadanoUseCase(repo_ciudadanos=repo)
        return caso_uso.ejecutar(email=datos.email, password=datos.password)
    except ValueError as ve:
        raise HTTPException(status_code=401, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al iniciar sesión: {str(e)}")


@router.post("/auth/google", summary="Iniciar sesión o registrarse con Google")
def login_google_endpoint(
    datos: LoginGoogleRequest,
    repo: PostgresCiudadanosAdapter = Depends(obtener_repo_ciudadanos)
):
    """
    Verifica el id_token de Google, registra el ciudadano si es nuevo,
    y retorna un JWT del sistema SART.
    """
    try:
        caso_uso = LoginGoogleUseCase(repo_ciudadanos=repo)
        return caso_uso.ejecutar(
            id_token_google=datos.id_token,
            etiquetas=datos.etiquetas
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error con Google Auth: {str(e)}")


@router.post("/auth/verificar-celular", summary="Verificar celular con código OTP de WhatsApp")
def verificar_celular_endpoint(
    datos: VerificarCelularRequest,
    repo: PostgresCiudadanosAdapter = Depends(obtener_repo_ciudadanos),
    mensajeria: TwilioWhatsappAdapter = Depends(obtener_mensajeria)
):
    """Verifica el OTP enviado por WhatsApp y marca el celular como verificado."""
    try:
        caso_uso = VerificarCelularUseCase(repo_ciudadanos=repo, mensajeria=mensajeria)
        return caso_uso.ejecutar(
            ciudadano_id=datos.ciudadano_id,
            celular=datos.celular,
            codigo_otp=datos.codigo_otp
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al verificar OTP: {str(e)}")


@router.post("/auth/reenviar-otp", summary="Reenviar OTP de verificación por WhatsApp")
def reenviar_otp_endpoint(
    datos: ReenviarOTPRequest,
    repo: PostgresCiudadanosAdapter = Depends(obtener_repo_ciudadanos),
    mensajeria: TwilioWhatsappAdapter = Depends(obtener_mensajeria)
):
    """Genera y reenvía un nuevo código OTP al celular del ciudadano."""
    try:
        caso_uso = VerificarCelularUseCase(repo_ciudadanos=repo, mensajeria=mensajeria)
        return caso_uso.reenviar_otp(
            ciudadano_id=datos.ciudadano_id,
            celular=datos.celular
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al reenviar OTP: {str(e)}")


@router.get("/auth/me", summary="Obtener perfil del ciudadano autenticado")
def obtener_perfil_endpoint(
    ciudadano: dict = Depends(requerir_ciudadano_autenticado),
    repo: PostgresCiudadanosAdapter = Depends(obtener_repo_ciudadanos)
):
    """Retorna los datos del ciudadano autenticado desde la BD."""
    try:
        perfil = repo.buscar_por_id(ciudadano["sub"])
        if not perfil:
            raise HTTPException(status_code=404, detail="Ciudadano no encontrado.")
        return {
            "ciudadano_id": perfil.id,
            "nombre": perfil.nombre,
            "email": perfil.email,
            "celular": perfil.celular,
            "etiquetas": perfil.etiquetas,
            "celular_verificado": perfil.celular_verificado,
            "proveedor": perfil.proveedor,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener perfil: {str(e)}")


# ═══════════════════════════════════════════════════════════
# ENDPOINTS — REPORTES SOS
# ═══════════════════════════════════════════════════════════

@router.post("/reportes/sos", summary="Enviar reporte de emergencia (Botón SOS)")
def generar_reporte_sos_endpoint(
    datos: ReporteSOSRequest,
    caso_uso: ProcesarReporteUseCase = Depends(obtener_caso_de_uso_orquestador),
    ciudadano: Optional[dict] = Depends(obtener_ciudadano_actual)
):
    """
    Recibe la alerta del ciudadano con GPS.
    Si está autenticado, adjunta su ciudadano_id automáticamente.
    Guarda en PostgreSQL (PostGIS) y genera la respuesta con Groq IA.
    """
    try:
        # Si está autenticado, usar su ID del JWT (ignora el del body por seguridad)
        ciudadano_id_final = ciudadano["sub"] if ciudadano else datos.ciudadano_id

        resultado = caso_uso.ejecutar(
            tipo_desastre=datos.tipo_desastre,
            descripcion=datos.descripcion_usuario,
            lat=datos.latitud,
            lon=datos.longitud,
            ciudadano_id=ciudadano_id_final
        )
        return resultado
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")


@router.get("/reportes", summary="Obtener todos los reportes registrados")
def listar_todos_los_reportes_endpoint(
    caso_uso: ListarReportesUseCase = Depends(obtener_caso_de_uso_listar)
):
    """Retorna la lista completa de alertas de emergencia."""
    try:
        return caso_uso.ejecutar()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al recuperar reportes: {str(e)}")


# ═══════════════════════════════════════════════════════════
# ENDPOINTS — INTELIGENCIA ARTIFICIAL
# ═══════════════════════════════════════════════════════════

@router.post("/ia/chat", summary="Asistente virtual de Defensa Civil")
def chat_ia_endpoint(datos: ChatRequest):
    try:
        adaptador_groq = GroqIAAdapter()
        respuesta_ia = adaptador_groq.responder_chat_ciudadano(mensaje_usuario=datos.mensaje)
        return {"respuesta": respuesta_ia}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en el chat de la IA: {str(e)}")


@router.post("/ia/analizar-foto", summary="Analizar foto de emergencia con Visión IA")
def analizar_foto_endpoint(datos: AnalizarFotoRequest):
    try:
        adaptador_groq = GroqIAAdapter()
        analisis = adaptador_groq.analizar_foto_emergencia(
            imagen_base64=datos.imagen_base64,
            tipo_desastre=datos.tipo_desastre
        )
        return {"analisis": analisis}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al analizar la imagen: {str(e)}")


@router.post("/ia/transcribir-audio", summary="Transcribir audio de emergencia con Whisper")
def transcribir_audio_endpoint(datos: TranscribirAudioRequest):
    try:
        adaptador_groq = GroqIAAdapter()
        texto = adaptador_groq.transcribir_audio(
            audio_base64=datos.audio_base64,
            formato=datos.formato
        )
        return {"transcripcion": texto}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al transcribir el audio: {str(e)}")


@router.post("/ia/analisis-multimodal", summary="Cruzar audio y evidencia visual para recomendacion integral")
def analisis_multimodal_endpoint(datos: AnalisisMultimodalRequest):
    if not datos.imagen_base64 and not datos.audio_base64:
        raise HTTPException(
            status_code=400,
            detail="Adjunta una foto, video o audio para generar una recomendacion."
        )

    try:
        adaptador_groq = GroqIAAdapter()
        resultado = adaptador_groq.analizar_evidencia_multimodal(
            imagen_base64=datos.imagen_base64,
            audio_base64=datos.audio_base64,
            formato_audio=datos.formato_audio,
            tipo_desastre=datos.tipo_desastre,
            contexto_usuario=datos.contexto_usuario,
            tipo_visual=datos.tipo_visual
        )
        return resultado
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al cruzar audio y evidencia visual: {str(e)}")


# ═══════════════════════════════════════════════════════════
# MODELOS Y ENDPOINTS DE MONITOREO (OPERADORES Y N8N)
# ═══════════════════════════════════════════════════════════

class GenerarInformeRequest(BaseModel):
    reporte_id: str
    tipo_desastre: str
    descripcion_usuario: str

class EnviarCorreoRequest(BaseModel):
    email_destinatario: str
    asunto: str
    cuerpo: str
    reporte_id: str
    pdf_base64: Optional[str] = None

class EnviarDifusionRequest(BaseModel):
    etiqueta_filtro: str
    mensaje_alerta: str


@router.post("/auth/operador/login", summary="Iniciar sesión como operador de monitoreo")
def login_operador_endpoint(
    datos: LoginRequest,
    caso_uso: LoginOperadorUseCase = Depends(obtener_caso_de_uso_login_operador)
):
    try:
        return caso_uso.ejecutar(email=datos.email, password=datos.password)
    except ValueError as ve:
        raise HTTPException(status_code=401, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en login de operador: {str(e)}")


@router.post("/ia/generar-informe", summary="Generar y guardar borrador técnico por la IA")
def generar_informe_endpoint(
    datos: GenerarInformeRequest,
    caso_uso: GenerarInformeUseCase = Depends(obtener_caso_de_uso_generar_informe),
    repo_reportes: PostgresReportesAdapter = Depends(lambda: PostgresReportesAdapter())
):
    try:
        borrador = caso_uso.ejecutar(
            tipo_desastre=datos.tipo_desastre,
            descripcion_usuario=datos.descripcion_usuario
        )
        repo_reportes.guardar_analisis_ia(datos.reporte_id, borrador)
        return {"borrador": borrador}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al generar informe técnico: {str(e)}")


@router.post("/reportes/enviar-correo", summary="Enviar expediente del reporte por correo electrónico")
def enviar_correo_endpoint(datos: EnviarCorreoRequest):
    import smtplib
    import os
    from email.mime.text import MIMEText
    from email.mime.multipart import MIMEMultipart
    from email.mime.application import MIMEApplication
    import base64

    smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.environ.get("SMTP_PORT", "587"))
    smtp_user = os.environ.get("SMTP_USER", "")
    smtp_password = os.environ.get("SMTP_PASSWORD", "")
    smtp_from = os.environ.get("SMTP_FROM", smtp_user)

    msg = MIMEMultipart()
    msg['From'] = smtp_from
    msg['To'] = datos.email_destinatario
    msg['Subject'] = datos.asunto

    cuerpo_html = f"""
    <html>
      <body style="font-family: sans-serif; color: #333; line-height: 1.5;">
        <div style="background-color: #0b0f19; padding: 20px; color: #ffffff; border-radius: 8px 8px 0 0;">
          <h2 style="color: #f97316; margin: 0;">SART Junín - Reporte Técnico de Emergencia</h2>
        </div>
        <div style="padding: 20px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px; background-color: #ffffff;">
          <p>Estimados Bomberos,</p>
          <p>Se adjunta el expediente técnico correspondiente a la alerta de desastre ID: <strong>{datos.reporte_id}</strong>.</p>
          <div style="background-color: #f9fafb; padding: 15px; border-left: 4px solid #f97316; margin: 15px 0; border-radius: 4px; white-space: pre-wrap; font-family: monospace;">
            {datos.cuerpo}
          </div>
          <p style="font-size: 12px; color: #9ca3af; margin-top: 20px; border-top: 1px solid #e5e7eb; padding-top: 10px;">
            Este es un mensaje automático del Sistema de Alerta y Reporte Temprano de la Región Junín, Perú.
          </p>
        </div>
      </body>
    </html>
    """
    msg.attach(MIMEText(cuerpo_html, 'html'))

    if datos.pdf_base64:
        try:
            pdf_data = datos.pdf_base64
            if "," in pdf_data:
                pdf_data = pdf_data.split(",")[-1]
            pdf_bytes = base64.b64decode(pdf_data)
            adjunto = MIMEApplication(pdf_bytes, _subtype="pdf")
            adjunto.add_header('Content-Disposition', 'attachment', filename=f"expediente_sart_{datos.reporte_id[:8]}.pdf")
            msg.attach(adjunto)
        except Exception as e:
            print(f"Error al decodificar o adjuntar PDF: {str(e)}")

    if smtp_user and smtp_password:
        try:
            server = smtplib.SMTP(smtp_host, smtp_port)
            server.starttls()
            server.login(smtp_user, smtp_password)
            server.sendmail(smtp_from, datos.email_destinatario, msg.as_string())
            server.quit()
            return {"status": "enviado", "mensaje": f"Correo enviado de forma real a {datos.email_destinatario}."}
        except Exception as e:
            return {
                "status": "error_smtp",
                "mensaje": f"No se pudo enviar por SMTP real ({str(e)}). Se registra envío simulado.",
                "simulado": True
            }
    else:
        print("====== SIMULACIÓN DE CORREO ENVIADO ======")
        print(f"De: {smtp_from}")
        print(f"Para: {datos.email_destinatario}")
        print(f"Asunto: {datos.asunto}")
        print(f"Cuerpo: {datos.cuerpo[:200]}...")
        if datos.pdf_base64:
            print("Archivo adjunto: expediente.pdf (detectado)")
        print("==========================================")
        return {
            "status": "simulado",
            "mensaje": f"Correo simulado correctamente. Se registró en consola para el destinatario {datos.email_destinatario}."
        }


@router.post("/alertas/enviar-difusion", summary="Enviar difusión de alertas a ciudadanos filtrados vía n8n")
async def enviar_difusion_endpoint(
    datos: EnviarDifusionRequest,
    repo: PostgresCiudadanosAdapter = Depends(obtener_repo_ciudadanos)
):
    import httpx
    import os

    n8n_webhook_url = os.environ.get("N8N_WEBHOOK_URL", "")

    contactos = repo.obtener_contactos_difusion(datos.etiqueta_filtro)

    if not contactos:
        return {
            "mensaje": f"No se encontraron ciudadanos con la etiqueta '{datos.etiqueta_filtro}' y número de celular registrado.",
            "contactos_notificados": 0,
            "status": "completado"
        }

    payload = {
        "alerta": datos.mensaje_alerta,
        "filtro_etiqueta": datos.etiqueta_filtro,
        "contactos": contactos,
        "facebook_token": os.environ.get("FACEBOOK_WHATSAPP_TOKEN", "EAA..."),
        "phone_number_id": os.environ.get("FACEBOOK_PHONE_NUMBER_ID", "123456...")
    }

    if n8n_webhook_url:
        try:
            async with httpx.AsyncClient() as client:
                res = await client.post(n8n_webhook_url, json=payload, timeout=10.0)
                return {
                    "mensaje": f"Difusión disparada a n8n. Notificados {len(contactos)} contactos.",
                    "contactos_notificados": len(contactos),
                    "n8n_status_code": res.status_code,
                    "status": "enviado_n8n"
                }
        except Exception as e:
            return {
                "mensaje": f"Error al enviar a n8n ({str(e)}). Difusión simulada localmente.",
                "contactos_notificados": len(contactos),
                "contactos": contactos,
                "status": "simulado_local"
            }
    else:
        print("====== SIMULACIÓN DE ENVÍO DE ALERTAS POR n8n ======")
        print(f"Mensaje de Alerta: {datos.mensaje_alerta}")
        print(f"Filtro de Rol: {datos.etiqueta_filtro}")
        print(f"Total Destinatarios: {len(contactos)}")
        for idx, contacto in enumerate(contactos[:5]):
            print(f" - [{idx+1}] {contacto['nombre']} ({contacto['celular']})")
        if len(contactos) > 5:
            print(f" ... y {len(contactos) - 5} más.")
        print("====================================================")
        return {
            "mensaje": f"Difusión simulada correctamente. Se enviaría a {len(contactos)} contactos vía n8n + WhatsApp.",
            "contactos_notificados": len(contactos),
            "contactos": contactos,
            "status": "simulado"
        }


@router.get("/operador/ciudadano/{ciudadano_id}", summary="Obtener perfil de un ciudadano por ID para el operador")
def obtener_ciudadano_por_id_endpoint(
    ciudadano_id: str,
    repo: PostgresCiudadanosAdapter = Depends(obtener_repo_ciudadanos)
):
    try:
        perfil = repo.buscar_por_id(ciudadano_id)
        if not perfil:
            raise HTTPException(status_code=404, detail="Ciudadano no encontrado.")
        return {
            "ciudadano_id": perfil.id,
            "nombre": perfil.nombre,
            "email": perfil.email,
            "celular": perfil.celular,
            "etiquetas": perfil.etiquetas,
            "celular_verificado": perfil.celular_verificado
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener ciudadano: {str(e)}")
