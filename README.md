# SART JUNÍN — Sistema de Alerta y Reporte Temprano de la Región Junín, Perú

Este repositorio contiene la implementación del **Sistema de Alerta y Reporte Temprano de la Región Junín (SART-Junín)**, un software integral diseñado con arquitectura hexagonal, bases de datos geoespaciales (PostGIS) e Inteligencia Artificial Multimodal para optimizar la gestión de emergencias y desastres en la sierra y selva central peruana.

El presente documento ha sido elaborado detalladamente para servir como base para el **Informe Final del Proyecto** de la asignatura **Diseño de Software**, estructurado en base a las 16 semanas de desarrollo incremental del curso.

---

## 📖 CAPÍTULO 1: INTRODUCCIÓN Y CONTEXTO

### 1.1 Contexto y Enunciado del Problema
La Región Junín presenta una geografía diversa y vulnerable: desde las zonas andinas de alta montaña expuestas a heladas extremas (Huancayo, Tarma, Junín) hasta la selva alta propensa a huaicos, deslizamientos y desbordes fluviales (Chanchamayo, Satipo). Esta realidad geográfica convive con problemáticas críticas de infraestructura y comunicación:

1. **Coordinación Deficiente:** Inexistencia de un canal rápido y directo que comunique a los pobladores rurales con el Centro de Operaciones de Emergencia Regional (COER) Junín, Defensa Civil y los Bomberos.
2. **Acceso Desigual a Servicios Digitales:** La conectividad a internet en zonas rurales es limitada, intermitente y de baja velocidad, haciendo inviable el uso de aplicaciones web pesadas.
3. **Información Fragmentada:** Al reportar incidentes, los datos geográficos y la evidencia visual llegan de forma desestructurada a través de llamadas de voz o mensajes aislados de redes sociales, imposibilitando la priorización automática.
4. **Barreras de Accesibilidad:** Las personas con discapacidad visual, auditiva o motora enfrentan dificultades para utilizar las herramientas de reporte estándar basadas exclusivamente en texto.

### 1.2 Árbol de Problemas

```
                       EFECTO FINAL
       Pérdidas humanas, daños severos a la agricultura y 
          colapso de infraestructura crítica en Junín
                             ▲
                             │
     ┌───────────────────────┴───────────────────────┐
     │                                               │
EFECTO INDIRECTO:                                EFECTO INDIRECTO:
Toma de decisiones lenta                        Llegada tardía de socorro
y errónea por datos fragmentados                e ineficiencia de recursos
     ▲                                               ▲
     │                                               │
     └───────────────────────┬───────────────────────┘
                             │
                       EFECTO DIRECTO:
            Saturación de los canales de monitoreo 
            y reportes sin precisión geográfica (GPS)
                             ▲
                             │
                  [ PROBLEMA CENTRAL ]
      Deficiente y poco accesible Sistema de Alerta Temprana 
         para desastres naturales en la Región Junín
                             ▲
                             │
     ┌───────────────────────┼───────────────────────┐
     │                       │                       │
CAUSA DIRECTA:          CAUSA DIRECTA:          CAUSA DIRECTA:
Falta de canales        Incompatibilidad        Barreras de 
multimodales            técnica con redes       accesibilidad para
(audio/foto)            móviles inestables      personas con discapacidad
     ▲                       ▲                       ▲
     │                       │                       │
CAUSA INDIRECTA:        CAUSA INDIRECTA:        CAUSA INDIRECTA:
Procesamiento manual    Bases de datos no       Enfoques de diseño
de llamadas y chats     geoespaciales sin       tradicionales sin 
sin IA de apoyo         indexación PostGIS      inclusión universal
```

### 1.3 Antecedentes
1. **Sistema de Alerta Temprana de Huaycos (INDECI - Lurigancho Chosica):** Monitoreo visual de quebradas por cámaras. Limitación: No permite la interacción bidireccional inmediata ni el reporte ciudadano directo con validación de geolocalización.
2. **Aplicaciones Móviles de Emergencia del MTC:** Orientadas principalmente a llamadas de voz directas. Limitación: Requieren excelente ancho de banda e instalación de aplicaciones móviles pesadas que no se adaptan al ciudadano rural.
3. **Plataformas de Mensajería del COER a nivel nacional:** Uso de grupos de WhatsApp coordinados manualmente. Limitación: La información se pierde fácilmente ante el gran volumen de mensajes y no cuenta con priorización automática por IA.
4. **Sistemas Globales de Detección Satelital (Copernicus / NASA FIRMS):** Detección macro de incendios o inundaciones. Limitación: Carecen de la perspectiva microsocial e inmediata del ciudadano que vive el siniestro en tiempo real.

### 1.4 Marco Teórico
*   **Arquitectura Limpia / Hexagonal:** Separación estricta de las reglas de negocio (Dominio), lógica de aplicación (Casos de Uso) y detalles tecnológicos (Adaptadores).
*   **PostGIS:** Extensión de base de datos relacional para PostgreSQL que permite almacenar, consultar y analizar datos geométricos y geográficos mediante funciones espaciales (como `ST_SetSRID`, `ST_MakePoint`, `ST_Y` y `ST_X`).
*   **Inteligencia Artificial Multimodal:** Modelos capaces de procesar y correlacionar múltiples modalidades de información (texto, audio vía Whisper, imágenes y fotogramas mediante Visión artificial) para inferir un estado de emergencia.

### 1.5 Objetivos
*   **Objetivo General:** Desarrollar un sistema de software inclusivo, georreferenciado e impulsado por IA para el reporte y monitoreo temprano de desastres naturales en la región Junín.
*   **Objetivos Específicos:**
    1. Implementar un backend sólido basado en arquitectura hexagonal y persistencia espacial con PostGIS.
    2. Proveer una interfaz de usuario del ciudadano optimizada y multimodal (envío de fotos de desastre y audios transcribibles).
    3. Integrar un chatbot interactivo de Defensa Civil (SART Junior) para dar primeros auxilios y orientación rápida frente a emergencias.
    4. Implementar un panel de monitoreo regional que automatice la redacción de informes técnicos de Defensa Civil usando IA y permita enviar alertas por WhatsApp agrupadas por etiquetas de ciudadanos.

---

## 👥 CAPÍTULO 2: DESARROLLO DE LA SOLUCIÓN

### 2.1 Análisis de Interesados y Restricciones

