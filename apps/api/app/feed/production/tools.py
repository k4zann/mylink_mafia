import os
import subprocess
from pathlib import Path


class ProductionError(Exception):
    """A step failed. The message is in Russian: the studio will show it."""


def run(
    command: list[str],
    failure: str,
    *,
    cwd: Path | None = None,
    stdin: str | None = None,
    env: dict[str, str] | None = None,
    timeout: float = 900,
) -> str:
    """Runs a tool and returns its output, or raises ProductionError(failure)."""
    try:
        result = subprocess.run(  # noqa: S603  no shell; the program names are fixed
            command,
            cwd=cwd,
            input=stdin,
            env=os.environ | (env or {}),
            capture_output=True,
            text=True,
            timeout=timeout,
        )
    except FileNotFoundError as error:
        raise ProductionError(
            f"{failure}: не найдена программа {command[0]}. Запускайте через mise."
        ) from error
    except subprocess.TimeoutExpired as error:
        raise ProductionError(f"{failure}: слишком долго нет ответа.") from error
    if result.returncode != 0:
        details = (result.stderr or result.stdout)[-2000:]
        raise ProductionError(f"{failure}.") from RuntimeError(details)
    return result.stdout


def ffmpeg(*arguments: str) -> None:
    run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *arguments],
        "Не удалось обработать видео",
    )


def duration(file: Path) -> float:
    output = run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(file)],
        "Не удалось прочитать файл",
    )
    return float(output)
