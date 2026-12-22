"""The HTTP service: the books API under ``/api`` and the built web at ``/``."""

from collections.abc import Callable
from datetime import date
from pathlib import Path
from typing import Annotated, Any

from fastapi import Body, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.responses import Response

from menairos_demo_h2.config import default_web_dir
from menairos_demo_h2.store import Book, BookStore

MAX_TEXT_LENGTH = 200

_FIELDS = {"titulo": "el título del libro", "autor": "el autor del libro"}

_MISSING_WEB = (
    "Falta construir la web: ejecuta «npm run build» y vuelve a abrir esta página."
)


class ApiError(Exception):
    """An error the API answers with ``{"error": message}`` and the given status."""

    def __init__(self, status: int, message: str) -> None:
        super().__init__(message)
        self.status = status
        self.message = message


def _error(status: int, message: str) -> JSONResponse:
    return JSONResponse({"error": message}, status_code=status)


def _book_json(book: Book) -> dict[str, Any]:
    return {
        "id": book.id,
        "titulo": book.title,
        "autor": book.author,
        "fecha_lectura": book.read_date,
    }


def _clean_text(body: dict[str, Any], field: str) -> str:
    """The trimmed text of a required field, or a 422 that names the field."""
    meaning = _FIELDS[field]
    value = body.get(field)
    if value is None:
        raise ApiError(422, f"«{field}» es obligatorio: escribe {meaning}.")
    if not isinstance(value, str):
        raise ApiError(422, f"«{field}» debe ser un texto: escribe {meaning}.")
    text = value.strip()
    if not text:
        raise ApiError(422, f"«{field}» no puede estar vacío: escribe {meaning}.")
    if len(text) > MAX_TEXT_LENGTH:
        raise ApiError(
            422, f"«{field}» no puede pasar de {MAX_TEXT_LENGTH} caracteres."
        )
    return text


def create_app(
    data_file: Path,
    *,
    today: Callable[[], date] = date.today,
    web_dir: Path | None = None,
) -> FastAPI:
    """Build the service on a data file (created empty if missing).

    ``today`` gives the local date of the machine; tests replace it. ``web_dir`` is
    the folder ``npm run build`` leaves (checked on every request, so building the web
    later works).
    """
    store = BookStore(data_file)
    web_root = default_web_dir() if web_dir is None else web_dir
    app = FastAPI(title="Mis lecturas", docs_url=None, redoc_url=None, openapi_url=None)

    @app.exception_handler(ApiError)
    async def api_error(request: Request, exc: ApiError) -> JSONResponse:
        return _error(exc.status, exc.message)

    @app.exception_handler(RequestValidationError)
    async def validation_error(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        if any(error["loc"][:1] == ("path",) for error in exc.errors()):
            return _error(404, "No existe ese libro.")  # an id that is not a number
        return _error(422, "El cuerpo debe ser un objeto JSON con «titulo» y «autor».")

    @app.exception_handler(StarletteHTTPException)
    async def http_error(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        messages = {
            404: "No existe esa ruta.",
            405: "Ese método no está permitido en esta ruta.",
        }
        return _error(exc.status_code, messages.get(exc.status_code, str(exc.detail)))

    @app.get("/api/libros")
    def list_books() -> dict[str, list[dict[str, Any]]]:
        pending, read = store.lists()
        return {
            "pendientes": [_book_json(book) for book in pending],
            "leidos": [_book_json(book) for book in read],
        }

    @app.post("/api/libros", status_code=201)
    def add_book(body: Annotated[dict[str, Any], Body()]) -> dict[str, Any]:
        title = _clean_text(body, "titulo")
        author = _clean_text(body, "autor")
        return _book_json(store.add(title, author))

    @app.post("/api/libros/{book_id}/leido")
    def mark_read(book_id: int) -> dict[str, Any]:
        book = store.mark_read(book_id, today())
        if book is None:
            raise ApiError(404, "No existe ese libro.")
        return _book_json(book)

    @app.delete("/api/libros/{book_id}/leido")
    def mark_pending(book_id: int) -> dict[str, Any]:
        book = store.mark_pending(book_id)
        if book is None:
            raise ApiError(404, "No existe ese libro.")
        return _book_json(book)

    @app.get("/api/resumen")
    def summary() -> dict[str, int]:
        year = today().year
        return {"anio": year, "total": store.count_read_in_year(year)}

    @app.get("/{path:path}", include_in_schema=False)
    def web(path: str) -> Response:
        if path == "api" or path.startswith("api/"):
            raise ApiError(404, "No existe esa ruta.")
        index = web_root / "index.html"
        if not index.is_file():
            return PlainTextResponse(_MISSING_WEB, status_code=404)
        # Never leave the web folder, whatever the path says (``..``, absolute, links).
        target = index
        try:
            candidate = (web_root / path).resolve()
            if candidate.is_file() and candidate.is_relative_to(web_root.resolve()):
                target = candidate
        except OSError, ValueError:  # e.g. a NUL character or an endless link loop
            pass
        return FileResponse(target)

    return app
