import base64
import os
import tempfile
from typing import Optional
from groq import Groq
from src.puertos.puerto_ia import PuertoIA


class GroqIAAdapter(PuertoIA):
    def __init__(self):
        api_key = os.environ.get("GROQ_API_KEY")
        if not api_key:
            raise ValueError("Error: No se encontro GROQ_API_KEY en el archivo .env")
        self.cliente = Groq(api_key=api_key)

    def generar_informe_tecnico(self, tipo_desastre: str, descripcion: str) -> str:
        prompt = f"""
        Actua como especialista de Defensa Civil para la region Junin, Peru.
        Se reporto una emergencia de tipo: {tipo_desastre}.

        Evidencia enviada por el ciudadano:
        {descripcion}

        La evidencia puede incluir analisis visual de foto, fotograma de video, transcripcion de audio o varios elementos a la vez.
        Integra toda la informacion y responde de forma breve con este formato exacto:

        EVALUACION:
        [Sintesis clara de lo mas importante observado o dicho por el ciudadano]

        PRIORIDAD:
        [CRITICO / ALTO / MODERADO / BAJO] - [motivo en una frase]

        RECOMENDACIONES:
        1. [Accion concreta para proteger la vida]
        2. [Accion concreta segun el tipo de desastre]
        3. [Accion de comunicacion, evacuacion o espera segura]

        PARA MONITOREO:
        [Resumen operativo de una sola frase para el operador]

        No uses asteriscos ni emojis. No inventes instituciones o telefonos. Maximo 140 palabras.
        """
        respuesta = self.cliente.chat.completions.create(
            messages=[
                {"role": "system", "content": "Eres un asistente de emergencias de Defensa Civil."},
                {"role": "user", "content": prompt}
            ],
            model="llama-3.1-8b-instant",
            temperature=0.3
        )
        return respuesta.choices[0].message.content

    def responder_chat_ciudadano(self, mensaje_usuario: str) -> str:
        instrucciones_sistema = (
            "Eres SART Junior, la inteligencia de orientacion ciudadana del Sistema de Alerta "
            "y Reporte Temprano de la region Junin, Peru.\n"
            "Puedes responder preguntas generales, pero tu especialidad es la gestion de desastres "
            "en el Valle del Mantaro y la selva central.\n\n"
            "REGLAS ESTRICTAS:\n"
            "1. No uses la palabra hermano, amigo ni asumas el genero del usuario.\n"
            "2. No inventes servicios, telefonos ni instituciones. Deriva a instituciones reales como MINSA, "
            "SENASA, Agencia Agraria, INDECI o autoridades locales cuando corresponda.\n"
            "3. No uses asteriscos ni emojis. Usa saltos de linea y listas numeradas.\n"
            "4. En emergencias criticas, da instrucciones directas y pide presionar el boton SOS si aun no se envio.\n\n"
            "Si el usuario consulta por animales de granja o cultivos, responde con enfoque tecnico y de sustento economico. "
            "Si muestra desesperacion, responde con calma y sugiere buscar apoyo familiar o del centro de salud MINSA mas cercano."
        )

        respuesta = self.cliente.chat.completions.create(
            messages=[
                {"role": "system", "content": instrucciones_sistema},
                {"role": "user", "content": mensaje_usuario}
            ],
            model="llama-3.1-8b-instant",
            temperature=0.4
        )
        return respuesta.choices[0].message.content

    def analizar_foto_emergencia(self, imagen_base64: str, tipo_desastre: str = "Emergencia") -> str:
        prompt_vision = (
            f"Eres especialista de Defensa Civil y gestion de riesgos de desastres en la region Junin, Peru.\n"
            f"El ciudadano reporto un incidente de tipo: '{tipo_desastre}'.\n"
            "Analiza la evidencia visual con criterio tecnico. Si viene de video, interpreta el fotograma como referencia visual. "
            "Responde breve y util para el ciudadano con este formato:\n\n"
            "EVALUACION:\n"
            "[Describe objetivamente danos visibles, nivel de riesgo aparente y personas en riesgo si las hay]\n\n"
            "PRIORIDAD: [CRITICO / ALTO / MODERADO / BAJO] - [motivo en una frase]\n\n"
            "RECOMENDACIONES:\n"
            "1. [Primera accion concreta que debe tomar el ciudadano ahora]\n"
            "2. [Segunda accion preventiva]\n"
            "3. [Tercera accion o derivacion a institucion competente]\n\n"
            "Usa lenguaje claro y directo. Sin asteriscos ni emojis. Maximo 140 palabras. Si la imagen no muestra una emergencia real, indicalo con respeto."
        )

        respuesta = self.cliente.chat.completions.create(
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt_vision},
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:image/jpeg;base64,{imagen_base64}"}
                        }
                    ]
                }
            ],
            model="meta-llama/llama-4-scout-17b-16e-instruct",
            temperature=0.2,
            max_tokens=450
        )
        return respuesta.choices[0].message.content

    def analizar_evidencia_multimodal(
        self,
        imagen_base64: Optional[str],
        audio_base64: Optional[str],
        formato_audio: str = "ogg",
        tipo_desastre: str = "Emergencia",
        contexto_usuario: str = "",
        tipo_visual: str = "foto o video",
    ) -> dict:
        transcripcion = (
            self.transcribir_audio(audio_base64=audio_base64, formato=formato_audio)
            if audio_base64
            else ""
        )

        if not imagen_base64:
            prompt_audio = (
                "Eres SART Junior, orientacion ciudadana de Defensa Civil para Junin, Peru.\n"
                f"Tipo de emergencia reportada: {tipo_desastre}\n"
                f"Contexto escrito adicional: {contexto_usuario or 'Sin contexto escrito adicional.'}\n"
                f"Audio transcrito del ciudadano: {transcripcion or 'Audio sin contenido transcribible.'}\n\n"
                "Con esa informacion, responde breve y util para el ciudadano con este formato:\n\n"
                "EVALUACION:\n"
                "[Sintesis de lo reportado]\n\n"
                "PRIORIDAD:\n"
                "[CRITICO / ALTO / MODERADO / BAJO] - [motivo en una frase]\n\n"
                "RECOMENDACIONES:\n"
                "1. [Accion inmediata]\n"
                "2. [Accion especifica para heladas, huaico o inundacion segun corresponda]\n"
                "3. [Accion de comunicacion o espera segura]\n\n"
                "PARA MONITOREO:\n"
                "[Resumen operativo de una sola frase]\n\n"
                "No uses asteriscos ni emojis. No inventes telefonos. Maximo 140 palabras."
            )
            respuesta = self.cliente.chat.completions.create(
                messages=[
                    {"role": "system", "content": "Eres un asistente de emergencias de Defensa Civil."},
                    {"role": "user", "content": prompt_audio}
                ],
                model="llama-3.1-8b-instant",
                temperature=0.2,
                max_tokens=450
            )
            return {
                "transcripcion": transcripcion,
                "recomendacion": respuesta.choices[0].message.content
            }

        if not audio_base64:
            return {
                "transcripcion": "",
                "recomendacion": self.analizar_foto_emergencia(
                    imagen_base64=imagen_base64,
                    tipo_desastre=tipo_desastre
                )
            }

        prompt_multimodal = (
            "Eres SART Junior, inteligencia de orientacion ciudadana y apoyo tecnico de Defensa Civil "
            "para la region Junin, Peru.\n"
            "Debes cruzar obligatoriamente dos fuentes: la evidencia visual enviada por el ciudadano "
            "y la transcripcion de su audio. No analices una fuente de forma aislada.\n\n"
            f"Tipo de emergencia reportada: {tipo_desastre}\n"
            f"Tipo de evidencia visual: {tipo_visual}\n"
            f"Contexto escrito adicional: {contexto_usuario or 'Sin contexto escrito adicional.'}\n"
            f"Transcripcion del audio ciudadano: {transcripcion or 'Audio sin contenido transcribible.'}\n\n"
            "Contrasta lo que se ve con lo que el ciudadano dice. Si una fuente contradice a la otra, "
            "indicalo y prioriza acciones seguras. Si el audio agrega datos que no se ven en la imagen, "
            "integralos como informacion reportada por el ciudadano.\n\n"
            "Responde breve y util para el ciudadano con este formato:\n\n"
            "EVALUACION:\n"
            "[Sintesis de lo observado en la evidencia visual y lo dicho en el audio]\n\n"
            "PRIORIDAD:\n"
            "[CRITICO / ALTO / MODERADO / BAJO] - [motivo en una frase]\n\n"
            "RECOMENDACIONES:\n"
            "1. [Accion inmediata para proteger la vida]\n"
            "2. [Accion especifica segun lo visto y lo narrado]\n"
            "3. [Accion de comunicacion, evacuacion o espera segura]\n\n"
            "PARA MONITOREO:\n"
            "[Resumen operativo de una sola frase para el operador]\n\n"
            "Usa lenguaje claro, directo y profesional. Maximo 150 palabras. No uses asteriscos ni emojis. "
            "No inventes telefonos, instituciones ni datos que no aparezcan en la evidencia."
        )

        respuesta = self.cliente.chat.completions.create(
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt_multimodal},
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:image/jpeg;base64,{imagen_base64}"}
                        }
                    ]
                }
            ],
            model="meta-llama/llama-4-scout-17b-16e-instruct",
            temperature=0.2,
            max_tokens=520
        )

        return {
            "transcripcion": transcripcion,
            "recomendacion": respuesta.choices[0].message.content
        }

    def transcribir_audio(self, audio_base64: str, formato: str = "ogg") -> str:
        audio_bytes = base64.b64decode(audio_base64)

        with tempfile.NamedTemporaryFile(suffix=f".{formato}", delete=False) as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name

        try:
            with open(tmp_path, "rb") as f:
                transcripcion = self.cliente.audio.transcriptions.create(
                    file=(f"audio.{formato}", f.read(), f"audio/{formato}"),
                    model="whisper-large-v3",
                    language="es",
                    response_format="text"
                )
            return str(transcripcion).strip()
        finally:
            os.unlink(tmp_path)