#### Interesados (Stakeholders)
*   **Ciudadanos Afectados:** Pobladores de áreas rurales andinas y de selva expuestos a huaicos, heladas e inundaciones. Requieren un canal accesible, simple y rápido.
*   **Personas con Discapacidad:** Usuarios con limitaciones visuales o motoras que se benefician del reporte por audio (transcripción automática) y una interfaz de alto contraste y botones grandes.
*   **Operadores del COER / Defensa Civil:** Personal encargado de monitorear el mapa en tiempo real, generar expedientes técnicos de incidentes y alertar a la población.
*   **Bomberos y Primeros Respondientes:** Reciben el reporte consolidado e informe técnico del incidente por correo electrónico de manera inmediata.
*   **Sociedad y Medio Ambiente:** Población general beneficiada por la disminución del impacto económico/ecológico debido a la rápida contención del desastre.

#### Restricciones
*   **Restricciones Técnicas:** Conectividad intermitente en quebradas andinas y selva. Se resuelve utilizando APIs ligeras que transmiten únicamente los datos necesarios (coordenadas GPS, base64 optimizados de imagen/audio).
*   **Restricciones Socioculturales:** Diversidad cultural. La interfaz del ciudadano evita tecnicismos complejos y el chatbot SART Junior está instruido para responder con lenguaje sencillo, claro y sin términos informales o discriminatorios.
*   **Restricciones Legales y Éticas:** Protección de datos personales (Ley N° 29733 de Perú). Uso del GPS con consentimiento del usuario. La IA genera informes técnicos, pero estos deben ser validados y aprobados por un operador humano antes de su difusión (Human-in-the-loop).
*   **Restricciones de Recursos:** Reducción de costos de infraestructura. Se soluciona montando contenedores Docker ligeros y eficientes.

---

### 2.2 Requisitos del Sistema (Funcionales y No Funcionales)

#### Requisitos Funcionales (RF)
*   **RF01: Registro de Ciudadano con Validación de Datos:** El sistema debe registrar un ciudadano solicitando nombre completo, email, contraseña y celular. Se debe validar de forma estricta que el DNI tenga 8 dígitos (Regla de negocio RF01) y el celular no sea nulo.
    *   *Participan:* Ciudadano, Backend (Caso de Uso RegistrarCiudadano), PostgreSQL.
*   **RF02: Autenticación por Terceros (Google OAuth):** El sistema debe permitir el inicio de sesión y registro de ciudadanos a través de su cuenta de Google, decodificando el `id_token` de forma segura.
    *   *Participan:* Ciudadano, Google Identity API, Backend (Caso de Uso LoginGoogle).
*   **RF03: Verificación de Celular por OTP de WhatsApp:** Para asegurar que los números sean reales, el sistema debe generar y enviar un código OTP de 6 dígitos mediante WhatsApp. El usuario debe verificarlo antes de marcar su cuenta como verificada.
    *   *Participan:* Ciudadano, Twilio WhatsApp API, Backend (Caso de Uso VerificarCelular).
*   **RF04: Envío de Alerta SOS Georreferenciada:** El ciudadano (registrado o anónimo) debe poder enviar un reporte de emergencia indicando tipo de desastre, descripción escrita e incluyendo su ubicación GPS exacta obtenida del navegador móvil.
    *   *Participan:* Ciudadano, Localizador GPS, Backend (Caso de Uso ProcesarReporte), Base de datos PostGIS.
*   **RF05: Análisis Multimodal con IA en SOS:** El sistema debe capturar fotos o audios grabados por el ciudadano rural. Whisper transcribirá los audios, y Llama Visión analizará las imágenes para predecir la prioridad y devolver recomendaciones inmediatas de supervivencia.
    *   *Participan:* Ciudadano, Groq IA API (Whisper/Llama), Backend.
*   **RF06: Panel de Visualización del Mapa en Tiempo Real:** El operador de Defensa Civil debe ver una lista de incidentes y un mapa regional de Junín en tiempo real con pines marcados y colores según su nivel de prioridad (Crítico, Alto, Moderado, Bajo).
    *   *Participan:* Operador de Monitoreo, Frontend Monitoreo, Backend, PostGIS.
*   **RF07: Generación de Borrador de Informe Técnico por IA:** El operador debe poder solicitar que la IA (Llama 3) redacte automáticamente un informe técnico con secciones de EVALUACIÓN, PRIORIDAD y RECOMENDACIONES operativas basándose en las evidencias del ciudadano.
    *   *Participan:* Operador, Groq IA Adapter, Backend, Postgres (guardado automático de la IA).
*   **RF08: Despacho por Correo a los Bomberos:** El operador de control debe poder despachar el expediente técnico consolidado (incluyendo el borrador de la IA y un archivo PDF generado) a los correos de los Bomberos u otras fuerzas públicas de manera real o simulada por SMTP.
    *   *Participan:* Operador, Servidor SMTP de correo, Backend.
*   **RF09: Difusión Masiva de Alertas vía n8n:** El operador debe poder escribir una alerta general y enviarla a todos los ciudadanos o a un grupo específico (por etiquetas, Ej: "BOMBEROS", "CIUDADANO") utilizando un webhook en n8n que automatiza el envío masivo vía WhatsApp.
    *   *Participan:* Operador, n8n Webhook, WhatsApp API (Facebook), Base de datos.

#### Requisitos No Funcionales (RNF)
*   **RNF01: Velocidad en Consultas Espaciales:** La obtención de incidentes geográficos debe resolverse en menos de 100 milisegundos mediante el uso de índices espaciales **GIST** sobre las geometrías tipo `geometry(Point, 4326)` en PostGIS.
*   **RNF02: Tolerancia a Fallos en APIs Externas (Confiabilidad):** Si el servidor de correos SMTP, la API de Twilio, o la integración con n8n fallan, el sistema debe registrar detalladamente el envío por consola (modo simulación) y continuar operando con normalidad.
*   **RNF03: Seguridad en Almacenamiento y Sesiones:** Las contraseñas de los usuarios deben encriptarse usando el algoritmo de hash Bcrypt o la extensión `pgcrypto` en la base de datos PostgreSQL. Las sesiones del API se gestionarán mediante tokens JSON Web Token (JWT) firmados con expiración fija.
*   **RNF04: Eficiencia de Red y Carga Liviana:** La transferencia de imágenes y audios se debe realizar en formato comprimido (JPEG base64 optimizado, audio OGG/WEBM ligero) para asegurar que funcione correctamente con redes 3G rurales.

