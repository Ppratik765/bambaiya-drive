"""Determinism check: run a smoke extraction command twice and compare SHA-256 hashes."""

from __future__ import annotations

import hashlib
import shlex
import subprocess
import tempfile
from collections.abc import Callable
from pathlib import Path

from sb_pipeline.validate.models import DeterminismFileResult, DeterminismResult


def sha256_file(path: Path) -> str:
    """Compute SHA-256 hex digest of a file in streaming chunks."""
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def hash_directory(directory: Path) -> dict[str, str]:
    """Return sorted relative_path -> sha256 mapping for all files in directory."""
    if not directory.is_dir():
        return {}
    hashes: dict[str, str] = {}
    for file_path in sorted(p for p in directory.rglob("*") if p.is_file()):
        rel = file_path.relative_to(directory).as_posix()
        hashes[rel] = sha256_file(file_path)
    return hashes


def compare_directories(dir1: Path, dir2: Path, command_label: str) -> DeterminismResult:
    """Compare SHA-256 hashes of all files produced in two independent output directories."""
    h1 = hash_directory(dir1)
    h2 = hash_directory(dir2)
    all_keys = sorted(set(h1) | set(h2))

    if not all_keys:
        return DeterminismResult(
            status="fail",
            command=command_label,
            message="Determinism check produced 0 output files.",
        )

    files: list[DeterminismFileResult] = []
    mismatches: list[str] = []
    for key in all_keys:
        d1 = h1.get(key)
        d2 = h2.get(key)
        matches = d1 is not None and d2 is not None and d1 == d2
        if not matches:
            mismatches.append(key)
        files.append(
            DeterminismFileResult(
                relative_path=key,
                sha256_run1=d1,
                sha256_run2=d2,
                matches=matches,
            )
        )

    if mismatches:
        return DeterminismResult(
            status="fail",
            command=command_label,
            files=files,
            message=f"Non-deterministic outputs across 2 runs: {', '.join(mismatches)}",
        )

    return DeterminismResult(
        status="pass",
        command=command_label,
        files=files,
        message=f"All {len(files)} output files are byte-identical across 2 runs.",
    )


def run_determinism_check(
    runner: Callable[[Path], None] | str,
    cwd: Path | None = None,
) -> DeterminismResult:
    """Execute a smoke producer twice into separate temp directories and compare hashes.

    If `runner` is a string, `{out_dir}` is formatted with each temporary output directory.
    """
    label = runner if isinstance(runner, str) else getattr(runner, "__name__", "callable")

    with (
        tempfile.TemporaryDirectory(prefix="sb-det-1-") as tmp1,
        tempfile.TemporaryDirectory(prefix="sb-det-2-") as tmp2,
    ):
        dir1 = Path(tmp1)
        dir2 = Path(tmp2)

        for run_dir in (dir1, dir2):
            if isinstance(runner, str):
                cmd_str = runner.format(out_dir=run_dir.as_posix())
                args = shlex.split(cmd_str, posix=True)
                proc = subprocess.run(
                    args,
                    cwd=str(cwd) if cwd else None,
                    capture_output=True,
                    text=True,
                    check=False,
                )
                if proc.returncode != 0:
                    tail = "\n".join((proc.stderr or proc.stdout).splitlines()[-15:])
                    return DeterminismResult(
                        status="fail",
                        command=label,
                        message=f"Determinism command failed (exit {proc.returncode}): {tail}",
                    )
            else:
                runner(run_dir)

        return compare_directories(dir1, dir2, label)
