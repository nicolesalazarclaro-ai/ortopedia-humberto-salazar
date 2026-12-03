# Capacidades de Higgsfield registradas para el agente de Instagram

Verificado el 3-dic-2026 con las herramientas del conector MCP ya conectado (`https://mcp.higgsfield.ai/mcp`). Solo se hicieron consultas de lectura y estimaciones de costo: no se generó nada y no se gastó ningún crédito.

## 1. Estado de la cuenta
- Plan Ultra. Saldo al verificar: **10 créditos**. Una generación de video de 8 s cuesta entre 20 y 56 créditos (ver sección 4), así que **hoy no alcanza ni para un clip**. Antes de producir hay que cargar créditos o esperar la renovación del plan; no se gasta dinero extra sin que Nicole lo autorice.
- Una generación gratuita disponible (2 cupos) solo para el modelo `cameo` (reemplazar personas de un video por personas de fotos). No se usa: contradice la regla de no simular personas ni clientes.
- Sin cupo "unlim" disponible hoy.

## 2. Qué puede hacer el conector
| Familia | Herramientas | Uso en el agente |
|---|---|---|
| Video | `generate_video`, `generate_video_batch`, `estimate_video_cost` | Reels, historias, animar fotos reales. 68 modelos (ver sección 3). |
| Imagen | `generate_image`, `generate_image_batch`, `estimate_image_cost`, `upscale_image`, `outpaint_image`, `reframe` | Portadas, carruseles, fotos de producto ilustrativas. |
| Audio | `generate_audio`, `estimate_audio_cost`, `search_sound_effects`, `list_voices`, `separate_stems`, `voice_change` | Música, efectos y locución. Voz clonada de terceros: no se usa. |
| Edición | `editing_room_*`, `video_analysis_*`, `upscale_video`, `reframe` | Montaje, cortes, subtítulos, reencuadre 9:16 / 4:5 / 1:1, mejorar resolución. |
| Presets | `get_presets` (Viral, Marketing Studio, Genjutsu, Katana, Soul), `execute_preset` | Efectos listos: empuje de cámara (`push-in`), `crane-reveal`, `whip-pan`, `macro-glide`, `product-spin`, `light-sweep`, `reel-cover`, etc. Los efectos de disfraz y monstruos (Halloween) no aplican. |
| Anuncios | `ads_studio_*` | Creativos para Meta Ads por producto. **Solo borradores**; ver sección 5. |
| Medición | `virality_predictor` | Puntúa un video terminado (gancho, atención, retención). Costo por confirmar antes de usarlo. |
| Otros | `apps_search` (app "Match Cut + Tracelab": cortes por coincidencia, seguimiento de objetos, estilos de video como VHS o CRT), `canvas_*`, `elements_*`, `media_*` (subir y confirmar archivos), proyectos y carpetas, `tiktok_*` | Orden de archivos en un proyecto de Higgsfield; `tiktok_*` no se usa. |
| Fuera de alcance | `website_*`, `deploy_website`, `gpu_*`, `generate_3d`, `build_ai_influencer`, `soul_train_wizard`, `meta_ads_*`, `participate_in_contest` | No se usan. Ver reglas en la sección 5. |

## 3. Modelos de video relevantes (de 68 disponibles)
| Modelo (`id`) | Para qué | Notas verificadas |
|---|---|---|
| `seedance_2_5` | Modelo por defecto: texto a video, imagen a video, continuidad entre planos, edición y extensión | 4 a 30 s, hasta 1080p (4k solo en `seedance_2_0`), audio nativo, borrador 480p (`draft: true`) que luego se finaliza sin repetir el costo completo, todas las proporciones. |
| `cinematic_studio_video_4_0` | Look de cine con control explícito de época, cámara, lente, apertura, ritmo, género, iluminación y paleta | 4 a 30 s, hasta 1080p. Los identificadores de cada control (`camera_lens_id`, `light_id`, etc.) se consultan al momento de generar; no se inventan. |
| `veo3_1` / `veo3_1_lite` | Realismo alto; la versión lite sirve para pruebas | Solo 16:9 y 9:16. |
| `kling3_0_turbo`, `kling4_0`, `kling_4_0_flash` | Pruebas rápidas y baratas de movimiento | `kling3_0_turbo` es el más económico de los cotizados. |
| `magi_2` | Bajo costo con audio nativo | Reglas de duración fijas según el modelo. |
| `marketing_studio_video`, `marketing_studio_v2_video` | Anuncios de producto listos para Reels | Solo con productos reales cargados. |
| `videoshop_relight`, `videoshop_camera_move`, `videoshop_edit` | Corregir un clip ya generado: cambiar la luz, cambiar el movimiento de cámara | Ahorran créditos frente a regenerar. |
| `hf_mult_motion_control`, `hf_mult_replace_object` | Transferir el movimiento de un video de referencia a una foto; reemplazar un objeto | Solo con material propio. |
| `topaz_video`, `video_upscale`, `fps_boost`, `reframe` | Mejorar y reencuadrar | Después de aprobar el borrador, nunca antes. |