---

### 2.3 Atributos de Calidad

*   **Usabilidad:** Interfaz del ciudadano sumamente intuitiva. El Botón SOS se encuentra al centro de la pantalla principal en color rojo de alto contraste, permitiendo reportar un huaico en 2 pasos (Grabar audio/tomar foto y presionar enviar).
*   **Mantenibilidad (Arquitectura Hexagonal):** El desacoplamiento estricto entre puertos y adaptadores permite migrar la infraestructura (por ejemplo, cambiar PostgreSQL por MongoDB o Twilio por otra API de SMS) modificando un único archivo en la carpeta `adaptadores`, sin alterar la lógica de negocio del dominio.
*   **Inclusión Universal:** La interfaz del ciudadano web es compatible con lectores de pantalla y dispone de flujos de audio dedicados para personas con limitaciones visuales.

---

### 2.4 Fichas Detalladas de Casos de Uso

A continuación, se describen detalladamente los flujos principales y alternativos de los cuatro casos de uso clave del sistema SART Junín:

#### Caso de Uso 1: Registrar Ciudadano y Verificar Celular (CU-01)
*   **Actores:** Ciudadano, Sistema de Mensajería (Twilio).
*   **Precondiciones:** El ciudadano no debe tener una cuenta previa registrada con el mismo correo electrónico.
*   **Flujo Principal:**
    1. El ciudadano ingresa sus datos (nombre, email, celular, etiquetas) y contraseña.
    2. El backend procesa el registro y llama al procedimiento almacenado `sp_registrar_ciudadano`.
    3. La base de datos guarda el usuario con estado `celular_verificado = false` y genera un ID de ciudadano (`ciu_...`).
    4. El backend genera un código OTP aleatorio de 6 dígitos y lo guarda temporalmente en memoria junto con el celular.
    5. El sistema envía un mensaje de WhatsApp al ciudadano mediante Twilio con el código OTP.
    6. El ciudadano ingresa el código OTP recibido en la pantalla de verificación del frontend.
    7. El backend valida que el código coincida, y actualiza el estado del ciudadano a `celular_verificado = true` usando `sp_actualizar_celular_ciudadano`.
    8. El ciudadano recibe un token JWT de acceso válido.
*   **Flujo Alternativo (Celular Ya Existente o Correo Duplicado):**
    *   3a. Si el correo electrónico ya se encuentra en la base de datos, el procedimiento almacenado retorna `ya_existia = true`.
    *   3b. El sistema deniega la creación del usuario y le pide al ciudadano iniciar sesión en su lugar (HTTP 409 Conflict).
*   **Flujo Alternativo (Fallo de Envío de WhatsApp):**
    *   5a. Si Twilio no está configurado (variables vacías en `.env`), el backend intercepta la excepción, imprime el código OTP en la consola del servidor (simulado) y permite al ciudadano continuar para fines de pruebas locales.
*   **Postcondiciones:** El ciudadano tiene su número de celular verificado en la base de datos y puede recibir alertas masivas de Defensa Civil de la región Junín.

#### Caso de Uso 2: Enviar Alerta SOS con Análisis Multimodal por IA (CU-02)
*   **Actores:** Ciudadano (autenticado o anónimo), Groq IA (Whisper y Llama Visión), Base de datos PostGIS.
*   **Precondiciones:** El ciudadano debe otorgar permisos de localización GPS en el navegador de su dispositivo móvil.
*   **Flujo Principal:**
    1. El ciudadano abre la interfaz de SART Junín y selecciona el tipo de desastre (Ej. Huaico).
    2. El ciudadano graba un audio explicando lo que ve y/o toma una fotografía de los daños.
    3. El ciudadano presiona el Botón SOS.
    4. El frontend captura las coordenadas GPS del celular usando la API de geolocalización web.
    5. El frontend envía el audio e imagen en formato base64 al endpoint `/api/v1/ia/analisis-multimodal`.
    6. El backend llama a Groq Whisper para transcribir el audio a texto.
    7. El backend cruza la imagen y la transcripción enviándolas a Llama Visión de Groq, solicitando una evaluación rápida de daños, prioridad y recomendaciones.
    8. La IA retorna el resultado analizado. El backend consolida esta información y se la devuelve al frontend.
    9. El frontend muestra de inmediato las recomendaciones de primeros auxilios y supervivencia al ciudadano.
    10. El backend registra formalmente el reporte en la base de datos a través del procedimiento almacenado `sp_registrar_reporte`, guardando la ubicación geográfica indexada de PostGIS y el análisis realizado por la IA.
*   **Flujo Alternativo (Ubicación GPS Fuera de Junín):**
    *   4a. Si el GPS devuelve coordenadas fuera del rango establecido para la Región Junín (-12.5 a -10.5 de latitud; -76.5 a -73.5 de longitud), la entidad del dominio `CoordenadasGPS` lanza un error de regla de negocio.
    *   4b. El sistema bloquea el registro del reporte y le advierte al usuario que el reporte se encuentra fuera de la cobertura geográfica regional del COER Junín.
*   **Postcondiciones:** La alerta de emergencia queda grabada en PostgreSQL de forma espacial y se actualiza en tiempo real en la pantalla del operador del COER Junín.

#### Caso de Uso 3: Generar Expediente y Enviar a Bomberos (CU-03)
*   **Actores:** Operador de Monitoreo, Groq IA, Servidor de Correo SMTP, Bomberos de Junín.
*   **Precondiciones:** El operador debe estar autenticado en el panel de control. Debe existir un reporte SOS registrado.
*   **Flujo Principal:**
    1. El operador visualiza un reporte pendiente en el mapa de control y hace clic en él.
    2. El operador solicita generar un informe técnico haciendo clic en "Generar Expediente Técnico con IA".
    3. El backend solicita a Groq IA (Llama 3.1) estructurar un informe formal de Defensa Civil usando la descripción original, la transcripción del audio y el análisis de visión del reporte.
    4. Groq IA retorna un borrador técnico estructurado en secciones: EVALUACIÓN, PRIORIDAD, RECOMENDACIONES y PARA MONITOREO.
    5. El operador revisa la propuesta generada en pantalla, edita campos si es necesario y guarda los cambios en la base de datos (`sp_actualizar_reporte_ia`).
    6. El operador ingresa el correo de los Bomberos locales de Junín y hace clic en "Despachar Correo".
    7. El frontend genera el PDF del expediente y lo envía en formato base64 junto con los textos del informe al backend.
    8. El backend adjunta el PDF, construye el correo HTML estructurado y lo despacha a través de SMTP a los Bomberos.
