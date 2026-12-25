from pathlib import Path
import hashlib, json, openpyxl, pandas as pd

root = Path(__file__).resolve().parents[1]
source = next((root / "sources").glob("*.xlsx"))
digest = hashlib.sha256(source.read_bytes()).hexdigest()
book = openpyxl.load_workbook(source, read_only=True)
sheets = {s.title: list(s.values) for s in book}
book.close()


def records(name):
    cols, *rows = sheets[name]
    return [dict(row=i, **dict(zip(cols, r))) for i, r in enumerate(rows, 2)]


patterns = records("Pattern Library")
cases = records("All Tests")
index = {c["Test ID"]: c for c in cases}
labs = pd.DataFrame(cases).groupby("Category").size().to_dict()
if (
    len(patterns),
    len(set(p["Pattern ID"] for p in patterns)),
    len(cases),
    len(index),
    len(labs),
    labs["Legacy"],
) != (106, 106, 354, 354, 11, 36):
    raise ValueError("Catalogue count mismatch")
for c in cases:
    c["input"] = json.loads(c["Fixture JSON"])
    assert c["input"]["test_id"] == c["Test ID"]
catalog = dict(
    cases=cases,
    patterns=patterns,
    labs=labs,
    hash=digest,
    source=source.name,
    sheets={
        k: v for k, v in sheets.items() if k not in ["All Tests", "Pattern Library"]
    },
)
