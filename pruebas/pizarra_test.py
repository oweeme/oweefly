import os, sys, importlib.util
os.environ["QT_QPA_PLATFORM"] = "offscreen"
spec = importlib.util.spec_from_file_location("pz", "/home/oweeme/Dev/oweenavegador/herramientas/pizarra/oweefly-pizarra.py")
pz = importlib.util.module_from_spec(spec); spec.loader.exec_module(pz)
from PySide6.QtWidgets import QApplication
from PySide6.QtCore import Qt, QPointF, QEvent
from PySide6.QtGui import QKeyEvent, QMouseEvent, QColor
app = QApplication([])
w = pz.Pizarra(app.primaryScreen()); w.resize(800, 600)
fallos = []
def check(nombre, cond):
    print(("OK  " if cond else "FALLA"), nombre)
    if not cond: fallos.append(nombre)
def tecla(k): QApplication.sendEvent(w, QKeyEvent(QEvent.KeyPress, k, Qt.NoModifier))
def raton(tipo, x, y):
    b = Qt.LeftButton if tipo != QEvent.MouseMove else Qt.NoButton
    QApplication.sendEvent(w, QMouseEvent(tipo, QPointF(x, y), QPointF(x, y), Qt.LeftButton, Qt.LeftButton if tipo != QEvent.MouseButtonRelease else Qt.NoButton, Qt.NoModifier))
def arrastrar(x1, y1, x2, y2):
    raton(QEvent.MouseButtonPress, x1, y1); raton(QEvent.MouseMove, (x1+x2)/2, (y1+y2)/2); raton(QEvent.MouseMove, x2, y2); raton(QEvent.MouseButtonRelease, x2, y2)
check("arranca en modo pasar (sin dibujar)", w.dibujando is False)
w.poner_modo(True); check("modo dibujo activo", w.dibujando is True)
# fuera de modo dibujo no se dibuja
w.poner_modo(False); arrastrar(10, 10, 100, 100); check("en modo pasar no dibuja", len(w.formas) == 0)
w.poner_modo(True)
for k, nombre in [(Qt.Key_1, "lapiz"), (Qt.Key_2, "flecha"), (Qt.Key_3, "cuadro"), (Qt.Key_4, "circulo"), (Qt.Key_5, "bloque")]:
    tecla(k); check(f"tecla -> {nombre}", w.herramienta == nombre); arrastrar(50, 50, 200, 160)
check("5 formas dibujadas", len(w.formas) == 5)
tecla(Qt.Key_B); check("color azul", w.color.name() == "#3b82f6")
tecla(Qt.Key_Plus); check("grosor sube", w.grosor == 6)
tecla(Qt.Key_Z); check("Z deshace", len(w.formas) == 4)
tecla(Qt.Key_C); check("C borra todo", len(w.formas) == 0)
tecla(Qt.Key_2); arrastrar(100, 100, 100, 101); w.update()
check("flecha casi nula no revienta", True)
tecla(Qt.Key_Escape); check("Esc suelta el ratón", w.dibujando is False)
w.poner_modo(True); tecla(Qt.Key_1); arrastrar(100, 100, 300, 300)
img = w.grab().toImage()
px = [img.pixelColor(x, y).alpha() for x in range(0, img.width(), 1) for y in range(0, img.height(), 1)]
check("el dibujo se renderiza (hay píxeles opacos)", max(px) > 200)
check("el resto sigue transparente", min(px) <= 1)
# socket de órdenes
import socket, threading
print("RESULTADO:", "todo bien" if not fallos else f"{len(fallos)} fallos: {fallos}")