*   **Postcondiciones:** Los bomberos y primeros respondientes reciben en su bandeja el expediente oficial georreferenciado e informe de daños en formato PDF para iniciar la misión de socorro.

#### Caso de Uso 4: Difusión Masiva de Alertas vía WhatsApp (CU-04)
*   **Actores:** Operador de Monitoreo, Plataforma de Automatización n8n, API de WhatsApp (Facebook).
*   **Precondiciones:** El operador debe estar autenticado y debe seleccionar una etiqueta de filtrado de ciudadanos (Ej: "BOMBEROS", "VECINO_ALERTADO" o "TODOS").
*   **Flujo Principal:**
    1. El operador ingresa al panel de "Difusión Masiva".
    2. Selecciona el filtro de ciudadanos (por ejemplo, personas etiquetadas como "CIUDADANO" en una zona propensa a inundación en Jauja) y redacta el mensaje de alerta general.
    3. El operador hace clic en "Enviar Alerta por WhatsApp".
    4. El backend invoca al procedimiento almacenado `sp_obtener_contactos_difusion(etiqueta)`.
    5. El procedimiento relacional devuelve la lista de nombres y números de celulares verificados.
    6. El backend construye el payload y realiza una petición POST al webhook expuesto por la instancia local de n8n.
    7. El motor de n8n procesa la lista y despacha en paralelo los mensajes a cada ciudadano usando la API oficial de WhatsApp.
    8. El operador recibe una confirmación con el total de contactos notificados.
*   **Flujo Alternativo (n8n no Iniciado o sin Webhook):**
    *   6a. Si la variable `N8N_WEBHOOK_URL` está vacía o el contenedor de n8n está inactivo, el adaptador intercepta la llamada, simula localmente la difusión imprimiendo los primeros destinatarios en la consola del backend y retorna un estado exitoso para simulación local.
*   **Postcondiciones:** Los ciudadanos filtrados reciben una notificación Push por WhatsApp en sus teléfonos con instrucciones directas de evacuación segura o preparación ante heladas/huaicos.

---

### 2.5 Proceso Iterativo e Incremental (Enfoque Ágil a 16 Semanas)


El proyecto se estructuró a lo largo de las 16 semanas del semestre académico mediante un enfoque ágil (SCRUM / Kanban), garantizando entregables funcionales al final de cada hito de medición:

```
[Semanas 1-4]    --> Definición de Arquitectura, Requisitos y Configuración de Docker (Base de Datos + PostGIS).
[Semanas 5-8]    --> Desarrollo del Core del Backend (Dominio, Casos de Uso) y Autenticación OTP por WhatsApp / Google.
[Semanas 9-12]   --> Integración de Inteligencia Artificial (Groq Multimodal, Whisper, Llama Visión y Chatbot).
[Semanas 13-16]  --> Desarrollo del Panel de Monitoreo, Envío de Correo SMTP a Bomberos, Flujo n8n y Pruebas Unitarias.
```

---

### 2.3 Alternativas de Solución y Matriz de Decisión

Se evaluaron tres alternativas para la arquitectura del sistema:

1.  **Alternativa A: Aplicación Móvil Nativa (Android/iOS) con Firebase:** Alto consumo de almacenamiento del dispositivo, requiere buena conexión para descarga y no soporta base de datos relacional espacial nativa de forma sencilla.
2.  **Alternativa B: Web App Monolítica en Django con PostgreSQL clásico:** Simple de construir, pero difícil de escalar de forma modular y carece de desacoplamiento de interfaz.
3.  **Alternativa C (Seleccionada): Sistema Desacoplado con Arquitectura Hexagonal (FastAPI + React + PostgreSQL/PostGIS + IA + n8n):** Máximo desacoplamiento, alto rendimiento geoespacial, accesibilidad multiplataforma a través de navegadores web móviles sin instalar aplicaciones pesadas, y capacidad para integrar microservicios de automatización.

#### Matriz de Factores Ponderados

| Criterio | Peso | Alternativa A | Alternativa B | Alternativa C (Seleccionada) |
| :--- | :--- | :--- | :--- | :--- |
| **Viabilidad Técnica** | 20% | 3 / 5 (0.6) | 4 / 5 (0.8) | 5 / 5 (1.0) |
| **Escalabilidad** | 20% | 4 / 5 (0.8) | 3 / 5 (0.6) | 5 / 5 (1.0) |
| **Accesibilidad Ciudadana**| 25% | 2 / 5 (0.5) | 4 / 5 (1.0) | 5 / 5 (1.25) |
| **Sostenibilidad Técnica** | 15% | 3 / 5 (0.45) | 3 / 5 (0.45) | 4 / 5 (0.6) |
| **Costo de Ciclo de Vida** | 10% | 2 / 5 (0.2) | 4 / 5 (0.4) | 4 / 5 (0.4) |
| **Impacto Social (Inclusión)**| 10% | 3 / 5 (0.3) | 3 / 5 (0.3) | 5 / 5 (0.5) |
| **TOTAL** | **100%** | **2.85** | **3.55** | **4.75 (Ganadora)** |

---

### 2.4 Representación Técnica en UML (Diagramas Mermaid)

A continuación, se presentan los diagramas de ingeniería de software que detallan la estructura y el comportamiento del sistema.

#### A. Diagrama de Contexto y Arquitectura del Sistema
Muestra cómo interactúan los usuarios finales, el sistema y las API externas bajo un esquema de contenedores Docker.

