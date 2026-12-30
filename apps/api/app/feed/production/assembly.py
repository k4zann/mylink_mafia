"""Combines a story, its pictures and its voice into a vertical MP4 with HyperFrames.

The page describes what is in each shot; apps/video/animation.js moves it. The studio shows the
same page live, with apps/video/preview.js as its player.
"""

import shutil
from html import escape
from pathlib import Path

from app.config import REPOSITORY
from app.feed.production.tools import ffmpeg, run
from app.feed.story import Camera, Effect, Entrance, Shot, Story

PACKAGE = REPOSITORY / "apps" / "video"
CHROME = Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")

STAGGER = 0.14  # seconds between the entrances of two figures
EFFECT_DELAY = 0.3
SOUNDS = {"whoosh": 0.22, "pop": 0.3, "impact": 0.5, "sparkle": 0.14}  # volume next to the voice
CUT_SOUNDS = {"whip": "whoosh", "zoom": "whoosh", "flash": "impact"}
ENTRANCE_SOUNDS = {
    Entrance.pop: ("pop", 0.0),
    Entrance.slide_left: ("whoosh", 0.0),
    Entrance.slide_right: ("whoosh", 0.0),
    Entrance.drop: ("impact", 0.24),  # when it lands
    Entrance.rise: ("whoosh", 0.0),
}
EFFECT_SOUNDS = {
    Effect.confetti: "sparkle",
    Effect.sparks: "sparkle",
    Effect.hearts: "sparkle",
    Effect.questions: "pop",
    Effect.exclamations: "pop",
    Effect.speed_lines: "whoosh",
}


def static_files() -> dict[str, Path]:
    """What every page loads besides its pictures and voice, by file name."""
    modules = PACKAGE / "node_modules"
    fonts = modules / "@fontsource-variable" / "rubik" / "files"
    return {
        "gsap.min.js": modules / "gsap" / "dist" / "gsap.min.js",
        "cyrillic.woff2": fonts / "rubik-cyrillic-wght-normal.woff2",
        "latin.woff2": fonts / "rubik-latin-wght-normal.woff2",
        "animation.js": PACKAGE / "animation.js",
        "preview.js": PACKAGE / "preview.js",
        **{f"{sound}.wav": PACKAGE / "sounds" / f"{sound}.wav" for sound in SOUNDS},
    }


def assemble(
    story: Story,
    times: list[tuple[float, float]],
    files: dict[str, Path],
    folder: Path,
    video: Path,
) -> None:
    """`folder` is for working files and is replaced on every run."""
    shutil.rmtree(folder, ignore_errors=True)
    folder.mkdir(parents=True)
    for name, file in (files | static_files()).items():
        shutil.copy(file, folder / name)
    (folder / "index.html").write_text(page(story, times), encoding="utf-8")

    environment = {
        "HYPERFRAMES_NO_TELEMETRY": "1",
        "HYPERFRAMES_NO_UPDATE_CHECK": "1",
        "HYPERFRAMES_SKIP_SKILLS": "1",
    }
    if CHROME.exists():  # otherwise HyperFrames downloads its own browser
        environment["HYPERFRAMES_BROWSER_PATH"] = str(CHROME)
    rendered = folder / "rendered.mp4"
    program = PACKAGE / "node_modules" / ".bin" / "hyperframes"
    run(
        [str(program), "render", str(folder), "--output", str(rendered), "--crf", "22", "--quiet"],
        "Не удалось собрать видео",
        cwd=folder,
        env=environment,
    )
    # Even out the volume, and put the index first so that playback starts at once.
    ffmpeg(
        *("-i", str(rendered), "-c:v", "copy", "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "48000"),
        *("-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(video)),
    )


def page(story: Story, times: list[tuple[float, float]], preview: bool = False) -> str:
    template = (PACKAGE / "template.html").read_text(encoding="utf-8")
    parts, sounds = [], []
    previous = None
    for i, (shot, (start, end)) in enumerate(zip(story.shots, times, strict=True)):
        cut = cut_between(previous, shot)
        parts.append(shot_html(shot, i, start, end, cut))
        parts.append(audio(f"voice{i}", f"voice-{i}.wav", start, 1))
        sounds += shot_sounds(shot, start, cut, is_first=i == 0)
        previous = shot

    last_played: dict[str, float] = {}
    for i, (time, sound) in enumerate(sorted(sounds)):
        if time - last_played.get(sound, -1) > 0.2:  # twice at once is only louder
            parts.append(audio(f"sound{i}", f"{sound}.wav", time, SOUNDS[sound]))
            last_played[sound] = time

    return (
        template.replace("{{duration}}", f"{times[-1][1]:.3f}")
        .replace("{{player}}", '<script src="preview.js"></script>' if preview else "")
        .replace("{{shots}}", "\n".join(parts))  # last, as it has the author's text
    )


def cut_between(previous: Shot | None, shot: Shot) -> str:
    """How the shot replaces the previous one. Most cuts are hard, so that the others stand out."""
    if previous is None:
        return "none"
    if shot.camera in (Camera.pan_left, Camera.pan_right):
        return "whip"
    if shot.camera == Camera.shake:
        return "flash"
    return "zoom" if shot.place != previous.place else "hard"


def shot_html(shot: Shot, i: int, start: float, end: float, cut: str) -> str:
    figures = "".join(
        f'<div class="figure" data-side="{figure.side}" data-size="{figure.size}" '
        f'data-entrance="{figure.entrance}" data-action="{figure.action}" '
        f'data-start-at="{start + k * STAGGER:.3f}">'
        f'<div class="body"><img src="{figure.drawing}.png" alt=""></div></div>'
        for k, figure in enumerate(shot.figures)
    )
    words = " ".join(f"<span>{escape(word)}</span>" for word in shot.headline.split())
    return (
        f'<section id="shot{i}" class="shot" data-from="{start:.3f}" data-to="{end:.3f}" '
        f'data-cut="{cut}" data-camera="{shot.camera}" data-effect="{shot.effect}">'
        f'<div class="world"><div class="layer"><img class="place" src="{shot.place}.png" alt="">'
        f'</div><div class="shade"></div><div class="layer cast">{figures}</div></div>'
        f'<h1>{words}</h1><div class="flash"></div></section>'
    )


def shot_sounds(shot: Shot, start: float, cut: str, is_first: bool) -> list[tuple[float, str]]:
    sounds = [(start, CUT_SOUNDS[cut])] if cut in CUT_SOUNDS else []
    if not is_first:  # its figures are already there
        for k, figure in enumerate(shot.figures):
            if figure.entrance in ENTRANCE_SOUNDS:
                sound, delay = ENTRANCE_SOUNDS[figure.entrance]
                sounds.append((start + k * STAGGER + delay, sound))
    if shot.effect in EFFECT_SOUNDS:
        sounds.append((start + EFFECT_DELAY, EFFECT_SOUNDS[shot.effect]))
    return sounds


def audio(name: str, file: str, start: float, volume: float) -> str:
    return (
        f'<audio id="{name}" src="{file}" data-start="{start:.3f}" data-volume="{volume}"></audio>'
    )
