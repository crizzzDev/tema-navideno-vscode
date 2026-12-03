# Nieve Nocturna: guía de desarrollo

Esta guía es para ti (o para quien siga editando la extensión). El `README.md` es para quien la usa.

## 1. Cómo funciona

VS Code no deja que una extensión dibuje sobre su interfaz, así que la nieve se hace con un truco:

1. **`extension.js`** (corre dentro de VS Code) agrega una etiqueta `<script>` al archivo `workbench.html` de la instalación de VS Code, entre dos marcas: `<!-- NIEVE-NOCTURNA-BEGIN -->` y `<!-- NIEVE-NOCTURNA-END -->`.
2. Ese script es **`media/snow.js`**, que corre dentro de la ventana de VS Code. Crea un `<canvas>` a pantalla completa con `pointer-events: none` (deja pasar todos los clics) y dibuja encima toda la animación.
3. La ruta del script usa `vscode-file://vscode-app/<ruta>`, que es el protocolo que VS Code permite. Un `file://` sería bloqueado por su política de seguridad.
4. Como `snow.js` vive en la ventana y `extension.js` en otro proceso, **no pueden hablarse directamente**. El canal es el archivo `media/control.json`: la extensión lo reescribe con los ajustes y comandos, y `snow.js` lo lee cada 1,5 segundos con `fetch`. No uses una etiqueta `<script>` nueva: VS Code exige Trusted Types y la bloquea. Por eso los ajustes se aplican en vivo, sin recargar.
5. Los comandos (sacudir nieve) viajan por ese mismo archivo con un contador (`cmdSeq`): `snow.js` ejecuta la orden solo cuando el contador sube.
6. La extensión también actualiza la suma de control de `workbench.html` en `product.json` para evitar el aviso de "instalación corrupta". Si falla, el aviso sale, pero no afecta nada.
7. Si VS Code se actualiza y borra la inyección, `activate()` la repone y avisa para recargar.

## 2. Mapa de archivos

| Archivo | Para qué sirve |
|---|---|
| `package.json` | Manifiesto: tema, comandos y ajustes que ve el usuario. |
| `extension.js` | Inyección en `workbench.html`, comandos, escritura de `control.json`. |
| `media/snow.js` | **Toda la animación**: nieve, muñecos, pino, luces, bolitas. |
| `media/control.json` | Lo reescribe la extensión. Valores iniciales por defecto. |
| `themes/nieve-nocturna-color-theme.json` | Colores de la interfaz y del código. |
| `tools/pack.py` | Genera el `.vsix` en `dist/`. No necesita `vsce` ni internet. |
| `tools/build_preview.py` | Genera una página HTML de preview con el mismo `snow.js`. |
| `tools/smoke-test.js` | Prueba automática con un DOM simulado (Node.js). |
| `LEEME` / `README.md` | Instrucciones para el usuario final. |

## 3. Flujo de trabajo

**Cambiar la animación (lo más frecuente):**
1. Edita `media/snow.js`.
2. Pruébalo rápido: `python3 tools/build_preview.py` y abre `dist/nieve-nocturna-preview.html` en el navegador. Tiene panel de ajustes y no exige Alt.
3. Corre las pruebas: `node tools/smoke-test.js` (necesita Node.js; debe imprimir solo líneas `OK`).
4. Para verlo en VS Code sin reinstalar: copia el `snow.js` editado a la carpeta de la extensión instalada y ejecuta **Developer: Reload Window**.
   - Mac/Linux: `~/.vscode/extensions/tercer-canal.nieve-nocturna-<versión>/media/`
   - Windows: `%USERPROFILE%\.vscode\extensions\tercer-canal.nieve-nocturna-<versión>\media\`

**Sacar una versión nueva:**
1. Sube `version` en `package.json`.
2. `python3 tools/pack.py` → deja `dist/nieve-nocturna-<versión>.vsix`.
3. Instálalo en VS Code (Extensiones → `...` → Instalar desde VSIX) y recarga la ventana. La extensión detecta la nueva carpeta y reinstala la inyección sola.

Alternativa oficial: `npx @vscode/vsce package` (requiere internet).

## 4. Dónde cambiar cada cosa

**En `media/snow.js`** (busca el nombre de la constante):

| Quiero cambiar... | Busca |
|---|---|
| Altura máxima de la capa de nieve | `MAXH` |
| Densidad de la nieve de referencia | `REF` y el ajuste `cantidad` |
| Tamaño, velocidad y transparencia de cada capa de copos | función `mk` (capas 0, 1 y 2) y `SWAY`, `WF` |
| Rapidez con que se acumula la nieve | `land` (el factor `4.4`) |
| Fotogramas por segundo | `busy ? 14 : 33` en `frame` (60 con movimiento, 30 en reposo) |
| Resolución del lienzo | `Math.min(devicePixelRatio, 1.5)` en `measure` |
| Colores y tamaño de las bombillas | `BC` y `BS` |
| Largo y forma del cable de luces | `drawLights` (`x0`, `y1`, el `.29` es la caída) |
| Cuánto se columpian las bombillas | `drawLights`: impulso del mouse (`.0024`), resorte (`-24`, `1.7`) |
| Tamaño máximo de bolas y muñecos | `Math.min(15, ...)` en el estado `grow` |
| Máximo de muñecos | `men.length < 6` (cada muñeco usa 2 bolas) |
| Clics para tumbar el pino | `need` en `newPine` (4 o 5) |
| Dibujo de muñecos, sombreros y pino | `dress`, `dressBody`, `drawSprout`, `drawPine` |
| Franja donde se puede jugar | `inZone` |
| Altura sobre otras capas de VS Code | `z-index:1000` en `boot` |

**Colores del tema:** `themes/nieve-nocturna-color-theme.json`. Los colores del código vienen de la captura de Monokai Vibrant: cian `#67cde1`, rojo `#e75156`, verde `#a1f54e`, azul `#4d9ddd`, amarillo `#f7d862`, morado `#d179c8`, comentarios `#7d8390` (más claro que el original, para que se lean), blanco `#f8f8f0`. Para ver qué regla afecta un texto: **Developer: Inspect Editor Tokens and Scopes**.