```mermaid
graph TD
    subgraph "Clientes (Interfaces de Usuario)"
        Ciudadano[Ciudadano Rural / Afectado] -->|Usa HTTP / JSON| FE_C[Frontend Ciudadano - React Web]
        Operador[Operador del COER Junín] -->|Usa HTTP / JSON| FE_M[Frontend Monitoreo - React Web]
    end

    subgraph "Docker Compose - SART Junín"
        FE_C -->|Peticiones API| FastAPI[Backend FastAPI - Puerto 8000]
        FE_M -->|Peticiones API| FastAPI

        subgraph "Persistencia Geoespacial"
            Postgres[(PostgreSQL + PostGIS DB)]
            FastAPI -->|Llamada a Procedimientos Almacenados| Postgres
        end
    end

    subgraph "Servicios de Terceros (APIs Externas)"
        FastAPI -->|Generación de OTP| Twilio[Twilio WhatsApp API]
        FastAPI -->|Inferencia Multimodal & Chat| GroqIA[Groq Cloud API - Llama 3.1 & Whisper]
        FastAPI -->|Envío de Correo Real/Simulado| SMTP[Servidor de Correo SMTP - Bomberos]
        FastAPI -->|Difusión Masiva| n8n[Servidor de Automatización n8n - Puerto 5678]
        n8n -->|Notificación Masiva| FB_WA[Facebook WhatsApp API]
    end

    classDef default fill:#0b0f19,stroke:#f97316,stroke-width:2px,color:#ffffff;
    classDef external fill:#1e293b,stroke:#94a3b8,stroke-width:2px,color:#ffffff;
    class Ciudadano,Operador,FE_C,FE_M,FastAPI,Postgres,n8n default;
    class Twilio,GroqIA,SMTP,FB_WA external;
```

#### B. Diagrama de Casos de Uso
Define las interacciones del Ciudadano y del Operador de Monitoreo con el sistema.

```mermaid
leftToRightDirection
gc[Casos de Uso - SART Junín]
actor Ciudadano
actor Operador

rectangle gc {
    Ciudadano --> (Enviar Alerta SOS Georreferenciada)
    Ciudadano --> (Adjuntar Evidencia Multimodal - Audio/Foto)
    Ciudadano --> (Interactuar con Asistente Chatbot SART Junior)
    Ciudadano --> (Registrarse y Verificar Celular con OTP de WhatsApp)
    Ciudadano --> (Autenticarse con Google OAuth)

    (Enviar Alerta SOS Georreferenciada) .> (Obtener Coordenadas GPS) : <<include>>
    (Adjuntar Evidencia Multimodal - Audio/Foto) .> (Analizar Evidencia con IA) : <<include>>

    Operador --> (Visualizar Incidentes en Mapa Regional)
    Operador --> (Generar Expediente Técnico con IA)
    Operador --> (Enviar Informe a los Bomberos por Correo SMTP)
    Operador --> (Enviar Difusión de Alerta Masiva vía WhatsApp)
}
```

#### C. Diagrama de Componentes (Arquitectura Hexagonal del Backend)
Detalla cómo se organiza el código interno del backend siguiendo los principios de la Arquitectura Hexagonal.

```mermaid
graph TD
    subgraph "Adaptadores de Entrada (Primary Adapters)"
        API[api_rest.py - FastAPI Routes]
    end

    subgraph "Puerto de Entrada (Use Cases)"
        API --> UC_Reg[RegistrarCiudadanoUseCase]
        API --> UC_Ver[VerificarCelularUseCase]
        API --> UC_SOS[ProcesarReporteUseCase]
        API --> UC_Rep[ListarReportesUseCase]
        API --> UC_Inf[GenerarInformeUseCase]
    end

    subgraph "Core del Dominio (Domain Core)"
        UC_Reg --> D_Ciu[Entidad Ciudadano]
        UC_SOS --> D_Rep[Entidad ReporteDesastre]
        UC_SOS --> D_Gps[Objeto de Valor CoordenadasGPS]
    end

    subgraph "Puertos de Salida (Secondary Interfaces)"
        UC_Reg --> P_Ciu[PuertoCiudadanos - Interface]
        UC_Ver --> P_Msg[PuertoMensajeria - Interface]
        UC_SOS --> P_Rep[PuertoReportes - Interface]
        UC_SOS --> P_IA[PuertoIA - Interface]
        UC_Inf --> P_IA
    end

    subgraph "Adaptadores de Salida (Secondary Adapters)"
        P_Ciu --> AD_PgCiu[PostgresCiudadanosAdapter]
        P_Rep --> AD_PgRep[PostgresReportesAdapter]
        P_IA --> AD_Groq[GroqIAAdapter - Llama & Whisper]
        P_Msg --> AD_Twil[TwilioWhatsappAdapter]
    end

    classDef default fill:#0b0f19,stroke:#f97316,stroke-width:2px,color:#ffffff;
    class API,UC_Reg,UC_Ver,UC_SOS,UC_Rep,UC_Inf,D_Ciu,D_Rep,D_Gps,P_Ciu,P_Msg,P_Rep,P_IA,AD_PgCiu,AD_PgRep,AD_Groq,AD_Twil default;
```

#### E. Diagrama de Clases de Dominio
Presenta los modelos de datos que estructuran las reglas de negocio en el directorio `src/dominio`.

```mermaid
classDiagram
    class Ciudadano {
        +id: str
        +nombre: str
        +email: str
        +dni: str?
        +celular: str?
        +etiquetas: List~str~
        +password_hash: str?
        +celular_verificado: bool
        +proveedor: str
        +__post_init__()
        +agregar_etiqueta(nueva_etiqueta: str)
        +tiene_etiqueta(etiqueta: str) bool
    }

    class ReporteDesastre {
        +id: str
        +tipo_desastre: str
        +descripcion_usuario: str
        +ubicacion: CoordenadasGPS
        +ciudadano_id: str?
        +fecha_reporte: datetime
        +analisis_ia: str?
    }

    class CoordenadasGPS {
        +latitud: float
        +longitud: float
        +__post_init__()
    }

    ReporteDesastre --> CoordenadasGPS : contiene
    Ciudadano "1" --> "0..*" ReporteDesastre : registra
```

#### F. Diagrama de Secuencia: Envío de SOS y Generación de Expediente
Ilustra el flujo de datos completo cuando el ciudadano presiona el Botón SOS con archivos adjuntos.

