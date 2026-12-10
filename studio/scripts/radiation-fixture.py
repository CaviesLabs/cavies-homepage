"""Writes tests/fixtures/radiation-parallel.json: twelve input sets for Emberline's parallel radiant heat
calculator and what its own Python engine returns for each. tests/radiation-port.test.mjs checks the page's
TypeScript port (lib/in-action/radiation.ts) against it.

    python -I scripts/radiation-fixture.py <a clone of github.com/meowttt7/emberline>

Run from studio/. It reads the clone's src/emberline/calc/radiation.py and changes nothing in it.
"""

import json
import sys
from pathlib import Path

CLONE = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(CLONE / "src"))
from emberline.calc.radiation import parallel, parallel_register  # noqa: E402

# The calculator page's own example (web/site/radiation-parallel: S2, 3.5 x 1.1 m at 2.16 m, 860 C, 0.9,
# 20 kW/m2) and S1, then the wall moved along the scene's range, and other emitters, temperatures and criteria.
FIRE = {"temperature_c": 860, "emissivity": 0.9, "criterion": 20}
CASES = [
    {"width": 3.5, "height": 1.1, "separation": 2.16, **FIRE},
    {"width": 2.2, "height": 1.0, "separation": 4.56, **FIRE},
    {"width": 3.5, "height": 1.1, "separation": 1.0, **FIRE},
    {"width": 3.5, "height": 1.1, "separation": 1.5, **FIRE},
    {"width": 3.5, "height": 1.1, "separation": 1.78, **FIRE},
    {"width": 3.5, "height": 1.1, "separation": 1.79, **FIRE},
    {"width": 3.5, "height": 1.1, "separation": 3.25, **FIRE},
    {"width": 3.5, "height": 1.1, "separation": 4.5, **FIRE},
    {"width": 4.0, "height": 2.5, "separation": 6.0, "temperature_c": 800, "emissivity": 1.0, "criterion": 12.6},
    {"width": 1.2, "height": 2.1, "separation": 0.8, "temperature_c": 1000, "emissivity": 0.7, "criterion": 40},
    {"width": 10.0, "height": 3.0, "separation": 12.5, "temperature_c": 1090, "emissivity": 1.0, "criterion": 10},
    {"width": 0.6, "height": 0.6, "separation": 3.0, "temperature_c": 300, "emissivity": 0.9, "criterion": 20},
]

out = []
for c in CASES:
    r = parallel(c["width"], c["height"], c["separation"], temperature_c=c["temperature_c"],
                 emissivity=c["emissivity"], criterion=c["criterion"])
    out.append({
        "inputs": c,
        "emitted_flux": r.emitted_flux,
        "view_factor": r.view_factor,
        "flux": r.flux,
        "meets": r.meets,
        "separation_for_criterion": r.separation_for_criterion,
        "separation_for_criterion_rounded": r.separation_for_criterion_rounded,
        "steps": [{"label": s.label, "symbol": s.symbol, "expression": s.expression, "value": s.value,
                   "unit": s.unit} for s in r.steps],
    })

# the report's sentence for the page's two example openings, with S2 at each case's separation
register = []
for sep in (2.16, 1.5, 3.25):
    g = parallel_register([
        {"ref": "S1", "description": "Existing neighbouring window", "width": 2.2, "height": 1.0, "separation": 4.56},
        {"ref": "S2", "description": "Notional future opening", "width": 3.5, "height": 1.1, "separation": sep},
    ], **FIRE)
    register.append({"s2_separation": sep, "conclusion": g.conclusion})

fixture = {
    "header": "Made by: python -I scripts/radiation-fixture.py <emberline clone> (run from studio/), "
              "from Emberline's src/emberline/calc/radiation.py, function parallel and parallel_register.",
    "cases": out,
    "register": register,
}
dest = Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "radiation-parallel.json"
dest.parent.mkdir(exist_ok=True)
dest.write_text(json.dumps(fixture, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"{len(out)} cases written to {dest}")
