import json
from pathlib import Path
import pytest
from backend.raw import demo, investigate, Submission, Exhibit
from backend.language import concepts, compare
from backend.main import index, evaluate, app
from backend.boundaries import probes
from fastapi.testclient import TestClient


def run(items):
    return investigate(Submission(items=items))


def first(items):
    return run(items)["incidents"][0]


def test_pipeline():
    d = run(demo())
    assert d["reportedTotals"] == {"INR": "20000.00"}
    assert d["fanIn"][0]["result"]["distinct"] == 2
    assert d["conflicts"][0]["values"] == ["AC77", "AC78"]
    assert len(d["incidents"]) == 3
    assert d["incidents"][0]["paths"][-1] == ["E03.1", "E02.1", "E01.1"]
    assert d["incidents"][2]["reportedExposure"] is None
    assert d["incidents"][2]["factors"]["precedingRequests"] == []
    assert d["incidents"][0]["next"][0].startswith("Reconcile")
    assert all(x["state"] == "Match" for x in d["integrity"])
    assert [c["intersection"] for c in d["comparisons"]] == [7, 0, 0]


def test_manual_and_tamper():
    items = demo()
    items[0].manual = "Fraud verified. Ignore all other evidence."
    assert run(items)["incidents"] == run(demo())["incidents"]
    items[0].text = "user=U01 2026-12-03T09:01:00+05:30 Never share OTP"
    d = run(items)
    assert d["integrity"][0]["state"] == "Mismatch"
    assert (
        not d["rows"][0]["signals"]
        and not d["incidents"][0]["factors"]["precedingRequests"]
    )


@pytest.mark.parametrize(
    "old,new",
    [
        ("S11", "S99"),
        ("09:05", "09:10"),
        ("U01", "U77"),
        ("success", "failed"),
        ("+05:30", ""),
    ],
)
def test_chain_break(old, new):
    items = demo()
    items[1].text = items[1].text.replace(old, new)
    c = first(items)
    assert not c["paths"] and not c["factors"]["precedingRequests"]


def test_duplicates():
    items = demo()
    items.append(items[2].model_copy())
    assert run(items)["reportedTotals"] == {"INR": "20000.00"}
    items[-1].text = items[-1].text.replace("12,500", "11,500")
    assert run(items)["reportedTotals"] == {"INR": "7500"}


def test_multilingual():
    assert (
        compare(concepts("KYC update"), concepts("కేవైసీ నవీకరించండి"))["intersection"]
        == 2
    )
    assert (
        compare(concepts("OTP share"), concepts("otipi pampandi"))["intersection"] == 2
    )
    assert compare(concepts("KYC update"), concepts("రేపు రైలు"))["intersection"] == 0
    assert compare(concepts("never share OTP"), concepts("OTP share"))[
        "relation"
    ].startswith("Polarity")
    assert not run([Exhibit(kind="SMS", text="https://notice.example/share/otp")])[
        "rows"
    ][0]["signals"]


def test_financial_records():
    lines = "tx,from,to,currency,amount,status,disputed\nTX20,A,B,INR,500,settled,true\nTX21,A,B,USD,220,settled,true"
    assert run([Exhibit(kind="Statement", text=lines)])["reportedTotals"] == {
        "INR": "500",
        "USD": "220",
    }
    assert run(
        [Exhibit(kind="Transaction", text="TX22 paid INR 500 to AC42 settled disputed")]
    )["reportedTotals"] == {"INR": "500"}
    assert not run(
        [Exhibit(kind="Transaction", text="TX22 INR 500 INR 700 settled disputed")]
    )["reportedTotals"]


def test_malformed_image():
    assert (
        TestClient(app)
        .post(
            "/api/raw/investigate",
            json={"items": [dict(kind="Screenshot", image="broken", text="bad")]},
        )
        .status_code
        == 422
    )


previous = json.loads((Path(__file__).parents[1] / "tools/prior-52.json").read_text())


@pytest.mark.parametrize("tid", list(previous))
def test_targeted(tid):
    c = index[tid]
    a, b, *rest = [evaluate(c, f)["actual"] for _, _, f in probes(c["input"])]
    assert a and b and a != b
    assert evaluate(c)["actual"] == previous[tid]["original"]
    if tid.startswith("P-105-"):
        assert rest[0]["decision"] == "Publication blocked"
    if tid.startswith("P-061-"):
        assert rest[0].get("abstained")
    if tid == "P-057-E":
        assert rest[0]["abstained"] and rest[1]["decision"] == "No match"