```mermaid
sequenceDiagram
    autonumber
    actor C as Ciudadano
    participant FE as Frontend Ciudadano (React)
    participant BE as Backend FastAPI (Python)
    participant IA as Groq IA (Llama/Whisper)
    participant DB as PostgreSQL (PostGIS)
    participant OP as Panel Monitoreo (Operador)

    C ->> FE: Presiona Botón SOS (Adjunta foto y audio de voz)
    FE ->> FE: Captura coordenadas GPS del celular
    FE ->> BE: POST /api/v1/ia/analisis-multimodal (base64 de audio e imagen)
    BE ->> IA: Envía audio para transcripción (Whisper)
    IA -->> BE: Retorna texto transcrito del audio
    BE ->> IA: Envía imagen + texto transcrito (Llama Visión)
    IA -->> BE: Retorna Evaluación de Daños y Prioridad
    FE -->> FE: Muestra Recomendación Rápida de Primeros Auxilios al Ciudadano
    
    FE ->> BE: POST /api/v1/reportes/sos (Ubicación GPS, tipo, descripción + análisis IA)
    BE ->> DB: Ejecuta sp_registrar_reporte(lat, lon, etc)
    DB -->> BE: Confirma inserción (ID Generado)
    BE -->> FE: Alerta enviada con éxito
    
    Note over OP: Polling automático del mapa cada 5 segundos
    OP ->> BE: GET /api/v1/reportes
    BE ->> DB: Ejecuta sp_obtener_todos_los_reportes()
    DB -->> BE: Lista de incidentes con PostGIS ST_X / ST_Y
    BE -->> OP: Retorna incidentes geoespaciales
    OP -->> OP: Dibuja pin en el mapa regional y resalta prioridad (Rojo/Critico)
```

---

### 2.8 Detalles de Base de Datos y Persistencia Geoespacial (PostGIS)

El almacenamiento relacional y espacial de SART Junín está diseñado sobre **PostgreSQL 15** potenciado con la extensión **PostGIS 3.3**, lo que permite el procesamiento de datos geográficos nativos para la geolocalización precisa de los desastres en la región Junín.

#### Estructura Física del Esquema de Base de Datos

1.  **Tabla `public.ciudadanos`**
    *   `id` (`VARCHAR(50) PRIMARY KEY`): Identificador único autogenerado con prefijo `ciu_` (ej. `ciu_6a7f82b8...`) generado mediante la concatenación de la función `pgcrypto` `gen_random_uuid()`.
    *   `nombre` (`VARCHAR(255) NOT NULL`): Nombre completo del ciudadano registrado.
    *   `email` (`VARCHAR(255) UNIQUE NOT NULL`): Dirección de correo electrónico validada y guardada siempre en minúsculas.
    *   `password_hash` (`VARCHAR(255) NULL`): Hash criptográfico de la contraseña. Es nulo si el usuario se registró a través de Google OAuth.
    *   `celular` (`VARCHAR(50) NULL`): Número de celular del ciudadano utilizado para enviar códigos OTP y difusiones masivas.
    *   `etiquetas` (`TEXT[]`): Array de categorías asignadas (ej. `ARRAY['CIUDADANO']`, `ARRAY['CIUDADANO', 'BOMBEROS']`).
    *   `celular_verificado` (`BOOLEAN DEFAULT FALSE`): Indica si el ciudadano completó con éxito la autenticación por OTP de WhatsApp.
    *   `proveedor` (`VARCHAR(50) DEFAULT 'email'`): Origen del registro (`email` o `google`).
    *   `fecha_registro` (`TIMESTAMP DEFAULT NOW()`): Registro cronológico de inserción.

2.  **Tabla `public.operadores`**
    *   `id` (`VARCHAR(50) PRIMARY KEY`): ID único del operador.
    *   `nombre` (`VARCHAR(255) NOT NULL`): Nombre del personal de Defensa Civil.
    *   `email` (`VARCHAR(255) UNIQUE NOT NULL`): Correo institucional.
    *   `password_hash` (`VARCHAR(255) NOT NULL`): Hash Bcrypt de la contraseña del panel de mando.
    *   `rol` (`VARCHAR(50) DEFAULT 'OPERADOR'`): Rol asignado (`OPERADOR`, `ADMIN`).
    *   `fecha_registro` (`TIMESTAMP DEFAULT NOW()`).

3.  **Tabla `public.reportes_desastres`**
    *   `id` (`UUID PRIMARY KEY DEFAULT gen_random_uuid()`): Identificador universal de reporte.
    *   `tipo_desastre` (`VARCHAR(100) NOT NULL`): Tipo de incidente (Huaico, Inundación, Deslizamiento, Helada, Incendio Forestal).
    *   `descripcion` (`TEXT NOT NULL`): Texto compilado con transcripciones de audio e información multimodal provista por el ciudadano.
    *   `ubicacion` (`GEOMETRY(Point, 4326) NOT NULL`): Punto de geolocalización espacial en formato WGS84 (SRID 4326).
    *   `ciudadano_id` (`VARCHAR(50) REFERENCES ciudadanos(id) NULL`): FK que asocia el reporte a un ciudadano registrado. Si es NULL, indica reporte anónimo (Botón SOS rápido).
    *   `fecha_reporte` (`TIMESTAMP DEFAULT NOW()`).
    *   `analisis_ia` (`TEXT NULL`): Informe técnico en borrador generado y actualizado automáticamente por la IA.

#### Procedimientos Almacenados (PL/pgSQL Functions)