Imagen: `gpt_image_2_6` (por defecto: fotos, texto en imagen, diseño), `soul_cinematic` y `cinematic_studio_2_5` (fotogramas de cine), `seedream_5_5` (editar una foto real sin tocar lo demás), `recraft_v4_1` (vectores, íconos). Audio: `seed_audio` (por defecto), `mirelo_text_to_audio` (efectos de sonido).

## 4. Costos cotizados (3-dic-2026, créditos, vertical 9:16)
| Configuración | Créditos |
|---|---|
| `seedance_2_5`, 8 s, 480p, borrador | 24 |
| `seedance_2_5`, 8 s, 720p | 56 |
| `seedance_2_5`, 15 s, 1080p | 240 |
| `cinematic_studio_video_4_0`, 8 s, 720p | 56 |
| `veo3_1`, 8 s | 32 |
| `magi_2`, 8 s | 20 |
| `kling3_0_turbo`, 5 s | 7,5 |

Los precios cambian: cotizar de nuevo con `estimate_video_cost` antes de cada generación. La cotización no consume créditos.

## 5. Reglas de uso (se suman a `CLAUDE.md` y a `docs/produccion-audiovisual.md`)
1. **Antes de gastar:** cotizar, comparar con el saldo (`balance`) y avisar a Nicole el costo exacto. Mientras no haya tope mensual fijado, cada generación de pago se avisa antes. Sin créditos suficientes no se genera.
2. **Una sola conexión:** se usa el conector que ya existe. No se agregan otros servicios ni cuentas, ni se contrata nada.
3. **Nunca anuncios ni dinero:** `ads_studio_generate` crea creativos y consume créditos; sin autorización expresa de Nicole no se usa. Las herramientas `meta_ads_*` de Higgsfield y las de Meta Ads no se usan para activar, promocionar ni impulsar nada.
4. **Contenido ilustrativo:** todo lo generado se rotula "Video ilustrativo" o "Imagen ilustrativa" y no simula ser el taller, el fundador ni clientes. Prioridad a las fotos y videos reales que entregue Nicole (los modelos con imagen de referencia los animan).
5. **Cero datos de salud en las herramientas:** nada de indicaciones médicas, diagnósticos ni fotos de pacientes en prompts, referencias ni nombres de proyecto.
6. **Nada de claves en archivos:** el conector se autentica desde la cuenta de Nicole; no hay token que guardar.

## 6. Skills oficiales (`github.com/higgsfield-ai/skills`, v0.14.0): decisión final
Revisadas de nuevo el 3-dic-2026 (README, INSTALL, INSTALL_FOR_AGENTS, `higgsfield-generate/SKILL.md` y su catálogo de modelos), sin ejecutar nada.

**No se instalan.** Motivos:
- Son instrucciones para manejar la CLI `higgsfield`, no el conector MCP. Exigen instalar esa CLI con `curl … | sh` (pide `sudo` o instala en `~/.local`) y luego `higgsfield auth login`, que abre el navegador. Eso sería una **segunda conexión** a la misma cuenta, justo lo que Nicole pidió evitar.
- El agente de Instagram publica desde GitHub Actions y trabaja en sesiones en la nube efímeras: ahí no hay navegador para ese inicio de sesión y la instalación se perdería al cerrar la sesión.
- Todo lo útil que traen ya existe como herramienta del conector (selección de modelos, Marketing Studio, Virality Predictor), así que su aporte real es de conocimiento. Ese conocimiento está resumido y adaptado a nuestras reglas en `docs/direccion-creativa.md`.
- Algunas reglas de esas skills chocan con las nuestras: "no estimar costos" y "preferir el modelo de mayor calidad por defecto" (aquí es obligatorio cotizar), y `higgsfield-soul-id` (personajes con rostro) está prohibido por la regla de no simular personas.

**Si más adelante Nicole quiere instalarlas** (con la CLI por npm, login hecho por ella y en su computador): ver `docs/guia-higgsfield-windows.md`. Seguirían sin servir para el publicador en Actions.
