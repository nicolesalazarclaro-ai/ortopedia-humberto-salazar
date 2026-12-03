# Producción audiovisual con Higgsfield AI

Estado: conector conectado y verificado el 30-nov-2026 (ver sección 8). Nada de esto genera contenido de pago hasta que Nicole apruebe un presupuesto mensual.

## 1. Principio: un solo agente de Instagram
No se crea otro agente. El agente de Instagram existente (cola `instagram/cola.json`, `instagram/publicador.py`, workflow `.github/workflows/instagram.yml`) gana una capacidad nueva: producir video con Higgsfield y publicarlo por la misma API oficial y el mismo flujo de aprobación. Las reglas de contenido y salud de `CLAUDE.md` y de `docs/instagram-publicacion.md` se aplican igual a video.

## 2. Capacidades nuevas
| Capacidad | Uso | Formato |
|---|---|---|
| Reels cinematográficos | Taller, proceso de fabricación, producto terminado | 9:16, 15 a 30 s |
| Video de producto | Corsé, plantillas, calzado, sobre fondo neutro | 9:16 y 1:1, 8 a 15 s |
| Contenido educativo | "Cómo se toma una medida", "qué es una indicación" (sin afirmaciones de salud) | 9:16, 20 a 45 s |
| Historias | Avisos, cotización, preguntas frecuentes | 9:16, 5 a 15 s |
| Creativos para Meta Ads | Variantes cortas del mismo material | 9:16, 4:5, 1:1 |
| Animación de fotografías | Movimiento sutil sobre fotos reales de Nicole | 9:16 |
| Storytelling de marca | Historia familiar, más de 40 años (solo con datos que entregue Nicole) | 9:16 |

## 3. Reglas de marca y contenido (obligatorias)
- Identidad V5.1: azul tinta #193344, verde WhatsApp #22724C, verde salvia #496557, gris #52636A, papel #F1F3F0. Fraunces (títulos) y Figtree (texto).
- Prioridad a fotos y videos reales del taller. Todo lo generado por IA va rotulado "Imagen ilustrativa" o "Video ilustrativo" y nunca simula ser el taller, el fundador ni clientes.
- Sin rostros de pacientes ni personas que simulen serlo, sin antes y después, sin testimonios, sin cifras ni plazos inventados.
- Sin afirmaciones de salud ni promesas de curación; aviso de "no reemplaza la evaluación de un profesional de la salud".
- Los textos hablan del producto, no de la condición de la persona.
- Todo dato del negocio debe venir de Nicole (memoria empresarial: `CLAUDE.md`, `ESTADO-ACTUAL.md` y lo que ella entregue). Si falta, `[PENDIENTE: …]`.

## 4. Flujo de producción
1. Idea en el calendario editorial (campo `idea_visual` de la pieza en la cola).
2. Guion y plan de tomas (texto, sin gastar créditos) para aprobación de Nicole.
3. Prueba barata: un borrador corto y de baja resolución, solo si hay presupuesto aprobado.
4. Aprobación de Nicole del video final.
5. Alojamiento del archivo en una URL pública https (requisito de la API de Instagram) y registro en el catálogo.
6. Cola de publicación con la misma aprobación sellada y publicación por GitHub Actions.

## 5. Presupuesto y control de créditos
- Regla firme: sin presupuesto mensual aprobado por Nicole, no se genera nada de pago. Solo se preparan guiones, planes y estructura.
- Propuesta para decidir: definir un tope mensual en créditos o pesos (monto lo fija Nicole), con un máximo por pieza, y avisar al 80 % del consumo.
- Ahorro de créditos: un guion aprobado antes de generar, pruebas de baja resolución, reutilizar una toma para varios formatos y no regenerar si basta recortar o reencuadrar.
- Cada generación se anota en el catálogo con su costo para poder auditar el gasto.
- Ahorro de tokens: guiones breves, plantillas de prompt reutilizables en `recursos/audiovisual/prompts/` y no repetir contexto de marca (se referencia esta guía).

## 6. Organización de recursos (reutilizables por un proyecto de Meta Ads)
En el repositorio solo van metadatos y prompts, no los videos (pesan demasiado). Los archivos viven en el almacenamiento de Higgsfield o en una carpeta de Drive que Nicole apruebe.
```
recursos/audiovisual/
  README.md          Reglas de uso y convención de nombres.
  catalogo.json      Un registro por recurso (id, tipo, formato, estado, aprobado, costo, URL, derechos).
  prompts/           Prompts probados y reutilizables.
  guiones/           Guiones y planes de tomas aprobados.
```
Convención de nombre: `AAAA-MM-DD_tipo_producto_formato_vN` (por ejemplo `2026-12-05_reel_corse_9x16_v1`).
Campos mínimos del catálogo: `id`, `tipo`, `producto`, `formato`, `duracion_s`, `origen` (real o ilustrativo), `estado` (idea, guion, aprobado, producido, publicado), `aprobado_por`, `url`, `costo_creditos`, `usos` (orgánico, anuncios), `derechos`.
Los recursos aprobados para anuncios se marcan `usos: ["anuncios"]` para que el proyecto de Meta Ads los tome desde el catálogo sin rehacer nada.

