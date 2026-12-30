"""The story of an AI video: what is said, what is drawn, and how it moves.

Claude writes it, an admin may edit it in the studio, and the animation follows it. Every movement
is a name from a fixed list, so neither Claude nor an admin can put code into the page.
"""

from collections import Counter
from enum import StrEnum
from typing import Annotated, Self

from pydantic import BaseModel, Field, StringConstraints, model_validator

DrawingId = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9-]{0,29}$")]
"""It is also a file name, so nothing else is allowed."""


def text(max_length: int) -> StringConstraints:
    return StringConstraints(strip_whitespace=True, min_length=1, max_length=max_length)


class DrawingKind(StrEnum):
    place = "place"  # a full-screen background without the main characters or objects
    figure = "figure"  # a person or an object, cut out of its background


class Drawing(BaseModel):
    id: DrawingId
    kind: DrawingKind
    name: Annotated[str, text(40)]
    """Russian, for the studio, such as «Ерлан удивлён»."""
    description: Annotated[str, text(600)]
    """English. With `based_on`, only what changes, such as "now shocked, hands on his cheeks"."""
    based_on: DrawingId | None = None
    """Another figure to redraw in a new pose, which keeps the character the same."""


class Side(StrEnum):
    left = "left"
    center = "center"
    right = "right"


class Size(StrEnum):
    small = "small"
    medium = "medium"
    large = "large"


class Entrance(StrEnum):
    none = "none"
    pop = "pop"
    slide_left = "slide_left"  # comes in from the left edge
    slide_right = "slide_right"
    drop = "drop"
    rise = "rise"


class Action(StrEnum):
    """What a figure keeps doing after it has entered."""

    none = "none"
    breathe = "breathe"
    bounce = "bounce"
    jump = "jump"
    shake = "shake"
    sway = "sway"
    float = "float"
    spin = "spin"


class Camera(StrEnum):
    still = "still"
    push_in = "push_in"
    pull_out = "pull_out"
    pan_left = "pan_left"
    pan_right = "pan_right"
    shake = "shake"


class Effect(StrEnum):
    none = "none"
    confetti = "confetti"
    sparks = "sparks"
    questions = "questions"
    exclamations = "exclamations"
    sleep = "sleep"
    steam = "steam"
    hearts = "hearts"
    speed_lines = "speed_lines"


class Figure(BaseModel):
    drawing: DrawingId
    side: Side = Side.center
    size: Size = Size.medium
    entrance: Entrance = Entrance.pop
    action: Action = Action.breathe


class Shot(BaseModel):
    line: Annotated[str, text(90)]
    """Russian narration, spoken in 1 to 3 seconds."""
    headline: Annotated[str, StringConstraints(strip_whitespace=True, max_length=24)] = ""
    """Big Russian on-screen text. Empty: none."""
    place: DrawingId
    figures: Annotated[list[Figure], Field(max_length=3)]
    camera: Camera = Camera.push_in
    effect: Effect = Effect.none


class Story(BaseModel):
    title: Annotated[str, text(60)]
    topic: Annotated[str, text(40)]
    visual_style: Annotated[str, text(400)]
    """English, shared by all drawings."""
    drawings: Annotated[list[Drawing], Field(min_length=1, max_length=12)]
    shots: Annotated[list[Shot], Field(min_length=1, max_length=16)]

    @model_validator(mode="after")
    def check_drawings(self) -> Self:
        kinds = {drawing.id: drawing.kind for drawing in self.drawings}
        if repeated := [name for name, n in Counter(d.id for d in self.drawings).items() if n > 1]:
            raise ValueError(f"repeated drawing: {repeated[0]}")
        originals = {
            drawing.id
            for drawing in self.drawings
            if drawing.kind == DrawingKind.figure and drawing.based_on is None
        }
        for drawing in self.drawings:
            if drawing.based_on and (
                drawing.kind != DrawingKind.figure or drawing.based_on not in originals
            ):
                raise ValueError(f"{drawing.id}: based_on must be a figure drawn from scratch")
        for i, shot in enumerate(self.shots, start=1):
            if kinds.get(shot.place) != DrawingKind.place:
                raise ValueError(f"shot {i}: there is no place {shot.place}")
            for figure in shot.figures:
                if kinds.get(figure.drawing) != DrawingKind.figure:
                    raise ValueError(f"shot {i}: there is no figure {figure.drawing}")
        return self
