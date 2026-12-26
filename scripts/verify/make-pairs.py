"""Build labeled side-by-side baseline vs phase comparison PNGs."""

from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def make_pair(
    left_path: Path,
    right_path: Path,
    out_path: Path,
    left_label: str,
    right_label: str,
) -> None:
    """Create a horizontally stitched 2x1 PNG with corner labels."""
    left = Image.open(left_path).convert("RGB")
    right = Image.open(right_path).convert("RGB")
    h = max(left.height, right.height)
    gap = 4
    canvas = Image.new("RGB", (left.width + gap + right.width, h), (15, 23, 42))
    canvas.paste(left, (0, 0))
    canvas.paste(right, (left.width + gap, 0))

    draw = ImageDraw.Draw(canvas)
    font = ImageFont.load_default()
    for x0, text in ((12, left_label), (left.width + gap + 12, right_label)):
        bbox = draw.textbbox((x0, 12), text, font=font)
        draw.rectangle(
            (bbox[0] - 6, bbox[1] - 4, bbox[2] + 6, bbox[3] + 4),
            fill=(15, 23, 42),
        )
        draw.text((x0, 12), text, fill=(253, 230, 138), font=font)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--left-dir", required=True)
    parser.add_argument("--right-dir", required=True)
    parser.add_argument("--out-dir", required=True)
    parser.add_argument("--left-label", default="baseline")
    parser.add_argument("--right-label", default="phase-a")
    parser.add_argument("--prefix", default="", help="Optional output filename prefix")
    parser.add_argument("--shots", required=True, help="Comma-separated shot IDs")
    args = parser.parse_args()

    left_dir = Path(args.left_dir)
    right_dir = Path(args.right_dir)
    out_dir = Path(args.out_dir)
    shots = [s.strip() for s in args.shots.split(",") if s.strip()]

    for shot in shots:
        left_p = left_dir / f"{shot}.png"
        right_p = right_dir / f"{shot}.png"
        if not left_p.exists() or not right_p.exists():
            raise FileNotFoundError(f"Missing PNG for {shot}: {left_p} or {right_p}")
        out_p = out_dir / f"{args.prefix}{shot}.png"
        make_pair(
            left_p,
            right_p,
            out_p,
            f"{args.left_label}: {shot}",
            f"{args.right_label}: {shot}",
        )
        print(f"wrote {out_p} ({out_p.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
