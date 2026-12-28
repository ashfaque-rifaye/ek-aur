"""Vercel starts here. The pages and pictures are served directly; only /api/* reaches Python."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.server import app  # noqa: E402,F401
