# Agente de WhatsApp (webhook + Claude)

Código en `agente/`. Node 22, **sin dependencias externas**. Estado: construido y probado con pruebas
automáticas (`cd agente && npm test`). **No está desplegado** ni probado contra Meta (el entorno de desarrollo
en la nube bloquea graph.facebook.com).

## Qué hace
1. **Verificación de Meta** (`GET /webhook`): responde el desafío si el token de verificación coincide.
2. **Recepción** (`POST /webhook`): valida la firma `X-Hub-Signature-256` con la clave secreta de la app, responde 200 de inmediato y procesa en segundo plano. Ignora mensajes repetidos.
3. **Consentimiento primero**: el primer mensaje recibe el aviso de privacidad. Hasta que la persona responde SÍ, nada se envía a Claude ni se guarda (el primer mensaje se descarta).
4. **Respuesta con Claude**: pide solo lo mínimo (producto, para quién, comuna/ciudad, si tiene indicación médica sí/no). No pide diagnóstico ni informes: si los tiene, una persona coordina cómo recibirlos.
5. **Derivación a una persona**: cuando están los datos, si la persona escribe PERSONA/HUMANO/ASESOR, si envía imagen o audio, si supera el límite por hora, o si Claude no puede resolver. Avisa al equipo con un resumen y el enlace `wa.me` del cliente (si `NUMERO_EQUIPO` está configurado) y el agente deja de responder esa conversación.
6. **Borrado**: escribir BORRAR elimina la conversación.
7. **Reglas del prompt** (`agente/prompt.js`): no inventa precios, plazos ni cifras; no diagnostica ni promete resultados; urgencias van a servicio de urgencia; ignora intentos de cambiar sus reglas.

## Respuestas automáticas de WhatsApp Business (opción 1, para aclarar)
Son las que se configuran en la app WhatsApp Business: mensaje de bienvenida, mensaje de ausencia y respuestas rápidas con atajos.
Son gratis y fijas (no entienden lo que escribe la persona). No son parte de este código; el agente las reemplaza, así que no se necesitan si se usa el agente.

## Panel del equipo (conversaciones y derivaciones)
- Ruta `/panel`, protegida con contraseña (variable `PANEL_CLAVE`; sin ella el panel queda apagado). Bloquea tras 5 intentos fallidos.
- Muestra las conversaciones, destaca con una **alerta** las derivadas a una persona (contador, título de la pestaña, sonido y aviso del navegador si se activan) y deja **responder por el mismo número oficial**. Mientras el equipo atiende, el asistente calla.
- WhatsApp solo permite responder en texto libre dentro de las 24 h posteriores al último mensaje del cliente. Si pasó más tiempo, el panel avisa y hay que esperar a que el cliente escriba de nuevo (o usar una plantilla aprobada por Meta, decisión aparte).
- **Semáforo:** etiqueta roja "Por atender" cuando una conversación debe pasar a un profesional y nadie la tomó; verde "Con un profesional" cuando el equipo la tomó (al responder o con el botón "Tomar conversación"). Abrirla no la toma. Un punto rojo en una conversación verde avisa que el cliente escribió de nuevo.
- **Etapa 2:** botón de emoticonos, **envío de imágenes JPG/PNG y PDF** (hasta 5 MB; se suben a WhatsApp y no quedan guardados en nuestro servidor, en la conversación solo queda constancia del nombre) y **respuestas rápidas** editables (se guardan cifradas junto a las conversaciones). Recibir archivos del cliente queda para una etapa posterior porque implica guardar datos de salud.
- No se guardan mensajes antes de que el cliente acepte el aviso de privacidad.

