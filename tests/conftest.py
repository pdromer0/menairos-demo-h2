"""Shared fixtures: each test has its own temporary data file and its own clock."""

from collections.abc import Callable
from datetime import date
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from menairos_demo_h2.app import create_app
from menairos_demo_h2.config import DATA_VARIABLE, PORT_VARIABLE


class FakeClock:
    """A settable «today»: the tests never read the real clock."""

    def __init__(self, today: date) -> None:
        self.today = today

    def __call__(self) -> date:
        return self.today


@pytest.fixture(autouse=True)
def isolated_environment(
    tmp_path_factory: pytest.TempPathFactory, monkeypatch: pytest.MonkeyPatch
) -> None:
    """No test can fall back to the reader's data file or port."""
    guard = tmp_path_factory.mktemp("guard") / "never-used-by-a-test.sqlite3"
    monkeypatch.setenv(DATA_VARIABLE, str(guard))
    monkeypatch.delenv(PORT_VARIABLE, raising=False)


@pytest.fixture
def data_file(tmp_path: Path) -> Path:
    return tmp_path / "data" / "libros.sqlite3"


@pytest.fixture
def clock() -> FakeClock:
    return FakeClock(date(2026, 3, 15))


@pytest.fixture
def make_client(data_file: Path, clock: FakeClock) -> Callable[..., TestClient]:
    """Builds a client on the temporary file; call it again to «restart the service»."""

    def make(web_dir: Path | None = None) -> TestClient:
        return TestClient(
            create_app(
                data_file, today=clock, web_dir=web_dir or data_file.parent / "no-web"
            )
        )

    return make


@pytest.fixture
def client(make_client: Callable[..., TestClient]) -> TestClient:
    return make_client()
