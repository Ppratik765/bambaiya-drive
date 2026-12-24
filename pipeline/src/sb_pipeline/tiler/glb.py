"""Minimal deterministic binary glTF 2.0 (.glb) writer using numpy and struct."""

from __future__ import annotations

import json
import struct
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import numpy as np
from numpy.typing import NDArray

GLTF_MAGIC = 0x46546C67  # "glTF"
GLTF_VERSION = 2
CHUNK_TYPE_JSON = 0x4E4F534A  # "JSON"
CHUNK_TYPE_BIN = 0x004E4942  # "BIN\0"

ARRAY_BUFFER = 34962
ELEMENT_ARRAY_BUFFER = 34963
COMPONENT_UNSIGNED_SHORT = 5123
COMPONENT_UNSIGNED_INT = 5125
COMPONENT_FLOAT = 5126

MATERIAL_PRESETS: dict[str, dict[str, Any]] = {
    "mat_terrain_macro": {
        "name": "mat_terrain_macro",
        "pbrMetallicRoughness": {
            "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
            "metallicFactor": 0.0,
            "roughnessFactor": 0.95,
        },
    },
    "mat_building_facade": {
        "name": "mat_building_facade",
        "pbrMetallicRoughness": {
            "baseColorFactor": [0.85, 0.82, 0.78, 1.0],
            "metallicFactor": 0.05,
            "roughnessFactor": 0.75,
        },
    },
    "mat_building_roof": {
        "name": "mat_building_roof",
        "pbrMetallicRoughness": {
            "baseColorFactor": [0.55, 0.52, 0.50, 1.0],
            "metallicFactor": 0.1,
            "roughnessFactor": 0.85,
        },
    },
    "mat_road_asphalt": {
        "name": "mat_road_asphalt",
        "pbrMetallicRoughness": {
            "baseColorFactor": [0.16, 0.17, 0.19, 1.0],
            "metallicFactor": 0.0,
            "roughnessFactor": 0.9,
        },
    },
    "mat_road_concrete": {
        "name": "mat_road_concrete",
        "pbrMetallicRoughness": {
            "baseColorFactor": [0.52, 0.53, 0.54, 1.0],
            "metallicFactor": 0.0,
            "roughnessFactor": 0.9,
        },
    },
    "mat_road_sidewalk": {
        "name": "mat_road_sidewalk",
        "pbrMetallicRoughness": {
            "baseColorFactor": [0.64, 0.62, 0.58, 1.0],
            "metallicFactor": 0.0,
            "roughnessFactor": 0.92,
        },
    },
    "mat_road_marking": {
        "name": "mat_road_marking",
        "pbrMetallicRoughness": {
            "baseColorFactor": [0.92, 0.92, 0.88, 1.0],
            "metallicFactor": 0.0,
            "roughnessFactor": 0.8,
        },
    },
    "mat_water_sea": {
        "name": "mat_water_sea",
        "pbrMetallicRoughness": {
            "baseColorFactor": [0.06, 0.24, 0.36, 1.0],
            "metallicFactor": 0.1,
            "roughnessFactor": 0.25,
        },
    },
    "mat_collider": {
        "name": "mat_collider",
        "pbrMetallicRoughness": {
            "baseColorFactor": [0.5, 0.5, 0.5, 1.0],
            "metallicFactor": 0.0,
            "roughnessFactor": 1.0,
        },
    },
}


