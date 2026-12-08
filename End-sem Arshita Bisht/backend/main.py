
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import sqlite3

app = FastAPI(title="Kanban Board API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DB = "kanban.db"

def get_db():
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    return conn

def initialize_db():
    conn = get_db()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS cards (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            column_name TEXT NOT NULL,
            position INTEGER NOT NULL
        )
    """)

    count = conn.execute(
        "SELECT COUNT(*) FROM cards"
    ).fetchone()[0]

    if count == 0:
        samples = [
            ("Create project", "todo", 0),
            ("Design interface", "todo", 1),
            ("Build API", "progress", 0),
            ("Test application", "done", 0),
        ]

        conn.executemany("""
            INSERT INTO cards (title, column_name, position)
            VALUES (?, ?, ?)
        """, samples)

    conn.commit()
    conn.close()

initialize_db()

class MoveRequest(BaseModel):
    column_name: str
    position: int

@app.get("/")
def home():
    return {"message": "Kanban Board API is running"}

@app.get("/cards")
def get_cards():
    conn = get_db()

    rows = conn.execute("""
        SELECT * FROM cards
        ORDER BY column_name, position
    """).fetchall()

    conn.close()
    return [dict(row) for row in rows]

@app.patch("/cards/{card_id}/move")
def move_card(card_id: int, data: MoveRequest):

    if data.column_name not in ["todo", "progress", "done"]:
        raise HTTPException(400, "Invalid column")

    if data.position < 0:
        raise HTTPException(400, "Invalid position")

    conn = get_db()

    try:
        card = conn.execute(
            "SELECT * FROM cards WHERE id = ?", (card_id,)
        ).fetchone()

        if card is None:
            raise HTTPException(404, "Card not found")

        old_column = card["column_name"]
        old_position = card["position"]
        new_column = data.column_name
        new_position = data.position

        conn.execute("BEGIN")

        if old_column == new_column:
            if new_position > old_position:
                conn.execute("""
                    UPDATE cards SET position = position - 1
                    WHERE column_name = ?
                    AND position > ? AND position <= ?
                """, (old_column, old_position, new_position))

            elif new_position < old_position:
                conn.execute("""
                    UPDATE cards SET position = position + 1
                    WHERE column_name = ?
                    AND position >= ? AND position < ?
                """, (old_column, new_position, old_position))

        else:
            conn.execute("""
                UPDATE cards SET position = position - 1
                WHERE column_name = ? AND position > ?
            """, (old_column, old_position))

            conn.execute("""
                UPDATE cards SET position = position + 1
                WHERE column_name = ? AND position >= ?
            """, (new_column, new_position))

        conn.execute("""
            UPDATE cards
            SET column_name = ?, position = ?
            WHERE id = ?
        """, (new_column, new_position, card_id))

        conn.commit()

        return {"message": "Card moved successfully"}

    except HTTPException:
        conn.rollback()
        raise

    except Exception:
        conn.rollback()
        raise HTTPException(500, "Database error")

    finally:
        conn.close()
