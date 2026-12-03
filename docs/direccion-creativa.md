# Dirección creativa del agente de Instagram

Guía para que el agente elija solo el modelo, la cámara, la luz, los efectos y la estructura de cada pieza audiovisual. Complementa `docs/produccion-audiovisual.md` (flujo y presupuesto) y `docs/higgsfield-capacidades.md` (qué puede hacer el conector). Las reglas de `CLAUDE.md` mandan sobre todo lo de aquí.

## 0. Límites que no se negocian
- Producto, no condición de salud: los videos y textos hablan del corsé, la plantilla o el calzado, nunca de la dolencia de la persona. Sin promesas de cura, diagnósticos, antes y después, testimonios ni cifras inventadas.
- Todo lo generado con IA se rotula "Video ilustrativo" o "Imagen ilustrativa" (`imagen_ilustrativa: true` en la cola) y no simula ser el taller, el fundador ni clientes. Sin rostros de pacientes.
- Datos del negocio solo los que entregó Nicole: taller familiar, más de 40 años de experiencia, hospitalario, fundador Humberto Salazar. Lo demás va como `[PENDIENTE: …]`.
- Cierre de toda pieza con llamado: **"Pincha WhatsApp y te atenderá un profesional"** (los enlaces del pie de foto no son clicables; en historias se usa el adhesivo de enlace si Nicole lo habilita) y lema **"+40 años de experiencia"**. Aviso: la página no reemplaza la evaluación de un profesional de la salud.
- Cotizar y avisar el costo antes de cada generación de pago (sección 8).

## 1. Cómo decide el agente (árbol de decisión)
1. **Objetivo de la pieza:** atraer (alcance), conectar (historia) o convertir (cotización).
2. **Material disponible:** ¿hay foto o video real de Nicole? Si sí, se anima eso (imagen a video). Si no, escena ilustrativa de objeto o ambiente, nunca de personas que simulen ser del taller.
3. **Formato:** Reel 9:16 de 8 a 15 s por defecto; historia 9:16 de 5 a 8 s; producto 1:1 o 4:5 si va al feed.
4. **Modelo** (sección 2) → **cámara** (3) → **luz** (4) → **efecto** (5) → **guion** (6 y 7).
5. **Borrador barato, luego final:** primero guion aprobado; después un borrador de baja resolución; solo con la aprobación de Nicole se finaliza.

## 2. Selección de modelo
| Necesidad | Modelo | Por qué |
|---|---|---|
| Opción general (reel, animar foto real, continuidad entre planos) | `seedance_2_5` | Mejor equilibrio; el modo borrador 480p (`draft`) se finaliza después. |
| Look de cine con control fino de cámara, lente, luz, época y ritmo | `cinematic_studio_video_4_0` | Trae controles explícitos; usarlo cuando la pieza es la "estrella" (corsé, storytelling). |
| Prueba rápida de una idea | `kling3_0_turbo` (≈7,5 créditos por 5 s) o `magi_2` | Baratos; sirven para validar movimiento antes de gastar en el modelo final. |
| Realismo de producto en 16:9 o 9:16 | `veo3_1_lite` para probar, `veo3_1` para el final | Solo dos proporciones. |
| Cambiar la luz o la cámara de un clip que ya gustó | `videoshop_relight`, `videoshop_camera_move` | Evita regenerar todo. |
| Efecto de movimiento listo (giro, barrido de luz, empuje) | Presets de `get_presets` (`product-spin`, `light-sweep`, `push-in`, `crane-reveal`, `macro-glide`, `whip-pan`) | Resultado predecible, menos pruebas. |
| Anuncio de producto ya armado | `marketing_studio_video` | Solo con productos reales cargados y con autorización. |
| Mejorar después de aprobar | `video_upscale` / `topaz_video`, `reframe` | Nunca antes de la aprobación. |
| Fotos fijas, portadas, texto en imagen | `gpt_image_2_6`; `reel-cover` para portada de Reel | Texto legible en español. |
| Música y efectos | `seed_audio`; `search_sound_effects` | Una pista sobria; sin voz clonada de terceros. |

## 3. Movimientos de cámara
| Intención | Movimiento | Dónde usarlo |
|---|---|---|
| Revelar el producto | Grúa ascendente (`crane-reveal`) o retroceso (`pull-back`) | Apertura de un reel de corsé. |
| Dar importancia | Empuje lento (`push-in`) | Cierre sobre el producto y el llamado. |
| Mostrar el trabajo manual | Macro con deslizamiento (`macro-glide`), foco corto sobre costuras, cuero, velcro, moldeado | Proceso de fabricación. |
| Mostrar el volumen del producto | Giro de 180° o 360° (`half-turn`, `product-spin`) sobre fondo neutro | Plantillas, calzado, férulas. |
| Ritmo e impacto en el gancho | Barrido rápido (`whip-pan`) o corte por coincidencia (app Match Cut) | Primeros 2 segundos. |
| Calma y confianza | Cámara fija o paneo muy lento | Mensajes de experiencia y taller. |
Evitar sacudidas, zooms agresivos y cambios de plano cada segundo: el producto debe verse limpio.

