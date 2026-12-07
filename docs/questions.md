# Open Questions & Assumptions

Unresolved product, legal, or contract questions are logged here instead of guessing.

- **Repo code licence (`docs/PLAN.md` §15.4):** `PLAN.md` proposes MIT for code and ODbL attribution for derived geospatial outputs, but no `LICENSE` file has been committed yet. Confirm MIT (or another OSI licence) before public release.
- **Mumbai v1 bounding box (`cities/mumbai.yaml`):** Uses the starting box `lat 18.89..19.02`, `lon 72.80..72.86`. Confirm whether Colaba Navy Nagar / southern tip (`18.885`) or Worli Sea Link approach (`19.025`) needs slight adjustment in M1.
- **Restricted site polygons (`cities/mumbai/redact.yaml`):** Initialised as an empty list with the documented schema. Confirm exact polygons for naval, port-restricted, and sensitive infrastructure zones inside the v1 bbox before running M1 building/signage extraction.
- **Radio station logos and stream permissions (`docs/PLAN.md` §4.6, §15.6):** Confirm whether to request written permission for Mumbai FM station logos or ship neutral typographic wordmarks and independent/CC stations only.
- **Brand, domain, and trademark checks (`docs/PLAN.md` §15.2):** Before public launch, verify availability of `.com`/`.in` domains, social handles, and IP India trademark clearance for "Bambaiya Drive".
- **Asset sourcing strategy (`docs/PLAN.md` §15.5):** Confirm mix of CC0/CC-BY models, generative 3D with manual cleanup, and bespoke modelling before M3 (vehicles) and M7 (landmarks).
- **Hosting architecture (`docs/PLAN.md` §15.7):** Confirm Vercel/Cloudflare Pages for the web shell and Cloudflare R2 (zero-egress) for tile/audio payloads.
- **Reference creator outreach (`docs/PLAN.md` §15.8):** Confirm whether to contact the creator of `gtalisbon.vercel.app` before public launch.
