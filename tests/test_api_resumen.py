"""GET /api/resumen: el año en curso y los libros leídos en él, con «hoy» fijado."""

from datetime import date

from fastapi.testclient import TestClient

from tests.conftest import FakeClock


def resumen(client: TestClient) -> dict:
    respuesta = client.get("/api/resumen")
    assert respuesta.status_code == 200
    return respuesta.json()


def marcar(client: TestClient, clock: FakeClock, dia: date, titulo: str) -> int:
    """Da de alta un libro y lo marca como leído con «hoy» en ese día."""
    alta = client.post("/api/libros", json={"titulo": titulo, "autor": "A"})
    identificador = alta.json()["id"]
    clock.today = dia
    assert client.post(f"/api/libros/{identificador}/leido").status_code == 200
    return identificador


def test_sin_libros_el_total_es_cero_y_el_anio_es_el_de_hoy(
    client: TestClient, clock: FakeClock
) -> None:
    clock.today = date(2026, 3, 15)
    assert resumen(client) == {"anio": 2026, "total": 0}


def test_el_resumen_solo_tiene_anio_y_total(client: TestClient) -> None:
    assert set(resumen(client)) == {"anio", "total"}


def test_un_pendiente_no_cuenta(client: TestClient) -> None:
    client.post("/api/libros", json={"titulo": "Dune", "autor": "A"})
    assert resumen(client)["total"] == 0


def test_el_31_de_diciembre_y_el_1_de_enero_cuentan_en_su_propio_anio(
    client: TestClient, clock: FakeClock
) -> None:
    marcar(client, clock, date(2025, 12, 31), "Fin de 2025")
    assert resumen(client) == {"anio": 2025, "total": 1}

    marcar(client, clock, date(2026, 1, 1), "Principio de 2026")
    assert resumen(client) == {"anio": 2026, "total": 1}  # el del 31/12 ya no cuenta

    marcar(client, clock, date(2026, 12, 31), "Fin de 2026")
    assert resumen(client) == {"anio": 2026, "total": 2}

    clock.today = date(2027, 1, 1)
    assert resumen(client) == {"anio": 2027, "total": 0}

    clock.today = date(2025, 12, 31)  # volver atrás: solo cuenta el de 2025
    assert resumen(client) == {"anio": 2025, "total": 1}


def test_los_libros_de_otros_anios_no_cuentan(
    client: TestClient, clock: FakeClock
) -> None:
    for anio in (2024, 2025, 2027, 2030):
        marcar(client, clock, date(anio, 6, 15), f"Del {anio}")
    clock.today = date(2026, 6, 15)
    assert resumen(client) == {"anio": 2026, "total": 0}
    marcar(client, clock, date(2026, 6, 15), "Del 2026")
    assert resumen(client) == {"anio": 2026, "total": 1}


def test_un_libro_devuelto_a_pendiente_deja_de_contar(
    client: TestClient, clock: FakeClock
) -> None:
    a = marcar(client, clock, date(2026, 2, 1), "A")
    marcar(client, clock, date(2026, 2, 2), "B")
    assert resumen(client)["total"] == 2
    client.delete(f"/api/libros/{a}/leido")
    assert resumen(client)["total"] == 1


def test_devolver_a_pendiente_un_libro_de_otro_anio_no_cambia_el_total(
    client: TestClient, clock: FakeClock
) -> None:
    viejo = marcar(client, clock, date(2025, 5, 5), "Viejo")
    marcar(client, clock, date(2026, 2, 2), "Nuevo")
    assert resumen(client)["total"] == 1
    assert client.delete(f"/api/libros/{viejo}/leido").status_code == 200
    assert resumen(client)["total"] == 1


def test_marcar_dos_veces_un_libro_lo_cuenta_una_sola_vez(
    client: TestClient, clock: FakeClock
) -> None:
    identificador = marcar(client, clock, date(2026, 2, 2), "A")
    client.post(f"/api/libros/{identificador}/leido")
    assert resumen(client)["total"] == 1
