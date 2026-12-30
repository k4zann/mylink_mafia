import ast
from pathlib import Path

import app

APP = Path(app.__file__).parent
SLICES = {path.parent.name for path in APP.glob("*/__init__.py")} - {"core"}


def imported_slices(file: Path) -> set[str]:
    names = set()
    for node in ast.walk(ast.parse(file.read_text(encoding="utf-8"))):
        if isinstance(node, ast.Import):
            names |= {alias.name for alias in node.names}
        elif isinstance(node, ast.ImportFrom) and node.module:
            names |= {f"{node.module}.{alias.name}" for alias in node.names}
    return {parts[1] for name in names if (parts := name.split("."))[0] == "app" and parts[1:]}


def test_slices_import_only_core():
    assert "feed" in SLICES
    for package in SLICES | {"core"}:
        for file in (APP / package).rglob("*.py"):
            others = imported_slices(file) & (SLICES - {package})
            assert not others, f"{file.relative_to(APP)} imports another slice: {others}"
