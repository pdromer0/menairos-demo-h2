"""SQLite store for the books: the only place that reads and writes the data file."""

import sqlite3
from collections.abc import Iterator
from contextlib import closing, contextmanager
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from pathlib import Path

# SQLite integers are signed 64-bit; a larger id cannot belong to any book.
_MAX_ID = 2**63 - 1

_SCHEMA = """
CREATE TABLE IF NOT EXISTS books (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    title     TEXT NOT NULL,
    author    TEXT NOT NULL,
    read_date TEXT,
    added_at  TEXT NOT NULL,
    read_at   TEXT,
    CHECK ((read_date IS NULL) = (read_at IS NULL))
)
"""

_COLUMNS = "id, title, author, read_date"


@dataclass(frozen=True)
class Book:
    """A book as the API shows it. It is read if and only if ``read_date`` is set."""

    id: int
    title: str
    author: str
    read_date: str | None  # YYYY-MM-DD


def _book(row: tuple[int, str, str, str | None]) -> Book:
    return Book(id=row[0], title=row[1], author=row[2], read_date=row[3])


class BookStore:
    """Books kept in one SQLite file, created empty if it does not exist."""

    def __init__(self, path: Path) -> None:
        self._path = path
        path.parent.mkdir(parents=True, exist_ok=True)
        with self._transaction() as conn:
            conn.execute(_SCHEMA)

    @contextmanager
    def _transaction(self, *, write: bool = True) -> Iterator[sqlite3.Connection]:
        """One connection per operation; all or nothing, so a failure changes none.

        Only writes take the write lock up front; a read never waits for a writer.
        """
        with closing(
            sqlite3.connect(self._path, timeout=10, isolation_level=None)
        ) as conn:
            conn.execute("BEGIN IMMEDIATE" if write else "BEGIN")
            try:
                yield conn
            except BaseException:
                conn.execute("ROLLBACK")
                raise
            conn.execute("COMMIT")

    @staticmethod
    def _stamp(conn: sqlite3.Connection, column: str) -> str:
        """Current moment as text, strictly after all those stored in ``column``.

        Sorting by these stamps is a total order even if the clock is coarse or goes
        back. ``column`` is always one of two constants of this module, never input.
        """
        now = datetime.now(UTC)
        last = conn.execute(f"SELECT MAX({column}) FROM books").fetchone()[0]
        if last is not None:
            now = max(now, datetime.fromisoformat(last) + timedelta(microseconds=1))
        return now.isoformat(timespec="microseconds")

    def add(self, title: str, author: str) -> Book:
        """Store a new pending book (each call creates one, even with equal text)."""
        with self._transaction() as conn:
            cursor = conn.execute(
                "INSERT INTO books (title, author, added_at) VALUES (?, ?, ?)",
                (title, author, self._stamp(conn, "added_at")),
            )
            return Book(
                id=cursor.lastrowid or 0, title=title, author=author, read_date=None
            )

    def lists(self) -> tuple[list[Book], list[Book]]:
        """Pending books (oldest first) and read books (latest reading date first).

        With the same reading date, the book marked last comes first.
        """
        with self._transaction(write=False) as conn:
            pending = conn.execute(
                f"SELECT {_COLUMNS} FROM books WHERE read_date IS NULL "
                "ORDER BY added_at, id"
            ).fetchall()
            read = conn.execute(
                f"SELECT {_COLUMNS} FROM books WHERE read_date IS NOT NULL "
                "ORDER BY read_date DESC, read_at DESC, id DESC"
            ).fetchall()
        return [_book(row) for row in pending], [_book(row) for row in read]

    def mark_read(self, book_id: int, today: date) -> Book | None:
        """Mark a book as read today (already read: no change); ``None`` if missing."""
        if not 0 < book_id <= _MAX_ID:
            return None
        with self._transaction() as conn:
            row = conn.execute(
                f"SELECT {_COLUMNS} FROM books WHERE id = ?", (book_id,)
            ).fetchone()
            if row is None:
                return None
            if row[3] is None:
                conn.execute(
                    "UPDATE books SET read_date = ?, read_at = ? WHERE id = ?",
                    (today.isoformat(), self._stamp(conn, "read_at"), book_id),
                )
                row = (*row[:3], today.isoformat())
            return _book(row)

    def mark_pending(self, book_id: int) -> Book | None:
        """Give a book back to pending, dropping its date. ``None`` if it is missing."""
        if not 0 < book_id <= _MAX_ID:
            return None
        with self._transaction() as conn:
            row = conn.execute(
                f"SELECT {_COLUMNS} FROM books WHERE id = ?", (book_id,)
            ).fetchone()
            if row is None:
                return None
            conn.execute(
                "UPDATE books SET read_date = NULL, read_at = NULL WHERE id = ?",
                (book_id,),
            )
            return _book((*row[:3], None))

    def count_read_in_year(self, year: int) -> int:
        """How many books have their reading date in the given calendar year."""
        with self._transaction(write=False) as conn:
            return conn.execute(
                "SELECT COUNT(*) FROM books WHERE read_date BETWEEN ? AND ?",
                (f"{year:04d}-01-01", f"{year:04d}-12-31"),
            ).fetchone()[0]
