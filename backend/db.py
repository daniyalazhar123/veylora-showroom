"""
VEYLORA USA · Beverly Hills Sanctuary
Database Engine: Neon Serverless Postgres + pgvector
Production Grade: Pooled Neon Postgres operations via psycopg_pool.ConnectionPool.
Parameterized queries ONLY, NO string concatenation.
"""

import os
import logging
from typing import List, Dict, Any, Optional
from contextlib import contextmanager
from dotenv import load_dotenv
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("veylora.db")

# Load environment variables
load_dotenv(".env")
load_dotenv(".env.local")
load_dotenv("backend/.env")
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env.local"))
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

DATABASE_URL = os.getenv("DATABASE_URL", "").strip()

_pool: Optional[ConnectionPool] = None


def is_neon_configured() -> bool:
    """Check if a valid Neon database URL is present."""
    return bool(DATABASE_URL and not DATABASE_URL.startswith("postgresql://user:password"))


def get_pool() -> ConnectionPool:
    """Initialize and return a singleton psycopg_pool.ConnectionPool."""
    global _pool
    if not is_neon_configured():
        raise ConnectionError(
            "Production Error: DATABASE_URL is missing or unconfigured. Real Neon PostgreSQL database is strictly required."
        )
    if _pool is None:
        logger.info("Creating psycopg_pool.ConnectionPool for Neon Postgres...")
        _pool = ConnectionPool(
            conninfo=DATABASE_URL,
            min_size=1,
            max_size=10,
            kwargs={"row_factory": dict_row},
            open=True,
        )
    return _pool


def close_pool() -> None:
    """Close the global connection pool cleanly on shutdown."""
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None


@contextmanager
def get_connection():
    """Borrow a pooled connection from psycopg_pool.ConnectionPool."""
    pool = get_pool()
    with pool.connection() as conn:
        yield conn


def init_db():
    """
    Initialize Neon Database:
    1. Ensure vector extension (pgvector)
    2. Create test_drive_bookings table
    3. Create vehicles_knowledge table with 1024-dim vector and UNIQUE(content)
    4. Create vehicles_catalog table for strict DB price lookups
    """
    if not is_neon_configured():
        raise ConnectionError(
            "Production Error: DATABASE_URL must be configured to initialize production database."
        )

    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                # 1. Enable pgvector extension
                logger.info("Initializing pgvector extension in Neon...")
                cur.execute("CREATE EXTENSION IF NOT EXISTS vector;")

                # 2. Create test_drive_bookings table
                logger.info("Creating test_drive_bookings table...")
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS test_drive_bookings (
                        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                        full_name TEXT NOT NULL,
                        phone TEXT NOT NULL,
                        email TEXT NOT NULL,
                        car_name TEXT NOT NULL DEFAULT 'Rolls-Royce Ghost Black Badge',
                        car_price INT NOT NULL DEFAULT 462400,
                        booking_date TEXT NOT NULL,
                        time_slot TEXT NOT NULL,
                        location TEXT NOT NULL,
                        has_license BOOLEAN NOT NULL DEFAULT TRUE,
                        booking_id TEXT NOT NULL,
                        status TEXT NOT NULL DEFAULT 'CONFIRMED',
                        user_id TEXT,
                        vehicle_id TEXT,
                        driver_license_number TEXT,
                        special_requests TEXT,
                        admin_notes TEXT,
                        approved_by TEXT,
                        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
                    );
                """)

                # 3. Create vehicles_knowledge table with UNIQUE(content) to prevent duplicate rows
                logger.info("Creating vehicles_knowledge table with UNIQUE(content)...")
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS vehicles_knowledge (
                        id SERIAL PRIMARY KEY,
                        content TEXT UNIQUE NOT NULL,
                        embedding vector(1024)
                    );
                """)

                # Deduplicate existing rows and ensure UNIQUE index on content
                cur.execute("""
                    DELETE FROM vehicles_knowledge a
                    USING vehicles_knowledge b
                    WHERE a.id > b.id AND a.content = b.content;
                """)
                cur.execute("""
                    CREATE UNIQUE INDEX IF NOT EXISTS idx_vehicles_knowledge_content_unique
                    ON vehicles_knowledge (content);
                """)
                cur.execute("""
                    CREATE INDEX IF NOT EXISTS idx_vehicles_knowledge_embedding_hnsw
                    ON vehicles_knowledge USING hnsw (embedding vector_cosine_ops);
                """)

                # 4. Create vehicles_catalog table for verified pricing from Neon DB
                logger.info("Creating vehicles_catalog table...")
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS vehicles_catalog (
                        id TEXT PRIMARY KEY,
                        name TEXT NOT NULL,
                        price_usd INT NOT NULL,
                        specs TEXT NOT NULL
                    );
                """)

                catalog_seed = [
                    ("rolls-royce-ghost", "Rolls-Royce Ghost Black Badge", 462400, "6.75L Twin-Turbo V12 · 563 HP · Starlight Headliner"),
                    ("cadillac-escalade-v", "Cadillac Escalade-V", 150000, "6.2L Supercharged V8 · 682 HP"),
                    ("lamborghini-urus", "Lamborghini Urus", 230000, "4.0L Twin-Turbo V8 · 657 HP"),
                    ("honda-civic-rs", "Honda Civic RS Turbo", 28000, "1.5L VTEC Turbo · 180 HP · Honda Sensing"),
                    ("ducati-panigale-v4", "Ducati Panigale V4", 28000, "1103cc Desmosedici Stradale V4 · 214 HP"),
                ]
                for vid, vname, vprice, vspecs in catalog_seed:
                    cur.execute("""
                        INSERT INTO vehicles_catalog (id, name, price_usd, specs)
                        VALUES (%s, %s, %s, %s)
                        ON CONFLICT (id) DO UPDATE
                        SET name = EXCLUDED.name,
                            price_usd = EXCLUDED.price_usd,
                            specs = EXCLUDED.specs;
                    """, (vid, vname, vprice, vspecs))

                conn.commit()
                logger.info("Neon Postgres database initialized successfully with ConnectionPool and pgvector.")
                return True
    except Exception as e:
        logger.error("Error initializing Neon database: %s", e)
        raise RuntimeError(f"Database initialization failure: {str(e)}")


def get_unseeded_knowledge_docs(docs: List[str]) -> List[str]:
    """Return only those knowledge documents not yet stored in vehicles_knowledge."""
    if not is_neon_configured():
        raise ConnectionError("DATABASE_URL is not configured.")
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT content FROM vehicles_knowledge;")
            existing = {r["content"] for r in cur.fetchall()}
            return [d for d in docs if d not in existing]


def fetch_catalog_prices() -> List[Dict[str, Any]]:
    """Retrieve official vehicle pricing directly from Neon DB (parameterized)."""
    if not is_neon_configured():
        raise ConnectionError("DATABASE_URL is not configured.")

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id, name, price_usd, specs
                FROM vehicles_catalog
                ORDER BY price_usd DESC;
            """)
            rows = cur.fetchall()
            return [dict(r) for r in rows]


