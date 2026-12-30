"""Write the OpenAPI document to a file: `python -m app.export_openapi <path>`."""

import json
import sys
from pathlib import Path

from app.main import app

if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python -m app.export_openapi <path>")
    document = json.dumps(app.openapi(), ensure_ascii=False, indent=2)
    Path(sys.argv[1]).write_text(document + "\n", encoding="utf-8")
