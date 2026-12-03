# Estado actual

Actualizado: 28-nov-2026.

## Instagram: publicación programada
- Hecho: módulo `instagram/` (cola con hora de Chile, validación de reglas de contenido, aprobación sellada de Nicole, creación de contenedor y publicación por Graph API, modo ensayo) con pruebas. Guía en `docs/instagram-publicacion.md`.
- Falta (Nicole): agregar el producto Instagram a la app, aceptar permisos, crear el token del usuario del sistema y guardarlo como variable de entorno, entregar fotos reales en JPEG y decidir dónde se alojan.
- Falta (decisión): dónde corre el ejecutor, porque el entorno cloud no llega a graph.facebook.com.
- Nada se ha publicado ni se ha llamado a Meta.
- Borradores listos en `instagram/cola.json` (4 piezas, estado `borrador`), pendientes de tu aprobación, de fotos reales y de fecha. No incluyen número de WhatsApp (falta confirmarlo).
- Captions persuasivos listos como borrador, con fechas propuestas (hora de Chile): sáb 28-nov 12:30, dom 29-nov 20:00, lun 30-nov 12:30, mar 1-dic 20:00. Ninguno está aprobado. Los diseños los rehace otro hilo con Moda.
- 28-nov: Nicole aprobó los 4 textos y las fechas; quedan en estado `aprobada` en `instagram/cola.json`. Aún no se publicó nada: faltan el producto Instagram en la app (no aparece en los casos de uso), los permisos, el token, los JPEG finales en URL pública y un lugar donde corra el ejecutor.
- Ejecutor: workflow `.github/workflows/instagram.yml` (cada 15 minutos; solo corre programado una vez fusionado en main). El registro de publicadas va en la rama `registro-publicaciones`, no en main. Faltan los secretos `IG_ACCESS_TOKEN` e `IG_USER_ID`, que los pega Nicole directamente en GitHub.
- Las imágenes se sirven desde los enlaces públicos firmados de Moda (CDN), sin repositorio aparte. Meta descarga la imagen desde esa URL al publicar.

## Instagram: estado al 28-nov-2026 (03:57)
- Publicada: pieza 1 (03:56, id de publicación 18049583180837068).
- Programadas y aprobadas por Nicole: pieza 2 dom 29-nov 20:00, pieza 3 lun 30-nov 12:30, pieza 4 mar 1-dic 20:00 (hora de Chile). El workflow corre cada 15 minutos.
- Procedimiento para piezas nuevas y renovación del token: `docs/instagram-publicacion.md`, sección 0.
- Enlaces de imágenes de Moda válidos hasta el 28-nov-2027.
- Sin promoción ni gasto en anuncios.

## WhatsApp: webhook y agente IA (PR #6, 28-nov-2026)
- Hecho: código en `agente/` (verificación de Meta, firma, consentimiento, respuesta con Claude, derivación a persona, borrado) con 14 pruebas automáticas. Detalle, privacidad y opciones de hosting en `docs/agente-whatsapp.md`. Excepción aprobada por Nicole: el agente puede recibir datos de salud mínimos por WhatsApp, con aviso y consentimiento.
- Desplegado y probado con el número de prueba de Meta (28-nov-2026): el agente corre en Railway (proyecto `marvelous-luck`, raíz `/agente`, despliegue automático desde `main`; salud en `/salud`, política provisional en `/privacidad`). El mensaje "Hola" desde el celular de Nicole llega y el agente responde. App de Meta "Ortopedia HS Mensajes" publicada.
- Causa del problema de entrega: la cuenta de WhatsApp de prueba solo estaba conectada a una app interna de Meta; se conectó a nuestra app con `POST /{WABA}/subscribed_apps`. Con un número real hay que verificar que la cuenta quede suscrita a la app. Un 400 con HTML de la API suele indicar una clave `WHATSAPP_TOKEN` mal pegada.
- Número oficial activo (30-nov-2026): +56 9 8235 6035 registrado en la cuenta de WhatsApp Business "Ortopedia Humberto Salazar" (cuenta 1573307271510635, ID del número 1459355657265384), con webhooks suscritos y token permanente de usuario del sistema (`agente-whatsapp`, sin vencimiento) pegado por Nicole en Railway. Sitio web registrado en Meta: Instagram del taller (editable luego en WhatsApp Manager). Respuestas verificadas por Nicole.
- Falta (Nicole): saldo en la cuenta de la API de Claude; pasar Railway al plan Hobby (~US$5/mes) cuando termine la prueba; verificación del negocio y aprobación del nombre visible en Meta; revisión de abogado del aviso de privacidad (`agente/textos.js`) y de la política (`agente/privacidad.html`); definir `NUMERO_EQUIPO` para avisar derivaciones.
- No probado contra Meta ni Claude reales (el entorno cloud bloquea graph.facebook.com). Nada desplegado ni gasto.
- Nota: el hosting del agente podría servir también para el ejecutor de Instagram (hoy en GitHub Actions); decisión pendiente.

## Higgsfield y agente de Instagram (3-dic-2026)
- Capacidades del conector verificadas, skills oficiales revisadas y descartadas (exigen CLI e inicio de sesión aparte, no sirven en GitHub Actions). Ver `docs/higgsfield-capacidades.md` y la guía de selección automática en `docs/direccion-creativa.md`.
- Saldo de Higgsfield: 10 créditos; un video de 8 s cuesta 20 a 56. No se generó nada. Falta (Nicole): créditos o tope mensual, y fotos o videos reales del taller.
