"""Turns an uploaded file, such as a phone recording, into an MP4 that every browser plays."""

import json
from pathlib import Path

from app.feed.production import tools

MAX_SECONDS = 180
LONG_SIDE = 1920
# Without this, a file could be a playlist that makes FFmpeg read other files or addresses.
ONLY_VIDEO_FILES = ["-protocol_whitelist", "file", "-format_whitelist", "mov,matroska"]


class BadVideoError(Exception):
    """The file cannot be used. The message is in Russian: the user will see it."""


def prepare(source: Path, video: Path, cover: Path) -> float:
    """Writes the video and its cover, and returns the length in seconds."""
    info = inspect(source)
    picture = next(
        (
            stream
            for stream in info["streams"]
            if stream["codec_type"] == "video" and not stream["disposition"]["attached_pic"]
        ),
        None,
    )
    if picture is None:
        raise BadVideoError("В файле нет видео")
    # A length is missing in some recordings that were cut off.
    seconds = float(info["format"].get("duration", 0))
    if seconds <= 0:
        raise BadVideoError("Не удалось определить длину видео")
    if seconds > MAX_SECONDS:
        raise BadVideoError(f"Видео длиннее {MAX_SECONDS // 60} минут")

    sound = next((stream for stream in info["streams"] if stream["codec_type"] == "audio"), None)
    plays_everywhere = (
        picture["codec_name"] == "h264"
        and picture.get("pix_fmt") == "yuv420p"
        and max(picture["width"], picture["height"]) <= LONG_SIDE
        and (sound is None or sound["codec_name"] == "aac")
    )
    try:
        tools.ffmpeg(
            *ONLY_VIDEO_FILES,
            *("-i", str(source), "-map", "0:v:0", "-map", "0:a:0?"),
            # Phones save the place where a video was filmed.
            *("-map_metadata", "-1", "-map_chapters", "-1", "-movflags", "+faststart"),
            *(["-c", "copy"] if plays_everywhere else convert()),
            str(video),
        )
        tools.ffmpeg(
            *("-ss", str(min(1, seconds / 2)), "-i", str(video)),
            *("-frames:v", "1", "-q:v", "3", str(cover)),
        )
    except tools.ProductionError as error:
        raise BadVideoError("Не удалось обработать видео. Попробуйте другой файл") from error
    return seconds


def inspect(source: Path) -> dict:
    try:
        output = tools.run(
            [
                *("ffprobe", "-v", "error", *ONLY_VIDEO_FILES),
                *("-show_format", "-show_streams", "-of", "json", str(source)),
            ],
            "Не удалось прочитать файл",
        )
    except tools.ProductionError as error:
        raise BadVideoError("Не удалось прочитать файл. Нужно видео MP4, MOV или WebM") from error
    return json.loads(output)


def convert() -> list[str]:
    fit = (
        f"scale=w='min({LONG_SIDE},iw)':h='min({LONG_SIDE},ih)'"
        ":force_original_aspect_ratio=decrease:force_divisible_by=2,format=yuv420p"
    )
    return [
        *("-vf", fit, "-c:v", "libx264", "-preset", "veryfast", "-crf", "23"),
        *("-c:a", "aac", "-b:a", "128k", "-ac", "2"),
    ]
