#!/usr/bin/env python3
"""Fetch real CC0-1.0 photographic PBR textures and HDRIs from Poly Haven.

Caches raw downloads under the main repo's gitignored `data/raw/{pbr,hdri}` directory,
builds compact runtime WebP texture packs (`web/public/pbr/{surface,facade}`) with
architectural facade overlays composited onto real CC0 stone/plaster/brick/metal/tile
bases, encodes compact 1024x512 Radiance RGBE `.hdr` skies (`web/public/hdri`), and
writes exact provenance entries to `docs/reports/phase-b-textures-provenance.md`.

Run with:
    uv --directory pipeline run python ../scripts/assets/fetch-pbr-packs.py
"""

from __future__ import annotations

import datetime as dt
import json
import math
import pathlib
import sys
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

USER_AGENT = "BambaiyaDrive-AssetFetcher/1.0"
API_BASE = "https://api.polyhaven.com"
TODAY_ISO = dt.date.today().isoformat()

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
MAIN_DATA_RAW = pathlib.Path(r"C:\Users\ppmak\Downloads\bambaiya-drive\data\raw")
RAW_PBR_DIR = (MAIN_DATA_RAW if MAIN_DATA_RAW.parent.exists() else REPO_ROOT / "data" / "raw") / "pbr"
RAW_HDRI_DIR = (MAIN_DATA_RAW if MAIN_DATA_RAW.parent.exists() else REPO_ROOT / "data" / "raw") / "hdri"

OUT_SURFACE_DIR = REPO_ROOT / "web" / "public" / "pbr" / "surface"
OUT_FACADE_DIR = REPO_ROOT / "web" / "public" / "pbr" / "facade"
OUT_HDRI_DIR = REPO_ROOT / "web" / "public" / "hdri"
OUT_PROVENANCE = REPO_ROOT / "docs" / "reports" / "phase-b-textures-provenance.md"

SURFACE_RES = 512
FACADE_RES = 512
HDRI_W = 1024
HDRI_H = 512


@dataclass(frozen=True)
class LayerSpec:
    name: str
    index: int
    polyhaven_id: str
    default_roughness: float = 0.84
    default_metalness: float = 0.02
    tint: tuple[float, float, float] = (1.0, 1.0, 1.0)
    contrast: float = 1.0


SURFACE_SPECS: tuple[LayerSpec, ...] = (
    LayerSpec("built_up", 0, "concrete_floor_worn_001", 0.88, 0.02, (0.98, 0.96, 0.93)),
    LayerSpec("park_grass", 1, "leafy_grass", 0.88, 0.01, (0.86, 1.08, 0.82)),
    LayerSpec("maidan_turf", 2, "sparse_grass", 0.86, 0.01, (0.88, 1.12, 0.80)),
    LayerSpec("beach_sand", 3, "coast_sand_01", 0.92, 0.01, (1.06, 0.99, 0.88)),
    LayerSpec("wet_sand", 4, "damp_beach_sand_02", 0.28, 0.02, (0.68, 0.64, 0.58)),
    LayerSpec("plaza_paved", 5, "precast_stone_paving", 0.82, 0.02, (1.02, 0.98, 0.92)),
    LayerSpec("rail_ballast", 6, "gravel", 0.94, 0.02, (0.82, 0.78, 0.74)),
    LayerSpec("industrial_dirt", 7, "dirt_floor", 0.94, 0.01, (1.06, 0.86, 0.72)),
    LayerSpec("asphalt", 8, "asphalt_02", 0.76, 0.03, (0.88, 0.90, 0.94)),
    LayerSpec("concrete_road", 9, "concrete_floor_02", 0.84, 0.02, (1.0, 1.0, 1.0)),
    LayerSpec("sidewalk_paver", 10, "hexagonal_concrete_paving", 0.82, 0.02, (1.0, 0.97, 0.93)),
    LayerSpec("kerb_stone", 11, "concrete_slab_wall", 0.86, 0.02, (1.04, 1.02, 0.98)),
)

FACADE_SPECS: tuple[LayerSpec, ...] = (
    LayerSpec("art_deco", 0, "painted_plaster_wall", 0.80, 0.03, (1.02, 1.0, 0.97)),
    LayerSpec("victorian_gothic", 1, "old_sandstone_02", 0.86, 0.03, (0.98, 0.94, 0.86)),
    LayerSpec("chawl", 2, "damaged_plaster", 0.88, 0.02, (1.0, 0.98, 0.95)),
    LayerSpec("midrise_concrete", 3, "grey_plaster_02", 0.84, 0.03, (1.02, 1.01, 0.98)),
    LayerSpec("highrise_glass", 4, "concrete_slab_wall_02", 0.14, 0.42, (0.90, 0.96, 1.04)),
    LayerSpec("informal", 5, "brick_wall_003", 0.92, 0.02, (1.0, 0.96, 0.92)),
    LayerSpec("industrial", 6, "concrete_floor_damaged_01", 0.88, 0.08, (0.95, 0.95, 0.96)),
    LayerSpec("heritage_landmark", 7, "large_sandstone_blocks_01", 0.84, 0.03, (1.02, 0.97, 0.88)),
    LayerSpec("religious", 8, "marble_01", 0.62, 0.04, (1.02, 1.01, 0.99)),
    LayerSpec("generic", 9, "beige_wall_001", 0.84, 0.02, (1.0, 0.99, 0.96)),
    LayerSpec("shopfront_std", 10, "grey_plaster", 0.84, 0.08, (0.98, 0.97, 0.95)),
    LayerSpec("shopfront_deco", 11, "old_sandstone_02", 0.82, 0.06, (1.02, 0.98, 0.90)),
    LayerSpec("deco_parapet", 12, "painted_plaster_wall", 0.80, 0.03, (1.04, 1.02, 0.98)),
    LayerSpec("flat_roof", 13, "dirty_concrete", 0.90, 0.02, (0.94, 0.93, 0.90)),
    LayerSpec("mangalore_tile", 14, "clay_roof_tiles_02", 0.80, 0.02, (1.08, 0.92, 0.84)),
    LayerSpec("corrugated_roof", 15, "corrugated_iron_02", 0.48, 0.64, (1.0, 1.0, 1.0)),
)

