"""Where the service listens, where it keeps its data and where the built web lives."""

import os
from collections.abc import Mapping
from pathlib import Path

HOST = "127.0.0.1"
DEFAULT_PORT = 8000
PORT_VARIABLE = "MIS_LECTURAS_PUERTO"
DATA_VARIABLE = "MIS_LECTURAS_DATOS"


def project_root() -> Path:
    """Root of the project: the folder that holds ``src/`` and ``web/``.

    The service runs from the source checkout (``uv run mis-lecturas``), which is the
    only layout where this path is right; a copy installed elsewhere needs
    ``MIS_LECTURAS_DATOS`` and an explicit ``web_dir``.
    """
    return Path(__file__).resolve().parents[2]


def default_data_path() -> Path:
    """Data file when ``MIS_LECTURAS_DATOS`` is not set (in a folder git ignores)."""
    return project_root() / "datos" / "mis-lecturas.sqlite3"


def default_web_dir() -> Path:
    """Folder that ``npm run build`` leaves with the static web."""
    return project_root() / "web" / "dist" / "client"


def data_path(env: Mapping[str, str] | None = None) -> Path:
    """Path of the SQLite file: the one in ``MIS_LECTURAS_DATOS`` or the default one."""
    env = os.environ if env is None else env
    value = env.get(DATA_VARIABLE, "").strip()
    return Path(value) if value else default_data_path()


def port(env: Mapping[str, str] | None = None) -> int:
    """Port to listen on: the one in ``MIS_LECTURAS_PUERTO`` or 8000.

    Raises ``ValueError``, with a message for the reader, if it is not a valid port.
    """
    env = os.environ if env is None else env
    value = env.get(PORT_VARIABLE, "").strip()
    if not value:
        return DEFAULT_PORT
    if not value.isascii() or not value.isdigit() or not 1 <= int(value) <= 65535:
        raise ValueError(
            f"{PORT_VARIABLE} debe ser un puerto entre 1 y 65535 (vale «{value}»)."
        )
    return int(value)
