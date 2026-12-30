"""The background worker: `mise run worker`."""

import logging
import os
import signal
import subprocess

from app.feed.production.queue import app, recover


def stop(*_: object) -> None:
    """Stops at once: Procrastinate would first wait minutes for the current video.

    The next start marks that video as failed.
    """
    # Stop the tool that is running now, such as the picture model, which holds the memory.
    subprocess.run(["/usr/bin/pkill", "-TERM", "-P", str(os.getpid())])  # noqa: S603
    os._exit(0)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s", datefmt="%H:%M:%S")
    signal.signal(signal.SIGINT, stop)
    signal.signal(signal.SIGTERM, stop)
    recover()
    app.run_worker(concurrency=1, install_signal_handlers=False)


if __name__ == "__main__":
    main()
