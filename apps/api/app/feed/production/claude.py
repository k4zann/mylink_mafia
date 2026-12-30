"""The only place that talks to Claude.

It uses the `claude` command and its owner's subscription, which is allowed only while that
person runs the product on their own computer. Add an API-key mode here before others use it.
"""

import json
from pathlib import Path
from tempfile import TemporaryDirectory

from pydantic import BaseModel, ValidationError

from app.feed.production.tools import ProductionError, run

MODEL = "claude-opus-5-6"
FAILURE = "Claude не ответил"


def ask[Answer: BaseModel](instructions: str, content: str, answer: type[Answer]) -> Answer:
    """`content` may hold text written by users, so it is passed as data, not as instructions.

    An answer that breaks the rules of `answer` gets one more attempt.
    """
    given = request(instructions, content, answer)
    try:
        return answer.model_validate(given)
    except ValidationError as error:
        problem = "; ".join(
            f"{'.'.join(map(str, e['loc'])) or 'answer'}: {e['msg']}"
            for e in error.errors(include_url=False, include_input=False)
        )
    given = request(
        f"{instructions}\nThe message ends with your earlier answer. Repeat it with these "
        f"mistakes corrected: {problem}",
        f"{content}\n{json.dumps(given, ensure_ascii=False)}",
        answer,
    )
    try:
        return answer.model_validate(given)
    except ValidationError as error:
        raise ProductionError(f"{FAILURE} в нужном формате.") from error


def request(instructions: str, content: str, answer: type[BaseModel]) -> object:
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
        return json.loads(output)["structured_output"]
    except (KeyError, ValueError) as error:
        raise ProductionError(f"{FAILURE} в нужном формате.") from error
