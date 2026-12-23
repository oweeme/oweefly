# oweefly: plan

8 de diciembre de 2026. Reemplaza a "koiFly: opinión y plan.md", que queda como referencia.

**Nombre:** oweefly. **Logo:** el koi de oweeme volando en un cielo con nubes.

## Objetivo

Navegador propio, funcional y ligero de construir, para Linux (oweelinux), Windows y Mac.

## Prioridades

1. Compatibilidad con los sitios web y PWA.
2. Diseño propio (identidad OweeKoi).
3. Resto de funciones.

## Base

Helium ya compilado (Chromium sin servicios de Google, GPL-3.0) más una extensión propia.
No se compila Chromium. GitHub Actions empaqueta los instaladores.

## Fases

| Fase | Entrega | Pasa si... |
| --- | --- | --- |
| 1. Prueba | Helium en Linux con un panel de ejemplo | Funcionan los sitios de trabajo, una PWA y el panel |
| 2. Windows | La misma prueba en Windows | Funciona igual |
| 3. Diseño | Tema OweeKoi, pestaña nueva y panel | Se usa a diario sin estorbar |
| 4. Funciones | Notas, tareas, temporizador, espacios | Cada una se usa de verdad |
| 5. Entrega | Instaladores y actualización automática | Una versión nueva de la base se publica sin trabajo manual |

## Prueba de la fase 1

Probado el 8 de diciembre con Helium 0.22.7.1 (Chromium 158), firma verificada.

- [x] Helium abre y carga un sitio HTTPS (sin ventana).
- [x] La extensión de prueba carga y su página abre (sin ventana).
- [x] Inicio de sesión en Google.
- [x] Sitios de trabajo habituales.
- [x] Instalar una PWA y abrirla desde el menú del sistema.
- [x] Cargar la extensión de `prueba/` y abrir su panel lateral.
- [x] Pestañas verticales y pantalla dividida.

Resultado: el usuario confirmó el 8 de diciembre que todo funcionó en Linux.

- [x] Video protegido (Udemy) con Widevine prestado de Chrome.

## Pruebas de uso pendientes

- [x] Videollamada con cámara y micrófono (Meet).
- [x] Compartir pantalla (Meet).
- [x] Descargar archivos. [ ] Subir y arrastrar.
- [ ] Imprimir y abrir un PDF.
- [x] Instalar una extensión de la tienda (Detailed SEO). [ ] Bitwarden y sus claves.
- [x] Aviso del temporizador en KDE (reforzado: avisa aunque oweefly estuviera cerrado y no desaparece solo).
- [x] Pestañas restauradas al reabrir (ajuste de fábrica). [ ] Sesiones iniciadas y panel intactos.
- [ ] Enlaces abiertos desde otras aplicaciones (navegador predeterminado).
- [ ] Consumo con muchas pestañas y con video (`helium://gpu`).
- [ ] Un día completo como navegador principal, anotando lo que falle.

## Preferencia de diseño

Compacto: una sola barra con la dirección centrada. Helium ya trae un diseño compacto
(ajuste `helium.browser.layout`).

## Nombre e icono sin compilar

Probado en Linux con `herramientas/marca.py` sobre una copia: los textos y el logo de
"Acerca de" cambian a oweefly. Windows y Mac sin probar.

## Ideas tomadas de Opera

Accesos rápidos en la pestaña nueva, panel lateral con mensajería, espacios de trabajo,
captura de pantalla. Sin VPN: requiere servidores propios.

## Hecho en la extensión (`prueba/`, versión 0.0.2)

Accesos rápidos en la pestaña nueva; notas, tareas y temporizador en el panel.
Probado sin ventana el 8 de diciembre. Los datos se guardan solo en el equipo.

## Identidad (versión 0.0.3)

Inter y cifras Owee Sans (reloj de la pestaña nueva), paleta y "onda" de OweeKoi, tema de
ventana oscuro en `tema/`, autor Héctor Martínez (oweeme) en "Acerca de" junto al aviso de Helium.

