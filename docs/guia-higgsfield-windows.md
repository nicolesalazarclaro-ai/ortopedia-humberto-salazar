# Guía para instalar Higgsfield en Windows

Para: Nicole. Tiempo: unos 10 minutos. No gasta créditos y no toca los hooks ni la memoria de Claude.
Revisada el 30-nov-2026 contra las guías oficiales de `higgsfield-ai/cli` y `higgsfield-ai/skills`. El detalle técnico está en `docs/produccion-audiovisual.md`, sección 10.

Todos los comandos se escriben en **PowerShell** (abre el menú Inicio, escribe "PowerShell" y presiona Enter). Copia cada comando, pégalo y presiona Enter.

## Paso 0. Revisar que tengas Node y Git
```
node --version
git --version
```
- Si ambos muestran un número de versión, sigue al paso 1.
- Si dice que no reconoce el comando, instala lo que falte desde la página oficial (nodejs.org o git-scm.com), cierra y abre PowerShell, y repite.

## Paso 1. Instalar la CLI de Higgsfield
```
npm install -g @higgsfield/cli
```
Es la vía que su guía oficial indica para Windows. Luego comprueba:
```
higgsfield version
```
Debe mostrar un número de versión. No pide contraseña de administrador.

## Paso 2. Iniciar sesión (lo haces tú)
```
higgsfield auth login
```
Se abre el navegador. Entra con la misma cuenta de Higgsfield que ya conectaste a Claude y acepta. No escribas ni compartas ninguna contraseña en el chat.

## Paso 3. Comprobar saldo (solo lectura)
```
higgsfield account
```
Debe mostrar tu plan y tus créditos (esperamos plan Ultra y 10 créditos). Si el comando pide un subcomando, prueba `higgsfield account status`, o `higgsfield account --help` para ver las opciones. Pégame lo que muestre.

## Paso 4. Instalar las skills en la carpeta de skills de Claude
El instalador oficial (`./setup`) es para Mac y Linux, así que en Windows se copian las carpetas a mano. Estos comandos solo copian archivos y no cambian ninguna configuración:
```
git clone --depth 1 https://github.com/higgsfield-ai/skills.git "$env:USERPROFILE\higgsfield-skills"
$origen = "$env:USERPROFILE\higgsfield-skills"
$destino = "$env:USERPROFILE\.claude\skills"
New-Item -ItemType Directory -Force $destino | Out-Null
foreach ($s in "higgsfield-generate","higgsfield-soul-id","higgsfield-product-photoshoot","higgsfield-brandkit","higgsfield-marketplace-cards","higgsfield-websites","higgsfield-faceless-video","higgsfield-video-explainer","higgsfield-youtube-thumbnail") { Copy-Item -Recurse -Force "$origen\$s" "$destino\$s" }
```
Comprueba que quedaron las 9 carpetas:
```
Get-ChildItem "$env:USERPROFILE\.claude\skills" | Where-Object Name -like "higgsfield-*" | Select-Object Name
```

## Paso 5. Reiniciar y avisar
Cierra y vuelve a abrir la aplicación de Claude. Luego escríbeme en este chat: "listo". Yo verifico que las skills aparezcan y te cuento qué falta.

## Qué NO hacer
- No ejecutes `higgsfield generate create …`: esa orden genera contenido y gasta créditos. La guía oficial la sugiere como prueba, pero la omitimos.
- No copies archivos dentro de `.claude\settings.json` ni toques la carpeta de hooks o de memoria.
- No pegues tokens, claves ni contraseñas en el chat.

## Si algo falla
- "higgsfield no se reconoce": cierra y abre PowerShell; si sigue igual, pégame el error de `npm install -g @higgsfield/cli`.
- "Session expired" o "Not authenticated": repite el paso 2.
- Las skills no aparecen tras reiniciar: puede que la aplicación de escritorio las lea de otra carpeta. Avísame y lo resolvemos.
