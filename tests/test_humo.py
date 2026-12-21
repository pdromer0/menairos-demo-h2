"""Test de humo: el paquete se importa."""

import menairos_demo_h2


def test_el_paquete_se_importa() -> None:
    assert menairos_demo_h2.__version__ == "0.1.0"
