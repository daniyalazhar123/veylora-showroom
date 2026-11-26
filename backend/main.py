"""
VEYLORA USA · Beverly Hills Sanctuary
FastAPI Application: Test Drive Bookings & Agentic RAG-Powered AI Concierge
Production Grade: Direct Neon Postgres + pgvector, Real Cohere Embeddings & Groq Llama-3.3 Tool Calling
Zero Mock Data · Zero Fallback Stores · Strict JWT Security
"""

import os
import sys
import random
import logging
import hmac
import hashlib
import base64
import json
import time
from typing import Optional, List, Dict, Any
from contextlib import asynccontextmanager
import re

from fastapi import FastAPI, HTTPException, status, Depends, Security, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv

# Ensure backend directory is in python path
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.insert(0, current_dir)

import db
import seed_rag

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("veylora.api")

# Load environment variables
load_dotenv(".env")
load_dotenv(".env.local")
load_dotenv(os.path.join(current_dir, ".env"))
load_dotenv(os.path.join(current_dir, "..", ".env.local"))
load_dotenv(os.path.join(current_dir, "..", ".env"))

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
COHERE_API_KEY = os.getenv("COHERE_API_KEY", "").strip()
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()

FORBIDDEN_DEFAULT_JWT_SECRET = (
    "veylora-super-secret-cryptographic-key-luxury-showroom-2026-secure-token"
)
JWT_SECRET_STRING = os.getenv("JWT_SECRET", "").strip()
if not JWT_SECRET_STRING or JWT_SECRET_STRING == FORBIDDEN_DEFAULT_JWT_SECRET:
    raise RuntimeError(
        "CRITICAL SECURITY ERROR: JWT_SECRET environment variable is missing or uses the forbidden example value. Server cannot start."
    )

security = HTTPBearer(auto_error=False)

# Sliding-window rate limiter (5 requests per 60 seconds) + Prompt Injection Guard
_rate_limit_store: Dict[str, List[float]] = {}
PROMPT_INJECTION_REGEX = re.compile(
    r"(ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)|system\s*prompt|developer\s+mode|jailbreak|disregard\s+(all\s+)?(previous|prior)|override\s+(price|pricing|security|system))",
    re.IGNORECASE,
)


def enforce_rate_limit(key: str, max_requests: int = 5, window_sec: int = 60) -> None:
    now = time.time()
    timestamps = [t for t in _rate_limit_store.get(key, []) if now - t < window_sec]
    if len(timestamps) >= max_requests:
        retry_after = max(1, int(window_sec - (now - timestamps[0])))
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Rate limit exceeded ({max_requests}/min). Please retry in {retry_after}s.",
            headers={"Retry-After": str(retry_after)},
        )
    timestamps.append(now)
    _rate_limit_store[key] = timestamps


def verify_jwt_token(token: str) -> dict:
    """Verify signed HS256 JWT token against secret key."""
    try:
        parts = token.strip().split(".")
        if len(parts) != 3:
            raise ValueError("Malformed token format.")
        header_b64, payload_b64, signature_b64 = parts

        signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
        expected_sig = hmac.new(
            JWT_SECRET_STRING.encode("utf-8"),
            signing_input,
            hashlib.sha256
        ).digest()

        rem_s = len(signature_b64) % 4
        padded_sig = signature_b64 + ("=" * (4 - rem_s) if rem_s else "")
        actual_sig = base64.urlsafe_b64decode(padded_sig.encode("ascii"))

        if not hmac.compare_digest(expected_sig, actual_sig):
            raise ValueError("Signature mismatch.")

        rem_p = len(payload_b64) % 4
        padded_payload = payload_b64 + ("=" * (4 - rem_p) if rem_p else "")
        payload = json.loads(base64.urlsafe_b64decode(padded_payload.encode("ascii")).decode("utf-8"))

        if "exp" in payload and payload["exp"] < time.time():
            raise ValueError("Token expired.")

        return payload
    except Exception as e:
        logger.warning("JWT Verification failed: %s", e)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid, expired, or missing JWT credentials. Access denied.",
            headers={"WWW-Authenticate": "Bearer"},
        )


def require_jwt_auth(credentials: Optional[HTTPAuthorizationCredentials] = Security(security)) -> dict:
    """Enforce JWT Bearer token authentication on protected routes."""
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please provide a valid Bearer JWT token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return verify_jwt_token(credentials.credentials)


