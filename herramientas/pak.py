"""Lee y escribe archivos .pak de Chromium (formato 5)."""
import gzip, struct
import brotli

def leer(ruta):
    d = open(ruta, 'rb').read()
    version, enc = struct.unpack_from('<IB', d, 0)
    assert version == 5, f'formato {version} no soportado'
    n, na = struct.unpack_from('<HH', d, 8)
    ent = [struct.unpack_from('<HI', d, 12 + i * 6) for i in range(n + 1)]
    ini = 12 + (n + 1) * 6
    alias = d[ini:ini + na * 4]
    res = [(ent[i][0], d[ent[i][1]:ent[i + 1][1]]) for i in range(n)]
    return enc, res, alias

def escribir(ruta, enc, res, alias):
    na = len(alias) // 4
    off = 12 + (len(res) + 1) * 6 + len(alias)
    tabla, cuerpo = b'', b''
    for rid, dato in res:
        tabla += struct.pack('<HI', rid, off + len(cuerpo))
        cuerpo += dato
    tabla += struct.pack('<HI', 0, off + len(cuerpo))
    cab = struct.pack('<IB3xHH', 5, enc, len(res), na)
    open(ruta, 'wb').write(cab + tabla + alias + cuerpo)

def descomprimir(dato):
    """Devuelve (texto_plano, tipo)."""
    if dato[:2] == b'\x1f\x8b':
        return gzip.decompress(dato), 'gzip'
    if dato[:2] == b'\x1e\x9b':
        return brotli.decompress(dato[8:]), 'brotli'
    return dato, None

def comprimir(dato, tipo):
    if tipo == 'gzip':
        return gzip.compress(dato, mtime=0)
    if tipo == 'brotli':
        return b'\x1e\x9b' + len(dato).to_bytes(6, 'little') + brotli.compress(dato)
    return dato
