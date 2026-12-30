"""Turns a topic into a finished AI-made video (docs/specs/video-feed.md, section 5).

`pipeline.py` runs the steps in order. Each tool sits behind its own module, so it can be
replaced on its own: `claude.py`, `voice.py`, `pictures.py`, `assembly.py`.
"""
