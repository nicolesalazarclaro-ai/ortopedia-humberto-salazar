# Producción audiovisual con Higgsfield AI

Estado: plan de integración. El conector de Higgsfield aún no está conectado en este proyecto (verificado el 30-nov-2026). Nada de esto genera contenido de pago hasta que Nicole apruebe un presupuesto mensual.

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

## 8. Verificación de la conexión (pendiente)
Cuando aparezca el conector de Higgsfield: confirmar que conecta, qué plan y créditos muestra, qué modelos y costos por generación expone, si permite exportar con una URL pública estable, y registrar el resultado en `ESTADO-ACTUAL.md`. No se generará nada para probar.

## 9. Decisiones que necesita de Nicole
1. Conectar el conector de Higgsfield.
2. Presupuesto mensual y tope por pieza.
3. Dónde se guardan los archivos (almacenamiento de Higgsfield o carpeta de Drive).
4. Fotos y videos reales del taller (la mejor materia prima para animar).
5. Aprobar la extensión del publicador para Reels e historias.