**Agregar un ajuste nuevo** (3 lugares, siempre):
1. `package.json` → `contributes.configuration.properties`.
2. `extension.js` → función `writeCtrl` (agrega el valor al objeto `data`).
3. `snow.js` → objeto `cfg` y la lista de claves en `apply`.

**Agregar un comando nuevo:**
1. `package.json` → `contributes.commands`.
2. `extension.js` → `reg('nieveNocturna.nombre', ...)` que llame `writeCtrl('orden')`.
3. `snow.js` → en `apply`, ejecuta algo cuando `c.cmd === 'orden'`.

## 5. Lecciones de rendimiento

- **Evita `shadowBlur` en cada cuadro.** Era la causa del lag con las luces. Las bombillas son sprites prerenderizados (`bulbSprite`) y solo se pegan.
- **La animación se acelera a 60 fps solo cuando hay movimiento rápido** (bolita en vuelo, ráfaga, copitos, bombillas moviéndose) y baja a 30 fps en reposo. Los efectos que dependían de los cuadros se normalizan con `k30 = dt * 30`; si agregas uno nuevo, no lo cuentes "por cuadro".
- La animación se detiene sola cuando la ventana no se ve (minimizada o tapada) y se apaga si el sistema pide movimiento reducido.
- Los copos cercanos usan un sprite difuminado, no filtros.

## 6. Limitaciones conocidas

- Modifica un archivo interno de VS Code; no es un método oficial. Una actualización de VS Code puede borrarlo (la extensión lo repone y avisa).
- Necesita permiso de escritura en la carpeta de instalación de VS Code. Mensajes y soluciones en el README.
- Solo funciona en la ventana de escritorio local de VS Code, no en VS Code Web ni Codespaces.
- `Alt + clic` también llega al editor (multicursor). Por eso las bolitas se pueden apagar con el ajuste `lanzarBolas`.
- Los colores de los muñecos y del pino son fijos; la nieve sí se adapta a un tema claro.

## 7. Si algo sale mal

- **Quitar todo:** comando *Nieve Nocturna: Restaurar VS Code*.
- **Manual:** junto a `workbench.html` y `product.json` quedan copias `.nieve-bak` con el original. Se restauran copiándolas sobre el archivo.
- **No aparece la nieve:** ejecuta *Activar nieve*, recarga la ventana y revisa que el ajuste del sistema "reducir movimiento" no esté activo.
- **Consola de errores:** *Developer: Toggle Developer Tools* → pestaña Console.

## 8. Historial

| Versión | Cambios |
|---|---|
| 0.1.0 | Primera extensión: tema, nieve, acumulación, mouse, muñecos, luces. |
| 0.2.0 | Profundidad de copos, pino navideño, muñecos que se deshacen, nieve irregular. |
| 0.2.2 | Colores de código de Monokai Vibrant; se elimina el tema claro. |
| 0.2.3 – 0.2.5 | Luces tipo C7 que se columpian; bolita con Alt + clic. |
| 0.2.6 | Bombillas prerenderizadas y lienzo más ligero. |
| 0.2.7 | 60 fps durante el movimiento rápido, estela en la bolita, efectos independientes de los fps. |
| 0.2.8 | La nieve vuelve a arrancar en VS Code actual (Trusted Types), suma de control SHA-256, bolitas independientes de `munecos`, comentarios más legibles. |
| 0.2.9 | La nieve ya no se pausa al cambiar a otra ventana. |

## 9. Ideas pendientes

- Un ajuste para el tamaño y la cantidad de bombillas.
- Más estilos de muñeco o un segundo tipo de árbol.
- Nieve que reaccione al scroll del editor.
- Publicar en el Marketplace (requiere un publisher registrado y quitar el truco de inyección o declararlo claramente en la ficha).
