"""Draws pictures with FLUX.2 klein 4B on this Mac's GPU."""

import json
from pathlib import Path

from app.feed.production.tools import ProductionError, run

SCRIPT = Path(__file__).with_name("draw_pictures.py")


def draw(prompts: dict[Path, str]) -> None:
    """Skips the pictures that already exist, so a retry only draws the missing ones."""
    jobs = [
        {"prompt": prompt, "seed": seed, "file": str(file)}
        for seed, (file, prompt) in enumerate(prompts.items(), start=1)
        if not file.exists()
    ]
    if jobs:
        run(
            ["uv", "run", "--no-project", "--script", str(SCRIPT)],
            "Не удалось нарисовать картинки",
            stdin=json.dumps(jobs),
            # Without this, files beside the script, such as queue.py, hide Python's own modules.
            env={"PYTHONSAFEPATH": "1"},
            timeout=3600,
        )
    # The tool renames its output when the file already exists, so check the exact names.
    if missing := [file.name for file in prompts if not file.exists()]:
        raise ProductionError(f"Не нарисованы картинки: {', '.join(missing)}")
