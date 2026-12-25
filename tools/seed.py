"""Rebuild the explicitly synthetic exhibit set. Never writes to the workbook."""

from pathlib import Path
import hashlib, json

base = Path(__file__).resolve().parents[1] / "exhibits"
base.mkdir(exist_ok=True)
files = {
    "collection.txt": "DEMO ONLY | Unverified collector | Pay today or we will threaten your family.",
    "prior.json": json.dumps(
        [
            {
                "revision": 1,
                "payment": "TX03",
                "recipient": None,
                "assessment": "unresolved",
                "source": "synthetic intake",
            }
        ]
    ),
    "copy.txt": "DEMO ONLY | EV01 | INR 20000",
    "original.txt": "DEMO ONLY | EV01 | INR 20000",
    "changed.txt": "DEMO ONLY | EV01 | INR 80000",
    "new.txt": "DEMO ONLY | EV04 | supplied without trusted reference",
    "english.txt": "Update your KYC now or your account will be blocked.",
    "telugu.txt": "ఇప్పుడే మీ కేవైసీ నవీకరించండి లేకపోతే మీ ఖాతా నిలిపివేయబడుతుంది.",
    "parent.txt": "DEMO ONLY | EV20 | contact USER_TEST_123",
    "child.txt": "DEMO ONLY | EV21 | contact [masked]",
}
manifest = {}
for name, value in files.items():
    b = value.encode()
    (base / name).write_bytes(b)
    if name not in ("new.txt", "copy.txt", "changed.txt"):
        manifest[name] = hashlib.sha256(b).hexdigest()
(base / "manifest.json").write_text(
    json.dumps(
        {
            "classification": "Synthetic teaching fixtures only",
            "references": manifest,
            "parents": {"child.txt": "parent.txt"},
        },
        indent=2,
    )
)