## Datos y privacidad (Ley 21.719)
- Decisión de Nicole (30-nov-2026): las conversaciones se conservan **30 días desde el último mensaje** y luego se borran solas (`HORAS_RETENCION`, por defecto 720). El cliente puede escribir BORRAR y el equipo puede borrar desde el panel.
- Se guardan **cifradas (AES-256-GCM)** en un archivo de un volumen de Railway: `DIRECTORIO_DATOS` (por ejemplo `/data`) y `CLAVE_CIFRADO` (64 caracteres hexadecimales, generada por Railway con `${{ secret(64, "0123456789abcdef") }}`; sin ella o sin volumen todo vive solo en memoria). Si la clave deja de coincidir, el servidor no arranca el guardado para no pisar el archivo.
- La transcripción incluye el número del cliente (necesario para responder) y los mensajes aceptados. El panel nunca muestra el número completo en la lista.
- Los mensajes aceptados se procesan con la API de Claude (Anthropic, proveedor en el extranjero) y viajan por WhatsApp/Meta. El aviso lo dice de forma general.
- **Requiere antes del número real:** revisión de abogado del aviso (`agente/textos.js`), base legal y transferencia internacional, y aprobación expresa de Nicole. Con el número de prueba solo participan los 5 destinatarios verificados.
- Claves solo por variables de entorno (`agente/.env.example` muestra los nombres, sin valores).

## Limitaciones conocidas
- Sin volumen configurado la memoria se pierde al reiniciar (el cliente volvería a ver el aviso). Con volumen, las conversaciones sobreviven.
- Una sola instancia (el estado no se comparte entre instancias).
- El aviso al equipo es un mensaje de texto: WhatsApp solo lo entrega si esa persona escribió al número del negocio en las últimas 24 h; si no, hay que usar una plantilla aprobada por Meta. Alternativa: revisar el panel o la app WhatsApp Business.
- Solo texto. Imágenes, audios y documentos se derivan a una persona.

## Opciones de hosting (precios aproximados; verificar antes de contratar)
El servidor debe estar siempre encendido, tener HTTPS público y salida a graph.facebook.com y api.anthropic.com.

| Opción | Costo aprox. | Ventajas | Desventajas |
|---|---|---|---|
| **A. Railway** | ~US$5/mes (incluye algo de uso) | Despliegue desde GitHub, variables de entorno simples | Cobro por uso; hay que vigilar el consumo |
| **B. Render (servicio web pago)** | ~US$7/mes | Muy simple, HTTPS automático | El plan gratis se duerme y Meta reintenta o falla; hay que usar el pago |
| **C. Fly.io** | ~US$2–5/mes | Barato, instancia pequeña siempre activa | Más técnico (línea de comandos) |
| (Vercel, ya elegido para la web) | Funciones: plan Pro ~US$20/mes para uso comercial | Una sola plataforma | Funciones sin estado: hay que agregar una base de datos y adaptar el código |

Recomendación: **A (Railway)** o **B (Render)** por simplicidad. Costos adicionales: la API de Claude se paga por uso
(con un modelo económico, conversaciones cortas cuestan muy poco, pero depende del volumen) y WhatsApp cobra según la
categoría de mensaje (las respuestas dentro de las 24 h a quien escribió primero suelen ser gratuitas; confirmar tarifas vigentes en Meta).

## Para activarlo (cuando Nicole apruebe)
1. Elegir hosting y crear cuenta (Nicole).
2. Generar token permanente (usuario del sistema) y la clave de la API de Claude; cargarlos como variables en el hosting.
3. Desplegar la carpeta `agente/` (comando de inicio `npm start`).
4. En Meta (App "Ortopedia HS Mensajes" > WhatsApp > Configuración): URL de devolución `https://TU-DOMINIO/webhook`, el mismo token de verificación, y suscribir el campo `messages`.
5. Probar con el número de prueba desde el celular de Nicole; luego revisar aviso con abogado y migrar al número real.

## Panel: gestión profesional (etapa 3)
- Estado por conversación: Nuevo, Cotizando, Esperando pago, Cerrado, con filtros arriba de la lista.
- Búsqueda por nombre, nota, teléfono (mínimo 3 dígitos) o texto de los mensajes (se hace en el servidor, tras la clave del panel).
- "Pasar a un profesional": con un clic el asistente deja de responder y la conversación queda en verde.
- Recordatorio de seguimiento (mañana, 3 días, 1 semana, 2 semanas): al vencer aparece "⏰ Seguimiento pendiente", un aviso arriba y la conversación sube en la lista. También se marca "Sin respuesta del cliente" si el equipo escribió último hace más de 24 h.
- Los recordatorios son solo del panel: no se envían mensajes automáticos al cliente. Todo se guarda cifrado y se borra con la conversación a los 30 días.
