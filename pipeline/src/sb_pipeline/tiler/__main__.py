"""Module entrypoint for ``python -m sb_pipeline.tiler``."""

from __future__ import annotations

from sb_pipeline.tiler.cli import main

if __name__ == "__main__":
    raise SystemExit(main())
