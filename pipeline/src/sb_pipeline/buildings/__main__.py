"""Module execution entry point for `python -m sb_pipeline.buildings`."""

from __future__ import annotations

from sb_pipeline.buildings.cli import main

if __name__ == "__main__":
    raise SystemExit(main())
