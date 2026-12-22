"""Las rutas de libros de diseno.md §API: contrato, estados y errores."""

from datetime import date

import pytest
from fastapi.testclient import TestClient

from tests.conftest import FakeClock


def alta(client: TestClient, titulo: str, autor: str) -> dict:
    respuesta = client.post("/api/libros", json={"titulo": titulo, "autor": autor})
    assert respuesta.status_code == 201
    return respuesta.json()


def listas(client: TestClient) -> dict:
    respuesta = client.get("/api/libros")
    assert respuesta.status_code == 200
    return respuesta.json()


def titulos(libros: list[dict]) -> list[str]:
    return [libro["titulo"] for libro in libros]


# --- GET /api/libros ---


def test_sin_libros_las_dos_listas_salen_vacias(client: TestClient) -> None:
    assert listas(client) == {"pendientes": [], "leidos": []}


def test_los_pendientes_salen_en_el_orden_de_alta(client: TestClient) -> None:
    for titulo in ["Uno", "Dos", "Tres"]:
        alta(client, titulo, "Autora")
    assert [libro["titulo"] for libro in listas(client)["pendientes"]] == [
        "Uno",
        "Dos",
        "Tres",
    ]


def test_los_leidos_salen_de_la_fecha_mas_reciente_a_la_mas_antigua(
    client: TestClient, clock: FakeClock
) -> None:
    x, y, z = (alta(client, nombre, "A") for nombre in "XYZ")
    for libro, dia in [
        (x, date(2026, 3, 1)),
        (y, date(2026, 5, 1)),
        (z, date(2025, 12, 31)),
    ]:
        clock.today = dia
        client.post(f"/api/libros/{libro['id']}/leido")
    leidos = listas(client)["leidos"]
    assert [libro["titulo"] for libro in leidos] == ["Y", "X", "Z"]
    assert [libro["fecha_lectura"] for libro in leidos] == [
        "2026-05-01",
        "2026-03-01",
        "2025-12-31",
    ]


def test_con_la_misma_fecha_sale_primero_el_ultimo_marcado(
    client: TestClient,
) -> None:
    primero = alta(client, "Alta primero", "A")
    segundo = alta(client, "Alta segundo", "A")
    client.post(
        f"/api/libros/{segundo['id']}/leido"
    )  # se marca antes el segundo en darse de alta
    client.post(f"/api/libros/{primero['id']}/leido")
    leidos = listas(client)["leidos"]
    assert [libro["titulo"] for libro in leidos] == ["Alta primero", "Alta segundo"]


def test_un_libro_devuelto_a_pendiente_vuelve_a_su_sitio_de_alta(
    client: TestClient,
) -> None:
    dos = [alta(client, nombre, "A") for nombre in ["Uno", "Dos", "Tres"]][1]
    client.post(f"/api/libros/{dos['id']}/leido")
    assert titulos(listas(client)["pendientes"]) == ["Uno", "Tres"]
    client.delete(f"/api/libros/{dos['id']}/leido")
    assert titulos(listas(client)["pendientes"]) == ["Uno", "Dos", "Tres"]


# --- POST /api/libros ---


def test_un_alta_valida_responde_201_con_el_libro_pendiente(client: TestClient) -> None:
    respuesta = client.post(
        "/api/libros", json={"titulo": "Dune", "autor": "Frank Herbert"}
    )
    assert respuesta.status_code == 201
    libro = respuesta.json()
    assert set(libro) == {"id", "titulo", "autor", "fecha_lectura"}
    assert (libro["titulo"], libro["autor"], libro["fecha_lectura"]) == (
        "Dune",
        "Frank Herbert",
        None,
    )
    assert isinstance(libro["id"], int)
    assert listas(client) == {"pendientes": [libro], "leidos": []}


def test_el_alta_guarda_titulo_y_autor_sin_los_espacios_de_los_extremos(
    client: TestClient,
) -> None:
    libro = alta(client, "  \t Dune \n", "  Frank  Herbert  ")
    assert (libro["titulo"], libro["autor"]) == ("Dune", "Frank  Herbert")
    assert listas(client)["pendientes"][0]["titulo"] == "Dune"