@dataclass(slots=True)
class MeshBuffer:
    """Mutable triangle mesh buffer with optional custom vertex attributes."""

    positions: list[NDArray[np.float32]] = field(default_factory=list)
    normals: list[NDArray[np.float32]] = field(default_factory=list)
    texcoords: list[NDArray[np.float32]] = field(default_factory=list)
    indices: list[NDArray[np.uint32]] = field(default_factory=list)
    custom_scalars: dict[str, list[NDArray[np.float32]]] = field(default_factory=dict)
    custom_vec4: dict[str, list[NDArray[np.float32]]] = field(default_factory=dict)
    vertex_count: int = 0

    def add_chunk(
        self,
        pos: NDArray[np.float32],
        norm: NDArray[np.float32] | None,
        uv: NDArray[np.float32] | None,
        idx: NDArray[np.uint32],
        scalars: dict[str, NDArray[np.float32]] | None = None,
        vec4s: dict[str, NDArray[np.float32]] | None = None,
    ) -> None:
        """Append a pre-built geometry chunk, offsetting triangle indices cleanly."""
        n = int(pos.shape[0])
        if n == 0 or idx.size == 0:
            return
        self.positions.append(np.asarray(pos, dtype=np.float32))
        if norm is not None:
            self.normals.append(np.asarray(norm, dtype=np.float32))
        if uv is not None:
            self.texcoords.append(np.asarray(uv, dtype=np.float32))
        self.indices.append(np.asarray(idx, dtype=np.uint32) + np.uint32(self.vertex_count))
        if scalars:
            for name, arr in scalars.items():
                self.custom_scalars.setdefault(name, []).append(np.asarray(arr, dtype=np.float32))
        if vec4s:
            for name, arr in vec4s.items():
                self.custom_vec4.setdefault(name, []).append(np.asarray(arr, dtype=np.float32))
        self.vertex_count += n

    def is_empty(self) -> bool:
        """Return True if no triangles were appended."""
        return self.vertex_count == 0 or not self.indices

    def finalize(self) -> FinalizedMesh | None:
        """Concatenate chunks into contiguous numpy arrays."""
        if self.is_empty():
            return None
        pos = np.concatenate(self.positions, axis=0)
        idx = np.concatenate(self.indices, axis=0)
        if not np.all(np.isfinite(pos)):
            raise ValueError("Non-finite vertex positions in MeshBuffer")
        if int(idx.max()) >= pos.shape[0]:
            raise ValueError("Index out of range in MeshBuffer")
        norm = np.concatenate(self.normals, axis=0) if self.normals else None
        uv = np.concatenate(self.texcoords, axis=0) if self.texcoords else None
        scalars = {k: np.concatenate(v, axis=0) for k, v in self.custom_scalars.items()}
        vec4s = {k: np.concatenate(v, axis=0) for k, v in self.custom_vec4.items()}
        return FinalizedMesh(
            positions=pos,
            normals=norm,
            texcoords=uv,
            indices=idx,
            custom_scalars=scalars,
            custom_vec4=vec4s,
        )


