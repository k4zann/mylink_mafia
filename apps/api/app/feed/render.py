"""Draws the sample clips. The AI production process will replace this."""

import subprocess
from html import escape
from pathlib import Path
from tempfile import TemporaryDirectory
from textwrap import wrap

import resvg_py
from imageio_ffmpeg import get_ffmpeg_exe

from app.feed.samples import Scene

WIDTH, HEIGHT, FPS = 720, 1280, 30
SCENE_SECONDS = 4
FADE = 0.35

COLOURS = [
    ("0x4c1d95", "0xdb2777"),
    ("0x0f766e", "0x1d4ed8"),
    ("0xb45309", "0xbe123c"),
    ("0x1e3a8a", "0x7c3aed"),
    ("0x166534", "0x0e7490"),
    ("0x9f1239", "0xc2410c"),
]


def draw_scene(scene: Scene) -> bytes:
    # Short lines stay visible when a tall phone crops the sides.
    lines = wrap(scene.headline, width=14)
    headline = "".join(
        f'<text x="360" y="{760 + 72 * i}" font-size="60" font-weight="bold">{escape(line)}</text>'
        for i, line in enumerate(lines)
    )
    return resvg_py.svg_to_bytes(
        svg_string=f"""
        <svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{HEIGHT}"
             text-anchor="middle" fill="white" font-family="Arial, Roboto, DejaVu Sans, sans-serif">
          <circle cx="360" cy="480" r="190" fill-opacity="0.16"/>
          <text x="360" y="558" font-size="220"
            font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji">{scene.emoji}</text>
          {headline}
        </svg>"""
    )


def melody(seed: int) -> str:
    """A quiet music box: one decaying note every 0.4 seconds."""
    root = 262 * 2 ** ((seed * 5 % 12) / 12)
    steps = [0, 7, 12, 16, 12, 7, 4, 7]
    semitones = "+".join(f"{step}*eq(ld(0),{i})" for i, step in enumerate(steps))
    return (
        f"st(0,mod(floor(t/0.4),{len(steps)}));st(1,mod(t,0.4));"
        f"0.12*sin(2*PI*ld(1)*{root:.2f}*pow(2,({semitones})/12))*exp(-8*ld(1))"
    )


def render(scenes: list[Scene], seed: int, video: Path, cover: Path) -> float:
    """Writes an H.264 clip and its first frame, and returns the clip's length in seconds."""
    duration = len(scenes) * SCENE_SECONDS
    first, second = COLOURS[seed % len(COLOURS)]
    filters, last = [], "0:v"
    for i in range(len(scenes)):
        start, end = i * SCENE_SECONDS, (i + 1) * SCENE_SECONDS
        fades = []
        if i > 0:  # the first frame is the cover, so it must not be empty
            fades.append(f"fade=in:st={start}:d={FADE}:alpha=1")
        if i < len(scenes) - 1:
            fades.append(f"fade=out:st={end - FADE}:d={FADE}:alpha=1")
        slide = f"60*exp(-7*(t-{start}))" if i > 0 else "0"
        filters += [
            f"[{i + 2}:v]{','.join(['format=rgba', *fades])}[scene{i}]",
            f"[{last}][scene{i}]overlay=y='{slide}+10*sin(2*(t-{start}))'"
            f":enable='gte(t,{start})*lt(t,{end})'[out{i}]",
        ]
        last = f"out{i}"

    with TemporaryDirectory() as folder:
        images = []
        for i, scene in enumerate(scenes):
            path = Path(folder) / f"{i}.png"
            path.write_bytes(draw_scene(scene))
            images += ["-loop", "1", "-framerate", str(FPS), "-t", str(duration), "-i", str(path)]
        background = (
            f"gradients=size={WIDTH}x{HEIGHT}:rate={FPS}:duration={duration}"
            f":c0={first}:c1={second}:x0=0:y0=0:x1={WIDTH}:y1={HEIGHT}:speed=0.008"
        )
        unfinished = Path(folder) / "video.mp4"
        ffmpeg(
            *("-f", "lavfi", "-i", background),
            *("-f", "lavfi", "-i", f"aevalsrc='{melody(seed)}':s=44100:d={duration}"),
            *images,
            *("-filter_complex", ";".join(filters), "-map", f"[{last}]", "-map", "1:a"),
            *("-t", str(duration), "-c:v", "libx264", "-preset", "veryfast", "-crf", "24"),
            *("-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart"),
            str(unfinished),
        )
        ffmpeg("-i", str(unfinished), "-frames:v", "1", "-q:v", "3", str(cover))
        # Last, so that an interrupted run never leaves a half-written clip behind.
        video.write_bytes(unfinished.read_bytes())
    return duration


def ffmpeg(*arguments: str) -> None:
    command = [get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-y", *arguments]
    subprocess.run(command, check=True)  # noqa: S603  the arguments come from this file
