"""The only place that talks to Claude.

It uses the `claude` command and its owner's subscription, which is allowed only while that
person runs the product on their own computer. Add an API-key mode here before others use it.
"""

import json
from pathlib import Path
from tempfile import TemporaryDirectory

from pydantic import BaseModel

from app.feed.production.tools import ProductionError, run

MODEL = "claude-opus-5-6"
FAILURE = "Claude не ответил"


def ask[Answer: BaseModel](instructions: str, content: str, answer: type[Answer]) -> Answer:
    """`content` may hold text written by users, so it is passed as data, not as instructions."""
    command = [
        *("claude", "-p", "--model", MODEL, "--output-format", "json"),
        *("--json-schema", json.dumps(answer.model_json_schema())),
        *("--system-prompt", instructions, "--tools", ""),
        # Ignore this computer's own Claude settings, plugins and project files.
        *("--safe-mode", "--strict-mcp-config", "--no-session-persistence"),
    ]
    with TemporaryDirectory() as folder:
        output = run(command, FAILURE, cwd=Path(folder), stdin=content)
    try:
        return answer.model_validate(json.loads(output)["structured_output"])
    except (KeyError, ValueError) as error:
        raise ProductionError(f"{FAILURE} в нужном формате.") from error