def test_el_alta_acepta_texto_unicode_y_se_conserva_tal_cual(
    client: TestClient,
) -> None:
    libro = alta(client, "El señor de los anillos <b>1</b>", "Tolkien ✍")
    assert listas(client)["pendientes"] == [libro]
    assert libro["titulo"] == "El señor de los anillos <b>1</b>"


def test_dos_altas_iguales_crean_dos_libros_y_marcar_uno_deja_el_otro_pendiente(
    client: TestClient,
) -> None:
    uno = alta(client, "Dune", "Frank Herbert")
    otro = alta(client, "Dune", "Frank Herbert")
    assert uno["id"] != otro["id"]
    client.post(f"/api/libros/{uno['id']}/leido")
    datos = listas(client)
    assert [libro["id"] for libro in datos["pendientes"]] == [otro["id"]]
    assert [libro["id"] for libro in datos["leidos"]] == [uno["id"]]


@pytest.mark.parametrize("campo", ["titulo", "autor"])
@pytest.mark.parametrize(
    "valor",
    [
        pytest.param(None, id="null"),
        pytest.param(12, id="numero"),
        pytest.param(True, id="booleano"),
        pytest.param(["Dune"], id="lista"),
        pytest.param({"a": 1}, id="objeto"),
        pytest.param("", id="vacio"),
        pytest.param("   \t\n", id="solo-espacios"),
        pytest.param("x" * 201, id="201-caracteres"),
        pytest.param("é" * 201, id="201-caracteres-no-ascii"),
    ],
)
def test_un_alta_invalida_responde_422_nombra_el_campo_y_no_guarda_nada(
    client: TestClient, campo: str, valor: object
) -> None:
    cuerpo = {"titulo": "Dune", "autor": "Frank Herbert"}
    cuerpo[campo] = valor  # type: ignore[assignment]
    respuesta = client.post("/api/libros", json=cuerpo)
    assert respuesta.status_code == 422
    assert set(respuesta.json()) == {"error"}
    assert f"«{campo}»" in respuesta.json()["error"]
    assert listas(client) == {"pendientes": [], "leidos": []}


@pytest.mark.parametrize("campo", ["titulo", "autor"])
def test_un_alta_sin_el_campo_responde_422_y_lo_nombra(
    client: TestClient, campo: str
) -> None:
    cuerpo = {"titulo": "Dune", "autor": "Frank Herbert"}
    del cuerpo[campo]
    respuesta = client.post("/api/libros", json=cuerpo)
    assert respuesta.status_code == 422
    assert f"«{campo}»" in respuesta.json()["error"]
    assert listas(client)["pendientes"] == []


def test_si_fallan_los_dos_campos_el_mensaje_nombra_el_primero_y_no_guarda(
    client: TestClient,
) -> None:
    respuesta = client.post("/api/libros", json={"titulo": " ", "autor": ""})
    assert respuesta.status_code == 422
    assert "«titulo»" in respuesta.json()["error"]
    assert listas(client)["pendientes"] == []


def test_el_limite_es_de_200_caracteres_ya_recortados(client: TestClient) -> None:
    justo = alta(client, "x" * 200, "é" * 200)
    assert (len(justo["titulo"]), len(justo["autor"])) == (200, 200)
    con_espacios = alta(client, "  " + "y" * 200 + "  ", "A")
    assert con_espacios["titulo"] == "y" * 200
    assert len(listas(client)["pendientes"]) == 2


@pytest.mark.parametrize(
    "contenido",
    [b"", b"no es json", b"[]", b'"texto"', b"null", b"12"],
    ids=["vacio", "no-json", "lista", "texto", "null", "numero"],
)
def test_un_cuerpo_que_no_es_un_objeto_responde_422_y_no_guarda(
    client: TestClient, contenido: bytes
) -> None:
    respuesta = client.post(
        "/api/libros", content=contenido, headers={"Content-Type": "application/json"}
    )
    assert respuesta.status_code == 422
    assert set(respuesta.json()) == {"error"}
    assert listas(client)["pendientes"] == []


def test_los_campos_de_mas_se_ignoran(client: TestClient) -> None:
    respuesta = client.post(
        "/api/libros",
        json={
            "titulo": "Dune",
            "autor": "Frank Herbert",
            "id": 99,
            "fecha_lectura": "2020-01-01",
        },
    )
    assert respuesta.status_code == 201
    assert respuesta.json()["id"] != 99
    assert respuesta.json()["fecha_lectura"] is None


