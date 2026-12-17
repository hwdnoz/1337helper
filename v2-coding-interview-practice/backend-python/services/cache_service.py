"""One shared practice brief and case set per problem number."""
import json
import sqlite3
from pathlib import Path
from threading import Lock
from contextlib import closing

# Standard paid text rates, USD per million tokens (ai.google.dev/gemini-api/docs/pricing).
RATES = {'gemini-2.5-flash': (0.30, 2.50), 'gemini-2.5-flash-lite': (0.10, 0.40)}


class ProblemCache:
    def __init__(self, path='data/problems.db'):
        self.path = path
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.locks = [Lock() for _ in range(32)]
        with closing(sqlite3.connect(path)) as db:
            db.execute("""CREATE TABLE IF NOT EXISTS problems (
                number INTEGER PRIMARY KEY, title TEXT, payload TEXT,
                cost REAL, reuses INTEGER DEFAULT 0, savings REAL DEFAULT 0,
                unpriced INTEGER DEFAULT 0)""")

    def load(self, number, fresh, generate):
        # Serialize concurrent misses for this number without holding a DB transaction over a model call.
        with self.locks[number % len(self.locks)], closing(sqlite3.connect(self.path)) as db:
            if not fresh:
                with db:
                    row = db.execute("""UPDATE problems SET reuses = reuses + 1,
                        savings = savings + coalesce(cost, 0), unpriced = unpriced + (cost IS NULL)
                        WHERE number = ? RETURNING payload""", (number,)).fetchone()
                if row:
                    return json.loads(row[0]), True

            result = generate()
            if not result:
                return None, False
            problem = result['problem']
            rates = RATES.get(result['model'])
            cost = None
            if rates:
                cost = (result['tokens_sent'] * rates[0] + result['tokens_received'] * rates[1]) / 1_000_000
            with db:
                db.execute("""INSERT INTO problems (number, title, payload, cost) VALUES (?, ?, ?, ?)
                    ON CONFLICT(number) DO UPDATE SET title=excluded.title,
                    payload=excluded.payload, cost=excluded.cost""",
                    (number, problem['title'], json.dumps(problem), cost))
            return problem, False

    def entries(self):
        with closing(sqlite3.connect(self.path)) as db:
            db.row_factory = sqlite3.Row
            return [dict(row) for row in db.execute(
                'SELECT number, title, reuses, savings, unpriced FROM problems ORDER BY number')]


cache = ProblemCache()
