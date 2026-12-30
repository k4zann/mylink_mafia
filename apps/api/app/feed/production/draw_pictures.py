# /// script
# requires-python = "==3.13.*"
# dependencies = ["mflux==0.25.0"]
# ///
"""Runs in its own environment, because the image model needs several gigabytes of libraries.

Reads the jobs that `pictures.py` describes from stdin, and loads each model once.
"""

import gc
import json
import subprocess
import sys
from pathlib import Path

import mlx.core as mx  # ty: ignore[import-not-found]
from mflux.models.common.config import ModelConfig  # ty: ignore[import-not-found]
from mflux.models.flux2.variants import (  # ty: ignore[import-not-found]
    Flux2Klein,
    Flux2KleinEdit,
)
from PIL import Image  # ty: ignore[import-not-found]

CUTOUT = Path(__file__).with_name("cutout.swift")
REFERENCE_SIZE = (448, 640)  # a full-size reference makes a pose three times slower
ATTEMPTS = 3


def draw(model, job: dict) -> None:
    file = Path(job["file"])
    unfinished = file.with_suffix(".part.png")
    options = {"width": job["width"], "height": job["height"], "num_inference_steps": 4}
    if job["reference"]:
        reference = file.with_suffix(".reference.png")
        Image.open(job["reference"]).resize(REFERENCE_SIZE).save(reference)
        options["image_paths"] = [str(reference)]
    for attempt in range(ATTEMPTS):
        seed = job["seed"] + attempt * 1000
        image = model.generate_image(seed=seed, prompt=job["prompt"], **options).image
        if not job["original"]:
            image.save(unfinished)
            break
        image.save(job["original"])
        command = ["/usr/bin/swift", str(CUTOUT), job["original"], str(unfinished)]
        code = subprocess.run(command).returncode  # noqa: S603
        if code == 0:
            break
        if code != 2:  # 2: nothing to cut out, so another attempt may help
            sys.exit("cutout failed")
    else:
        return  # pictures.py reports the missing file
    if job["reference"]:
        reference.unlink()
    unfinished.replace(file)  # the studio shows a picture as soon as it has this name


jobs = json.load(sys.stdin)
for variant, chosen in (
    (Flux2Klein, [job for job in jobs if not job["reference"]]),
    (Flux2KleinEdit, [job for job in jobs if job["reference"]]),
):
    if chosen:
        # 4-bit weights: 4.6 GB, which leaves room for other programs on a 24 GB Mac.
        model = variant(model_config=ModelConfig.flux2_klein_4b(), quantize=4)
        for job in chosen:
            draw(model, job)
        del model  # before the next one is loaded
        gc.collect()
        mx.clear_cache()
