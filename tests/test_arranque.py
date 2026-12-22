"""`uv run mis-lecturas`: puerto, interfaz y fichero de datos del arranque."""

import os
import socket
import subprocess
import sys
import time
import tomllib
from pathlib import Path

import httpx
import pytest

from menairos_demo_h2 import cli, config

LOOPBACK_HEX = "0100007F"  # 127.0.0.1 como lo escribe /proc/net/tcp


def test_el_puerto_por_defecto_es_8000() -> None:
    assert config.port({}) == 8000


@pytest.mark.parametrize(
    ("valor", "esperado"), [("9001", 9001), (" 80 ", 80), ("65535", 65535), ("", 8000)]
)
def test_el_puerto_sale_de_mis_lecturas_puerto(valor: str, esperado: int) -> None:
    assert config.port({"MIS_LECTURAS_PUERTO": valor}) == esperado


@pytest.mark.parametrize(
    "valor", ["0", "65536", "-1", "abc", "80.5", "٨٠", "8000 8001"]
)
def test_un_puerto_invalido_da_un_error_que_nombra_la_variable(valor: str) -> None:
    with pytest.raises(ValueError, match="MIS_LECTURAS_PUERTO"):
        config.port({"MIS_LECTURAS_PUERTO": valor})


def test_el_fichero_de_datos_sale_de_mis_lecturas_datos(tmp_path: Path) -> None:
    ruta = tmp_path / "otro.sqlite3"
    assert config.data_path({"MIS_LECTURAS_DATOS": str(ruta)}) == ruta
    assert config.data_path({}) == config.default_data_path()


def test_main_arranca_solo_en_127_0_0_1_y_con_el_puerto_de_la_variable(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    llamadas: list[dict] = []
    monkeypatch.setattr(cli.uvicorn, "run", lambda app, **kw: llamadas.append(kw))
    datos = tmp_path / "d.sqlite3"
    monkeypatch.setenv("MIS_LECTURAS_DATOS", str(datos))
    cli.main()
    assert llamadas == [{"host": "127.0.0.1", "port": 8000}]
    assert (
        datos.is_file()
    )  # el servicio usa el fichero de la variable, no el de siempre
    monkeypatch.setenv("MIS_LECTURAS_PUERTO", "8123")
    cli.main()
    assert llamadas[-1] == {"host": "127.0.0.1", "port": 8123}


def test_main_con_un_puerto_invalido_sale_sin_arrancar_ni_crear_el_fichero(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    llamadas: list[dict] = []
    monkeypatch.setattr(cli.uvicorn, "run", lambda app, **kw: llamadas.append(kw))
    datos = tmp_path / "d.sqlite3"
    monkeypatch.setenv("MIS_LECTURAS_DATOS", str(datos))
    monkeypatch.setenv("MIS_LECTURAS_PUERTO", "no")
    with pytest.raises(SystemExit, match="MIS_LECTURAS_PUERTO"):
        cli.main()
    assert llamadas == []
    assert not datos.exists()


def test_la_orden_mis_lecturas_apunta_a_main() -> None:
    raiz = config.project_root()
    proyecto = tomllib.loads((raiz / "pyproject.toml").read_text())["project"]
    assert proyecto["scripts"]["mis-lecturas"] == "menairos_demo_h2.cli:main"


def puerto_libre() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def escuchando(puerto: int) -> list[str]:
    """Direcciones locales (en hexadecimal) que escuchan en ese puerto, IPv4 e IPv6."""
    encontradas = []
    for tabla in ("/proc/net/tcp", "/proc/net/tcp6"):
        with open(tabla) as fichero:
            next(fichero)
            for linea in fichero:
                campos = linea.split()
                direccion, _, port_hex = campos[1].rpartition(":")
                if campos[3] == "0A" and int(port_hex, 16) == puerto:  # 0A = LISTEN
                    encontradas.append(direccion)
    return encontradas


@pytest.mark.slow
@pytest.mark.skipif(
    not os.path.exists("/proc/net/tcp"), reason="necesita /proc/net/tcp"
)
def test_el_proceso_real_escucha_solo_en_127_0_0_1_y_conserva_los_datos(
    tmp_path: Path,
) -> None:
    puerto = puerto_libre()
    datos = tmp_path / "datos" / "libros.sqlite3"
    entorno = {
        **os.environ,
        "MIS_LECTURAS_DATOS": str(datos),
        "MIS_LECTURAS_PUERTO": str(puerto),
    }
    url = f"http://127.0.0.1:{puerto}"

    def arrancar() -> subprocess.Popen[bytes]:
        proceso = subprocess.Popen(
            [sys.executable, "-m", "menairos_demo_h2"],
            env=entorno,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        limite = time.monotonic() + 30
        while time.monotonic() < limite:
            try:
                httpx.get(f"{url}/api/resumen", timeout=1)
                return proceso
            except httpx.TransportError:
                assert proceso.poll() is None, "el servicio se paró al arrancar"
                time.sleep(0.1)
        proceso.kill()
        raise AssertionError("el servicio no respondió a tiempo")

    proceso = arrancar()
    try:
        assert datos.is_file()  # el fichero elegido con MIS_LECTURAS_DATOS, no otro
        assert escuchando(puerto) == [
            LOOPBACK_HEX
        ]  # ni 0.0.0.0, ni IPv6, ni otra interfaz
        creado = httpx.post(f"{url}/api/libros", json={"titulo": "Dune", "autor": "A"})
        assert creado.status_code == 201
        assert (
            httpx.post(f"{url}/api/libros/{creado.json()['id']}/leido").status_code
            == 200
        )
        antes = httpx.get(f"{url}/api/libros").json()
    finally:
        proceso.terminate()
        proceso.wait(timeout=30)

    proceso = arrancar()  # se vuelve a arrancar sobre el mismo fichero
    try:
        assert httpx.get(f"{url}/api/libros").json() == antes
    finally:
        proceso.terminate()
        proceso.wait(timeout=30)