## Widgets (propuesta, sin construir)

Cada widget es una carpeta o una página web con `widget.json` (nombre, icono, dirección) e
`index.html`. El panel lo muestra en un `iframe` aislado.

## Logo

Koi de Owee sobre cielo con nubes, sin alas: `marca/oweefly-512.png`, generado con `marca/logo.py`.

## Notas del usuario

Se sincronizarán con oweeme.com (repositorio privado oweeme/oweeme). Al 8 de diciembre el código
de las notas no está subido.

## Barra

Botón de inicio quitado y botón del panel fijado de fábrica. La extensión tiene identificador fijo
(`key` en el manifiesto; la clave privada está en `clave-extension.pem`, fuera de git: guárdala).

## Utilidades para desarrolladores (versión 0.0.6)

Pestaña "Útiles" del panel: JSON, JWT (solo lectura, sin verificar firma), Base64, URL, fechas Unix,
UUID y hashes. Lógica en `prueba/utiles-lib.js`, con pruebas: `node --test pruebas/`.
Ideas siguientes: cliente HTTP, proyectos (grupos de pestañas), lista de servidores locales.

## Espacios (versión 0.0.8)

Pestaña "Espacios" del panel: cada espacio es una ventana con nombre y color; se guardan sus
pestañas, se pueden dormir y despertar, y al reabrir el navegador se reconocen por parecido de
pestañas. La insignia del icono muestra la inicial del espacio. Todo local; sin llave todavía.
Pruebas: `node --test pruebas/` y una prueba en navegador (crear, dormir, despertar, cierre manual).
Ojo al desarrollar: si cambias archivos de la extensión, sube la versión del manifiesto o recárgala
en `helium://extensions`; el navegador puede seguir usando una copia antigua del servicio de fondo.

## Pendiente de resolver

- Espacios: probar el reinicio real con la sesión restaurada (la prueba sin ventana no la restaura).
- Espacios: la llave (cifrar la lista y borrar del historial); límites explicados al usuario.

- Incluir la licencia de Inter (OFL) al publicar.
- Tema claro de ventana (el actual es solo oscuro).

- Diseño compacto: ya activado de fábrica en Linux (`initial_preferences`); falta Windows y Mac.

- Cómo incluir la extensión en el instalador sin pasos manuales.
- Marca: revisar la ventana real, la pantalla de bienvenida y los iconos de pestañas internas.
- Marca: añadir "basado en Helium" en Acerca de.
- Marca: `herramientas/marca.py` usa identificadores fijos de imágenes; comprobarlos en cada versión.
- Firma de los instaladores en Windows y Mac.
- Video protegido (Udemy, Netflix): sin Widevine no reproduce. En Linux se presta el de Chrome con
  `herramientas/widevine.sh` (verificado que queda disponible; falta confirmar reproducción real).
  No se puede incluir en el instalador sin licencia de Google; en Windows y Mac hay que decidir cómo.

## Barra de iconos, Apps y vertical (versión 0.0.9)
- Panel: navegación por iconos; puntos de colores de los Espacios (clic = ir/despertar); pestaña Apps (WhatsApp, Messenger y las que añadas, https, se abren en ventana propia).
- Valores de fábrica nuevos: disposición Vertical (layout 2) y panel lateral a la izquierda (side_panel.is_right_aligned=false). Solo afecta a perfiles nuevos.
- No posible sin compilar: franja de iconos propia del navegador; cambiar el esquema helium://.

## Capturas de pantalla (versión 0.1.0)
- Icono de cámara en el panel: parte visible o página completa (tope 16000 px de alto), copiar al portapapeles o guardar PNG.
- Usa el permiso `debugger` (aviso amarillo del navegador durante la captura). Solo páginas http/https.
- Probado: visible 771x373 y completa 756x4000 en una página de 4000 px; páginas internas rechazadas con mensaje. 21 pruebas unitarias.
- Sin probar: copiar al portapapeles y guardar PNG con la ventana real; captura de zona elegida con el ratón (pendiente).