HDRI_SPECS: tuple[tuple[str, str], ...] = (
    ("clear", "kloofendal_43d_clear_puresky"),
    ("hazy", "kloofendal_28d_misty_puresky"),
    ("sunset", "qwantani_sunset_puresky"),
    ("monsoon", "kloofendal_overcast_puresky"),
    ("night", "qwantani_night_puresky"),
)


def http_get_bytes(url: str, retries: int = 3) -> bytes:
    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=45) as resp:
                return resp.read()
        except Exception as err:  # noqa: BLE001
            last_err = err
            time.sleep(1.2 * (attempt + 1))
    raise RuntimeError(f"GET failed for {url}: {last_err}")


def fetch_json_cached(url: str, cache_path: pathlib.Path) -> dict[str, Any]:
    if cache_path.exists():
        return json.loads(cache_path.read_text(encoding="utf-8"))
    raw = http_get_bytes(url)
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_bytes(raw)
    time.sleep(0.15)
    return json.loads(raw.decode("utf-8"))


def download_cached(url: str, cache_path: pathlib.Path) -> pathlib.Path:
    if cache_path.exists() and cache_path.stat().st_size > 100:
        return cache_path
    data = http_get_bytes(url)
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_bytes(data)
    time.sleep(0.15)
    return cache_path


def find_map_url(files_json: dict[str, Any], candidates: tuple[str, ...]) -> tuple[str, str] | None:
    for key in candidates:
        block = files_json.get(key)
        if not isinstance(block, dict):
            continue
        res_block = block.get("1k") or block.get("2k")
        if not isinstance(res_block, dict):
            continue
        for fmt in ("png", "jpg", "webp"):
            entry = res_block.get(fmt)
            if isinstance(entry, dict) and isinstance(entry.get("url"), str):
                return entry["url"], fmt
    return None


def fetch_polyhaven_texture(asset_id: str) -> tuple[dict[str, Any], dict[str, pathlib.Path]]:
    asset_dir = RAW_PBR_DIR / asset_id
    info = fetch_json_cached(f"{API_BASE}/info/{asset_id}", asset_dir / "info.json")
    files = fetch_json_cached(f"{API_BASE}/files/{asset_id}", asset_dir / "files.json")

    paths: dict[str, pathlib.Path] = {}
    map_defs: dict[str, tuple[str, ...]] = {
        "albedo": ("Diffuse", "col", "Albedo"),
        "normal": ("nor_gl", "Normal"),
        "ao": ("AO", "ao"),
        "rough": ("Rough", "roughness"),
        "disp": ("Displacement", "Bump"),
    }
    for slot, keys in map_defs.items():
        found = find_map_url(files, keys)
        if not found:
            continue
        url, fmt = found
        paths[slot] = download_cached(url, asset_dir / f"{slot}_1k.{fmt}")
    if "albedo" not in paths:
        raise RuntimeError(f"Poly Haven asset {asset_id} missing Diffuse/Albedo map")
    return info, paths


def fetch_polyhaven_hdri(asset_id: str) -> tuple[dict[str, Any], pathlib.Path]:
    asset_dir = RAW_HDRI_DIR / asset_id
    info = fetch_json_cached(f"{API_BASE}/info/{asset_id}", asset_dir / "info.json")
    files = fetch_json_cached(f"{API_BASE}/files/{asset_id}", asset_dir / "files.json")
    hdri_block = files.get("hdri", {})
    chosen = hdri_block.get("1k", {}).get("hdr") or hdri_block.get("2k", {}).get("hdr")
    if not chosen or not isinstance(chosen.get("url"), str):
        raise RuntimeError(f"Poly Haven HDRI {asset_id} missing 1k/2k .hdr")
    path = download_cached(chosen["url"], asset_dir / f"{asset_id}_1k.hdr")
    return info, path


def load_rgb(path: pathlib.Path, size: int) -> np.ndarray:
    img = Image.open(path).convert("RGB").resize((size, size), Image.Resampling.LANCZOS)
    return np.asarray(img, dtype=np.float32) / 255.0


def load_gray(path: pathlib.Path | None, size: int, default_val: float) -> np.ndarray:
    if path is None or not path.exists():
        return np.full((size, size), default_val, dtype=np.float32)
    img = Image.open(path).convert("L").resize((size, size), Image.Resampling.LANCZOS)
    return np.asarray(img, dtype=np.float32) / 255.0


def height_to_normal_rgb(height: np.ndarray, strength: float = 3.2) -> np.ndarray:
    """Compute OpenGL tangent-space RGB normal map in [0, 1] from a tileable heightfield."""
    tl = np.roll(np.roll(height, 1, axis=0), 1, axis=1)
    t = np.roll(height, 1, axis=0)
    tr = np.roll(np.roll(height, 1, axis=0), -1, axis=1)
    l = np.roll(height, 1, axis=1)
    r = np.roll(height, -1, axis=1)
    bl = np.roll(np.roll(height, -1, axis=0), 1, axis=1)
    b = np.roll(height, -1, axis=0)
    br = np.roll(np.roll(height, -1, axis=0), -1, axis=1)

    dx = (tr + 2.0 * r + br - (tl + 2.0 * l + bl)) * strength
    dy = (bl + 2.0 * b + br - (tl + 2.0 * t + tr)) * strength
    nx = -dx
    ny = dy  # OpenGL +Y up
    nz = np.ones_like(height)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    return np.stack([nx * inv_len * 0.5 + 0.5, ny * inv_len * 0.5 + 0.5, nz * inv_len * 0.5 + 0.5], axis=-1)


def blend_normals(base_rgb: np.ndarray, detail_rgb: np.ndarray, weight: np.ndarray) -> np.ndarray:
    """Reoriented blend between base photographic normal and architectural overlay normal."""
    n1 = base_rgb * 2.0 - 1.0
    n2 = detail_rgb * 2.0 - 1.0
    w = weight[..., None]
    out = n1 * (1.0 - w) + n2 * w
    inv_len = 1.0 / np.sqrt(np.sum(out * out, axis=-1, keepdims=True) + 1e-8)
    return np.clip(out * inv_len * 0.5 + 0.5, 0.0, 1.0)


