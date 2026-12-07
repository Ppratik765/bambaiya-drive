"""Module entrypoint for `python -m sb_pipeline.validate`."""

from __future__ import annotations

import sys

from sb_pipeline.validate.runner import main

if __name__ == "__main__":
    sys.exit(main())