## Llave de espacios (versión 0.1.1)
- "Poner llave": la lista de pestañas se cifra (contraseña → PBKDF2 600000 → AES-GCM) y se borra en claro. La contraseña no se guarda; la clave derivada vive solo en memoria (storage.session) mientras el espacio está abierto.
- Al dormir o cerrar la ventana de un espacio con llave: se borran sus direcciones del historial (permiso `history`, deleteUrl una a una) y se olvida la clave. Despertar pide la contraseña.
- Límites: no oculta nada mientras el espacio está abierto; si el navegador se cierra entero, el restaurador de sesión de Chromium puede dejar las pestañas en claro y el historial sin borrar; borra también esas direcciones si se visitaron fuera del espacio; no toca cookies ni "cerradas recientemente"; contraseña olvidada = lista perdida. Aislamiento real = perfiles separados.
- Probado con navegador sin ventana: clave corta rechazada, nada en claro en disco, guardado posterior sigue cifrado, historial borrado al dormir, contraseña incorrecta rechazada, quitar llave. 25 pruebas unitarias.
- Sin ver: la interfaz (campo de contraseña) en ventana real; reabrir las pestañas al despertar no se contó en la prueba (la lista descifrada sí era correcta).

## Espacios en la misma ventana, notas post-it, captura (versión 0.2.1)
- Cambio de modelo: un espacio = grupo de pestañas (tabGroups) dentro de la ventana; solo el activo está desplegado, los demás plegados. Dormir cierra sus pestañas; despertar las reabre en grupo. Se reconoce tras reiniciar por el título del grupo (nombres únicos). Las pestañas fijadas no pueden estar en grupos.
- Notas: varias post-its de colores (6), se migra la nota antigua. Captura: se copia sola al portapapeles; Guardar PNG va a Descargas.
- Probado sin ventana: crear, nombre repetido, plegar/desplegar, dormir/despertar, reconocer por título, renombrar, llave, eliminar. 26 pruebas unitarias.

## Correcciones de uso real (versión 0.2.2)
- Error grave: el panel se repintaba solo (cada guardado de pestañas) y borraba el campo de contraseña mientras se escribía. Ahora no repinta mientras se edita.
- Los puntos de color de un espacio con llave dormido abren el campo de contraseña en su tarjeta; el error se ve desde cualquier vista; "Un momento…" mientras se deriva la clave (puede tardar 1-2 s).
- Captura: se guarda sola en Descargas (permiso downloads), se copia al portapapeles y hay "Mostrar en carpeta".
- Atajo Alt+Shift+O para abrir el panel (sin comprobar en ventana real). No es posible añadir iconos propios a la barra lateral de pestañas sin compilar.

## Calculadora y herramientas de desarrollo/seguridad (versión 0.3.0)
- Calculadora básica + científica (analizador propio, sin eval): funciones, constantes, factorial, grados/radianes, resultado en vivo, historial, Ans.
- Útiles nuevos: HMAC-SHA256, generador y medidor de contraseñas, regex, colores (HEX/RGB/HSL + contraste WCAG), URL por partes, hex, escapar HTML, cambiar mayúsculas (camel/snake/kebab), diferencias entre dos textos. 40 pruebas unitarias.
- Disposición de fábrica: pestañas verticales y panel a la derecha (helium.browser.vertical_right_aligned, side_panel.is_right_aligned).
- Ideas de seguridad pendientes: cabeceras de seguridad de la página actual (necesita permisos de host), cookies de la página, cliente HTTP.

