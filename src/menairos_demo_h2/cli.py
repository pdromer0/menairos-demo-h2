"""Entry point of ``uv run mis-lecturas``: the service, on the loopback interface."""

import uvicorn

from menairos_demo_h2 import config
from menairos_demo_h2.app import create_app


def main() -> None:
    """Start the service on ``127.0.0.1``, on the port of the environment (or 8000)."""
    try:
        listen_port = config.port()
    except ValueError as error:
        raise SystemExit(str(error)) from error
    app = create_app(config.data_path())
    uvicorn.run(app, host=config.HOST, port=listen_port)