# --- POST y DELETE /api/libros/{id}/leido ---


def test_marcar_guarda_la_fecha_de_hoy_y_pasa_a_leidos(
    client: TestClient, clock: FakeClock
) -> None:
    libro = alta(client, "Dune", "Frank Herbert")
    clock.today = date(2026, 7, 4)
    respuesta = client.post(f"/api/libros/{libro['id']}/leido")
    assert respuesta.status_code == 200
    esperado = {**libro, "fecha_lectura": "2026-07-04"}
    assert respuesta.json() == esperado
    assert listas(client) == {"pendientes": [], "leidos": [esperado]}


def test_marcar_un_leido_responde_200_y_conserva_su_fecha(
    client: TestClient, clock: FakeClock
) -> None:
    libro = alta(client, "Dune", "Frank Herbert")
    clock.today = date(2026, 7, 4)
    client.post(f"/api/libros/{libro['id']}/leido")
    clock.today = date(2026, 9, 9)
    respuesta = client.post(f"/api/libros/{libro['id']}/leido")
    assert respuesta.status_code == 200
    assert respuesta.json()["fecha_lectura"] == "2026-07-04"
    assert listas(client)["leidos"][0]["fecha_lectura"] == "2026-07-04"


def test_marcar_un_leido_no_cambia_su_puesto_entre_los_leidos(
    client: TestClient,
) -> None:
    uno = alta(client, "Uno", "A")
    dos = alta(client, "Dos", "A")
    client.post(f"/api/libros/{uno['id']}/leido")
    client.post(f"/api/libros/{dos['id']}/leido")
    client.post(f"/api/libros/{uno['id']}/leido")  # ya estaba leído: nada cambia
    assert [libro["titulo"] for libro in listas(client)["leidos"]] == ["Dos", "Uno"]


def test_devolver_borra_la_fecha_y_pasa_a_pendientes(client: TestClient) -> None:
    libro = alta(client, "Dune", "Frank Herbert")
    client.post(f"/api/libros/{libro['id']}/leido")
    respuesta = client.delete(f"/api/libros/{libro['id']}/leido")
    assert respuesta.status_code == 200
    assert respuesta.json() == libro  # pendiente y sin fecha
    assert listas(client) == {"pendientes": [libro], "leidos": []}


def test_devolver_un_pendiente_responde_200_sin_cambiar_nada(
    client: TestClient,
) -> None:
    libro = alta(client, "Dune", "Frank Herbert")
    respuesta = client.delete(f"/api/libros/{libro['id']}/leido")
    assert respuesta.status_code == 200
    assert respuesta.json() == libro
    assert listas(client) == {"pendientes": [libro], "leidos": []}


@pytest.mark.parametrize("metodo", ["post", "delete"])
@pytest.mark.parametrize(
    "identificador",
    ["999", "0", "-1", "abc", "1.5", str(2**63), str(2**200)],
)
def test_marcar_o_devolver_un_libro_que_no_existe_responde_404_y_no_cambia_nada(
    client: TestClient, metodo: str, identificador: str
) -> None:
    existente = alta(client, "Dune", "Frank Herbert")
    respuesta = client.request(metodo, f"/api/libros/{identificador}/leido")
    assert respuesta.status_code == 404
    assert set(respuesta.json()) == {"error"}
    assert listas(client) == {"pendientes": [existente], "leidos": []}


# --- Otras rutas ---


@pytest.mark.parametrize(
    ("metodo", "ruta", "estado"),
    [
        ("get", "/api/nada", 404),
        ("get", "/api", 404),
        ("get", "/api/libros/1/leido", 404),
        ("delete", "/api/libros", 405),
        ("put", "/api/libros", 405),
        ("post", "/api/resumen", 405),
    ],
)
def test_las_rutas_o_metodos_desconocidos_de_la_api_dan_su_error_en_json(
    client: TestClient, metodo: str, ruta: str, estado: int
) -> None:
    respuesta = client.request(metodo, ruta)
    assert respuesta.status_code == estado
    assert set(respuesta.json()) == {"error"}