## Herramientas de sistemas, red, editor y grabador (versión 0.6.0)
- Útiles nuevos: Cron (próximas ejecuciones), chmod, IP/CIDR, Bases, Líneas. Pestaña Red: seguridad de la página (nota A-F), cookies (sin valores) y cliente HTTP, con permiso por sitio (optional_host_permissions). Pestaña Fragmentos (snippets).
- Captura: ya no se guarda sola; Editar (lápiz, resaltador, flecha, rectángulo, elipse, texto, pixelar, recortar, deshacer), Guardar, Copiar.
- Grabador de pantalla (getDisplayMedia + MediaRecorder, WebM en Descargas/oweefly, con micrófono opcional) y Modo presentación (halo del cursor, clics y teclas; nunca contraseñas).
- Compatibilidad medida (headless, con Widevine): H.264/AAC, VP8, VP9, AV1, Opus, MP3, FLAC, Vorbis OK; HEVC no (depende del equipo); Widevine disponible; WebGL2, WebGPU, WebRTC, PiP OK; OpenStreetMap carga.
- Sin probar en real: sitios con inicio de sesión (Udemy, Netflix), Google Maps, getDisplayMedia con el selector real, permisos opcionales con su ventana.
- Pendiente: instalar la extensión por política (force_installed) para que no se pueda quitar; requiere permisos de administrador y un CRX firmado.

## Instalación por política (preparada, sin probar)
- `herramientas/instalar-politica.sh` empaqueta la extensión en CRX firmado con `clave-extension.pem`, lo copia a /opt/oweefly y escribe /etc/chromium/policies/managed/oweefly.json (force_installed + fijada). `--probar` solo prepara archivos en `empaque/`; `--quitar` deshace. El lanzador `oweefly` deja de cargar `prueba/` a mano si la política existe.
- Probado: empaquetado del CRX y generación de archivos. NO probado: que el navegador acepte el update_url file:// (requiere sudo). Efecto esperado: aviso «administrado por tu organización».
- Tras cambiar el código hay que subir la versión y volver a ejecutarlo.
- Verificado el 2026-12-15: la política se aplicó; la extensión quedó instalada con location=7 (política) en perfil-oweefly, versión 0.6.0. El lanzador ya no la carga a mano. Flujo de desarrollo: subir versión en prueba/manifest.json y ejecutar herramientas/instalar-politica.sh.
- AppArmor: herramientas/permitir-sandbox.sh instaló /etc/apparmor.d/oweefly (necesario para abrir oweefly desde una terminal normal).

## Grabador y presentación mejorados (versión 0.7.0)
- Grabador: elección MP4 (H.264 + Opus) o WebM; burbuja de cámara redonda (Document Picture-in-Picture, sin probar con cámara real); libera micrófono/cámara/pantalla al terminar. En el motor MP4 con avc1+Opus graba; AAC no.
- Presentación: barra con lápiz, cuadro, círculo, flecha, ocultar zona (difuminado), borrar y salir; contraseñas y campos de tarjeta difuminados por defecto; Esc deja de dibujar.
- Ojo para pruebas: la política instalada en /etc/chromium afecta a TODAS las instancias de Helium; para probar código nuevo con --load-extension hay que quitar la "key" del manifest de la copia de prueba.

## Pestañas, lectura, bloqueo, perfiles y copia (versión 0.8.0)
- **Pestañas**: buscador en todas las ventanas (sin tildes ni mayúsculas) y botón para cerrar duplicadas (ignora `#ancla` y barra final; conserva la fijada o la activa).
- **Modo lectura**: extrae el texto de la página activa (ignora menús, pie y publicidad), lo abre en `lector.html` con letra ajustable, tiempo de lectura y un resumen extractivo local. Pide permiso solo para ese sitio.
- **Contraseña del panel**: verificador PBKDF2 (nunca la contraseña); cubre el panel al abrir oweefly. No bloquea las páginas web (límite de una extensión).
- **Perfiles de trabajo**: `./oweefly --perfil clientes` abre un perfil separado; `./oweefly --perfiles` los lista.
- **Copia de seguridad**: exporta/importa notas, tareas, fragmentos y apps (JSON en Descargas/oweefly). Espacios fuera.
- Pendiente: sincronizar con oweeme.com cuando exista su API; probar en uso real.

