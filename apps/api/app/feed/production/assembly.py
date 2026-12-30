"""Combines pictures, on-screen text and voice into a vertical MP4 with HyperFrames."""

import shutil
from html import escape
from pathlib import Path
from typing import NamedTuple

from app.config import REPOSITORY
from app.feed.production.tools import ffmpeg, run

PACKAGE = REPOSITORY / "apps" / "video"
CHROME = Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
OVERLAP = 0.4  # each picture fades in over the previous one


class Shot(NamedTuple):
    headline: str
    picture: Path
    voice: Path
    start: float
    end: float


def assemble(shots: list[Shot], folder: Path, video: Path) -> None:
    """`folder` is for working files and is replaced on every run."""
    shutil.rmtree(folder, ignore_errors=True)
    folder.mkdir(parents=True)
    modules = PACKAGE / "node_modules"
    fonts = modules / "@fontsource-variable" / "rubik" / "files"
    shutil.copy(modules / "gsap" / "dist" / "gsap.min.js", folder)
    shutil.copy(fonts / "rubik-cyrillic-wght-normal.woff2", folder / "cyrillic.woff2")
    shutil.copy(fonts / "rubik-latin-wght-normal.woff2", folder / "latin.woff2")
    for i, shot in enumerate(shots):
        shutil.copy(shot.picture, folder / f"{i}.png")
        shutil.copy(shot.voice, folder / f"{i}.wav")
    (folder / "index.html").write_text(page(shots), encoding="utf-8")

    environment = {
        "HYPERFRAMES_NO_TELEMETRY": "1",
        "HYPERFRAMES_NO_UPDATE_CHECK": "1",
        "HYPERFRAMES_SKIP_SKILLS": "1",
    }
    if CHROME.exists():  # otherwise HyperFrames downloads its own browser
        environment["HYPERFRAMES_BROWSER_PATH"] = str(CHROME)
    rendered = folder / "rendered.mp4"
    program = modules / ".bin" / "hyperframes"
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


def page(shots: list[Shot]) -> str:
    template = (PACKAGE / "template.html").read_text(encoding="utf-8")
    scenes, voices = [], []
    for i, shot in enumerate(shots):
        last = i == len(shots) - 1
        length = shot.end - shot.start + (0 if last else OVERLAP)
        words = " ".join(f"<span>{escape(word)}</span>" for word in shot.headline.split())
        scenes.append(
            f'<section id="scene{i}" class="clip scene" data-start="{shot.start:.3f}" '
            f'data-duration="{length:.3f}" data-track-index="{i % 2}" style="z-index:{i}">'
            f'<img src="{i}.png" alt=""><h1>{words}</h1></section>'
        )
        voices.append(
            f'<audio id="voice{i}" src="{i}.wav" data-start="{shot.start:.3f}" '
            f'data-track-index="2"></audio>'
        )
    return template.replace("{{duration}}", f"{shots[-1].end:.3f}").replace(
        "{{scenes}}", "\n".join(scenes + voices)
    )