## 7. Integración técnica con Instagram
Hoy el publicador solo maneja `tipo: IMAGEN`. Falta, con aprobación de Nicole:
- Agregar `REELS` (campo `video_url`, `media_type=REELS`) e `HISTORIA` (`media_type=STORIES`) al publicador y al validador, con pruebas.
- Revisar el límite de 24 h de publicaciones y la espera del procesamiento de video antes de `media_publish`.
- Mantener el sello de aprobación y el registro en la rama `registro-publicaciones`.
- Evitar duplicar configuración: mismo workflow, mismos secretos, misma cola.
Limitación conocida: el entorno en la nube bloquea `graph.facebook.com` y las descargas de archivos; el publicador corre en GitHub Actions, que sí tiene salida.

## 8. Conexión con Higgsfield (verificada el 30-nov-2026)
- Servidor: `https://mcp.higgsfield.ai/mcp`, agregado por Nicole como conector personalizado.
- Plan Ultra, 10 créditos disponibles al momento de la verificación, un solo espacio de trabajo privado (id `3959025a-523a-47e9-a1db-75f646b06196`, Nicole como propietaria).
- Se verificó solo con consultas de cuenta y saldo, sin generar nada. La consulta la hizo la sesión del coordinador; la sesión del agente de Instagram aún no tiene cargadas las herramientas de Higgsfield, así que las estimaciones de costo se piden al coordinador (modelo y duración) y la generación real espera a que haya presupuesto y herramientas cargadas.
- Verificado el 3-dic-2026 con las herramientas cargadas: modelos, costos y saldo (10 créditos, insuficiente para un clip de 8 s). Detalle en `docs/higgsfield-capacidades.md`.
- Pendiente de verificar: si el archivo exportado tiene una URL pública estable, y formatos de salida.

## 9. Decisiones que necesita de Nicole
1. Conectar el conector de Higgsfield.
2. Presupuesto mensual y tope por pieza.
3. Dónde se guardan los archivos (almacenamiento de Higgsfield o carpeta de Drive).
4. Fotos y videos reales del taller (la mejor materia prima para animar).
5. Aprobar la extensión del publicador para Reels e historias.

## 10. Skills oficiales de Higgsfield (revisadas el 30-nov y el 3-dic-2026, sin instalar)
> Actualización 3-dic-2026: decisión final de no instalarlas y usar solo el conector MCP; capacidades verificadas y costos en `docs/higgsfield-capacidades.md`; criterios de selección automática de modelos, cámara, luz y guion en `docs/direccion-creativa.md`.

Fuente: `github.com/higgsfield-ai/skills` (licencia MIT, versión 0.14.0). Se revisó el código del instalador sin ejecutarlo.

**Qué son.** Nueve skills que guían a un agente para manejar la CLI `higgsfield`. No usan el conector MCP que ya está conectado: necesitan la CLI instalada y una sesión iniciada con `higgsfield auth login` (abre el navegador; la hace Nicole).

| Skill | Para qué sirve en nuestro agente |
|---|---|
| `higgsfield-generate` | Imagen, video y audio con más de 30 modelos, más Marketing Studio (anuncios de marca) y Virality Predictor. Es la skill central. |
| `higgsfield-product-photoshoot` | Fotografía de producto de calidad de marca. Solo con fotos reales del producto como entrada. |
| `higgsfield-faceless-video` | Videos narrados y explicativos sin rostro (contenido educativo). |
| `higgsfield-brandkit` | Identidad visual y brandbook. Ya tenemos identidad V5.1; solo para contrastar, no para reemplazar. |
| `higgsfield-soul-id` | Entrena un personaje con rostro reutilizable. No se usa: no se simulan personas ni clientes. |
| `higgsfield-marketplace-cards`, `higgsfield-websites`, `higgsfield-youtube-thumbnail`, `higgsfield-video-explainer` | Fuera del alcance actual. |

**Qué hace el instalador (`./setup`).** Instala la CLI con `curl … | sh` si falta, verifica la sesión y enlaza las skills dentro de `~/.claude/skills`. No toca hooks, configuración ni memoria del agente.

**Compatibilidad con Windows.** Las guías del paquete no mencionan Windows y `setup` es un script bash. La CLI documenta una sola vía multiplataforma: `npm install -g @higgsfield/cli`. Falta confirmar que funcione en el equipo de Nicole.

**Estado.** No instalado. El equipo de Nicole no estaba conectado a esta sesión y en la nube la instalación se perdería al cerrarse y no podría iniciar sesión en el navegador. Para instalar sin repetir configuración: CLI con npm, login hecho por Nicole y skills en su carpeta de skills de Claude. Se omite la prueba de generación que sugiere la guía (`generate create z_image`), porque gasta créditos.

**Reglas de uso en el agente de Instagram.**
- Selección de skill y modelo: Marketing Studio para anuncios, `higgsfield-generate` para reels y animación de fotos reales, `higgsfield-faceless-video` para educativo, `higgsfield-product-photoshoot` para fotos de producto reales.
- Antes de cada generación: estimar el costo, anotar el saldo y pedir autorización de Nicole mientras no haya presupuesto mensual.
- Virality Predictor se usa para puntuar borradores antes de gastar créditos en producción, si su consumo es gratis o está dentro del presupuesto (por confirmar).
- Todo contenido generado con IA va rotulado como ilustrativo y respeta las reglas de salud de `CLAUDE.md`.