## Modo presentación persistente (versión 0.8.1)
- Antes la barra solo se inyectaba en la página donde se pulsaba el botón y se perdía al cambiar de pestaña o navegar. Ahora `presentacion-fondo.js` la re-inyecta en cada página/pestaña mientras esté activo (permiso «todos los sitios» solo mientras presentas; se retira al salir y al abrir el navegador).
- Atajo Alt+Shift+P para activarlo/quitarlo (la primera vez, desde el panel para dar el permiso). ✕ en la barra también lo quita.

## Barra de presentación movible y con puntero (versión 0.8.2)
- Botón «↖ Puntero» (activo por defecto): la página responde a clics normales sin cerrar la barra. Elegir una herramienta la activa; pulsarla otra vez, Puntero o Esc vuelve al puntero.
- La barra se mueve arrastrando el asa «⠿» y recuerda su posición en las demás páginas.
- Instalación: la actualización por política necesita `override_update_url` (ya incluido en `instalar-politica.sh`).

## Burbuja de cámara dentro del vídeo (versión 0.8.3)
- La ventana flotante (Document PiP) fallaba («requires user activation») y además no salía al grabar una pestaña. Ahora `compositor.js` (Worker) pega la cámara en un círculo dentro del propio vídeo con MediaStreamTrackProcessor/Generator: sale al grabar pestaña, ventana o pantalla completa. Posición y tamaño elegibles en el grabador.
- Verificado en headless con cámara falsa (círculo abajo a la derecha en el .webm). Sin probar con cámara real ni con la pestaña del grabador en segundo plano durante mucho rato.

## Vídeo corrupto, herramientas en el panel y burbuja en vivo (versión 0.9.0)
- **Causa del vídeo roto**: el tamaño de la pantalla capturada cambia a media grabación (aparece la barra «compartiendo esta pestaña», zoom, etc.) y el codificador H.264 se corrompía. `compositor.js` ahora fija el tamaño de salida con el primer fotograma y encaja cada imagen con barras. Reproducido en headless (494 errores de ffmpeg → 0) y arreglado. Además `videoKeyFrameIntervalDuration: 2000` para poder adelantar sin basura.
- **Herramientas de presentación en el panel** (no salen en el vídeo de la pestaña; los dibujos sí). La barra en la página queda oculta por defecto (botón «Barra en la página»). Estado sincronizado panel ↔ página.
- **Burbuja en vivo**: mientras se graba, el panel muestra un mapa para arrastrar el círculo y botones − / + de tamaño; el compositor cambia al instante. La burbuja no se ve en pantalla (solo en el archivo).

## Burbuja flotante y límites de la pantalla completa (versión 0.9.1)
- Una extensión no puede dibujar fuera del navegador, ni ocultar una ventana flotante de una captura de pantalla completa (todo lo que está en pantalla se graba). Decisión:
  - **Pantalla completa**: «Abrir burbuja flotante» (Document PiP, siempre encima, se arrastra y redimensiona a mano). Sale en el vídeo porque es parte de la pantalla; no se duplica con la cámara pegada.
  - **Pestaña o ventana**: la cámara se pega dentro del vídeo (compositor); el panel muestra la cámara en vivo en el mapa para arrastrarla; Alt+Shift+M la pasa a la esquina siguiente.
  - **Flechas/círculos sobre cualquier programa** (Linux, terminal…): fuera del alcance del navegador; se recomienda Gromit-MPX (sin barra, atajos) y/o OBS.

## Análisis de una grabación real y arreglos (versión 0.9.2)
- Grabación real de 119 s (1366x768, H.264+Opus): decodifica sin errores. Hallazgos: círculo de vista previa del panel gigante (arreglado: tamaño fijo, ResizeObserver); burbuja doble si se abre la flotante a media grabación en pantalla completa (arreglado: se oculta la pegada); picos a 0 dB al mezclar voz+sistema (limitador); el aviso «oweefly is sharing your screen» del navegador sale en los primeros segundos (no evitable, botón Hide).
- Presentador para todo el SO: fuera del alcance de una extensión. Opciones: efectos de KWin (Mouse Mark, Mouse Click, Track Mouse), OBS, o una app compañera propia (PySide6, ya instalado) con pizarra transparente y atajos globales — por prototipar y comprobar en Plasma 6 Wayland.

