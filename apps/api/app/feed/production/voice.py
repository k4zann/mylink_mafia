"""Speaks Russian text with Piper. It runs in its own environment, outside this project."""

from pathlib import Path

from app.config import settings
from app.feed.production.tools import run

VOICE = "ru_RU-natasha-medium"  # CC BY 4.0: SOVA TTS dataset, voice "Natasha"
SPEED = "0.9"  # the length of each sound: below 1 is faster than normal
PIPER = ["uvx", "--python", "3.13", "--from", "piper-tts==1.9.3"]


def speak(text: str, file: Path) -> None:
    folder = settings.models_dir / "voices"
    model = folder / f"{VOICE}.onnx"
    if not model.exists():
        folder.mkdir(parents=True, exist_ok=True)
        download = ["python", "-m", "piper.download_voices", "--download-dir", str(folder), VOICE]
        run([*PIPER, *download], "Не удалось скачать голос")
    options = ["--model", str(model), "--length-scale", SPEED, "--output-file", str(file)]
    run(
        [*PIPER, "piper", *options],
        "Не удалось озвучить текст",
        stdin=text,
    )
