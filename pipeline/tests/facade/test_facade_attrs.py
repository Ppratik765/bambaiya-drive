"""Unit tests for additive facade attributes and deterministic rooftop prop placement."""

from __future__ import annotations

import numpy as np
import pytest
from shapely.geometry import Polygon

from sb_pipeline.tiler.facade_attrs import (
    BASE_AO_MAX,
    BASE_AO_MIN,
    EXCLUDED_ROOF_PROP_ARCHETYPES,
    GROUND_FLOOR_BAND_M,
    ROOF_PROP_TYPE_IDS,
    compute_base_ao,
    compute_facade_attributes,
    compute_roof_attributes,
    estimate_floor_height_m,
    estimate_storey_count,
    generate_roof_prop_instances,
    split_ground_floor_band_y,
)


def _rect_poly(x0: float, y0: float, w: float, h: float) -> Polygon:
    return Polygon([(x0, y0), (x0 + w, y0), (x0 + w, y0 + h), (x0, y0 + h), (x0, y0)])


def test_estimate_storey_count_and_floor_height() -> None:
    assert estimate_floor_height_m(0) == pytest.approx(3.4)
    assert estimate_floor_height_m(999) == pytest.approx(3.2)
    assert estimate_storey_count(1.2, 3) == 1
    assert estimate_storey_count(16.0, 3) == 5
    assert estimate_storey_count(35.0, 4) == 10
    assert estimate_storey_count(float("nan"), 3) == 1


def test_base_ao_bounds_and_monotonicity() -> None:
    ys = np.array([2.0, 2.5, 4.0, 6.0, 12.0, 24.0], dtype=np.float32)
    ao = compute_base_ao(ys, base_y=2.0, height_m=22.0)
    assert ao.dtype == np.float32
    assert ao.shape == ys.shape
    assert float(ao.min()) >= float(np.float32(BASE_AO_MIN))
    assert float(ao.max()) <= BASE_AO_MAX
    assert float(ao[0]) == pytest.approx(BASE_AO_MIN, abs=1e-4)
    assert float(ao[-1]) == pytest.approx(1.0, abs=1e-4)
    # Non-decreasing with elevation
    assert np.all(np.diff(ao) >= -1e-6)


def test_split_ground_floor_band_y() -> None:
    assert split_ground_floor_band_y(10.0, 10.01) == []
    short = split_ground_floor_band_y(2.0, 5.5, GROUND_FLOOR_BAND_M)
    assert short == [(2.0, 5.5, 1.0)]

    tall = split_ground_floor_band_y(2.0, 20.0, GROUND_FLOOR_BAND_M)
    assert len(tall) == 2
    assert tall[0] == pytest.approx((2.0, 2.0 + GROUND_FLOOR_BAND_M, 1.0))
    assert tall[1] == pytest.approx((2.0 + GROUND_FLOOR_BAND_M, 20.0, 0.0))


def test_compute_facade_attributes_shapes_dtypes_and_flags() -> None:
    ys = np.array([5.0, 5.0, 9.2, 9.2, 15.0, 25.0], dtype=np.float32)
    segs = np.array([12.0, 12.0, 12.0, 12.0, 8.5, 0.0], dtype=np.float32)
    attrs = compute_facade_attributes(
        ys,
        base_y=5.0,
        top_y=25.0,
        height_m=20.0,
        archetype_id=3,
        segment_lengths=segs,
    )
    assert set(attrs.keys()) == {
        "_STOREY_COUNT",
        "_GROUND_FLOOR",
        "_FACADE_WIDTH",
        "_BASE_AO",
    }
    for arr in attrs.values():
        assert arr.dtype == np.float32
        assert arr.shape == (6,)
        assert np.all(np.isfinite(arr))

    np.testing.assert_allclose(attrs["_STOREY_COUNT"], np.full(6, 6.0, dtype=np.float32))
    np.testing.assert_allclose(
        attrs["_GROUND_FLOOR"], np.array([1.0, 1.0, 1.0, 1.0, 0.0, 0.0], dtype=np.float32)
    )
    # Zero segment length clamped safely to >= 0.1
    assert float(attrs["_FACADE_WIDTH"][-1]) >= 0.1
    assert float(attrs["_BASE_AO"].min()) >= float(np.float32(BASE_AO_MIN))
    assert float(attrs["_BASE_AO"].max()) <= BASE_AO_MAX


def test_compute_facade_attributes_scalar_and_override_and_mismatch() -> None:
    attrs = compute_facade_attributes(
        np.array([0.0, 10.0], dtype=np.float32),
        base_y=0.0,
        top_y=10.0,
        height_m=10.0,
        archetype_id=0,
        segment_lengths=14.0,
        ground_floor_override=0.0,
    )
    np.testing.assert_allclose(attrs["_GROUND_FLOOR"], np.zeros(2, dtype=np.float32))
    np.testing.assert_allclose(attrs["_FACADE_WIDTH"], np.full(2, 14.0, dtype=np.float32))

    empty = compute_facade_attributes(
        np.array([], dtype=np.float32),
        base_y=0.0,
        top_y=10.0,
        height_m=10.0,
        archetype_id=0,
        segment_lengths=10.0,
    )
    assert all(a.shape == (0,) and a.dtype == np.float32 for a in empty.values())

    with pytest.raises(ValueError, match="segment_lengths"):
        compute_facade_attributes(
            np.array([0.0, 5.0], dtype=np.float32),
            base_y=0.0,
            top_y=10.0,
            height_m=10.0,
            archetype_id=0,
            segment_lengths=np.array([10.0], dtype=np.float32),
        )


