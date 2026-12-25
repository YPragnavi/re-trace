from hashlib import sha256
from pathlib import Path
import json, re

folder = Path(__file__).resolve().parents[1] / "exhibits"
sets = {
    "P-043-P": ["collection.txt"],
    "TC-INV-007": ["prior.json"],
    "TC-INV-013": ["original.txt", "copy.txt"],
    "TC-INV-014": ["original.txt", "changed.txt"],
    "TC-INV-016": ["new.txt"],
    "TC-INV-030": ["english.txt", "telugu.txt"],
    "TC-INV-032": ["parent.txt", "child.txt"],
}


def demonstrate(tid, f):
    names = sets[tid]
    manifest = json.loads((folder / "manifest.json").read_text())
    blobs = [(folder / n).read_bytes() for n in names]
    records = [
        dict(
            name=n,
            length=len(b),
            sha256=sha256(b).hexdigest(),
            reference=manifest["references"].get(n),
        )
        for n, b in zip(names, blobs)
    ]
    valid = all(
        r["reference"] is None or r["sha256"] == r["reference"] for r in records
    )
    detail = {}
    if "collection.txt" in names:
        hits = re.findall(
            r"\b(?:threaten|harm|intimidate)\b", blobs[0].decode().lower()
        )
        detail = dict(
            hits=hits,
            lender_verified=f["observations"]["lender_verified"],
            custody=[
                dict(
                    action="Read synthetic original",
                    operator="local demo",
                    digest=records[0]["sha256"],
                ),
                dict(
                    action="Recheck bytes",
                    unchanged=blobs[0] == (folder / names[0]).read_bytes(),
                ),
            ],
        )
        valid = (
            valid
            and bool(hits)
            and detail["custody"][1]["unchanged"]
            and f["observations"]["collection_threat"]
            and not detail["lender_verified"]
        )
    elif "prior.json" in names:
        history = json.loads(blobs[0])
        tx, recipient = re.search(
            r"(TX\d+) recipient token (ACC\d+)", f["scenario_text"]
        ).groups()
        valid = (
            valid and history[-1]["payment"] == tx and history[-1]["recipient"] is None
        )
        detail = dict(
            timeline=history
            + [
                dict(
                    revision=history[-1]["revision"] + 1,
                    payment=tx,
                    recipient=recipient,
                    assessment="Recipient lead",
                    source="Workbook narrative",
                )
            ],
            edges=[[tx, recipient]],
        )
    elif "english.txt" in names:
        terms = {
            "identity": ["kyc", "కేవైసీ"],
            "update": ["update", "నవీకరించండి"],
            "urgency": ["now", "ఇప్పుడే"],
            "account": ["account", "ఖాతా"],
            "restriction": ["blocked", "నిలిపివేయబడుతుంది"],
        }
        matches = [
            {k: w[i] for k, w in terms.items() if w[i] in blob.decode().lower()}
            for i, blob in enumerate(blobs)
        ]
        a, b = map(set, matches)
        detail = dict(
            extracted=matches,
            intersection=sorted(a & b),
            union=sorted(a | b),
            jaccard=len(a & b) / max(1, len(a | b)),
            decision="Similarity only • seek independent identifiers",
            merge=False,
        )
        valid = valid and len(a & b) >= 3
    elif "child.txt" in names:
        parent = manifest["parents"][names[1]]
        detail = dict(
            edges=[[parent, names[1]]],
            distinct=blobs[0] != blobs[1],
            unchanged=blobs[0] == (folder / parent).read_bytes(),
        )
        valid = (
            valid
            and all(r["reference"] for r in records)
            and detail["unchanged"]
            and detail["distinct"]
            and parent == names[0]
        )
    elif len(blobs) == 2:
        equal = records[0]["sha256"] == records[1]["sha256"]
        detail = dict(
            equal=equal,
            action="Review difference" if not equal else "Byte equality only",
        )
        valid = (
            valid and bool(records[0]["reference"]) and equal == ("copy.txt" in names)
        )
    else:
        detail = dict(provenance="Synthetic intake", authenticity="Unverified")
        valid = bool(blobs[0]) and records[0]["reference"] is None
    return dict(
        scope="Synthetic supplement only",
        records=records,
        output=detail,
        verified=valid,
    )