## Pizarra de escritorio (prototipo 0.1, fuera del navegador)
- `herramientas/pizarra/oweefly-pizarra.py` (PySide6, sobre XWayland): capa transparente siempre encima con lápiz, flecha, cuadro, círculo y bloque; sin barra (atajos 1-5, r/g/b/y/w, Z, C, Esc); `alternar|dibujar|pasar|borrar|salir` por socket en `$XDG_RUNTIME_DIR`; icono en la bandeja (clic = dibujar/soltar). `instalar-lanzador.sh` crea el lanzador para asignarle un atajo global en KDE.
- Verificado en Plasma 6 Wayland real con capturas de spectacle: las formas se ven por encima de apps nativas (Konsole, el propio oweefly). Sin probar: clics que atraviesan en modo «pasar», teclado en modo dibujo, varios monitores (solo el principal).
- Prueba de humo de la extensión (panel con sus 14 vistas, nueva, editor, lector, grabador): sin errores; 59 pruebas unitarias OK.

## Verificación completa e instalador (versión 0.9.3)
- Sitios reales (headless, con red): YouTube, Netflix (portada), GitHub, Wikipedia, Cloudflare, Spotify web, login de Google y Google Maps (4 canvas) cargan; WebGL2, PDF, H.264/AV1/VP9/Opus OK; Widevine OK una vez prestado al perfil (`widevine.sh`). Udemy muestra el desafío de Cloudflare en headless (no se evade): confirmar a mano con el navegador normal. Netflix/Udemy con vídeo real requieren cuenta: sin probar reproducción.
- Espacios: crear, agrupar, cerrar y reabrir con restauración de sesión → el grupo se reconoce, 1 vínculo, sin duplicar tras «ir».
- Alt+Shift+B cambia a Alt+Shift+M (B es «foco en la barra de marcadores» en Chromium).
- `pruebas/e2e/ejecutar.sh` (22 comprobaciones: páginas, panel, pestañas, contraseña, lector, copia, presentación, grabador MP4 con cambio de tamaño) y `pruebas/pizarra_test.py` (17 comprobaciones).
- `herramientas/instalar.sh` (lanzador en el menú con `~/.config/oweefly`, sandbox AppArmor si hace falta, extensión fija, pizarra; `--sin-sistema`, `--quitar`) y `herramientas/empaquetar.sh` → `dist/oweefly-0.9.3-linux-x64.tar.gz` (179 MB, sin perfil ni clave). Probado extrayendo en una carpeta temporal: instala los lanzadores y arranca.
- Cuidado: `instalar.sh --quitar` actúa sobre /etc aunque HOME sea otro; no ejecutarlo en pruebas.
- Sin probar: instalación completa con sudo desde el paquete, Windows/Mac, 2 monitores en la pizarra, reproducción protegida real.

## Instaladores .deb y AppImage, y publicación automática (versión 0.9.4)
- `herramientas/construir-base.sh`: descarga Helium 0.22.7.1 (huella SHA-256 fijada) y le pone la marca con `marca.py`.
- `herramientas/construir-paquetes.sh [deb|appimage|todo]` → `dist/oweefly_VERSION_amd64.deb` y `dist/oweefly-VERSION-x86_64.AppImage`.
  - `.deb`: programa en `/opt/oweefly/app`, extensión fija por política y perfil de AppArmor generados en `postinst` (solo si el sistema restringe el sandbox), se quitan en `prerm`/`postrm`.
  - AppImage: sin extensión fija ni sandbox en Ubuntu 23.10+/KDE neon salvo `--sin-sandbox`; pizarra con `--pizarra`.
  - `appimagetool` 1.9.1 y su runtime fijados por SHA-256 (tomada de la primera descarga).
