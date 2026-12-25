import json
from copy import deepcopy
import pytest
from backend import main as m


@pytest.mark.parametrize("tid", list(m.index))
def test_audit_contract(tid):
    c = m.index[tid]
    r = m.execute(c)
    assert r["row"] == c["row"] and r["source"] == c["Source ID"]
    assert r["trace"][0]["stage"] == "Bind" and r["trace"][-1]["stage"] == "Validate"
    assert r["handler"] and r["assertion"]
    assert r["status"] in {"Pass", "Blocked", "Not Implemented"}
    if r["status"] == "Pass":
        assert r["actual"] and isinstance(r["assertion"], dict)
    other = deepcopy(c)
    other["Expected output"] = "Test sentinel"
    assert m.execute(other)["actual"] == r["actual"]


def test_edited_threshold():
    c = m.index["P-057-P"]
    f = deepcopy(c["input"])
    f["observations"]["attempt_amount"] = 4999
    result = m.execute(c, f)
    assert result["edited"] and result["status"] == "Blocked"
    assert result["actual"]["decision"] == "No match"


def test_privacy():
    r = m.execute(m.index["P-101-P"])
    assert "TEST_ONLY" not in json.dumps(r)
    assert r["actual"]["display"]["placeholder"] == "[REDACTED]"


def test_missing_bytes():
    for num in [13, 14, 16, 32]:
        r = m.execute(m.index[f"TC-INV-{num:03}"])
        assert r["status"] == "Blocked" and r["actual"] is None


def test_legacy_arithmetic():
    c = m.index["TC-INV-021"]
    f = deepcopy(c["input"])
    f["scenario_text"] = f["scenario_text"].replace("3000", "200")
    assert m.execute(c, f)["actual"]["net"] == 9800
