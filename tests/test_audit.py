import pytest
from copy import deepcopy
from backend.main import index, execute, evaluate, supplement


def change(tid, **values):
    c = index[tid]
    f = deepcopy(c["input"])
    f["observations"].update(values)
    return execute(c, f)


@pytest.mark.parametrize("tid", list(supplement.sets))
def test_supplements(tid):
    r = execute(index[tid])
    assert r["supplement"]["verified"] and r["status"] == "Blocked"


def test_contradictions():
    for tid, key in [
        ("P-032-P", "delivered"),
        ("P-051-P", "purchase_confirmed"),
        ("P-086-P", "ownership_verified_same"),
        ("P-090-P", "independent_capture"),
    ]:
        assert change(tid, **{key: True})["actual"]["abstained"]
    assert change("P-083-P", direct_A_C_support=True)["actual"]["abstained"]


@pytest.mark.parametrize(
    "bad",
    [
        None,
        [],
        {},
        "invalid",
        {"asks_secret": "false"},
        {"domain": {}},
        {"unknown": True},
    ],
)
def test_invalid(bad):
    c = index["P-001-P"]
    assert execute(c, {**c["input"], "observations": bad})["status"] == "Blocked"


def test_unrelated():
    for i in [3, 29, 30]:
        assert execute(index["TC-INV-%03d" % i])["actual"]["merge"] is False
    assert execute(index["P-083-P"])["actual"]["automatic_merge"] is False
    assert change("P-080-P", edges="A-B,X-Y")["actual"]["bridges"] == []


def test_missing():
    assert change("P-098-P", candidate_text=None)["actual"]["abstained"]
    assert change("P-078-P", ledger_authorized=False)["actual"] == {
        "decision": "Access withheld"
    }
    assert change("P-057-P", configured_limit=None)["actual"]["abstained"]


def test_ties_and_reverse():
    assert (
        change("P-096-P", statement_scope="narrow", receipt_scope="broad")["actual"][
            "decision"
        ]
        == "Statement"
    )
    assert (
        change("P-081-P", edges="A>B@10:05,B>C@10:00")["actual"]["chronological"]
        is False
    )
    assert execute(index["P-081-P"])["analysis"]["backward"][-1]["path"] == [
        "C",
        "B",
        "A",
    ]


def test_inconsistent_direction():
    assert change("P-079-P", direction="credit_to_A")["actual"] is None


def test_unauthorized_legacy():
    c = index["TC-INV-002"]
    assert (
        evaluate(c, {**c["input"], "scenario_text": "Unauthorized ledger A→B"})[
            "actual"
        ]
        is None
    )


def test_mutable_exhibit(tmp_path, monkeypatch):
    import shutil

    shutil.copytree(supplement.folder, tmp_path / "copy")
    monkeypatch.setattr(supplement, "folder", tmp_path / "copy")
    (supplement.folder / "original.txt").write_text("different text")
    assert not execute(index["TC-INV-013"])["supplement"]["verified"]