- `.github/workflows/release.yml`: al subir una etiqueta `v*` arma `.tar.gz`, `.deb` y AppImage y los publica en Releases. La clave de la extensión está en el secreto `CLAVE_EXTENSION`. A mano (`workflow_dispatch`) solo deja los archivos como descargable.
- Sin probar: instalar el `.deb` de verdad (postinst/prerm/postrm), cargar la extensión desde el AppImage, Windows y Mac.

## Windows (versión 0.9.5)
- `herramientas/construir-base-windows.sh`: descarga Helium 0.22.7.1 para Windows (huella fijada) y le pone la marca. `marca.py` usa otros identificadores de logos en Windows (se ubicaron por tamaño y color).
- `herramientas/construir-windows.sh` → `oweefly-VERSION-windows-x64-setup.exe` (NSIS, `herramientas/windows/oweefly.nsi`, por usuario, sin administrador) y `...-portable.zip` (con `oweefly.bat`).
- La política de extensión NO sirve en Windows: Helium lee `HKCU\\Software\\Policies\\Helium`, pero en un equipo que no es de empresa solo deja instalar por política extensiones de la tienda («not detected as enterprise managed»). No se evita esa protección: la extensión y el tema se cargan con `--load-extension` desde los accesos directos.
- `pruebas/windows/smoke.mjs` (Windows real de GitHub Actions): instala en silencio, arranca, comprueba que la extensión carga y responde, abre su panel y desinstala. Flujo `probar-windows.yml` para repetirla sola con los paquetes de una ejecución anterior.
- El flujo `release.yml` ahora tiene tres trabajos: `linux` (arma todo), `windows` (prueba el instalador) y `publicar` (solo con etiqueta y si pasaron los dos).
- Sin probar: aviso de extensión de desarrollador en la ventana real, Widevine, navegador predeterminado, firma del instalador (SmartScreen avisa), actualizaciones, y la pizarra de escritorio no existe en Windows.

## Helium 0.23.4.1, bienvenida y avisos (versión 0.9.6)
- Helium 0.22.7.1 → **0.23.4.1** (Chromium 159). Los números de los logos cambian entre versiones: `marca.py` ahora reconoce el logo de Helium por forma (cuadrado 16–256 px) y color (azul 95,117,219 ±8), con el mismo resultado que los números fijos en las dos versiones probadas. `herramientas/actualizar-helium.sh` fija versión y SHA-256 de Linux y Windows.
- Diseño de fábrica: **Clásico** (`helium.browser.layout` 0; 1 compacto, 2 vertical, 3 dinámico). Ajustes de fábrica en `herramientas/ajustes-base.json`.
- Bienvenida (`herramientas/configurar-inicial.py` en Linux con kdialog/zenity, `.ps1` con WinForms en Windows): escribe `Default/Preferences` ANTES del primer arranque; Helium respeta diseño y buscador (verificado leyendo la página de ajustes). En un perfil existente solo con `--forzar` y navegador cerrado. Datos de los 8 buscadores en `buscadores.json` (los saca `herramientas/extraer-buscadores.mjs` manejando chrome://settings; repetir con cada versión de Helium). Pruebas: `pruebas/configurar_test.py`, `pruebas/e2e/configurar_navegador.mjs`, y en Windows `pruebas/windows/smoke.mjs`.
- No se usó `--extensions-on-chrome-urls` (dejaría a todas las extensiones tocar chrome://) ni se imitó un equipo «de empresa».
- Aviso de versión nueva en el panel (`novedades-*.js`): una consulta diaria a la API de GitHub, desactivable.
- `helium-nuevo.yml`: vigila Helium cada semana, abre PR y lanza las pruebas. Se activó en el repositorio «Allow GitHub Actions to create pull requests».
- Pruebas con navegador (e2e + bienvenida) ahora también en el flujo Release.
- Sin hacer: actualización automática sin intervención del usuario final (requiere repositorio apt firmado / actualizador de Windows), macOS, firma del instalador, quitar «helium://» y «gestionado por tu organización» (vienen del binario y de la política).
