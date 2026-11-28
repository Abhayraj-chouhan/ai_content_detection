"""Centralised configuration – reads from .env / environment variables."""

from __future__ import annotations

import json
import os
from pathlib import Path

from dotenv import load_dotenv

# Load .env sitting next to the backend/ folder (or inside it)
_env_file = Path(__file__).resolve().parent.parent / ".env"
if _env_file.exists():
    load_dotenv(_env_file)
else:
    _example = Path(__file__).resolve().parent.parent / ".env.example"
    if _example.exists():
        load_dotenv(_example)

# ── helpers ──────────────────────────────────────────────────────────
_BACKEND_DIR = Path(__file__).resolve().parent.parent


def _resolve(p: str) -> Path:
    """Resolve a model path: if relative, resolve against backend/."""
    path = Path(p)
    return path if path.is_absolute() else _BACKEND_DIR / path


# ── Model paths ─────────────────────────────────────────────────────
IMAGE_MODEL_PATH: Path = _resolve(os.getenv("IMAGE_MODEL_PATH", "models/image_model.keras"))
TEXT_MODEL_PATH: Path = _resolve(os.getenv("TEXT_MODEL_PATH", "models/text_model.keras"))

# ── Image preprocessing ─────────────────────────────────────────────
IMAGE_TARGET_HEIGHT: int = int(os.getenv("IMAGE_TARGET_HEIGHT", "32"))
IMAGE_TARGET_WIDTH: int = int(os.getenv("IMAGE_TARGET_WIDTH", "32"))
IMAGE_SCALE_MODE: str = os.getenv("IMAGE_SCALE_MODE", "rescale_1_255")

# ── Text preprocessing ──────────────────────────────────────────────
TEXT_MAX_SEQ_LENGTH: int = int(os.getenv("TEXT_MAX_SEQ_LENGTH", "256"))
TEXT_VOCAB_SIZE: int = int(os.getenv("TEXT_VOCAB_SIZE", "20000"))

# ── Thresholds ───────────────────────────────────────────────────────
IMAGE_HIGH_THRESHOLD: float = float(os.getenv("IMAGE_HIGH_THRESHOLD", "0.65"))
IMAGE_LOW_THRESHOLD: float = float(os.getenv("IMAGE_LOW_THRESHOLD", "0.35"))
TEXT_HIGH_THRESHOLD: float = float(os.getenv("TEXT_HIGH_THRESHOLD", "0.65"))
TEXT_LOW_THRESHOLD: float = float(os.getenv("TEXT_LOW_THRESHOLD", "0.35"))

# ── Server / CORS ───────────────────────────────────────────────────
HOST: str = os.getenv("HOST", "0.0.0.0")
PORT: int = int(os.getenv("PORT", "8000"))
CORS_ORIGINS: list[str] = json.loads(
    os.getenv("CORS_ORIGINS", '["http://localhost:5173","http://127.0.0.1:5173"]')
)
