# Cómo colaborar en oweefly

¡Gracias por querer mejorar oweefly! Todo aporte se publica bajo GPL-3.0 (ver `LICENSE`).

## Antes de empezar
- Abre un *issue* para contar qué quieres cambiar, sobre todo si es grande.
- La extensión está en `prueba/` (MV3, JavaScript sin dependencias); las herramientas, en `herramientas/`; las pruebas, en `pruebas/`.

## Probar tus cambios
```sh
node --test pruebas/*.mjs                 # unitarias
pruebas/e2e/ejecutar.sh              # extremo a extremo (necesita Helium en base/ y ffmpeg)
python3 pruebas/pizarra_test.py      # pizarra de escritorio
```
Si cambias la extensión, sube la versión en `prueba/manifest.json` y reinstala con `herramientas/instalar-politica.sh`.

## Pull requests
- Una idea por PR, con pruebas cuando sea posible.
- Que todas las pruebas pasen antes de enviarlo.
- Explica qué hace el cambio y cómo lo probaste.
- Estilo: código sencillo, comentarios y mensajes en español, sin dependencias nuevas salvo que haga falta.

## Qué no subir
- `clave-extension.pem`, perfiles de navegador, el contenido de `base/` ni grabaciones.
- Logos o marcas de terceros (Chrome, Google).

## Marca
El nombre y el logo «oweefly» son del autor. Los forks deben usar otro nombre y logo.
