#!/usr/bin/env python3
"""oweefly pizarra: dibuja flechas, cuadros, círculos, trazos y bloques sobre CUALQUIER programa del escritorio.

Sin barra de herramientas (nada que estorbe al grabar): se maneja con atajos de teclado.
Uso:
  oweefly-pizarra.py              inicia (si no está ya) y entra en modo dibujo
  oweefly-pizarra.py alternar     entra/sale del modo dibujo (para asignarle un atajo global)
  oweefly-pizarra.py borrar       borra todo lo dibujado
  oweefly-pizarra.py salir        cierra la pizarra
En modo dibujo:  1 lápiz  2 flecha  3 cuadro  4 círculo  5 bloque (oculta)  r/g/b/y/w color
                 +/- grosor  Z deshacer  C borrar todo  Esc soltar el ratón (el dibujo se queda)
"""
import os
import socket
import sys

# Bajo Wayland una ventana normal no puede quedarse siempre encima; con XWayland (xcb) KWin sí lo respeta.
os.environ.setdefault("QT_QPA_PLATFORM", "xcb")

from PySide6.QtCore import QLineF, QPointF, QRectF, QSocketNotifier, Qt, QTimer
from PySide6.QtGui import QAction, QColor, QCursor, QFont, QIcon, QPainter, QPen, QPixmap, QPolygonF
from PySide6.QtWidgets import QApplication, QMenu, QSystemTrayIcon, QWidget

NOMBRE = "oweefly-pizarra"
COLORES = {Qt.Key_R: "#e0463c", Qt.Key_G: "#3fb950", Qt.Key_B: "#3b82f6", Qt.Key_Y: "#f5c518", Qt.Key_W: "#ffffff"}
HERRAMIENTAS = {Qt.Key_1: "lapiz", Qt.Key_2: "flecha", Qt.Key_3: "cuadro", Qt.Key_4: "circulo", Qt.Key_5: "bloque"}


RUTA = os.path.join(os.environ.get("XDG_RUNTIME_DIR", "/tmp"), "oweefly-pizarra.sock")


def enviar(orden: str) -> bool:
    """Manda una orden a la pizarra que ya está abierta. Devuelve False si no hay ninguna."""
    try:
        c = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        c.settimeout(0.5)
        c.connect(RUTA)
        c.sendall(orden.encode())
        c.close()
        return True
    except OSError:
        return False


class Pizarra(QWidget):
    def __init__(self, pantalla):
        super().__init__()
        self.formas = []
        self.actual = None
        self.herramienta = "flecha"
        self.color = QColor("#e0463c")
        self.grosor = 5
        self.dibujando = False
        self.aviso_hasta = 0
        self.setAttribute(Qt.WA_TranslucentBackground, True)
        self.setGeometry(pantalla.geometry())
        self.poner_modo(False)

    # ---- modos: dibujar (recibe ratón y teclas) o pasar (los clics atraviesan hacia los programas de abajo) ----
    def poner_modo(self, dibujar: bool):
        self.dibujando = dibujar
        banderas = Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool | Qt.BypassWindowManagerHint
        if not dibujar:
            banderas |= Qt.WindowTransparentForInput | Qt.WindowDoesNotAcceptFocus
        self.setWindowFlags(banderas)
        self.setAttribute(Qt.WA_ShowWithoutActivating, not dibujar)
        self.setCursor(QCursor(Qt.CrossCursor) if dibujar else QCursor(Qt.ArrowCursor))
        self.show()
        if dibujar:
            self.raise_()
            self.activateWindow()
            self.setFocus()
            self.aviso_hasta = 1
            QTimer.singleShot(3000, self.quitar_aviso)
        self.update()

    def quitar_aviso(self):
        self.aviso_hasta = 0
        self.update()

    def alternar(self):
        self.poner_modo(not self.dibujando)

    def borrar(self):
        self.formas.clear()
        self.actual = None
        self.update()

    # ---- ratón ----
    def mousePressEvent(self, e):
        if not self.dibujando or e.button() != Qt.LeftButton:
            return
        p = e.position()
        self.actual = {"t": self.herramienta, "c": QColor(self.color), "g": self.grosor, "p": [p, p]}
        self.update()

    def mouseMoveEvent(self, e):
        if not self.actual:
            return
        if self.actual["t"] == "lapiz":
            self.actual["p"].append(e.position())
        else:
            self.actual["p"][1] = e.position()
        self.update()

    def mouseReleaseEvent(self, e):
        if self.actual:
            self.formas.append(self.actual)
            self.actual = None
            self.update()

    # ---- teclas ----
    def keyPressEvent(self, e):
        k = e.key()
        if k == Qt.Key_Escape:
            self.poner_modo(False)
        elif k in HERRAMIENTAS:
            self.herramienta = HERRAMIENTAS[k]
        elif k in COLORES:
            self.color = QColor(COLORES[k])
        elif k in (Qt.Key_Plus, Qt.Key_Equal):
            self.grosor = min(20, self.grosor + 1)
        elif k == Qt.Key_Minus:
            self.grosor = max(2, self.grosor - 1)
        elif k == Qt.Key_Z:
            if self.formas:
                self.formas.pop()
        elif k == Qt.Key_C:
            self.borrar()
        self.update()

    # ---- dibujo ----
    def paintEvent(self, _):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        # En modo dibujo hay un velo casi invisible: sin él, algunos escritorios dejan pasar el ratón por los píxeles transparentes.
        if self.dibujando:
            p.fillRect(self.rect(), QColor(0, 0, 0, 1))
        for f in self.formas + ([self.actual] if self.actual else []):
            self.pintar_forma(p, f)
        if self.aviso_hasta:
            p.setFont(QFont("sans-serif", 12, QFont.Bold))
            texto = "Pizarra · 1 lápiz  2 flecha  3 cuadro  4 círculo  5 bloque · r g b y w color · Z deshacer · C borrar · Esc soltar"
            caja = QRectF(0, 0, p.fontMetrics().horizontalAdvance(texto) + 28, 34)
            caja.moveCenter(QPointF(self.width() / 2, 40))
            p.setPen(Qt.NoPen)
            p.setBrush(QColor(20, 20, 20, 220))
            p.drawRoundedRect(caja, 10, 10)
            p.setPen(QColor("#fff"))
            p.drawText(caja, Qt.AlignCenter, texto)

    def pintar_forma(self, p, f):
        pts, t = f["p"], f["t"]
        a, b = pts[0], pts[-1]
        lapiz = QPen(f["c"], f["g"], Qt.SolidLine, Qt.RoundCap, Qt.RoundJoin)
        p.setPen(lapiz)
        p.setBrush(Qt.NoBrush)
        caja = QRectF(a, b).normalized()
        if t == "lapiz":
            for i in range(1, len(pts)):
                p.drawLine(QLineF(pts[i - 1], pts[i]))
        elif t == "cuadro":
            p.drawRoundedRect(caja, 4, 4)
        elif t == "circulo":
            p.drawEllipse(caja)
        elif t == "bloque":
            p.setPen(Qt.NoPen)
            p.setBrush(QColor(35, 35, 35, 240))
            p.drawRoundedRect(caja, 6, 6)
        elif t == "flecha":
            linea = QLineF(a, b)
            if linea.length() < 3:
                return
            p.drawLine(linea)
            largo = 12 + f["g"] * 2
            u = QLineF(b, a)
            u.setLength(largo)
            izq, der = QLineF(u), QLineF(u)
            izq.setAngle(u.angle() + 28)
            der.setAngle(u.angle() - 28)
            p.setBrush(f["c"])
            p.drawPolygon(QPolygonF([b, izq.p2(), der.p2()]))


