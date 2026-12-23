"""Pruebas de la bienvenida (herramientas/configurar-inicial.py): preferencias que deja escritas. Sin pantalla."""
import importlib.util, json, tempfile, unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('configurar', RAIZ / 'herramientas' / 'configurar-inicial.py')
cfg = importlib.util.module_from_spec(spec); spec.loader.exec_module(cfg)


def leer(perfil):
    return json.loads((Path(perfil) / 'Default' / 'Preferences').read_text(encoding='utf-8'))


class Bienvenida(unittest.TestCase):
    def test_buscadores_completos(self):
        b = cfg.cargar('buscadores.json')
        for clave, _ in cfg.BUSCADORES:
            self.assertIn(clave, b, clave)
            self.assertTrue(b[clave]['guid'] and b[clave]['template_url_data']['url'].startswith('https://'), clave)

    def test_valores_de_fabrica_son_clasico(self):
        with tempfile.TemporaryDirectory() as t:
            self.assertEqual(cfg.aplicar(t), 'creado')
            p = leer(t)
            self.assertEqual(p['helium']['browser']['layout'], 0)
            self.assertNotIn('default_search_provider_data', p)   # sin elegir, queda el de Helium
            self.assertEqual(p['extensions']['pinned_extensions'], ['kmnjoeidihghljjfipmhkcbfhhoblpnm'])

    def test_elegir_diseno_y_buscador(self):
        with tempfile.TemporaryDirectory() as t:
            cfg.aplicar(t, 'vertical', 'brave')
            p = leer(t)
            self.assertEqual(p['helium']['browser'], {'layout': 2, 'vertical_right_aligned': True})
            self.assertEqual(p['default_search_provider_data']['template_url_data']['short_name'], 'Brave Search')

    def test_no_pisa_un_perfil_existente(self):
        with tempfile.TemporaryDirectory() as t:
            cfg.aplicar(t, 'compacto', 'google')
            self.assertEqual(cfg.aplicar(t, 'vertical', 'kagi'), 'existe')
            self.assertEqual(leer(t)['helium']['browser']['layout'], 1)

    def test_forzar_solo_cambia_diseno_y_buscador(self):
        with tempfile.TemporaryDirectory() as t:
            cfg.aplicar(t, 'vertical', 'google')
            p = Path(t) / 'Default' / 'Preferences'
            d = json.loads(p.read_text()); d['mis_datos'] = {'x': 1}; p.write_text(json.dumps(d))
            self.assertEqual(cfg.aplicar(t, 'clasico', 'kagi', forzar=True), 'cambiado')
            d = leer(t)
            self.assertEqual(d['mis_datos'], {'x': 1})
            self.assertEqual(d['helium']['browser'], {'layout': 0})   # sin restos de «vertical»
            self.assertEqual(d['default_search_provider_data']['template_url_data']['short_name'], 'Kagi')


if __name__ == '__main__':
    unittest.main()
