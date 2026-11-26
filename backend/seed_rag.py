"""
VEYLORA USA · Beverly Hills Sanctuary
RAG Knowledge Seeder: Cohere embed-english-v3.0 -> Neon vehicles_knowledge
Production Grade: Direct Cohere API Embeddings + Neon Vector Storage (Zero Duplicate Rows via UNIQUE(content) + ON CONFLICT DO NOTHING)
"""

import os
import sys
import logging
from typing import List
from dotenv import load_dotenv

# Ensure backend directory is in python path
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.insert(0, current_dir)

from db import init_db, insert_vehicle_knowledge, get_unseeded_knowledge_docs

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("veylora.seed")

# Load environment
load_dotenv(".env")
load_dotenv(".env.local")
load_dotenv(os.path.join(current_dir, ".env"))
load_dotenv(os.path.join(current_dir, "..", ".env.local"))
load_dotenv(os.path.join(current_dir, "..", ".env"))

COHERE_API_KEY = os.getenv("COHERE_API_KEY", "").strip()

# Strictly compliant seed documents (PRICE RULE: $462,400 for Rolls-Royce Ghost Black Badge)
VEHICLE_KNOWLEDGE_DOCS = [
    "Rolls-Royce Ghost Black Badge: $462,400, 6.75L V12, 563 HP, Starlight headliner.",
    "Honda Civic RS Turbo: $28,000, 1.5L Turbo, 180 HP, Honda Sensing.",
    "Cadillac Escalade-V: $150,000, 6.2L Supercharged V8, 682 HP.",
    "Ducati Panigale V4: $28,000, 1103cc V4, 214 HP.",
]


def generate_cohere_embeddings(texts: List[str], input_type: str = "search_document") -> List[List[float]]:
    """Generate real embeddings using Cohere embed-english-v3.0 (1024 dimensions)."""
    if not COHERE_API_KEY or COHERE_API_KEY.startswith("your-") or COHERE_API_KEY.startswith("cohere_YOUR"):
        raise ValueError(
            "Production Error: COHERE_API_KEY is missing or unconfigured. Real Cohere API embeddings required."
        )

    try:
        import cohere
        co = cohere.Client(api_key=COHERE_API_KEY)
        response = co.embed(
            texts=texts,
            model="embed-english-v3.0",
            input_type=input_type,
            embedding_types=["float"],
        )

        if hasattr(response.embeddings, "float_") and response.embeddings.float_ is not None:
            return response.embeddings.float_
        elif hasattr(response, "embeddings") and isinstance(response.embeddings, list):
            return response.embeddings
        elif hasattr(response, "embeddings"):
            return list(response.embeddings)
        else:
            raise ValueError(f"Unexpected Cohere embeddings structure: {type(response)}")
    except Exception as e:
        logger.error("Error generating Cohere embeddings: %s", e)
        raise RuntimeError(f"Cohere embedding API call failed: {str(e)}")


def seed_database():
    """Seed Neon DB / vehicles_knowledge with embedded vehicle information without duplicating rows."""
    logger.info("Starting VEYLORA Sanctuary RAG Seeder...")

    # 1. Initialize DB tables (creates UNIQUE(content) and deduplicates any old rows)
    init_db()

    # 2. Filter only documents that are not yet seeded
    missing_docs = get_unseeded_knowledge_docs(VEHICLE_KNOWLEDGE_DOCS)
    if not missing_docs:
        logger.info("All %d vehicle knowledge documents are already indexed in Neon pgvector. Skipping duplicate embed.", len(VEHICLE_KNOWLEDGE_DOCS))
        return 0

    # 3. Embed missing knowledge documents via Cohere
    logger.info("Generating 1024-dim embeddings for %d new vehicles...", len(missing_docs))
    embeddings = generate_cohere_embeddings(missing_docs, input_type="search_document")

    # 4. Store in Neon / vehicles_knowledge with ON CONFLICT (content) DO NOTHING
    success_count = 0
    for doc, emb in zip(missing_docs, embeddings):
        ok = insert_vehicle_knowledge(content=doc, embedding=emb)
        if ok:
            success_count += 1
            logger.info("  Seeded: %s...", doc[:45])

    logger.info("Seeding complete: %d/%d new documents indexed in Neon pgvector.", success_count, len(missing_docs))
    return success_count


if __name__ == "__main__":
    seed_database()