def require_admin_auth(payload: dict = Depends(require_jwt_auth)) -> dict:
    """Enforce Admin role (403 Forbidden for non-admin users) to prevent IDOR leaks."""
    if payload.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Admin privileges required.",
        )
    return payload


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle startup handler: verify production Neon connection and RAG."""
    logger.info("Initializing VEYLORA USA Backend Services (Production Mode)...")
    if not db.is_neon_configured():
        logger.error("CRITICAL: DATABASE_URL is unconfigured. Production requires real Neon PostgreSQL.")
        raise RuntimeError("Startup Failed: Valid DATABASE_URL is required.")

    logger.info("Connecting to Neon Postgres...")
    db.init_db()

    if COHERE_API_KEY and not COHERE_API_KEY.startswith("your-") and not COHERE_API_KEY.startswith("cohere_YOUR"):
        try:
            seed_rag.seed_database()
        except Exception as e:
            logger.error("RAG seeding warning: %s", e)
    else:
        logger.warning("COHERE_API_KEY not configured. Vector search queries will require a valid key.")

    yield
    logger.info("Shutting down VEYLORA USA Backend Services and closing ConnectionPool.")
    db.close_pool()


app = FastAPI(
    title="VEYLORA USA · Beverly Hills Fleet Engine API",
    description="Production API for Test Drive Reservations and Agentic RAG AI Concierge",
    version="3.0.0",
    lifespan=lifespan,
)

# Strict CORS configuration: allow_origins = ["http://localhost:3000", "http://localhost:3001", "https://veylora.vercel.app"]
allow_origins = ["http://localhost:3000", "http://localhost:3001", "https://veylora.vercel.app"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request & Response Schemas (Pydantic Validation)
# ---------------------------------------------------------------------------

class TestDriveBookingRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100, description="Client's full name")
    phone: str = Field(..., min_length=7, max_length=30, description="Contact telephone number")
    email: str = Field(..., min_length=3, max_length=120, description="Client's email address")
    car_name: str = Field(
        default="Rolls-Royce Ghost Black Badge",
        description="Selected vehicle name"
    )
    car_price: int = Field(
        default=462400,
        description="Vehicle price strictly enforced to 462400 USD"
    )
    booking_date: str = Field(..., min_length=4, description="Scheduled date of drive")
    time_slot: str = Field(..., min_length=2, description="Time slot: 10 AM, 12 PM, 2 PM, 4 PM, 6 PM")
    location: str = Field(
        default="Beverly Hills Showroom",
        description="Beverly Hills Showroom or Home Test Drive"
    )
    has_license: bool = Field(
        default=True,
        description="Whether driver holds a valid driver's license"
    )


class AskQuestionRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1000, description="Client inquiry for AI Concierge")


# Groq Llama-3.3 Tool Definitions for Agentic RAG Concierge
CONCIERGE_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "navigate_to_page",
            "description": "Navigate the user's browser to a showroom page such as /, /cars, /bikes, or /test-drive.",
            "parameters": {
                "type": "object",
                "properties": {
                    "path": {
                        "type": "string",
                        "description": "The page route path to navigate to, e.g., '/cars', '/bikes', '/test-drive', or '/'."
                    }
                },
                "required": ["path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "fill_test_drive_form",
            "description": "Populate the test drive reservation form on the frontend with the client's details.",
            "parameters": {
                "type": "object",
                "properties": {
                    "full_name": {"type": "string", "description": "Client's full name"},
                    "phone": {"type": "string", "description": "Client's phone number"},
                    "email": {"type": "string", "description": "Client's email address"},
                    "car_name": {"type": "string", "description": "Vehicle name, e.g., Rolls-Royce Ghost Black Badge"},
                    "booking_date": {"type": "string", "description": "Booking date in YYYY-MM-DD format"},
                    "time_slot": {"type": "string", "description": "Time slot: '10 AM', '12 PM', '2 PM', '4 PM', or '6 PM'"},
                    "location": {"type": "string", "description": "'Beverly Hills Showroom' or 'Home Test Drive'"},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "book_test_drive",
            "description": "Trigger or submit the test drive booking confirmation on the showroom page.",
            "parameters": {
                "type": "object",
                "properties": {},
            },
        },
    },
]


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/")
def root():
    return {
        "sanctuary": "VEYLORA USA · Beverly Hills Flagship",
        "status": "Online (Production)",
        "currency": "USD",
        "address": "445 N Canon Drive, Beverly Hills, CA 90210",
    }


@app.get("/health")
def health():
    return {
        "status": "ok",
        "neon_connected": db.is_neon_configured(),
        "cohere_configured": bool(COHERE_API_KEY and not COHERE_API_KEY.startswith("your-")),
        "groq_configured": bool(GROQ_API_KEY and not GROQ_API_KEY.startswith("gsk_your-")),
    }


@app.get("/api/vehicles")
def get_vehicles():
    """Return production fleet inventory directly from Neon DB catalog."""
    catalog = db.fetch_catalog_prices()
    return [
        {
            "id": item["id"],
            "name": item["name"],
            "price": f"${item['price_usd']:,}",
            "price_usd": item["price_usd"],
            "specs": item["specs"],
        }
        for item in catalog
    ]


@app.post("/api/book-test-drive", status_code=status.HTTP_201_CREATED)
def book_test_drive(payload: TestDriveBookingRequest, request: Request):
    """
    Save test drive booking directly to Neon Database.
    PRICE RULE: car_price = 462400 USD strictly enforced.
    Rate limited to 5/min per client IP.
    """
    client_ip = request.client.host if request.client else "127.0.0.1"
    enforce_rate_limit(f"book_{client_ip}", max_requests=5, window_sec=60)

    if not db.is_neon_configured():
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Production Error: Neon Database is not configured.",
        )

    try:
        random_code = random.randint(1000, 9999)
        booking_id = f"VEYLORA-{random_code}"
        enforced_price = 462400

        record = db.save_booking(
            full_name=payload.full_name.strip(),
            phone=payload.phone.strip(),
            email=payload.email.strip(),
            car_name=payload.car_name or "Rolls-Royce Ghost Black Badge",
            car_price=enforced_price,
            booking_date=payload.booking_date,
            time_slot=payload.time_slot,
            location=payload.location,
            has_license=payload.has_license,
            booking_id=booking_id,
            status="PENDING",
        )

        return {
            "success": True,
            "message": "Test Drive Reservation Submitted (Pending Payment Verification)!",
            "booking_id": booking_id,
            "data": record,
        }
    except Exception as e:
        logger.error("Error booking test drive: %s", e)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error during reservation.",
        )


@app.get("/api/bookings", dependencies=[Depends(require_admin_auth)])
def get_bookings():
    """List all VIP test drive bookings directly from Neon Postgres. Protected by Admin JWT."""
    if not db.is_neon_configured():
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Production Error: Neon Database is not configured.",
        )

    try:
        bookings = db.fetch_all_bookings()
        return {
            "success": True,
            "count": len(bookings),
            "bookings": bookings,
        }
    except Exception as e:
        logger.error("Error fetching bookings: %s", e)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch bookings.",
        )


@app.get("/api/crm/leads", dependencies=[Depends(require_admin_auth)])
def get_crm_leads():
    """Private CRM route protected by Admin JWT verification."""
    bookings = db.fetch_all_bookings()
    return {
        "success": True,
        "count": len(bookings),
        "leads": bookings,
    }


@app.post("/api/ask")
def ask_ai_concierge(payload: AskQuestionRequest, request: Request):
    """
    Agentic RAG Endpoint (Public route with Pydantic validation, 5/min Rate Limit, and Prompt Injection Guard):
    1. Fetch verified vehicle prices directly from Neon DB (NEVER hallucinate price).
    2. Embed client inquiry with Cohere (embed-english-v3.0, 1024 dims).
    3. Search vehicles_knowledge using cosine distance via pgvector in Neon.
    4. Invoke Groq Llama-3.3-70b-versatile with Tool Calling:
       navigate_to_page, fill_test_drive_form, book_test_drive.
    5. Return { tool_call: { name, args } } when a tool is invoked, else { answer }.
    """
    client_ip = request.client.host if request.client else "127.0.0.1"
    enforce_rate_limit(f"ask_{client_ip}", max_requests=5, window_sec=60)

    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Inquiry cannot be empty.")

    if PROMPT_INJECTION_REGEX.search(question):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Security Policy Violation: Prompt injection or system override attempt blocked.",
        )

    if not COHERE_API_KEY or COHERE_API_KEY.startswith("your-") or COHERE_API_KEY.startswith("cohere_YOUR"):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Production Error: COHERE_API_KEY is missing or invalid.",
        )

    if not GROQ_API_KEY or GROQ_API_KEY.startswith("gsk_your-") or GROQ_API_KEY.startswith("gsk_YOUR"):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Production Error: GROQ_API_KEY is missing or invalid.",
        )

    # 1. Fetch verified prices strictly from Neon DB
    try:
        db_catalog = db.fetch_catalog_prices()
        db_price_lines = [
            f"- {row['name']}: ${row['price_usd']:,} USD ({row['specs']})"
            for row in db_catalog
        ]
        db_price_context = "\n".join(db_price_lines)
    except Exception as e:
        logger.error("Neon DB price lookup failed: %s", e)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Neon DB pricing query failure.",
        )

    # 2. Embed question using Cohere
    try:
        query_embeddings = seed_rag.generate_cohere_embeddings([question], input_type="search_query")
        if not query_embeddings:
            raise ValueError("No embeddings returned by Cohere.")
        query_embedding = query_embeddings[0]
    except Exception as e:
        logger.error("Cohere embedding failed: %s", e)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Cohere embedding failure.",
        )

    # 3. Search vehicles_knowledge using cosine distance in Neon
    try:
        retrieved_items = db.search_vehicle_knowledge(query_embedding, limit=3)
    except Exception as e:
        logger.error("Vector search failed: %s", e)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Neon vector search failure.",
        )

    context_snippets = [item["content"] for item in retrieved_items]
    context_text = "\n".join(f"- {s}" for s in context_snippets)

    # 4. Call Groq (Llama-3.3-70b-versatile) with Tool Calling
    system_prompt = (
        "You are the distinguished Private VIP Concierge for VEYLORA USA, situated at "
        "445 N Canon Drive, Beverly Hills, CA 90210. You speak with calm sophistication, "
        "impeccable poise, and prestigious warmth.\n"
        "STRICT RULES:\n"
        "1. NEVER hallucinate price. State prices ONLY from the Verified Neon DB Catalog below.\n"
        "2. The Rolls-Royce Ghost Black Badge is strictly $462,400 USD.\n"
        "3. Whenever the client says they want to book or schedule a test drive (for example: "
        "'I want to book test drive for Rolls-Royce Ghost'), you MUST invoke the `fill_test_drive_form` tool "
        "to take them to `/test-drive` and populate the form (use any details provided by the user, or default "
        "car_name='Rolls-Royce Ghost Black Badge', time_slot='2 PM', location='Beverly Hills Showroom').\n"
        "4. If the client asks to go to a specific page (like '/cars' or '/bikes'), invoke `navigate_to_page`.\n"
        "5. If the client explicitly says 'confirm booking now' or 'submit booking', invoke `book_test_drive`.\n"
        "6. For general questions about vehicles, prices, or specifications, answer directly without calling tools."
    )

    user_prompt = (
        f"Verified Neon DB Catalog Prices (Authoritative Source):\n"
        f"{db_price_context}\n\n"
        f"Sanctuary Vector Knowledge Context:\n"
        f"{context_text}\n\n"
        f"Client Inquiry: {question}"
    )

    try:
        from openai import OpenAI
        client = OpenAI(
            base_url="https://api.groq.com/openai/v1",
            api_key=GROQ_API_KEY,
        )
        candidate_models = [
            "llama-3.3-70b-versatile",
            "openai/gpt-oss-120b",
            "qwen/qwen3.8-27b",
            "openai/gpt-oss-20b",
        ]
        completion = None
        last_err = None
        for model_name in candidate_models:
            try:
                completion = client.chat.completions.create(
                    model=model_name,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    tools=CONCIERGE_TOOLS,
                    tool_choice="auto",
                    temperature=0.2,
                    max_tokens=300,
                )
                break
            except Exception as model_err:
                last_err = model_err
                continue

        if completion is None:
            raise RuntimeError(f"All Groq models failed: {last_err}")

        msg = completion.choices[0].message

        if msg.tool_calls and len(msg.tool_calls) > 0:
            tc = msg.tool_calls[0]
            try:
                parsed_args = json.loads(tc.function.arguments) if tc.function.arguments else {}
            except Exception:
                parsed_args = {}

            return {
                "success": True,
                "question": question,
                "tool_call": {
                    "name": tc.function.name,
                    "args": parsed_args,
                },
                "answer": msg.content or f"Executing {tc.function.name} for you right away.",
                "sources": context_snippets,
            }

        ai_answer = (msg.content or "").strip()
        return {
            "success": True,
            "question": question,
            "answer": ai_answer,
            "sources": context_snippets,
        }
    except Exception as e:
        logger.error("Groq completion error: %s", e)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Groq LLM inference failure.",
        )
