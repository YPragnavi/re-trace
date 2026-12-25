from backend import main as m
from fastapi.testclient import TestClient
from copy import deepcopy


def test_catalog():
    assert len(m.index) == 354 and len(m.pattern_map) == 106
    assert all(
        c["Pattern ID / mapping"] in m.pattern_map or c["Category"] == "Legacy"
        for c in m.cases
    )


def test_separation():
    c = deepcopy(m.index["P-098-P"])
    c["Expected output"] = "deliberately altered"
    assert m.execute(c)["actual"] == m.execute(m.index["P-098-P"])["actual"]
    f = deepcopy(c["input"])
    f["observations"]["candidate_text"] = "other"
    r = m.execute(c, f)
    assert r["actual"]["decision"] == "Different bytes" and r["status"] == "Blocked"


def test_suite(tmp_path, monkeypatch):
    monkeypatch.setattr(m, "db", str(tmp_path / "test.db"))
    api = TestClient(m.app)
    assert api.get("/api/catalog").status_code == 200
    for scope, key, count in [
        ("case", "P-098-P", 1),
        ("lab", "Graph", 21),
        ("suite", "", 354),
    ]:
        b = api.post("/api/run", json=dict(scope=scope, key=key)).json()
        assert len(b["results"]) == count
        assert all(
            r["trace"]
            and (r["actual"] or r["status"] in ["Blocked", "Not Implemented"])
            for r in b["results"]
        )
    assert len(api.get("/api/logs").json()) == 3


def test_graph():
    assert m.execute(m.index["P-080-P"])["actual"]["bridges"] == ["B", "C"]
    assert m.execute(m.index["P-078-E"])["actual"] == {"decision": "Access withheld"}
