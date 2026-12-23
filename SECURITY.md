# Seguridad

Si encuentras una vulnerabilidad en oweefly, **no la publiques en un issue**. Escribe a hector@oweeme.com con lo que viste y cómo repetirlo, o usa «Report a vulnerability» en la pestaña Security del repositorio. Respondo lo antes posible.

oweefly se apoya en [Helium](https://github.com/imputnet/helium) y Chromium. Los fallos del navegador base se corrigen actualizando esa versión (`herramientas/actualizar-helium.sh`); si el problema es de Helium o Chromium, repórtalo también a ellos.

Qué cubre este repositorio: la extensión del panel (`prueba/`), la bienvenida, los scripts de instalación y empaquetado, y los flujos de GitHub Actions. La clave que firma la extensión nunca está en el repositorio (es un secreto de GitHub).
