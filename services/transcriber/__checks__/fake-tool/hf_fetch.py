"""Stub for TRANSCRIBER_TOOL_DIR's hf_fetch.py, used only by
__checks__/run.js. Mirrors the one piece of the real module's interface
server.js imports at startup: `model_dir(repo)`. Honours
AATILIS_WHISPER_DIR exactly like the real one, so the test can point it at
a throwaway cache directory and never touch ~/.cache/aatilis-whisper.
"""
import os
from pathlib import Path

CACHE = Path(os.environ.get("AATILIS_WHISPER_DIR", Path.home() / ".cache/aatilis-whisper"))


def model_dir(repo: str) -> Path:
    return CACHE / repo.replace("/", "__")
