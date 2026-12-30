import json
from pathlib import Path

from app.main import app

WEB_CONTRACT = Path(__file__).parents[2] / "web" / "openapi.json"


def test_web_contract_is_up_to_date():
    assert json.loads(WEB_CONTRACT.read_text(encoding="utf-8")) == app.openapi(), (
        "The API changed: run `mise run generate`"
    )
