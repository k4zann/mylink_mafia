# /// script
# requires-python = "==3.13.*"
# dependencies = ["mflux==0.25.0"]
# ///
"""Runs in its own environment, because the image model needs several gigabytes of libraries.

Reads [{"prompt", "seed", "file"}] from stdin and loads the model once for all of them.
"""

import json
import sys

from mflux.models.common.config import ModelConfig  # ty: ignore[import-not-found]
from mflux.models.flux2.variants import Flux2Klein  # ty: ignore[import-not-found]

jobs = json.load(sys.stdin)
# 4-bit weights: 4.6 GB, which leaves room for other programs on a 24 GB Mac.
model = Flux2Klein(model_config=ModelConfig.flux2_klein_4b(), quantize=4)
for job in jobs:
    image = model.generate_image(
        seed=job["seed"], prompt=job["prompt"], num_inference_steps=4, width=720, height=1280
    )
    image.save(job["file"])
