import re
from enum import StrEnum

import pytest

from app.feed.production.assembly import PACKAGE, page, static_files
from app.feed.story import (
    Action,
    Camera,
    Drawing,
    DrawingKind,
    Effect,
    Entrance,
    Figure,
    Shot,
    Story,
)

TIMES = [(0.0, 1.956), (1.956, 3.39)]


def story(headline: str = "Привет") -> Story:
    figure = Figure(drawing="hero")
    return Story(
        title="Заголовок",
        topic="Тема",
        visual_style="Clay.",
        drawings=[
            Drawing(id="room", kind=DrawingKind.place, name="Комната", description="A room."),
            Drawing(id="hero", kind=DrawingKind.figure, name="Герой", description="A man."),
        ],
        shots=[Shot(line="Раз.", headline=headline, place="room", figures=[figure]) for _ in TIMES],
    )


def test_text_is_escaped():
    html = page(story("<b>&{{player}}"), TIMES)

    assert "<span>&lt;b&gt;&amp;{{player}}</span>" in html
    assert "<b>" not in html


def test_shots_and_voices_have_the_exact_times():
    html = page(story(), TIMES)

    assert re.findall(r'data-from="(.*?)" data-to="(.*?)"', html) == [
        ("0.000", "1.956"),
        ("1.956", "3.390"),
    ]
    assert re.findall(r'src="(voice-\d\.wav)" data-start="(.*?)"', html) == [
        ("voice-0.wav", "0.000"),
        ("voice-1.wav", "1.956"),
    ]
    assert 'data-duration="3.390"' in html


def test_only_the_preview_has_a_player():
    assert "preview.js" in page(story(), TIMES, preview=True)
    assert "preview.js" not in page(story(), TIMES)


@pytest.mark.parametrize(
    ("table", "options"),
    [("cameras", Camera), ("entrances", Entrance), ("actions", Action), ("effects", Effect)],
)
def test_every_option_is_animated(table: str, options: type[StrEnum]):
    script = (PACKAGE / "animation.js").read_text(encoding="utf-8")
    body = script.split(f"const {table} = {{\n")[1].split("\n};")[0]

    assert set(re.findall(r"^  (\w+)[:(]", body, re.MULTILINE)) == set(options)


def test_every_file_exists():
    assert [name for name, file in static_files().items() if not file.is_file()] == []
