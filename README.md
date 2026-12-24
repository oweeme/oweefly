# oweefly

Navegador ligero y multiplataforma de oweeme (Héctor Martínez). Base: [Helium](https://github.com/imputnet/helium) (Chromium, GPL-3.0) con la marca de oweefly, más una extensión propia (`prueba/`, MV3) que añade el panel lateral.

**Página y descargas:** https://oweeme.github.io/oweefly/


- **Espacios** (grupos de pestañas con color, dormir y llave con contraseña), pestañas verticales y panel a la derecha.
- **Panel**: notas tipo post-it, tareas, temporizador, calculadora científica, buscador de pestañas (y cerrar duplicadas), modo lectura con resumen local, fragmentos, apps.
- **Herramientas de desarrollo y seguridad**: JSON, JWT, Base64, hashes, regex, cron, CIDR, cabeceras de seguridad, cookies, cliente HTTP…
- **Capturas** con editor (anotar, recortar, pixelar) y **grabador de pantalla** (MP4/WebM, micrófono, burbuja de cámara).
- **Modo presentación** (cursor resaltado, clics, teclas, dibujo, ocultar zonas) y una **pizarra de escritorio** aparte para dibujar sobre cualquier programa.
- Contraseña del panel y copia de seguridad de notas/tareas/fragmentos.

## Primer arranque: diseño y buscador
La primera vez que abres un perfil nuevo, oweefly te pregunta cómo quieres ver el navegador (**Clásico**, **Compacto**, **Vertical** o **Dinámico**) y qué buscador usar (DuckDuckGo, Brave, Startpage, Ecosia, Qwant, Kagi, Bing o Google). Si cierras la ventana, se queda con Clásico y DuckDuckGo.
- Para cambiarlo después (con oweefly cerrado): `oweefly --configurar` en Linux, el acceso «Elegir diseño y buscador» del menú Inicio en Windows o `oweefly.bat --configurar` en la versión portable. También se puede cambiar en Ajustes del navegador.
- En Linux usa `kdialog` o `zenity` para las ventanas (si no hay ninguno, se usan los valores de fábrica). Para saltarla: `OWEEFLY_SIN_BIENVENIDA=1`.

## Versiones nuevas
- **De oweefly:** una vez al día el panel consulta github.com y, si hay una versión nueva, muestra un aviso con el enlace de descarga (se apaga en Panel > Ajustes). No se actualiza sola: se instala el paquete nuevo.
- **De Helium:** cada semana un flujo de GitHub (`helium-nuevo.yml`) mira si hay versión nueva, abre un PR con el cambio y lanza las pruebas sobre esa rama. A mano: `herramientas/actualizar-helium.sh [VERSION]`, luego `rm -rf base/oweefly-prueba base/oweefly-win && herramientas/construir-base.sh && herramientas/construir-base-windows.sh`, `node herramientas/extraer-buscadores.mjs` y las pruebas.

## Instalar (Windows 10/11, 64 bits)
Descarga desde [Releases](https://github.com/oweeme/oweefly/releases):
- **`oweefly-VERSION-windows-x64-setup.exe`**: instalador para tu usuario, sin permisos de administrador. Crea accesos directos en el menú Inicio y el escritorio y un desinstalador en «Aplicaciones instaladas». Tu perfil queda en `%LOCALAPPDATA%\oweefly` y no se borra al desinstalar.
- **`oweefly-VERSION-windows-x64-portable.zip`**: descomprime y abre `oweefly.bat`.

Notas de Windows:
- El instalador no está firmado: SmartScreen avisará. Pulsa «Más información» → «Ejecutar de todos modos».
- Abre oweefly siempre con su acceso directo (o `oweefly.bat`): ese acceso carga la extensión del panel. Windows solo permite instalar extensiones ajenas a la tienda por política en equipos de empresa, así que aquí no es una extensión fija.
- Sin probar a mano: cómo se ve el aviso de extensión de desarrollador, la pizarra de escritorio (solo existe en Linux), Widevine (Netflix/Udemy) ni ser el navegador predeterminado. La prueba automática en Windows comprueba que instala, arranca, carga la extensión y desinstala.

## Instalar (Linux)
Descarga desde [Releases](https://github.com/oweeme/oweefly/releases):
- **`.deb`** (recomendado): `sudo apt install ./oweefly_VERSION_amd64.deb`. Deja la extensión fija y el sandbox configurado. Se quita con `sudo apt remove oweefly`.
- **AppImage**: `chmod +x oweefly-*.AppImage && ./oweefly-*.AppImage`. Un AppImage no puede tener perfil de AppArmor: en Ubuntu 23.10+ y KDE neon se niega a abrir salvo con `--sin-sandbox` (menos seguro); la extensión no es fija. Pizarra: `./oweefly-*.AppImage --pizarra alternar`.
- **`.tar.gz`**: descomprime y ejecuta lo de abajo.

Para armarlos tú: `herramientas/construir-base.sh` y luego `herramientas/construir-paquetes.sh` (genera `.deb` y AppImage en `dist/`).

```sh
herramientas/instalar.sh            # lanzador en el menú, extensión fija y sandbox (pide sudo solo para lo del sistema)
herramientas/instalar.sh --quitar   # deshacerlo (no borra tus datos)
```
Para probar sin instalar: `./oweefly` (o `./oweefly --perfil trabajo` para un perfil aparte).
Video protegido (Udemy, Netflix): `herramientas/widevine.sh ~/.config/oweefly` con oweefly cerrado y Google Chrome instalado.

## Desarrollo
```sh
node --test pruebas/*.mjs                 # pruebas unitarias
pruebas/e2e/ejecutar.sh              # prueba de extremo a extremo (Helium sin ventana, necesita ffmpeg)
python3 pruebas/pizarra_test.py      # pizarra de escritorio (sin pantalla)
herramientas/empaquetar.sh           # dist/oweefly-VERSION-linux-x64.tar.gz
```
Tras cambiar la extensión: sube la versión en `prueba/manifest.json` y ejecuta `herramientas/instalar-politica.sh`.
`clave-extension.pem` fija el ID de la extensión: **guarda una copia fuera del proyecto** y no la subas a ningún sitio.
Más detalle en `PLAN.md`.

## Licencia y atribución
oweefly se publica bajo **GPL-3.0** (ver `LICENSE`), igual que su base.
- Base: [Helium](https://github.com/imputnet/helium) (GPL-3.0), que a su vez se apoya en [Chromium](https://www.chromium.org/) y sus licencias. El binario de Helium no se modifica en el código: solo se reempaqueta con otra marca.
- Fuente Inter: SIL Open Font License 1.1.
- Widevine es de Google y no se incluye.
- El nombre y el logo «oweefly» son de su autor: un fork debe usar otro nombre y logo para no confundirse con este proyecto.
- No se usan logos ni marcas de Chrome ni de Google.

Cómo colaborar: ver `CONTRIBUTING.md`.
