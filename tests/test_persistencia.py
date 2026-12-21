"""Parar y volver a arrancar el servicio sobre el mismo fichero no cambia nada."""

import sqlite3
import time
from collections.abc import Callable
from datetime import date
from pathlib import Path

from fastapi.testclient import TestClient

from menairos_demo_h2 import config
from menairos_demo_h2.app import create_app
from tests.conftest import FakeClock


def test_si_falta_el_fichero_se_crea_vacio_al_arrancar(
    data_file: Path, make_client: Callable[..., TestClient]
) -> None:
    assert not data_file.exists()
    cliente = make_client()
    assert data_file.is_file()  # con su carpeta, aunque no existiera
    assert cliente.get("/api/libros").json() == {"pendientes": [], "leidos": []}


def test_los_libros_sus_estados_fechas_y_ordenes_sobreviven_a_un_reinicio(
    make_client: Callable[..., TestClient], clock: FakeClock
) -> None:
    antes = make_client()
    ids = {}
    for nombre in ["P1", "L1", "L2", "P2", "L3"]:
        alta = antes.post("/api/libros", json={"titulo": nombre, "autor": "A"})
        ids[nombre] = alta.json()["id"]
    # L2 y L3 el mismo día, marcados en orden contrario al de alta (L2 se dio de alta
    # antes que L3, pero se marca la última); L1, un día antes.
    for nombre, dia in [
        ("L1", date(2026, 3, 1)),
        ("L3", date(2026, 3, 2)),
        ("L2", date(2026, 3, 2)),
    ]:
        clock.today = dia
        antes.post(f"/api/libros/{ids[nombre]}/leido")
    esperado = antes.get("/api/libros").json()
    assert [libro["titulo"] for libro in esperado["pendientes"]] == ["P1", "P2"]
    assert [libro["titulo"] for libro in esperado["leidos"]] == ["L2", "L3", "L1"]
    resumen = antes.get("/api/resumen").json()
    antes.close()

    despues = make_client()  # otro servicio sobre el mismo fichero
    assert despues.get("/api/libros").json() == esperado
    assert despues.get("/api/resumen").json() == resumen
    assert resumen == {"anio": 2026, "total": 3}


def test_lo_que_se_hace_despues_del_reinicio_tambien_se_guarda(
    make_client: Callable[..., TestClient],
) -> None:
    primero = make_client()
    libro = primero.post("/api/libros", json={"titulo": "Dune", "autor": "A"}).json()
    segundo = make_client()
    segundo.post(f"/api/libros/{libro['id']}/leido")
    nuevo = segundo.post("/api/libros", json={"titulo": "Otro", "autor": "B"}).json()
    tercero = make_client()
    datos = tercero.get("/api/libros").json()
    assert [item["id"] for item in datos["leidos"]] == [libro["id"]]
    assert [item["id"] for item in datos["pendientes"]] == [nuevo["id"]]
    assert nuevo["id"] != libro["id"]


def test_el_id_de_un_libro_no_se_reutiliza_tras_el_reinicio(
    make_client: Callable[..., TestClient],
) -> None:
    ids = []
    for _ in range(3):
        cliente = make_client()
        ids.append(
            cliente.post("/api/libros", json={"titulo": "T", "autor": "A"}).json()["id"]
        )
    assert len(set(ids)) == 3


def test_una_peticion_que_falla_no_cambia_el_fichero(
    data_file: Path, client: TestClient
) -> None:
    client.post("/api/libros", json={"titulo": "Dune", "autor": "A"})

    def foto() -> list[tuple]:
        with sqlite3.connect(data_file) as conexion:
            return conexion.execute("SELECT * FROM books ORDER BY id").fetchall()

    antes = foto()
    client.post("/api/libros", json={"titulo": "", "autor": "A"})
    client.post("/api/libros/999/leido")
    client.delete("/api/libros/999/leido")
    assert foto() == antes


def test_leer_las_listas_y_el_resumen_no_espera_a_una_escritura_en_curso(
    data_file: Path, client: TestClient
) -> None:
    libro = client.post("/api/libros", json={"titulo": "Dune", "autor": "A"}).json()
    escritor = sqlite3.connect(data_file, isolation_level=None)
    try:
        escritor.execute("BEGIN IMMEDIATE")  # una escritura sin acabar
        # Las lecturas no se quedan esperando su bloqueo (el tiempo máximo es de 10 s).
        inicio = time.monotonic()
        assert client.get("/api/libros").json()["pendientes"] == [libro]
        assert client.get("/api/resumen").status_code == 200
        assert time.monotonic() - inicio < 5
    finally:
        escritor.close()


def test_el_fichero_por_defecto_cuelga_de_una_carpeta_que_git_ignora() -> None:
    por_defecto = config.default_data_path()
    assert por_defecto.parent.name == "datos"
    assert por_defecto.is_relative_to(config.project_root())
    ignorados = (config.project_root() / ".gitignore").read_text().splitlines()
    assert "datos/" in ignorados


def test_los_tests_nunca_usan_el_fichero_por_defecto(data_file: Path) -> None:
    # La variable de entorno que fija conftest.py apunta a otro sitio, y create_app pide
    # siempre la ruta: no hay forma de llegar al fichero del lector por descuido.
    assert config.data_path() != config.default_data_path()

    def estado() -> tuple[int, int] | None:
        # Lo que hay en la máquina (el lector puede tener ya su fichero): se compara
        # lo de antes con lo de después, no se exige que no exista.
        try:
            ficha = config.default_data_path().stat()
        except FileNotFoundError:
            return None
        return ficha.st_mtime_ns, ficha.st_size

    antes = estado()
    cliente = TestClient(create_app(data_file))
    libro = cliente.post("/api/libros", json={"titulo": "Dune", "autor": "A"}).json()
    cliente.post(f"/api/libros/{libro['id']}/leido")
    assert estado() == antes