Para garantizar un óptimo rendimiento relacional y de aislamiento del API, todas las consultas SQL se realizan mediante procedimientos almacenados definidos en [`backend/sql/04_consolidado_migraciones.sql`](file:///d:/SART-JUNIN/backend/sql/04_consolidado_migraciones.sql):

*   **`sp_registrar_ciudadano(...)`:** Realiza el registro seguro del ciudadano. Convierte el email a minúsculas y valida duplicados. Si ya existe el email, devuelve `ya_existia = true` sin realizar inserción para evitar redundancia. Genera IDs con formato `ciu_` más un UUID aleatorio.
*   **`sp_registrar_reporte(p_tipo_desastre, p_descripcion, p_latitud, p_longitud, p_ciudadano_id)`:** Registra espacialmente el incidente. Transforma las coordenadas decimales numéricas a un punto geométrico nativo usando las funciones:
    ```sql
    ST_SetSRID(ST_MakePoint(p_longitud, p_latitud), 4326)
    ```
    Donde `ST_MakePoint` crea el objeto bidimensional y `ST_SetSRID` asigna la proyección WGS84 estándar para mapas GPS.
*   **`sp_obtener_todos_los_reportes()`:** Retorna la lista de incidentes. Recupera la latitud y longitud numéricas directamente desde el tipo `GEOMETRY` espacial haciendo uso de las funciones geográficas de PostGIS:
    ```sql
    ST_Y(r.ubicacion)::double precision AS latitud,
    ST_X(r.ubicacion)::double precision AS longitud
    ```
*   **`sp_obtener_contactos_difusion(p_etiqueta_filtro)`:** Recupera los números celulares de los ciudadanos que verificaron su móvil mediante OTP y que poseen la etiqueta seleccionada por el operador en su array de etiquetas relacionales mediante el operador `ANY(c.etiquetas)`.

#### Optimización e Indexación Espacial (GIST)

Para soportar consultas de visualización en el mapa y operaciones de intersección geográfica en menos de 100ms, se implementó un índice espacial de tipo **GIST** (Generalized Search Tree) sobre la columna de geometría:
```sql
CREATE INDEX idx_reportes_ubicacion ON public.reportes_desastres USING GIST (ubicacion);
```
Este índice divide el espacio en cajas delimitadoras jerárquicas (Bounding Boxes), permitiendo al motor de PostgreSQL descartar millones de filas geográficas en milisegundos durante la consulta en tiempo real.

---

### 2.9 Configuración y Flujos de Integración (Docker, n8n, Groq IA, SMTP)

SART Junín es un ecosistema de servicios integrados y contenerizados para simplificar el despliegue y asegurar la consistencia del entorno:

```
                                 [ docker-compose.yml ]
                                            │
                     ┌──────────────────────┴──────────────────────┐
                     ▼                                             ▼
            [ sart_junin_db ]                                 [ n8n_app ]
        PostgreSQL 15 + PostGIS 3.3                         Motor de Flujos
                 (5432)                                        (5678)
                     ▲                                             ▲
                     │ (Red Bridge: app_network)                   │ (Petición Webhook)
                     └──────────────────────┬──────────────────────┘
                                            │
                                            ▼
                                   [ Backend FastAPI ]
                                   (Puerto Local 8000)
                                            │
                         ┌──────────────────┴──────────────────┐
                         ▼                                     ▼
                [ Groq Cloud API ]                     [ Servidor SMTP ]
               Whisper & Llama Visión                 Correo HTML + PDF adjunto
```

#### 1. Orquestación con Docker Compose
El archivo [`docker-compose.yml`](file:///d:/SART-JUNIN/docker-compose.yml) define dos contenedores clave dentro de una red aislada bridge llamada `app_network`:
*   `db` (postgis/postgis:15-3.3): Contenedor de base de datos relacional y geoespacial expuesto en el puerto `5432` con volumen persistente en `postgres_data`.
*   `n8n` (docker.n8n.io/n8nio/n8n): Contenedor de automatización visual expuesto en el puerto `5678` con volumen persistente en `n8n_data`. Se configura para heredar las variables del archivo `.env` del backend.

#### 2. Difusión de Alertas vía Webhook de n8n y WhatsApp API
Cuando el operador de Defensa Civil solicita una difusión masiva:
1. El backend de FastAPI consulta los números de teléfono mediante `sp_obtener_contactos_difusion`.
2. Realiza una llamada HTTP POST asíncrona hacia el webhook de n8n expuesto en `http://localhost:5678/webhook/alerta` (configurado en `N8N_WEBHOOK_URL`).
3. El flujo de n8n recibe el payload (lista de contactos y mensaje) y realiza de forma iterativa llamadas HTTP POST autorizadas a la API oficial de WhatsApp de Facebook Cloud (`https://graph.facebook.com/v17.0/...`) utilizando el token y número telefónico configurados.

#### 3. Procesamiento de Evidencia Multimodal mediante Groq API
El adaptador [`GroqIAAdapter`](file:///d:/SART-JUNIN/backend/src/adaptadores/salida/groq_ia_adapter.py) procesa las evidencias enviadas en formato base64:
*   **Transcribir Audio (Whisper):** El audio OGG/WEBM ligero enviado por el ciudadano rural es reconstruido como archivo físico en un directorio temporal (`tempfile`). Se envía vía HTTP multipart/form-data al endpoint de transcripciones de Groq Cloud utilizando el modelo `whisper-large-v3`. Una vez obtenida la transcripción textual, el archivo local se destruye.
*   **Análisis Visual de Daños (Llama Visión):** La fotografía capturada por el ciudadano se formatea como URL de datos base64 (`data:image/jpeg;base64,...`) y se envía en un payload JSON estructurado al modelo de visión `meta-llama/llama-4-scout-17b-16e-instruct` o similar, solicitando un diagnóstico con formato estricto bajo temperatura `0.2` para evitar falsos positivos.

#### 4. Notificación y Despacho de Auxilio vía Correo SMTP
Una vez que el operador edita y aprueba el borrador del informe técnico:
1. El frontend del operador genera el documento PDF codificado en base64.
2. El backend recibe el base64, lo decodifica en un objeto binario MIME y lo adjunta utilizando la cabecera `Content-Disposition` con formato de adjunto `attachment; filename=expediente_sart_...pdf`.
3. Inicia una sesión TLS segura en el puerto `587` de Gmail o servidor configurado (`SMTP_HOST`, `SMTP_PORT`), autentica al usuario y despacha el correo estructurado en HTML a las estaciones de Bomberos de la región Junín.

---

### 2.10 Integración de Inteligencia Artificial

#### Valor Aportado por la IA
1.  **Análisis Multimodal de Evidencias:** Permite que ciudadanos en pánico reporten por voz. El sistema usa **Whisper** para transcribir el audio, y **Llama Visión** para identificar y validar los daños estructurales a partir de la foto del desastre.
2.  **Asistente SART Junior (Chatbot):** Integra directrices específicas del COER e INDECI para dar instrucciones de mitigación del desastre al ciudadano inmediatamente (sin saturar la línea de emergencia de los operadores humanos).
3.  **Redacción Automatizada de Informes:** Acelera la burocracia de Defensa Civil. El operador genera un borrador técnico y ordenado del incidente en un clic usando **Llama 3.1 8B**, reduciendo el tiempo de despacho de 45 minutos a segundos.

#### Consideraciones Éticas de la IA
*   **Privacidad de Datos:** La IA procesa la imagen y el audio en memoria y no almacena copias de caras de personas ni datos biométricos.
*   **Transparencia:** Toda recomendación generada por el asistente virtual advierte que es un canal de apoyo técnico e instructivo y no reemplaza a las fuerzas de seguridad pública.
*   **Human-in-the-loop (Validación Humana):** El informe generado por la IA es editable. Los operadores humanos deben verificarlo y firmarlo antes de enviarlo por correo electrónico a las unidades de socorro reales (como Bomberos).

---

## 🛠️ CAPÍTULO 3: ARQUITECTURA DE CÓDIGO Y GUÍA DE DESPLIEGUE

### 3.1 Estructura del Código Fuente

El proyecto implementa la arquitectura limpia organizada en carpetas autocontenidas:

*   [`backend/src/dominio/`](file:///d:/SART-JUNIN/backend/src/dominio): Contiene la lógica del negocio pura y entidades independientes.
    *   `ciudadano.py`: Regla de negocio de validación de DNI (Exactamente 8 dígitos, RF01) y tags.
    *   `coordenadas.py`: Objeto de Valor inmutable con validación de rango geográfico estricto a la Región Junín (Latitud: -12.5 a -10.5, Longitud: -76.5 a -73.5).
    *   `reporte.py`: Entidad de reporte.
*   [`backend/src/puertos/`](file:///d:/SART-JUNIN/backend/src/puertos): Interfaces de conexión abstractas de entrada y salida.
*   [`backend/src/aplicacion/`](file:///d:/SART-JUNIN/backend/src/aplicacion): Casos de uso de la aplicación (Registro, Login, Envío de SOS, Generar Reporte).
*   [`backend/src/adaptadores/`](file:///d:/SART-JUNIN/backend/src/adaptadores): Detalles de infraestructura concretos.
    *   `entrada/api_rest.py`: Exposición de endpoints FastAPI.
    *   `salida/groq_ia_adapter.py`: Integración con Groq API.
    *   `salida/postgres_reportes_adapter.py`: Gestión de base de datos relacional y PostGIS.
    *   `salida/twilio_whatsapp_adapter.py`: Envío de OTP mediante Twilio.
*   [`frontend-ciudadano/src/`](file:///d:/SART-JUNIN/frontend-ciudadano/src): Interfaz web responsive para el ciudadano rural.
*   [`frontend-monitoreo/src/`](file:///d:/SART-JUNIN/frontend-monitoreo/src): Dashboard operativo para el control regional.

---

### 3.2 Instrucciones de Configuración y Despliegue Local

#### Requisitos Previos
*   Docker y Docker Compose instalados.
*   Python 3.10 o superior.
*   Node.js v18 o superior.

#### Paso 1: Configurar Variables de Entorno del Backend
Crea o edita el archivo [`backend/.env`](file:///d:/SART-JUNIN/backend/.env):
```ini
GROQ_API_KEY=gsk_tu_api_key_groq_aqui
DATABASE_URL=postgresql://postgres:admin@localhost:5432/sart_junin
DB_USER=postgres
DB_PASSWORD=admin
DB_NAME=sart_junin
DB_HOST=localhost
DB_PORT=5432
SECRET_KEY=clave_secreta_segura_de_firmado_jwt
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_WHATSAPP_FROM=
FRONTEND_URL=http://localhost:5173
```

#### Paso 2: Levantar Base de Datos (PostGIS) y n8n con Docker Compose
En la raíz del proyecto, ejecuta en tu terminal:
```powershell
docker-compose up -d
```
Esto levantará:
*   Un contenedor PostgreSQL + PostGIS accesible en el puerto `5432`.
*   Un contenedor n8n para difusiones masivas accesible en el puerto `5678`.

#### Paso 3: Inicializar la Base de Datos
Ejecuta el script consolidado de migraciones para crear las tablas y procedimientos almacenados (Functions) necesarios para SART Junín:
```powershell
cd backend
python check_db.py
```
*(Nota: El script leerá el archivo [`backend/sql/04_consolidado_migraciones.sql`](file:///d:/SART-JUNIN/backend/sql/04_consolidado_migraciones.sql) y configurará la base de datos).*

#### Paso 4: Levantar el Servidor Backend
Dentro del directorio `backend`:
```powershell
# Crear entorno virtual (opcional)
python -m venv venv
.\venv\Scripts\activate

# Instalar dependencias
pip install -r requirements.txt

# Ejecutar backend
uvicorn main:app --reload --port 8000
```
La documentación Swagger interactiva del backend estará disponible en `http://localhost:8000/docs`.

#### Paso 5: Levantar el Frontend del Ciudadano
En otra terminal desde la raíz del proyecto:
```powershell
cd frontend-ciudadano
npm install
npm run dev
```
Acceso disponible en `http://localhost:5173`.

#### Paso 6: Levantar el Frontend de Monitoreo
En otra terminal desde la raíz del proyecto:
```powershell
cd frontend-monitoreo
npm install
npm run dev
```
Acceso disponible en `http://localhost:5174` (o puerto consecutivo libre).

---

## 🌱 CAPÍTULO 4: CONSIDERACIONES FINALES Y SOSTENIBILIDAD

### 4.1 Ciclo de Vida del Software
SART Junín ha sido diseñado bajo estándares ágiles e incrementales para asegurar un bajo costo de mantenimiento continuo:
*   **Construcción Modular:** Gracias a la arquitectura hexagonal, cualquier base de datos futura o motor de Inteligencia Artificial diferente (por ejemplo, reemplazar Groq por OpenAI o un modelo local Open Source) se puede cambiar reemplazando únicamente el adaptador de salida, sin modificar la lógica del negocio.
*   **Simulación Continua:** El backend simula respuestas por consola de aquellos servicios externos no configurados (como SMTP para envío de correos o Twilio para WhatsApp) facilitando pruebas robustas sin coste operativo en entornos de prueba locales.

### 4.2 Cero Carbono Neto y Sostenibilidad Ambiental
*   **Bajo Consumo de Cómputo (Green Computing):** El uso de Python FastAPI, que consume pocos recursos en comparación con marcos monolíticos pesados, junto con la optimización de consultas geoespaciales delegadas directamente a la base de datos (PostGIS) a través de procedimientos almacenados, reduce el ciclo de CPU y el consumo eléctrico en los servidores de la nube.
*   **Ahorro de Transporte Físico:** Al automatizar el diagnóstico mediante el envío multimodal de evidencias evaluadas por IA y geolocalizadas con precisión milimétrica por GPS, se evita el envío innecesario de patrullas físicas de reconocimiento de Defensa Civil para evaluar daños leves, reduciendo sustancialmente las emisiones de carbono del parque automotor de emergencias.