## 4. Iluminación
| Mensaje | Luz | Paleta |
|---|---|---|
| Premium y limpio (producto) | Luz suave y difusa desde arriba y adelante, sombras largas y suaves | Papel #F1F3F0, azul tinta #193344 |
| Calidez familiar del taller | Luz cálida lateral, tipo ventana, con partículas de polvo en el aire | Tonos madera y cuero; acento verde salvia #496557 |
| Dramatismo medido (reveal) | Luz de contorno trasera con relleno frontal tenue | Azul tinta de fondo |
| Detalle artesanal | Luz rasante que resalta texturas y costuras | Neutros |
Con `cinematic_studio_video_4_0` se elige un esquema preestablecido o se coloca una luz principal personalizada (dirección, brillo, difusión). Con otros modelos va escrito en el prompt.

## 5. Efectos y técnicas permitidas
- **Sí:** barrido de luz sobre el producto, rotación en gravedad cero, partículas suaves, transición oscuridad a luz cálida (`sunrise-pass`), texto en pantalla con la paleta V5.1, cámara lenta en el gesto de fabricar, corte por coincidencia entre una herramienta y el producto terminado.
- **No:** transformaciones de personas, disfraces, monstruos, "antes y después" del cuerpo, estetoscopios o batas que simulen un profesional real, pacientes, números o plazos en pantalla que no entregó Nicole.
- Subtítulos siempre en español de Chile, grandes y con contraste AA; muchas personas ven los videos sin sonido, así que el mensaje debe entenderse leyendo.

## 6. Estructura de un reel que retiene (producto, no salud)
| Tiempo | Qué muestra | Ejemplo para corsés a medida |
|---|---|---|
| 0 a 2 s: **gancho** | Una imagen o pregunta sobre el producto que haga detener el dedo | "Un corsé hecho a tu medida empieza así." (manos tomando una medida, ilustrativo) |
| 2 a 8 s: **desarrollo** | El proceso o el detalle más distintivo | Moldeado, costuras, ajuste; "hecho en Chile, a mano" solo si Nicole lo confirma |
| 8 a 12 s: **prueba de confianza** | Experiencia comprobable | "+40 años de experiencia" y trayectoria hospitalaria (dato de Nicole) |
| 12 a 15 s: **cierre** | Producto limpio + llamado | "Pincha WhatsApp y te atenderá un profesional." |
Ganchos válidos (probar de a uno por pieza): pregunta sobre el producto, "así se hace" (proceso), "esto hacemos distinto" (a medida vs. de serie, sin comparar con marcas ni afirmar resultados), detalle inesperado (zoom a la costura). Ganchos prohibidos: miedo, dolor, culpa, promesas.

## 7. Storytelling emocional sin inventar
La emoción sale del oficio, no de la enfermedad: manos que trabajan, herramientas de décadas, un taller que pasa de padre a hijos. Solo se usan hechos entregados por Nicole (fundador Humberto Salazar, empresa familiar, más de 40 años, experiencia hospitalaria). Cuando falta una anécdota, el guion lleva `[PENDIENTE: …]` y se le pregunta a Nicole; no se inventan fechas, lugares ni frases de clientes. Una serie de tres piezas funciona bien: el oficio, el producto estrella, el llamado a cotizar.

## 8. Publicidad orientada a conversión
- Un reel o historia = un solo llamado: cotizar por WhatsApp. El prellenado de WhatsApp habla del producto ("Hola, quiero cotizar un corsé a medida"), nunca de la condición de la persona.
- Variantes para probar de forma orgánica: dos ganchos distintos con el mismo cuerpo del video; cambiar solo el primer plano y reutilizar el resto (se ahorran créditos).
- Antes de producir: puntuar el borrador con `virality_predictor` si su costo está dentro del presupuesto. Después de publicar, comparar alcance y clics a WhatsApp por pieza, sin eventos con datos de salud.
- Meta Ads: los recursos aprobados se marcan `usos: ["anuncios"]` en `recursos/audiovisual/catalogo.json`. **Activar anuncios, impulsar publicaciones o gastar en pauta requiere la autorización expresa de Nicole**; el agente solo deja el material listo.

## 9. Plantilla de prompt (reutilizable)
```
[Plano y movimiento: ej. plano cerrado, empuje lento] de [objeto: corsé ortopédico a medida de color neutro]
sobre [superficie: mesa de madera de taller], [luz: luz cálida lateral de ventana, sombras suaves],
[detalle: costuras y velcro en foco], paleta azul tinta y papel, estilo documental premium,
sin personas, sin texto, sin logotipos de terceros, 9:16, [duración] s, audio ambiente suave.
```
Guardar en `recursos/audiovisual/prompts/` solo los prompts que dieron buen resultado, junto con el modelo, la duración y el costo.

## 10. Rutina de cada pieza (checklist del agente)
1. Guion y plan de tomas aprobados (texto, sin gasto).
2. Modelo, cámara, luz y efecto elegidos con esta guía; costo cotizado con `estimate_video_cost`; saldo revisado con `balance`.
3. Aviso a Nicole con el costo exacto; generación de un borrador barato solo si el saldo alcanza.
4. Aprobación de Nicole; finalizar o mejorar solo lo aprobado.
5. Rótulo ilustrativo, hosting en URL pública https, registro en `catalogo.json` con costo y derechos.
6. Cola de publicación con aprobación sellada y publicación por GitHub Actions.