def icono():
    pm = QPixmap(64, 64)
    pm.fill(Qt.transparent)
    q = QPainter(pm)
    q.setRenderHint(QPainter.Antialiasing)
    q.setPen(QPen(QColor("#e0463c"), 8, Qt.SolidLine, Qt.RoundCap))
    q.drawLine(12, 52, 50, 14)
    q.setBrush(QColor("#e0463c"))
    q.drawPolygon(QPolygonF([QPointF(54, 10), QPointF(34, 14), QPointF(50, 30)]))
    q.end()
    return QIcon(pm)


def main():
    orden = sys.argv[1] if len(sys.argv) > 1 else "dibujar"
    if enviar(orden):  # ya hay una pizarra abierta: solo se le manda la orden
        return 0
    if orden in ("borrar", "salir"):
        return 0
    app = QApplication(sys.argv)
    app.setQuitOnLastWindowClosed(False)
    app.setApplicationName(NOMBRE)
    try:
        os.unlink(RUTA)
    except OSError:
        pass
    servidor = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
    servidor.bind(RUTA)
    os.chmod(RUTA, 0o600)
    servidor.listen(4)
    servidor.setblocking(False)
    pizarra = Pizarra(app.primaryScreen())

    def recibir():
        c, _ = servidor.accept()
        c.settimeout(0.3)
        try:
            o = c.recv(64).decode().strip()
        except OSError:
            o = ""
        c.close()
        if o == "alternar":
            pizarra.alternar()
        elif o == "dibujar":
            pizarra.poner_modo(True)
        elif o == "pasar":
            pizarra.poner_modo(False)
        elif o == "borrar":
            pizarra.borrar()
        elif o == "demo":  # solo para probar
            pizarra.formas = [
                {"t": "flecha", "c": QColor("#e0463c"), "g": 6, "p": [QPointF(300, 300), QPointF(600, 420)]},
                {"t": "cuadro", "c": QColor("#3fb950"), "g": 5, "p": [QPointF(700, 200), QPointF(1000, 350)]},
                {"t": "circulo", "c": QColor("#f5c518"), "g": 5, "p": [QPointF(200, 500), QPointF(420, 640)]},
                {"t": "bloque", "c": QColor("#e0463c"), "g": 5, "p": [QPointF(700, 450), QPointF(1000, 520)]},
            ]
            pizarra.poner_modo(False)
        elif o == "salir":
            app.quit()

    aviso = QSocketNotifier(servidor.fileno(), QSocketNotifier.Read)
    aviso.activated.connect(lambda *_: recibir())

    bandeja = QSystemTrayIcon(icono())
    bandeja.setToolTip("oweefly pizarra")
    menu = QMenu()
    for texto, accion in (("Dibujar / soltar", pizarra.alternar), ("Borrar todo", pizarra.borrar), ("Salir", app.quit)):
        a = QAction(texto, menu)
        a.triggered.connect(accion)
        menu.addAction(a)
    bandeja.setContextMenu(menu)
    bandeja.activated.connect(lambda r: pizarra.alternar() if r == QSystemTrayIcon.Trigger else None)
    bandeja.show()

    if orden in ("dibujar", "alternar"):
        pizarra.poner_modo(True)
    codigo = app.exec()
    try:
        os.unlink(RUTA)
    except OSError:
        pass
    return codigo


if __name__ == "__main__":
    sys.exit(main())
