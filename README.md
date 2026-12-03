# Tema Navideño VSCode: Nieve Nocturna

Tema oscuro **Nieve Nocturna** para VS Code, con nieve animada que se acumula sobre la barra de estado, muñecos de nieve, un pino navideño y luces.

## Instalación

1. En VS Code abre **Extensiones**, pulsa los tres puntos `...` y elige **Instalar desde VSIX…**. Selecciona `nieve-nocturna-0.2.9.vsix` (está en la carpeta `dist`).
2. Elige el tema: `Ctrl+K Ctrl+T` (Mac: `Cmd+K Cmd+T`) y selecciona **Nieve Nocturna**.
3. Abre la paleta de comandos (`Ctrl+Shift+P` / `Cmd+Shift+P`) y ejecuta **Nieve Nocturna: Activar nieve**.
4. Cuando salga "Nieve instalada", cierra VS Code por completo (**File → Exit**) y vuelve a abrirlo. Si solo pulsas **Recargar ventana**, puede aparecer el aviso de "instalación corrupta".

La nieve es una capa que deja pasar todos los clics. Seguirás editando con normalidad.

## Si dice que no tiene permisos

La nieve necesita modificar un archivo de la instalación de VS Code.
- **Windows:** abre VS Code una vez como administrador y repite el comando.
- **Mac:** en la terminal ejecuta `sudo chown -R $(whoami) "/Applications/Visual Studio Code.app"` y repite el comando.
- **Linux:** da permisos de escritura a la carpeta de instalación de VS Code.

## Comandos

| Comando | Qué hace |
|---|---|
| Activar nieve / Desactivar nieve | Enciende o apaga la nieve al instante |
| Sacudir nieve | Una ráfaga limpia la barra y deshace los muñecos |
| Cómo jugar con la nieve | Recordatorio de los gestos |
| Restaurar VS Code | Quita la nieve por completo y deja VS Code como estaba |

## Ajustes (`Ctrl+,` y busca "Nieve Nocturna")

Se aplican en vivo, sin recargar.

- **cantidad**: densidad de la nieve (20 a 400, por defecto 100).
- **viento**: de -10 a 10.
- **acumular**: capa de nieve sobre la barra de estado.
- **munecos**: permitir hacer muñecos.
- **lanzarBolas**: lanzar bolitas con Alt + clic.
- **luces**: `siempre`, `diciembre` o `apagadas`.

## Jugar con la nieve

Todo con **Alt** (Option en Mac) presionado y sobre la franja de nieve de abajo, para no estorbar al editar. Pasar el mouse sin Alt roza los copos, levanta la nieve acumulada y columpia las bombillas de las luces.

- **Mantener el clic** sobre la nieve: crece una bola. Arrástrala y suéltala sobre otra para formar un muñeco (máximo 3, todos distintos).
- **Un clic** sobre un muñeco o una bola lo menea un poco; **otro clic** lo sacude y se deshace (sin prisa entre los dos).
- **Doble clic** en la nieve vacía: sale un brote de pino. Doble clic sobre el brote y crece un pino navideño (el brote es un tallito con agujas). Solo hay uno a la vez.
- **4 o 5 clics** sobre el pino: se sacude y al último se deshace como la nieve. Después sale otro brote en un lugar al azar.
- **Alt + clic** en cualquier otra parte de la ventana: sale una bolita de la nieve hacia donde hiciste clic y se deshace al caer en copos. El clic también llega al editor, así que Alt+clic para varios cursores sigue funcionando.
- Los muñecos y el pino se conservan al cerrar y abrir VS Code.

La nieve tiene profundidad: copos pequeños y lejanos, copos medianos y copos grandes y desenfocados al frente.

## Notas

- Sigue nevando aunque estés en otra ventana. Se detiene sola cuando VS Code está minimizado o tapado por completo, y se desactiva si el sistema pide movimiento reducido.
- Cuando VS Code se actualiza, la extensión repone la nieve y te avisa. Cierra VS Code por completo y vuelve a abrirlo para verla.
- Esta extensión modifica un archivo interno de VS Code, algo que el editor no soporta oficialmente. Puede aparecer el aviso de "instalación corrupta"; es solo estético. **Restaurar VS Code** lo deja todo como estaba.