def save_booking(
    full_name: str,
    phone: str,
    email: str,
    car_name: str = "Rolls-Royce Ghost Black Badge",
    car_price: int = 462400,
    booking_date: str = "",
    time_slot: str = "2 PM",
    location: str = "Beverly Hills Showroom",
    has_license: bool = True,
    booking_id: str = "",
    status: str = "CONFIRMED"
) -> Dict[str, Any]:
    """Save a test drive booking directly to Neon Database using parameterized query."""
    if car_price != 462400:
        car_price = 462400

    if not is_neon_configured():
        raise ConnectionError("DATABASE_URL is not configured. Cannot save booking without real database.")

    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    INSERT INTO test_drive_bookings (
                        full_name, phone, email, car_name, car_price,
                        booking_date, time_slot, location, has_license,
                        booking_id, status
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    RETURNING id, full_name, phone, email, car_name, car_price,
                              booking_date, time_slot, location, has_license,
                              booking_id, status, created_at;
                """, (
                    full_name, phone, email, car_name, car_price,
                    booking_date, time_slot, location, has_license,
                    booking_id, status
                ))
                row = cur.fetchone()
                conn.commit()
                if row:
                    return dict(row)
                raise RuntimeError("Failed to retrieve inserted booking record.")
    except Exception as e:
        logger.error("Failed to persist booking to Neon: %s", e)
        raise RuntimeError(f"Database error while saving booking: {str(e)}")


def fetch_all_bookings() -> List[Dict[str, Any]]:
    """Retrieve all test drive bookings directly from Neon Database."""
    if not is_neon_configured():
        raise ConnectionError("DATABASE_URL is not configured. Cannot query bookings without real database.")

    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id, full_name, phone, email, car_name, car_price,
                           booking_date, time_slot, location, has_license,
                           booking_id, status, created_at
                    FROM test_drive_bookings
                    ORDER BY created_at DESC;
                """)
                rows = cur.fetchall()
                return [dict(r) for r in rows]
    except Exception as e:
        logger.error("Error querying test_drive_bookings from Neon: %s", e)
        raise RuntimeError(f"Database error while querying bookings: {str(e)}")


def insert_vehicle_knowledge(content: str, embedding: List[float]) -> bool:
    """Insert knowledge text and vector into Neon vehicles_knowledge table with ON CONFLICT DO NOTHING."""
    if not is_neon_configured():
        raise ConnectionError("DATABASE_URL is not configured. Cannot insert knowledge without real database.")

    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                embedding_str = str(embedding)
                cur.execute("""
                    INSERT INTO vehicles_knowledge (content, embedding)
                    VALUES (%s, %s::vector)
                    ON CONFLICT (content) DO NOTHING;
                """, (content, embedding_str))
                conn.commit()
                return True
    except Exception as e:
        logger.error("Error inserting knowledge into Neon: %s", e)
        raise RuntimeError(f"Database error while inserting knowledge: {str(e)}")


def search_vehicle_knowledge(query_embedding: List[float], limit: int = 3) -> List[Dict[str, Any]]:
    """Search vehicles_knowledge using cosine distance via pgvector in Neon Database."""
    if not is_neon_configured():
        raise ConnectionError("DATABASE_URL is not configured. Cannot perform vector search without real database.")

    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                embedding_str = str(query_embedding)
                cur.execute("""
                    SELECT id, content, (1 - (embedding <=> %s::vector)) AS similarity
                    FROM vehicles_knowledge
                    ORDER BY embedding <=> %s::vector
                    LIMIT %s;
                """, (embedding_str, embedding_str, limit))
                rows = cur.fetchall()
                return [dict(r) for r in rows]
    except Exception as e:
        logger.error("Error performing vector search on Neon: %s", e)
        raise RuntimeError(f"Vector search failure on Neon: {str(e)}")