def test_compute_roof_attributes() -> None:
    attrs = compute_roof_attributes(5, height_m=17.0, archetype_id=0)
    assert attrs["_STOREY_COUNT"].shape == (5,)
    np.testing.assert_allclose(attrs["_GROUND_FLOOR"], np.zeros(5, dtype=np.float32))
    np.testing.assert_allclose(attrs["_FACADE_WIDTH"], np.zeros(5, dtype=np.float32))
    np.testing.assert_allclose(attrs["_BASE_AO"], np.ones(5, dtype=np.float32))


def test_roof_props_respect_exclusions_and_roof_types() -> None:
    poly = _rect_poly(270000.0, 2095000.0, 24.0, 18.0)

    # Zero props on Victorian Gothic (1), heritage landmarks (7), religious (8)
    for excluded_arch in EXCLUDED_ROOF_PROP_ARCHETYPES:
        props = generate_roof_prop_instances(
            poly,
            top_y=28.0,
            archetype_id=excluded_arch,
            roof_id=0,
            height_m=28.0,
            seed_norm=0.42,
            origin_easting=270000.0,
            origin_northing=2095000.0,
            cx=0.0,
            cz=0.0,
        )
        assert props == []

    # Zero props on gabled (1), hipped (2), tarp (3), dome (5)
    for non_flat_roof in (1, 2, 3, 5):
        props = generate_roof_prop_instances(
            poly,
            top_y=16.0,
            archetype_id=3,
            roof_id=non_flat_roof,
            height_m=16.0,
            seed_norm=0.25,
            origin_easting=270000.0,
            origin_northing=2095000.0,
            cx=0.0,
            cz=0.0,
        )
        assert props == []

    # Zero props on tiny roofs and low sheds
    tiny = _rect_poly(270000.0, 2095000.0, 3.0, 3.0)
    assert (
        generate_roof_prop_instances(
            tiny,
            top_y=12.0,
            archetype_id=3,
            roof_id=0,
            height_m=12.0,
            seed_norm=0.1,
            origin_easting=270000.0,
            origin_northing=2095000.0,
            cx=0.0,
            cz=0.0,
        )
        == []
    )
    assert (
        generate_roof_prop_instances(
            poly,
            top_y=2.5,
            archetype_id=3,
            roof_id=0,
            height_m=2.5,
            seed_norm=0.1,
            origin_easting=270000.0,
            origin_northing=2095000.0,
            cx=0.0,
            cz=0.0,
        )
        == []
    )


def test_roof_props_determinism_and_interior_bounds() -> None:
    origin_e = 270000.0
    origin_n = 2095000.0
    poly = _rect_poly(origin_e + 10.0, origin_n + 20.0, 24.0, 18.0)

    a = generate_roof_prop_instances(
        poly,
        top_y=18.5,
        archetype_id=3,
        roof_id=0,
        height_m=18.5,
        seed_norm=0.37,
        origin_easting=origin_e,
        origin_northing=origin_n,
        cx=0.0,
        cz=0.0,
    )
    b = generate_roof_prop_instances(
        poly,
        top_y=18.5,
        archetype_id=3,
        roof_id=0,
        height_m=18.5,
        seed_norm=0.37,
        origin_easting=origin_e,
        origin_northing=origin_n,
        cx=0.0,
        cz=0.0,
    )
    assert len(a) >= 1
    assert a == b

    valid_types = set(ROOF_PROP_TYPE_IDS.values())
    for item in a:
        assert item.y == pytest.approx(18.5)
        assert item.prop_type_id in valid_types
        assert 0.8 <= item.scale <= 1.4
        # Must sit inside the footprint in local X ([10, 34]) and Z ([-38, -20])
        assert 10.5 < item.x < 33.5
        assert -37.5 < item.z < -20.5


def test_highrise_telecom_mast_capped_at_one() -> None:
    poly = _rect_poly(270000.0, 2095000.0, 40.0, 40.0)
    mast_counts = []
    for i in range(12):
        props = generate_roof_prop_instances(
            poly,
            top_y=92.0,
            archetype_id=4,
            roof_id=0,
            height_m=92.0,
            seed_norm=i / 12.0,
            origin_easting=270000.0,
            origin_northing=2095000.0,
            cx=0.0,
            cz=0.0,
            max_props_per_roof=8,
        )
        assert len(props) >= 1
        mast_counts.append(
            sum(1 for p in props if p.prop_type_id == ROOF_PROP_TYPE_IDS["telecom_mast"])
        )
    assert all(c <= 1 for c in mast_counts)
