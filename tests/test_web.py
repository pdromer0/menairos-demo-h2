"""La web construida: sus ficheros, index.html en las demás rutas y el aviso."""

from collections.abc import Callable
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from menairos_demo_h2 import config

INDEX = "<!doctype html><title>Mis lecturas</title><div id=root></div>"
SCRIPT = "console.log('hola');\n"


@pytest.fixture
def web(tmp_path: Path) -> Path:
    carpeta = tmp_path / "web-construida"
    (carpeta / "assets").mkdir(parents=True)
    (carpeta / "index.html").write_text(INDEX)
    (carpeta / "assets" / "app.js").write_text(SCRIPT)
    (carpeta / "favicon.svg").write_bytes(b"<svg/>")
    (tmp_path / "secreto.txt").write_text("SECRETO")  # fuera de la carpeta de la web
    return carpeta


def test_sirve_sus_ficheros_tal_cual(
    make_client: Callable[..., TestClient], web: Path
) -> None:
    cliente = make_client(web)
    js = cliente.get("/assets/app.js")
    assert js.status_code == 200
    assert js.text == SCRIPT
    assert js.headers["content-type"].startswith(
        ("text/javascript", "application/javascript")
    )
    svg = cliente.get("/favicon.svg")
    assert (svg.status_code, svg.content) == (200, b"<svg/>")
    assert svg.headers["content-type"].startswith("image/svg+xml")


@pytest.mark.parametrize("ruta", ["/", "/index.html"])
def test_la_raiz_y_index_devuelven_index_html(
    make_client: Callable[..., TestClient], web: Path, ruta: str
) -> None:
    respuesta = make_client(web).get(ruta)
    assert respuesta.status_code == 200
    assert respuesta.text == INDEX
    assert respuesta.headers["content-type"].startswith("text/html")


@pytest.mark.parametrize(
    "ruta", ["/libros/3", "/otra/ruta/profunda", "/assets", "/assets/", "/no-existe.js"]
)
def test_cualquier_otra_ruta_que_no_empieza_por_api_devuelve_index_html(
    make_client: Callable[..., TestClient], web: Path, ruta: str
) -> None:
    respuesta = make_client(web).get(ruta)
    assert (respuesta.status_code, respuesta.text) == (200, INDEX)


@pytest.mark.parametrize(
    "ruta", ["/api", "/api/", "/api/no-existe", "/api/libros/1/leido"]
)
def test_las_rutas_de_api_no_caen_en_index_html(
    make_client: Callable[..., TestClient], web: Path, ruta: str
) -> None:
    respuesta = make_client(web).get(ruta)
    assert respuesta.status_code == 404
    assert set(respuesta.json()) == {"error"}


def test_una_ruta_que_solo_empieza_como_api_si_es_de_la_web(
    make_client: Callable[..., TestClient], web: Path
) -> None:
    respuesta = make_client(web).get("/apiario")
    assert (respuesta.status_code, respuesta.text) == (200, INDEX)


def test_la_api_sigue_funcionando_con_la_web_construida(
    make_client: Callable[..., TestClient], web: Path
) -> None:
    cliente = make_client(web)
    assert cliente.get("/api/libros").json() == {"pendientes": [], "leidos": []}
    assert cliente.get("/api/resumen").status_code == 200


@pytest.mark.parametrize(
    "ruta",
    ["/%2e%2e/secreto.txt", "/assets/%2e%2e/%2e%2e/secreto.txt", "/..%2fsecreto.txt"],
)
def test_no_sale_de_la_carpeta_de_la_web(
    make_client: Callable[..., TestClient], web: Path, ruta: str
) -> None:
    respuesta = make_client(web).get(ruta)
    assert "SECRETO" not in respuesta.text
    assert respuesta.text == INDEX


def test_una_ruta_absoluta_no_sale_de_la_carpeta_de_la_web(
    make_client: Callable[..., TestClient], web: Path
) -> None:
    secreto = web.parent / "secreto.txt"
    # «%2F» llega como un «/» al principio del segmento (httpx colapsa un «//» literal).
    respuesta = make_client(web).get("/%2F" + str(secreto)[1:])
    assert "SECRETO" not in respuesta.text
    assert respuesta.text == INDEX


def test_un_enlace_que_apunta_fuera_no_se_sirve(
    make_client: Callable[..., TestClient], web: Path
) -> None:
    (web / "enlace.txt").symlink_to(web.parent / "secreto.txt")
    respuesta = make_client(web).get("/enlace.txt")
    assert "SECRETO" not in respuesta.text


def test_una_ruta_con_un_caracter_nulo_no_rompe_el_servicio(
    make_client: Callable[..., TestClient], web: Path
) -> None:
    respuesta = make_client(web).get("/a%00b")
    assert (respuesta.status_code, respuesta.text) == (200, INDEX)


@pytest.mark.parametrize("ruta", ["/", "/libros/3", "/assets/app.js"])
def test_sin_la_web_construida_responde_404_con_un_texto_que_lo_dice(
    client: TestClient, ruta: str
) -> None:
    respuesta = client.get(ruta)
    assert respuesta.status_code == 404
    assert respuesta.headers["content-type"].startswith("text/plain")
    assert "Falta construir la web" in respuesta.text
    assert "npm run build" in respuesta.text


def test_una_carpeta_sin_index_html_cuenta_como_web_sin_construir(
    make_client: Callable[..., TestClient], tmp_path: Path
) -> None:
    vacia = tmp_path / "vacia"
    vacia.mkdir()
    assert make_client(vacia).get("/").status_code == 404


def test_la_api_funciona_sin_la_web_construida(client: TestClient) -> None:
    assert client.get("/api/resumen").status_code == 200


def test_construir_la_web_con_el_servicio_en_marcha_se_nota_sin_reiniciar(
    make_client: Callable[..., TestClient], tmp_path: Path
) -> None:
    carpeta = tmp_path / "se-construye-despues"
    cliente = make_client(carpeta)
    assert cliente.get("/").status_code == 404
    carpeta.mkdir()
    (carpeta / "index.html").write_text(INDEX)
    assert cliente.get("/").text == INDEX


def test_la_carpeta_por_defecto_es_la_que_deja_la_construccion_de_la_web() -> None:
    # web/react-router.config.ts dice dónde deja `npm run build` la web estática.
    raiz = config.project_root()
    ajustes = (raiz / "web" / "react-router.config.ts").read_text()
    assert 'buildDirectory: "dist"' in ajustes
    assert config.default_web_dir() == raiz / "web" / "dist" / "client"
