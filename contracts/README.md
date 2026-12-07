# Data Contracts

`contracts/` holds the shared JSON Schemas (Draft 2020-12), canonical example payloads (`contracts/examples/`), and tile/binary conventions (`contracts/tile-conventions.md`).

**Frozen after M0.** Do not modify schemas here in later milestones without an approved ADR. Both `web/` (TypeScript) and `pipeline/` (Pydantic v2) enforce schema conformance and drift checks in `make verify`.