@dataclass(frozen=True, slots=True)
class FinalizedMesh:
    """Contiguous triangle mesh arrays ready for glTF export."""

    positions: NDArray[np.float32]
    normals: NDArray[np.float32] | None
    texcoords: NDArray[np.float32] | None
    indices: NDArray[np.uint32]
    custom_scalars: dict[str, NDArray[np.float32]] = field(default_factory=dict)
    custom_vec4: dict[str, NDArray[np.float32]] = field(default_factory=dict)

    @property
    def triangle_count(self) -> int:
        return int(self.indices.size // 3)


@dataclass(frozen=True, slots=True)
class GlbNodeSpec:
    """One top-level layer node in a tile .glb file."""

    name: str
    material_name: str
    mesh: FinalizedMesh
    extras: dict[str, Any]


def _pad4_bytes(buf: bytearray, pad_byte: int = 0) -> None:
    rem = len(buf) % 4
    if rem:
        buf.extend([pad_byte] * (4 - rem))


def write_glb(path: Path, nodes: list[GlbNodeSpec]) -> tuple[int, int]:
    """Write ``nodes`` into a binary glTF 2.0 file and return ``(byte_size, triangle_count)``."""
    if not nodes:
        raise ValueError("Cannot write an empty .glb with zero nodes")

    bin_buf = bytearray()
    buffer_views: list[dict[str, Any]] = []
    accessors: list[dict[str, Any]] = []
    materials: list[dict[str, Any]] = []
    mat_index_map: dict[str, int] = {}
    meshes: list[dict[str, Any]] = []
    gltf_nodes: list[dict[str, Any]] = []

    def _get_mat_idx(mat_name: str) -> int:
        if mat_name not in mat_index_map:
            mat_index_map[mat_name] = len(materials)
            preset = MATERIAL_PRESETS.get(
                mat_name,
                {
                    "name": mat_name,
                    "pbrMetallicRoughness": {
                        "baseColorFactor": [0.8, 0.8, 0.8, 1.0],
                        "metallicFactor": 0.0,
                        "roughnessFactor": 0.8,
                    },
                },
            )
            materials.append(preset)
        return mat_index_map[mat_name]

    def _append_accessor(
        arr: NDArray[Any],
        acc_type: str,
        comp_type: int,
        target: int,
        with_minmax: bool = False,
    ) -> int:
        _pad4_bytes(bin_buf, 0)
        offset = len(bin_buf)
        raw = arr.tobytes(order="C")
        bin_buf.extend(raw)
        bv_idx = len(buffer_views)
        buffer_views.append(
            {
                "buffer": 0,
                "byteOffset": offset,
                "byteLength": len(raw),
                "target": target,
            }
        )
        acc: dict[str, Any] = {
            "bufferView": bv_idx,
            "componentType": comp_type,
            "count": int(arr.shape[0]),
            "type": acc_type,
        }
        if with_minmax and arr.shape[0] > 0:
            acc["min"] = [float(v) for v in arr.min(axis=0)]
            acc["max"] = [float(v) for v in arr.max(axis=0)]
        acc_idx = len(accessors)
        accessors.append(acc)
        return acc_idx

    total_tris = 0
    for spec in nodes:
        m = spec.mesh
        if m.positions.shape[0] == 0 or m.indices.size == 0:
            continue
        if not np.all(np.isfinite(m.positions)):
            raise ValueError(f"Non-finite POSITION in node {spec.name}")

        attrs: dict[str, int] = {}
        attrs["POSITION"] = _append_accessor(
            np.ascontiguousarray(m.positions, dtype="<f4"),
            "VEC3",
            COMPONENT_FLOAT,
            ARRAY_BUFFER,
            with_minmax=True,
        )
        if m.normals is not None:
            if not np.all(np.isfinite(m.normals)):
                raise ValueError(f"Non-finite NORMAL in node {spec.name}")
            attrs["NORMAL"] = _append_accessor(
                np.ascontiguousarray(m.normals, dtype="<f4"),
                "VEC3",
                COMPONENT_FLOAT,
                ARRAY_BUFFER,
            )
        if m.texcoords is not None:
            if not np.all(np.isfinite(m.texcoords)):
                raise ValueError(f"Non-finite TEXCOORD_0 in node {spec.name}")
            attrs["TEXCOORD_0"] = _append_accessor(
                np.ascontiguousarray(m.texcoords, dtype="<f4"),
                "VEC2",
                COMPONENT_FLOAT,
                ARRAY_BUFFER,
            )
        for attr_name in sorted(m.custom_scalars):
            arr = m.custom_scalars[attr_name]
            attrs[attr_name] = _append_accessor(
                np.ascontiguousarray(arr, dtype="<f4"),
                "SCALAR",
                COMPONENT_FLOAT,
                ARRAY_BUFFER,
            )
        for attr_name in sorted(m.custom_vec4):
            arr = m.custom_vec4[attr_name]
            attrs[attr_name] = _append_accessor(
                np.ascontiguousarray(arr, dtype="<f4"),
                "VEC4",
                COMPONENT_FLOAT,
                ARRAY_BUFFER,
            )

        n_verts = int(m.positions.shape[0])
        if n_verts <= 65535:
            idx_arr = np.ascontiguousarray(m.indices, dtype="<u2")
            idx_comp = COMPONENT_UNSIGNED_SHORT
        else:
            idx_arr = np.ascontiguousarray(m.indices, dtype="<u4")
            idx_comp = COMPONENT_UNSIGNED_INT
        idx_acc = _append_accessor(idx_arr, "SCALAR", idx_comp, ELEMENT_ARRAY_BUFFER)

        mat_idx = _get_mat_idx(spec.material_name)
        mesh_idx = len(meshes)
        meshes.append(
            {
                "name": spec.name,
                "primitives": [
                    {
                        "attributes": attrs,
                        "indices": idx_acc,
                        "material": mat_idx,
                        "mode": 4,
                    }
                ],
            }
        )
        gltf_nodes.append(
            {
                "name": spec.name,
                "mesh": mesh_idx,
                "extras": spec.extras,
            }
        )
        total_tris += m.triangle_count

    if not gltf_nodes:
        raise ValueError(f"No valid geometry written to {path}")

    _pad4_bytes(bin_buf, 0)
    gltf_doc: dict[str, Any] = {
        "asset": {
            "version": "2.0",
            "generator": "bambaiya-drive-tiler/0.1",
        },
        "scene": 0,
        "scenes": [{"nodes": list(range(len(gltf_nodes)))}],
        "nodes": gltf_nodes,
        "meshes": meshes,
        "materials": materials,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_buf)}],
    }

    json_bytes = bytearray(json.dumps(gltf_doc, separators=(",", ":"), ensure_ascii=True).encode())
    _pad4_bytes(json_bytes, 0x20)

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_buf)
    header = struct.pack("<III", GLTF_MAGIC, GLTF_VERSION, total_len)
    json_hdr = struct.pack("<II", len(json_bytes), CHUNK_TYPE_JSON)
    bin_hdr = struct.pack("<II", len(bin_buf), CHUNK_TYPE_BIN)

    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(".glb.part")
    try:
        with tmp_path.open("wb") as fh:
            fh.write(header)
            fh.write(json_hdr)
            fh.write(json_bytes)
            fh.write(bin_hdr)
            fh.write(bin_buf)
        tmp_path.replace(path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)

    return path.stat().st_size, total_tris
