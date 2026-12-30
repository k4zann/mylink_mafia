"""Draws pictures with FLUX.2 klein 4B on this Mac's GPU, and cuts out the figures."""

import json
from pathlib import Path

from app.feed.production.tools import ProductionError, run
from app.feed.story import Drawing, DrawingKind, Story

SCRIPT = Path(__file__).with_name("draw_pictures.py")
FIRST_SEED = 1

# Sides must divide by 16. Places are slightly blurred, so a small one is enough.
PLACE_SIZE = {"width": 544, "height": 960}
FIGURE_SIZE = {"width": 512, "height": 720}

PLACE = "{description} An empty scene with an open floor, no people, softly out of focus. {style}"
FIGURE = (
    "{description} The whole subject is visible, centred, with space around it. "
    "Plain light grey background, nothing else. {style}"
)
POSE = (
    "The same character with the same face, clothes and colours. {description} "
    "The whole subject is visible, centred, with space around it. Plain light grey background."
)


def picture_file(folder: Path, drawing_id: str) -> Path:
    return folder / f"{drawing_id}.png"


def original_file(folder: Path, drawing_id: str) -> Path:
    """A figure before it is cut out: its poses are drawn from this one."""
    return folder / f"{drawing_id}.original.png"


def delete(folder: Path, drawing_id: str) -> None:
    picture_file(folder, drawing_id).unlink(missing_ok=True)
    original_file(folder, drawing_id).unlink(missing_ok=True)


def draw(story: Story, folder: Path, seeds: dict[str, int]) -> None:
    """Skips the pictures that already exist, so a retry only draws the missing ones."""
    folder.mkdir(parents=True, exist_ok=True)
    missing = [d for d in story.drawings if not picture_file(folder, d.id).exists()]
    if missing:
        jobs = [describe(drawing, story.visual_style, folder, seeds) for drawing in missing]
        run(
            ["uv", "run", "--no-project", "--script", str(SCRIPT)],
            "Не удалось нарисовать картинки",
            stdin=json.dumps(jobs),
            # Without this, files beside the script, such as queue.py, hide Python's own modules.
            env={"PYTHONSAFEPATH": "1"},
            timeout=3600,
        )
    if names := [d.name for d in missing if not picture_file(folder, d.id).exists()]:
        raise ProductionError(
            f"Не получились картинки: {', '.join(names)}. Измените их описание и продолжите."
        )


def describe(drawing: Drawing, style: str, folder: Path, seeds: dict[str, int]) -> dict:
    is_place = drawing.kind == DrawingKind.place
    template = PLACE if is_place else POSE if drawing.based_on else FIGURE
    return {
        "prompt": template.format(description=drawing.description, style=style),
        "seed": seeds.get(drawing.id, FIRST_SEED),
        "file": str(picture_file(folder, drawing.id)),
        "original": None if is_place else str(original_file(folder, drawing.id)),
        "reference": str(original_file(folder, drawing.based_on)) if drawing.based_on else None,
        **(PLACE_SIZE if is_place else FIGURE_SIZE),
    }