def save_webp_rgb(arr: np.ndarray, path: pathlib.Path, quality: int) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    img = Image.fromarray(np.clip(arr * 255.0 + 0.5, 0, 255).astype(np.uint8), mode="RGB")
    img.save(path, format="WEBP", quality=quality, method=4)
    return path.stat().st_size


def save_webp_rgba(arr: np.ndarray, path: pathlib.Path, quality: int) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    img = Image.fromarray(np.clip(arr * 255.0 + 0.5, 0, 255).astype(np.uint8), mode="RGBA")
    img.save(path, format="WEBP", quality=quality, method=4)
    return path.stat().st_size


def suppress_grass_striping(albedo: np.ndarray, seed: int) -> np.ndarray:
    """Softly blend a rotated/offset copy at low frequency to suppress vertical banding on maidans."""
    size = albedo.shape[0]
    rng = np.random.default_rng(seed)
    shifted = np.roll(np.roll(albedo, size // 3, axis=0), size // 2, axis=1)
    rot = np.rot90(shifted, k=1)
    y = np.linspace(0, 2 * math.pi, size, endpoint=False)
    x = np.linspace(0, 2 * math.pi, size, endpoint=False)
    gx, gy = np.meshgrid(x, y)
    mask = 0.5 + 0.25 * np.sin(gx + rng.uniform(0, 6.28)) + 0.25 * np.cos(gy + rng.uniform(0, 6.28))
    mask = np.clip(mask, 0.15, 0.85)[..., None]
    return albedo * mask + rot * (1.0 - mask)


def build_surface_layer(spec: LayerSpec, paths: dict[str, pathlib.Path]) -> dict[str, int]:
    alb = load_rgb(paths["albedo"], SURFACE_RES)
    if spec.name in ("park_grass", "maidan_turf"):
        alb = suppress_grass_striping(alb, 42 + spec.index)
    alb = np.clip(alb * np.array(spec.tint, dtype=np.float32), 0.0, 1.0)

    nrm = load_rgb(paths["normal"], SURFACE_RES) if "normal" in paths else np.full((SURFACE_RES, SURFACE_RES, 3), [0.5, 0.5, 1.0], dtype=np.float32)
    ao = load_gray(paths.get("ao"), SURFACE_RES, 0.92)
    rough = load_gray(paths.get("rough"), SURFACE_RES, spec.default_roughness)
    if spec.name == "wet_sand":
        rough = np.clip(rough * 0.42, 0.12, 0.42)
    elif spec.name == "asphalt":
        rough = np.clip(rough * 0.92, 0.50, 0.94)
    metal = np.full((SURFACE_RES, SURFACE_RES), spec.default_metalness, dtype=np.float32)
    disp = load_gray(paths.get("disp"), SURFACE_RES, 0.5)
    ormh = np.stack([ao, np.clip(rough, 0.04, 1.0), metal, disp], axis=-1)

    return {
        "albedo": save_webp_rgb(alb, OUT_SURFACE_DIR / f"{spec.name}_albedo.webp", 82),
        "normal": save_webp_rgb(nrm, OUT_SURFACE_DIR / f"{spec.name}_normal.webp", 88),
        "ormh": save_webp_rgba(ormh, OUT_SURFACE_DIR / f"{spec.name}_ormh.webp", 85),
    }


def apply_architectural_facade_overlay(
    spec: LayerSpec,
    base_alb: np.ndarray,
    base_nrm: np.ndarray,
    base_ao: np.ndarray,
    base_rough: np.ndarray,
    base_disp: np.ndarray,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Composite crisp Mumbai architectural fenestration, arches, balconies & trims onto CC0 photos."""
    s = FACADE_RES
    alb = np.clip(base_alb * np.array(spec.tint, dtype=np.float32), 0.0, 1.0)
    ao = base_ao.copy()
    rough = base_rough.copy()
    metal = np.full((s, s), spec.default_metalness, dtype=np.float32)
    height = base_disp.copy() * 0.35 + 0.45
    win_mask = np.zeros((s, s), dtype=np.float32)
    room_id = np.zeros((s, s), dtype=np.float32)
    overlay_weight = np.zeros((s, s), dtype=np.float32)

    # Neutral tint scaling for upper wall archetypes so buildingMaterial seeded pastels look rich
    if spec.name in ("art_deco", "chawl", "midrise_concrete", "generic", "deco_parapet", "religious"):
        lum = np.mean(alb, axis=-1, keepdims=True)
        alb = np.clip(alb * 0.65 + lum * 0.35 + 0.14, 0.0, 1.0)

    alb_img = Image.fromarray(np.clip(alb * 255.0, 0, 255).astype(np.uint8), "RGB")
    h_img = Image.fromarray(np.clip(height * 255.0, 0, 255).astype(np.uint8), "L")
    w_img = Image.fromarray(np.zeros((s, s), dtype=np.uint8), "L")
    r_id_img = Image.fromarray(np.zeros((s, s), dtype=np.uint8), "L")
    ao_img = Image.fromarray(np.clip(ao * 255.0, 0, 255).astype(np.uint8), "L")
    rg_img = Image.fromarray(np.clip(rough * 255.0, 0, 255).astype(np.uint8), "L")
    mt_img = Image.fromarray(np.clip(metal * 255.0, 0, 255).astype(np.uint8), "L")
    ow_img = Image.fromarray(np.zeros((s, s), dtype=np.uint8), "L")

    da = ImageDraw.Draw(alb_img)
    dh = ImageDraw.Draw(h_img)
    dw = ImageDraw.Draw(w_img)
    drid = ImageDraw.Draw(r_id_img)
    dao = ImageDraw.Draw(ao_img)
    drg = ImageDraw.Draw(rg_img)
    dmt = ImageDraw.Draw(mt_img)
    dow = ImageDraw.Draw(ow_img)

    if spec.name in ("flat_roof", "mangalore_tile", "corrugated_roof"):
        # Pure photographic roof textures (zero windows!)
        pass
    elif spec.name == "deco_parapet":
        # Art Deco stepped horizontal speed-lines & fluted crown band
        for y0, y1, tone, hv in ((34, 62, 232, 235), (78, 96, 218, 215), (140, 162, 228, 230), (456, 488, 220, 225)):
            da.rectangle([0, y0, s, y1], fill=(tone, tone - 4, tone - 12))
            dh.rectangle([0, y0, s, y1], fill=hv)
            dao.rectangle([0, y1, s, min(s, y1 + 10)], fill=145)
            dow.rectangle([0, y0, s, min(s, y1 + 10)], fill=230)
    elif spec.name == "highrise_glass":
        # 4-pane glass curtain wall with dark anodized aluminum mullions & spandrel
        da.rectangle([0, 0, s, s], fill=(64, 92, 114))
        drg.rectangle([0, 0, s, s], fill=28)
        dmt.rectangle([0, 0, s, s], fill=115)
        dh.rectangle([0, 0, s, s], fill=82)
        dow.rectangle([0, 0, s, s], fill=240)
        # Spandrel band at bottom & top
        for y0, y1 in ((0, 64), (430, s)):
            da.rectangle([0, y0, s, y1], fill=(48, 56, 68))
            drg.rectangle([0, y0, s, y1], fill=95)
            dmt.rectangle([0, y0, s, y1], fill=175)
            dh.rectangle([0, y0, s, y1], fill=185)
        pane_w = s // 4
        for i in range(4):
            x0, x1 = i * pane_w + 10, (i + 1) * pane_w - 10
            tint_b = 112 + (i % 2) * 18
            da.rectangle([x0, 74, x1, 418], fill=(68 + (i * 7) % 16, 102 + (i * 5) % 16, tint_b))
            dw.rectangle([x0, 74, x1, 418], fill=255)
            drid.rectangle([x0, 74, x1, 418], fill=40 + i * 55)
            drg.rectangle([x0, 74, x1, 418], fill=18)
            dmt.rectangle([x0, 74, x1, 418], fill=96)
            dh.rectangle([x0, 74, x1, 418], fill=68)
            # Subtle interior blind gradient near top of pane
            da.rectangle([x0, 74, x1, 128], fill=(56, 78, 96))
        for i in range(5):
            mx = i * pane_w
            da.rectangle([mx - 8, 0, mx + 8, s], fill=(46, 52, 60))
            dh.rectangle([mx - 8, 0, mx + 8, s], fill=215)
            drg.rectangle([mx - 8, 0, mx + 8, s], fill=100)
            dmt.rectangle([mx - 8, 0, mx + 8, s], fill=185)
    elif spec.name in ("shopfront_std", "shopfront_deco"):
        # Ground-floor shopfront shutters / colonnade bays with blank fascia signboard slot (ZERO real brands!)
        is_deco = spec.name == "shopfront_deco"
        bay_w = s // 2
        for bi in range(2):
            bx0 = bi * bay_w
            if is_deco:
                # Stone/Deco arched arcade opening + recessed shop glazing
                da.rectangle([bx0 + 24, 155, bx0 + bay_w - 24, s], fill=(34, 44, 56))
                da.pieslice([bx0 + 24, 70, bx0 + bay_w - 24, 240], 180, 360, fill=(34, 44, 56))
                da.arc([bx0 + 18, 64, bx0 + bay_w - 18, 246], 180, 360, fill=(212, 198, 174), width=12)
                dw.rectangle([bx0 + 30, 165, bx0 + bay_w - 30, s - 10], fill=255)
                drid.rectangle([bx0 + 30, 165, bx0 + bay_w - 30, s - 10], fill=70 + bi * 110)
                drg.rectangle([bx0 + 30, 165, bx0 + bay_w - 30, s - 10], fill=30)
                dh.rectangle([bx0 + 24, 155, bx0 + bay_w - 24, s], fill=52)
                dao.rectangle([bx0 + 24, 155, bx0 + bay_w - 24, s], fill=135)
                dow.rectangle([bx0 + 14, 60, bx0 + bay_w - 14, s], fill=235)
            else:
                # Blank fascia board + striped awning zone + rolling corrugated steel shutters
                da.rectangle([bx0 + 12, 56, bx0 + bay_w - 12, 124], fill=(214, 208, 198))
                dh.rectangle([bx0 + 12, 56, bx0 + bay_w - 12, 124], fill=208)
                # Awning zone (y=130..195 -> shader tints by seed in shopfront band)
                for sx in range(bx0 + 8, bx0 + bay_w - 8, 24):
                    c = 228 if ((sx // 24) % 2 == 0) else 172
                    da.rectangle([sx, 130, sx + 24, 196], fill=(c, c - 4, c - 8))
                dh.rectangle([bx0 + 8, 130, bx0 + bay_w - 8, 196], fill=224)
                dao.rectangle([bx0 + 8, 196, bx0 + bay_w - 8, 224], fill=125)
                # Rolling metal shutters (one bay open as glowing evening shop window)
                if bi == 1:
                    da.rectangle([bx0 + 24, 212, bx0 + bay_w - 24, s - 8], fill=(38, 46, 56))
                    dw.rectangle([bx0 + 28, 220, bx0 + bay_w - 28, s - 14], fill=255)
                    drid.rectangle([bx0 + 28, 220, bx0 + bay_w - 28, s - 14], fill=190)
                    drg.rectangle([bx0 + 28, 220, bx0 + bay_w - 28, s - 14], fill=26)
                    dh.rectangle([bx0 + 24, 212, bx0 + bay_w - 24, s - 8], fill=58)
                else:
                    da.rectangle([bx0 + 22, 208, bx0 + bay_w - 22, s - 6], fill=(96, 102, 110))
                    dmt.rectangle([bx0 + 22, 208, bx0 + bay_w - 22, s - 6], fill=165)
                    drg.rectangle([bx0 + 22, 208, bx0 + bay_w - 22, s - 6], fill=128)
                    for sy in range(214, s - 8, 14):
                        da.line([bx0 + 24, sy, bx0 + bay_w - 24, sy], fill=(64, 70, 76), width=3)
                        dh.line([bx0 + 24, sy, bx0 + bay_w - 24, sy], fill=95, width=3)
                        dh.line([bx0 + 24, sy + 6, bx0 + bay_w - 24, sy + 6], fill=148, width=3)
                dow.rectangle([bx0 + 8, 56, bx0 + bay_w - 8, s], fill=235)
    else:
        # 2 architectural bays per tile with distinct Mumbai archetype detailing
        bay_w = s // 2
        is_gothic = spec.name in ("victorian_gothic", "heritage_landmark")
        is_deco = spec.name == "art_deco"
        is_chawl = spec.name == "chawl"
        is_ind = spec.name == "industrial"
        is_mid = spec.name == "midrise_concrete"

        # Floor cornice / horizontal Art Deco eyebrows
        da.rectangle([0, 464, s, s], fill=(184, 178, 168))
        dh.rectangle([0, 464, s, s], fill=215)
        dow.rectangle([0, 464, s, s], fill=190)
        if is_deco:
            # Signature curved horizontal eyebrow ledge spanning both bays
            da.rectangle([0, 88, s, 116], fill=(232, 226, 212))
            dh.rectangle([0, 88, s, 116], fill=242)
            dao.rectangle([0, 116, s, 142], fill=128)
            dow.rectangle([0, 88, s, 142], fill=245)
        elif is_gothic:
            # Carved horizontal string course
            da.rectangle([0, 42, s, 66], fill=(208, 192, 164))
            dh.rectangle([0, 42, s, 66], fill=225)
            dao.rectangle([0, 66, s, 84], fill=135)
            dow.rectangle([0, 42, s, 84], fill=220)

        for bi in range(2):
            bx0 = bi * bay_w
            pad_x = 34 if is_ind else (48 if is_gothic else 54)
            wx0, wx1 = bx0 + pad_x, bx0 + bay_w - pad_x
            wy0 = 152 if is_gothic else (126 if is_deco else 132)
            wy1 = 416 if is_gothic else 388

            if is_gothic:
                # Pointed Victorian Gothic arch tympanum + hood moulding + sandstone voussoirs
                cx = (wx0 + wx1) // 2
                spring_y = wy0
                apex_y = 68
                outer_pts = [
                    (wx0 - 16, wy1 + 4),
                    (wx0 - 16, spring_y),
                    (wx0 - 6, spring_y - 44),
                    (cx, apex_y - 16),
                    (wx1 + 6, spring_y - 44),
                    (wx1 + 16, spring_y),
                    (wx1 + 16, wy1 + 4),
                ]
                da.polygon(outer_pts, fill=(186, 170, 142))
                dh.polygon(outer_pts, fill=216)
                dao.polygon(outer_pts, fill=136)
                dow.polygon(outer_pts, fill=245)

                inner_arch = [
                    (wx0, wy1),
                    (wx0, spring_y + 2),
                    (wx0 + 10, spring_y - 34),
                    (cx, apex_y),
                    (wx1 - 10, spring_y - 34),
                    (wx1, spring_y + 2),
                    (wx1, wy1),
                ]
                da.polygon(inner_arch, fill=(30, 42, 56))
                dw.polygon(inner_arch, fill=255)
                drid.polygon(inner_arch, fill=60 + bi * 130)
                drg.polygon(inner_arch, fill=24)
                dmt.polygon(inner_arch, fill=82)
                dh.polygon(inner_arch, fill=56)
                dao.polygon(inner_arch, fill=142)

                # Stone transom bar at springing line + gothic trefoil/rosette in tympanum
                da.rectangle([wx0, spring_y - 5, wx1, spring_y + 7], fill=(166, 150, 126))
                dh.rectangle([wx0, spring_y - 5, wx1, spring_y + 7], fill=192)
                dw.rectangle([wx0, spring_y - 5, wx1, spring_y + 7], fill=0)
                rc_y = (apex_y + spring_y) // 2 + 8
                da.ellipse([cx - 20, rc_y - 20, cx + 20, rc_y + 20], outline=(188, 170, 140), width=6)
                dh.ellipse([cx - 20, rc_y - 20, cx + 20, rc_y + 20], outline=196, width=6)
                dw.ellipse([cx - 20, rc_y - 20, cx + 20, rc_y + 20], outline=0, width=6)
                # Vertical stone mullion rising from sill to springing bar
                mx = (wx0 + wx1) // 2
                my = (spring_y + wy1) // 2
                da.rectangle([mx - 5, spring_y, mx + 5, wy1], fill=(142, 126, 104))
                da.rectangle([wx0, my - 4, wx1, my + 4], fill=(82, 66, 48))
                dh.rectangle([mx - 5, spring_y, mx + 5, wy1], fill=176)
                dh.rectangle([wx0, my - 4, wx1, my + 4], fill=124)
                dw.rectangle([mx - 5, spring_y, mx + 5, wy1], fill=0)
                dw.rectangle([wx0, my - 4, wx1, my + 4], fill=0)
            else:
                # Recessed stone/plaster reveal frame
                da.rectangle([wx0 - 14, wy0 - 14, wx1 + 14, wy1 + 14], fill=(176, 168, 156))
                dh.rectangle([wx0 - 14, wy0 - 14, wx1 + 14, wy1 + 14], fill=198)
                dao.rectangle([wx0 - 10, wy0 - 10, wx1 + 10, wy1 + 10], fill=120)
                dow.rectangle([wx0 - 16, wy0 - 16, wx1 + 16, wy1 + 16], fill=240)

                # Dark reflective window glass core
                da.rectangle([wx0, wy0, wx1, wy1], fill=(32, 46, 62))
                dw.rectangle([wx0, wy0, wx1, wy1], fill=255)
                drid.rectangle([wx0, wy0, wx1, wy1], fill=60 + bi * 130)
                drg.rectangle([wx0, wy0, wx1, wy1], fill=24)
                dmt.rectangle([wx0, wy0, wx1, wy1], fill=82)
                dh.rectangle([wx0, wy0, wx1, wy1], fill=58)
                dao.rectangle([wx0, wy0, wx1, wy1], fill=145)

                # Mullions / timber shutters / security grilles
                mx = (wx0 + wx1) // 2
                my = (wy0 + wy1) // 2
                frame_col = (74, 58, 44) if is_chawl else (62, 68, 76)
                da.rectangle([mx - 5, wy0, mx + 5, wy1], fill=frame_col)
                da.rectangle([wx0, my - 5, wx1, my + 5], fill=frame_col)
                dh.rectangle([mx - 5, wy0, mx + 5, wy1], fill=125)
                dh.rectangle([wx0, my - 5, wx1, my + 5], fill=125)
                dw.rectangle([mx - 5, wy0, mx + 5, wy1], fill=0)
                dw.rectangle([wx0, my - 5, wx1, my + 5], fill=0)

            if is_mid:
                # Subtle security grille bars + concrete AC chajja hood
                for gy in range(wy0 + 28, wy1, 34):
                    da.line([wx0, gy, wx1, gy], fill=(82, 86, 92), width=2)
                da.rectangle([wx0 - 18, wy0 - 28, wx1 + 18, wy0 - 14], fill=(198, 194, 188))
                dh.rectangle([wx0 - 18, wy0 - 28, wx1 + 18, wy0 - 14], fill=245)
                dao.rectangle([wx0 - 18, wy0 - 14, wx1 + 18, wy0], fill=120)
            elif is_chawl:
                # Iconic Mumbai chawl balcony railing & wooden louvred shutters
                da.rectangle([wx0 - 22, wy1 - 74, wx1 + 22, wy1 - 62], fill=(78, 66, 56))
                for rx in range(wx0 - 18, wx1 + 22, 16):
                    da.line([rx, wy1 - 68, rx, wy1 + 12], fill=(56, 54, 52), width=4)
                dh.rectangle([wx0 - 22, wy1 - 74, wx1 + 22, wy1 - 62], fill=220)
                dow.rectangle([wx0 - 24, wy1 - 76, wx1 + 24, wy1 + 16], fill=240)
            elif is_ind:
                # Industrial factory multi-pane steel sash
                for gx in range(wx0 + 26, wx1, 32):
                    da.line([gx, wy0, gx, wy1], fill=(58, 62, 66), width=3)
                    dw.line([gx, wy0, gx, wy1], fill=0, width=3)
                for gy in range(wy0 + 36, wy1, 44):
                    da.line([wx0, gy, wx1, gy], fill=(58, 62, 66), width=3)
                    dw.line([wx0, gy, wx1, gy], fill=0, width=3)

            # Deep sill projection
            da.rectangle([wx0 - 16, wy1, wx1 + 16, wy1 + 18], fill=(198, 192, 182))
            dh.rectangle([wx0 - 16, wy1, wx1 + 16, wy1 + 18], fill=236)
            dao.rectangle([wx0 - 16, wy1 + 18, wx1 + 16, wy1 + 32], fill=138)

    out_alb = np.asarray(alb_img, dtype=np.float32) / 255.0
    out_h = np.asarray(h_img.filter(ImageFilter.GaussianBlur(radius=0.8)), dtype=np.float32) / 255.0
    win_mask = np.asarray(w_img, dtype=np.float32) / 255.0
    room_id = np.asarray(r_id_img, dtype=np.float32) / 255.0
    out_ao = np.asarray(ao_img, dtype=np.float32) / 255.0
    out_rough = np.clip(np.asarray(rg_img, dtype=np.float32) / 255.0, 0.04, 1.0)
    out_metal = np.asarray(mt_img, dtype=np.float32) / 255.0
    overlay_weight = np.asarray(ow_img.filter(ImageFilter.GaussianBlur(radius=1.0)), dtype=np.float32) / 255.0

    arch_nrm = height_to_normal_rgb(out_h, strength=4.2)
    out_nrm = blend_normals(base_nrm, arch_nrm, overlay_weight)

    ormh = np.stack([out_ao, out_rough, out_metal, out_h], axis=-1)
    mask = np.stack([win_mask, room_id, out_rough, out_h], axis=-1)
    return out_alb, out_nrm, ormh, mask


def build_facade_layer(spec: LayerSpec, paths: dict[str, pathlib.Path]) -> dict[str, int]:
    alb = load_rgb(paths["albedo"], FACADE_RES)
    nrm = load_rgb(paths["normal"], FACADE_RES) if "normal" in paths else np.full((FACADE_RES, FACADE_RES, 3), [0.5, 0.5, 1.0], dtype=np.float32)
    ao = load_gray(paths.get("ao"), FACADE_RES, 0.92)
    rough = load_gray(paths.get("rough"), FACADE_RES, spec.default_roughness)
    disp = load_gray(paths.get("disp"), FACADE_RES, 0.5)

    out_alb, out_nrm, ormh, mask = apply_architectural_facade_overlay(spec, alb, nrm, ao, rough, disp)
    return {
        "albedo": save_webp_rgb(out_alb, OUT_FACADE_DIR / f"{spec.name}_albedo.webp", 82),
        "normal": save_webp_rgb(out_nrm, OUT_FACADE_DIR / f"{spec.name}_normal.webp", 88),
        "ormh": save_webp_rgba(ormh, OUT_FACADE_DIR / f"{spec.name}_ormh.webp", 85),
        "mask": save_webp_rgba(mask, OUT_FACADE_DIR / f"{spec.name}_mask.webp", 85),
    }


def read_rgbe_hdr(path: pathlib.Path) -> np.ndarray:
    """Decode a Radiance RGBE `.hdr` file (supports RLE scanlines) into float32 linear RGB (H, W, 3)."""
    data = path.read_bytes()
    pos = 0
    while True:
        nl = data.find(b"\n", pos)
        if nl == -1:
            raise ValueError(f"Malformed HDR header in {path}")
        line = data[pos:nl]
        pos = nl + 1
        if line == b"":
            break
    res_nl = data.find(b"\n", pos)
    res_line = data[pos:res_nl].decode("ascii").strip()
    pos = res_nl + 1
    parts = res_line.split()
    h = int(parts[1])
    w = int(parts[3])

    out = np.zeros((h, w, 4), dtype=np.uint8)
    mv = memoryview(data)
    for y in range(h):
        if w < 8 or w > 0x7FFF or mv[pos] != 2 or mv[pos + 1] != 2:
            raw = np.frombuffer(mv[pos : pos + w * 4], dtype=np.uint8).reshape(w, 4)
            out[y] = raw
            pos += w * 4
            continue
        scan_w = (int(mv[pos + 2]) << 8) | int(mv[pos + 3])
        if scan_w != w:
            raise ValueError(f"HDR scanline width mismatch: {scan_w} != {w}")
        pos += 4
        for c in range(4):
            x = 0
            while x < w:
                cnt = int(mv[pos])
                pos += 1
                if cnt > 128:
                    run = cnt - 128
                    val = int(mv[pos])
                    pos += 1
                    out[y, x : x + run, c] = val
                    x += run
                else:
                    raw_bytes = mv[pos : pos + cnt]
                    out[y, x : x + cnt, c] = np.frombuffer(raw_bytes, dtype=np.uint8)
                    pos += cnt
                    x += cnt

    rgb = out[..., :3].astype(np.float32)
    e = out[..., 3].astype(np.int32)
    scale = np.where(e > 0, np.ldexp(1.0, e - (128 + 8)), 0.0).astype(np.float32)
    return rgb * scale[..., None]


def write_rgbe_hdr(rgb: np.ndarray, path: pathlib.Path) -> int:
    """Encode float32 linear RGB (H, W, 3) as Radiance RGBE `.hdr` with per-scanline RLE."""
    h, w, _ = rgb.shape
    c = np.maximum(rgb, 0.0)
    brightest = np.max(c, axis=-1)
    rgbe = np.zeros((h, w, 4), dtype=np.uint8)
    nonzero = brightest >= 1e-32
    mant, exp = np.frexp(np.where(nonzero, brightest, 1.0))
    scale = np.where(nonzero, mant * 256.0 / np.where(nonzero, brightest, 1.0), 0.0)
    rgbe[..., 0] = np.clip(c[..., 0] * scale, 0, 255).astype(np.uint8)
    rgbe[..., 1] = np.clip(c[..., 1] * scale, 0, 255).astype(np.uint8)
    rgbe[..., 2] = np.clip(c[..., 2] * scale, 0, 255).astype(np.uint8)
    rgbe[..., 3] = np.where(nonzero, np.clip(exp + 128, 0, 255), 0).astype(np.uint8)

    chunks = [
        b"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n",
        f"-Y {h} +X {w}\n".encode("ascii"),
    ]
    hi, lo = (w >> 8) & 0xFF, w & 0xFF
    for y in range(h):
        chunks.append(bytes([2, 2, hi, lo]))
        row = rgbe[y]
        for ch in range(4):
            arr = row[:, ch]
            x = 0
            out_b = bytearray()
            while x < w:
                # Run-length encode repeated bytes >= 4
                run_end = x + 1
                while run_end < w and run_end - x < 127 and arr[run_end] == arr[x]:
                    run_end += 1
                if run_end - x >= 4:
                    out_b.append(128 + (run_end - x))
                    out_b.append(int(arr[x]))
                    x = run_end
                else:
                    lit_start = x
                    lit_end = x + 1
                    while lit_end < w and lit_end - lit_start < 128:
                        if (
                            lit_end + 3 < w
                            and arr[lit_end] == arr[lit_end + 1]
                            and arr[lit_end] == arr[lit_end + 2]
                            and arr[lit_end] == arr[lit_end + 3]
                        ):
                            break
                        lit_end += 1
                    out_b.append(lit_end - lit_start)
                    out_b.extend(arr[lit_start:lit_end].tobytes())
                    x = lit_end
            chunks.append(bytes(out_b))

    path.parent.mkdir(parents=True, exist_ok=True)
    blob = b"".join(chunks)
    path.write_bytes(blob)
    return len(blob)


def downsample_hdr(rgb: np.ndarray, target_w: int, target_h: int) -> np.ndarray:
    """Box/bilinear HDR resize preserving linear floating-point dynamic range."""
    src_h, src_w, _ = rgb.shape
    ys = np.linspace(0, src_h - 1, target_h)
    xs = np.linspace(0, src_w - 1, target_w)
    y0 = np.floor(ys).astype(np.int32)
    x0 = np.floor(xs).astype(np.int32)
    y1 = np.minimum(y0 + 1, src_h - 1)
    x1 = np.minimum(x0 + 1, src_w - 1)
    wy = (ys - y0).astype(np.float32)[:, None, None]
    wx = (xs - x0).astype(np.float32)[None, :, None]

    top = rgb[y0][:, x0] * (1.0 - wx) + rgb[y0][:, x1] * wx
    bot = rgb[y1][:, x0] * (1.0 - wx) + rgb[y1][:, x1] * wx
    return top * (1.0 - wy) + bot * wy


def author_string(info: dict[str, Any]) -> str:
    authors = info.get("authors")
    if isinstance(authors, dict) and authors:
        return ", ".join(sorted(authors.keys()))
    if isinstance(authors, list) and authors:
        return ", ".join(str(a) for a in authors)
    return "Poly Haven"


def main() -> int:
    OUT_SURFACE_DIR.mkdir(parents=True, exist_ok=True)
    OUT_FACADE_DIR.mkdir(parents=True, exist_ok=True)
    OUT_HDRI_DIR.mkdir(parents=True, exist_ok=True)
    OUT_PROVENANCE.parent.mkdir(parents=True, exist_ok=True)

    # Fetch unique texture assets once (idempotent cache)
    unique_tex_ids = sorted({s.polyhaven_id for s in SURFACE_SPECS} | {s.polyhaven_id for s in FACADE_SPECS})
    tex_info: dict[str, dict[str, Any]] = {}
    tex_paths: dict[str, dict[str, pathlib.Path]] = {}
    print(f"Fetching {len(unique_tex_ids)} unique Poly Haven CC0 textures...")
    for idx, aid in enumerate(unique_tex_ids, 1):
        info, paths = fetch_polyhaven_texture(aid)
        tex_info[aid] = info
        tex_paths[aid] = paths
        print(f"  [{idx}/{len(unique_tex_ids)}] {aid} ({author_string(info)})")

    surface_bytes = 0
    surface_layers: list[dict[str, Any]] = []
    for spec in SURFACE_SPECS:
        sizes = build_surface_layer(spec, tex_paths[spec.polyhaven_id])
        surface_bytes += sum(sizes.values())
        surface_layers.append(
            {
                "name": spec.name,
                "index": spec.index,
                "sourceId": spec.polyhaven_id,
                "albedo": f"{spec.name}_albedo.webp",
                "normal": f"{spec.name}_normal.webp",
                "ormh": f"{spec.name}_ormh.webp",
                "defaultRoughness": spec.default_roughness,
                "defaultMetalness": spec.default_metalness,
            }
        )

    (OUT_SURFACE_DIR / "surface-manifest.json").write_text(
        json.dumps({"version": 1, "resolution": SURFACE_RES, "layers": surface_layers}, indent=2),
        encoding="utf-8",
    )

    facade_bytes = 0
    facade_layers: list[dict[str, Any]] = []
    for spec in FACADE_SPECS:
        sizes = build_facade_layer(spec, tex_paths[spec.polyhaven_id])
        facade_bytes += sum(sizes.values())
        facade_layers.append(
            {
                "name": spec.name,
                "index": spec.index,
                "sourceId": spec.polyhaven_id,
                "albedo": f"{spec.name}_albedo.webp",
                "normal": f"{spec.name}_normal.webp",
                "ormh": f"{spec.name}_ormh.webp",
                "mask": f"{spec.name}_mask.webp",
                "defaultRoughness": spec.default_roughness,
                "defaultMetalness": spec.default_metalness,
            }
        )

    (OUT_FACADE_DIR / "facade-manifest.json").write_text(
        json.dumps({"version": 1, "resolution": FACADE_RES, "layers": facade_layers}, indent=2),
        encoding="utf-8",
    )

    print(f"Fetching {len(HDRI_SPECS)} Poly Haven CC0 HDRIs...")
    hdri_info: dict[str, dict[str, Any]] = {}
    hdri_bytes = 0
    hdri_entries: list[dict[str, Any]] = []
    for slot, aid in HDRI_SPECS:
        info, raw_hdr = fetch_polyhaven_hdri(aid)
        hdri_info[aid] = info
        lin = read_rgbe_hdr(raw_hdr)
        small = downsample_hdr(lin, HDRI_W, HDRI_H)
        b_size = write_rgbe_hdr(small, OUT_HDRI_DIR / f"{slot}.hdr")
        hdri_bytes += b_size
        hdri_entries.append(
            {
                "slot": slot,
                "sourceId": aid,
                "file": f"{slot}.hdr",
                "width": HDRI_W,
                "height": HDRI_H,
                "bytes": b_size,
            }
        )
        print(f"  HDRI {slot} <- {aid} ({b_size / 1024:.1f} KB, {author_string(info)})")

    (OUT_HDRI_DIR / "manifest.json").write_text(
        json.dumps({"version": 1, "hdris": hdri_entries}, indent=2),
        encoding="utf-8",
    )

    # Write provenance markdown with ASSETS.md rows & SOURCES.yaml entries
    lines = [
        "# M7R Phase B — PBR Textures & HDRIs Provenance",
        "",
        f"Generated by `scripts/assets/fetch-pbr-packs.py` on `{TODAY_ISO}`.",
        "",
        f"- Surface PBR pack (`web/public/pbr/surface/`): `12` layers @ `{SURFACE_RES}x{SURFACE_RES}` = **`{surface_bytes / (1024 * 1024):.2f} MB`**",
        f"- Facade PBR pack (`web/public/pbr/facade/`): `16` layers @ `{FACADE_RES}x{FACADE_RES}` = **`{facade_bytes / (1024 * 1024):.2f} MB`**",
        f"- Total `web/public/pbr/`: **`{(surface_bytes + facade_bytes) / (1024 * 1024):.2f} MB`** (budget `<= 14.00 MB`)",
        f"- Total `web/public/hdri/`: **`{hdri_bytes / (1024 * 1024):.2f} MB`** (budget `<= 8.00 MB`)",
        "",
        "## Exact `assets/ASSETS.md` rows to append",
        "",
        "| Path | Source | Licence | Date | Notes |",
        "| --- | --- | --- | --- | --- |",
    ]
    for aid in unique_tex_ids:
        auth = author_string(tex_info[aid])
        lines.append(
            f"| `web/public/pbr/**` (base `{aid}`) | Poly Haven — {auth} (https://polyhaven.com/a/{aid}) | CC0-1.0 | {TODAY_ISO} | Downscaled WebP PBR maps (plus code-authored architectural overlays for facades) |"
        )
    for slot, aid in HDRI_SPECS:
        auth = author_string(hdri_info[aid])
        lines.append(
            f"| `web/public/hdri/{slot}.hdr` | Poly Haven — {auth} (https://polyhaven.com/a/{aid}) | CC0-1.0 | {TODAY_ISO} | Downsampled {HDRI_W}x{HDRI_H} Radiance RGBE HDRI |"
        )

    lines.extend(["", "## Exact `data/SOURCES.yaml` entries to append", "", "```yaml"])
    for aid in unique_tex_ids:
        auth = author_string(tex_info[aid])
        lines.extend(
            [
                f"  - id: polyhaven_tex_{aid}",
                f"    version: \"1k\"",
                f"    url: \"https://polyhaven.com/a/{aid}\"",
                "    licence: \"CC0-1.0\"",
                f"    attribution: \"{auth} / Poly Haven (CC0-1.0)\"",
            ]
        )
    for slot, aid in HDRI_SPECS:
        auth = author_string(hdri_info[aid])
        lines.extend(
            [
                f"  - id: polyhaven_hdri_{aid}",
                f"    version: \"1k\"",
                f"    url: \"https://polyhaven.com/a/{aid}\"",
                "    licence: \"CC0-1.0\"",
                f"    attribution: \"{auth} / Poly Haven (CC0-1.0)\" # slot: {slot}",
            ]
        )
    lines.append("```")
    OUT_PROVENANCE.write_text("\n".join(lines) + "\n", encoding="utf-8")

    total_pbr_mb = (surface_bytes + facade_bytes) / (1024 * 1024)
    total_hdri_mb = hdri_bytes / (1024 * 1024)
    print(f"DONE: pbr={total_pbr_mb:.2f} MB (<=14 MB), hdri={total_hdri_mb:.2f} MB (<=8 MB)")
    if total_pbr_mb > 14.0 or total_hdri_mb > 8.0:
        print("ERROR: size budget exceeded!", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
