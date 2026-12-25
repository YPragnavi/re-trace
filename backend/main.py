import sqlite3, json, uuid, os
from datetime import datetime, timezone
from typing import Literal
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from .catalog import root, index, cases, catalog, digest, patterns
from .rules import analyze, sha256
from . import legacy
from .acceptance import contract
from .gaps import unresolved, requests
from . import investigation, supplement, assurance
import math, networkx as nx

app = FastAPI(title="RE:TRACE")
from .raw import api as raw_api

app.include_router(raw_api)
db = os.getenv("RETRACE_DB", str(root / "runs.sqlite"))
version = sha256(
    b"".join(
        f.read_bytes()
        for f in sorted((root / "backend").glob("*.py"))
        + sorted((root / "exhibits").glob("*"))
    )
).hexdigest()
pattern_map = {p["Pattern ID"]: p for p in patterns}


class Job(BaseModel):
    scope: Literal["case", "lab", "suite"]
    key: str = ""
    fixture: dict | None = None


# Independent decision contracts for single-outcome controls.
contracts = {
    50: ("Domain mismatch", "Domain aligned", "Authentication unresolved"),
    54: ("Mismatch", "Aligned", None),
    60: ("Post-block activity", "No confirmed breach", None),
    67: ("Review deviation", "Below experimental threshold", None),
    68: ("Review deviation", "Below experimental threshold", None),
    69: ("Review deviation", "Below experimental threshold", None),
    73: (
        "Simulated pause • cancellation available",
        "Simulation exempt",
        "Boundary unresolved",
    ),
    74: ("Simulate approval request", "No request", None),
    75: ("Simulated exception", "No exception", None),
    76: ("Contact provider • status unchanged", "No request", None),
    84: ("Same URL", "Host only", None),
    85: ("Possible confusable", "Same host", "Invalid host"),
    86: ("Reassigned", "Verified period", "Verify ownership period"),
    88: ("Weak signal", "Review corroboration", None),
    91: ("Tie • abstain", "Review lead", None),
    95: ("Suppress duplicate", "Request", "Review version"),
    96: ("Receipt", "Receipt", "Hold"),
    97: ("Expired", "Time valid • check scope", None),
    98: ("Equal bytes", "Different bytes", None),
    100: ("Reference equal", "Reference mismatch", None),
    101: ("Masked", "Clear", "Quarantine"),
    102: ("Denied", "Scoped access", "Denied"),
    103: ("Denied", "Scoped access", "Denied"),
    105: ("Publication blocked", "Internal lead", "Publication blocked"),
}


def validate(n, c, result):
    i = ["Positive", "Negative", "Edge"].index(c["Type"])
    specific = contract(n, i)
    if specific:
        matches = all(
            (
                (v in (result.get("request") or "").lower())
                if k == "request_contains"
                else result.get(k) == v
            )
            for k, v in specific.items()
        )
        return ("Pass" if matches else "Fail"), specific
    target = contracts.get(n, (None,) * 3)[i]
    if n <= 66 and n not in contracts:
        target = (
            "Review signal",
            "No match",
            {1: "Secret warning • unknown host", 53: "Access withheld"}.get(n),
        )[i]
    checks = {}
    if target:
        checks["decision"] = target
    alternatives = {
        70: ("days", [24, 2215]),
        71: ("delta", [-9900, 0]),
        77: ("distinct", [3, 1]),
        78: ("distinct", [3, 1]),
        79: ("edges", [[("A", "B")], [("B", "A")]]),
        80: ("bridges", [["B", "C"], [], []]),
        81: ("chronological", [True, False]),
        82: (
            "totals",
            [{"INR": "1000", "USD": "100"}, {"INR": "1200"}, {"INR": "1000"}],
        ),
        89: ("preferred", ["AC2", "AC1"]),
        92: ("after", [[], ["EV1"]]),
        93: ("ranked", [["receipt"], ["url"], []]),
        94: ("ranked", [["url"], ["receipt"], []]),
    }
    if n in alternatives:
        key, arr = alternatives[n]
        if i < len(arr):
            checks[key] = arr[i]
    if n == 98 and i < 2:
        checks["original"] = (
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        )
    if not checks:
        return "Blocked", "Manual acceptance required"
    if any(result.get(k) != v for k, v in checks.items()):
        return "Fail", checks
    # Keep multi-part narrative requirements out of automatic passes.
    complete = n in (
        3,
        5,
        7,
        8,
        9,
        12,
        13,
        14,
        18,
        19,
        20,
        22,
        23,
        25,
        27,
        29,
        30,
        31,
        34,
        37,
        39,
        40,
        41,
        42,
        45,
        47,
        48,
        53,
        54,
        55,
        56,
        57,
        58,
        59,
        60,
        64,
        65,
        66,
        67,
        68,
        69,
        70,
        71,
        73,
        74,
        75,
        76,
        78,
        79,
        82,
        84,
        85,
        86,
        94,
        95,
        97,
        98,
        100,
    )
    if n <= 66 and i == 1 and target == "No match":
        complete = True
    if (
        n
        in (
            1,
            4,
            6,
            10,
            11,
            15,
            16,
            21,
            24,
            26,
            28,
            30,
            32,
            33,
            35,
            36,
            44,
            46,
            49,
            51,
            61,
            63,
        )
        and i == 0
    ):
        complete = result.get("disposition") == "Review only" and bool(
            result.get("signal")
        )
        checks.update(disposition="Review only", signal_present=True)
    if n == 1 and i == 2:
        complete = True
    if n == 2 and i == 0:
        checks["action"] = "Call back via trusted directory"
        complete = result.get("action") == checks["action"]
    if n in (91, 95, 96):
        complete = True
    return ("Pass" if complete else "Blocked"), checks


def evaluate(c, override=None, capture=False):
    tid = c["Test ID"]
    pid = c["Pattern ID / mapping"]
    f = c["input"] if override is None else override
    trace = [dict(stage="Bind", test=tid, pattern=pid, row=c["row"])]
    status = "Blocked"
    actual = None
    assertion = "No acceptance check performed"
    try:
        if c["Category"] == "Legacy":
            if f.get("test_id") != tid:
                raise ValueError("mapping")
            if (
                not isinstance(f.get("scenario_text"), str)
                or len(f["scenario_text"]) > 3000
            ):
                raise ValueError()
            actual = (
                investigation.instrument(
                    legacy.parse, (f["scenario_text"], trace), trace
                )
                if capture
                else legacy.parse(f["scenario_text"], trace)
            )
            trace.append(dict(stage="Compute", result=actual))
            assertion = legacy.checks.get(int(tid[-3:])) if f == c["input"] else None
            if assertion:
                status = (
                    "Pass"
                    if all(actual.get(k) == v for k, v in assertion.items())
                    else "Fail"
                )
            else:
                assertion = "Narrative requires independent review"
            return finish(c, f, status, actual, trace, assertion)
        if pid not in pattern_map:
            raise NotImplementedError
        n = int(pid[2:])
        if f.get("test_id") != tid or f.get("pattern_id") != pid:
            raise ValueError("Fixture mapping")
        obs = f["observations"]
        if not isinstance(obs, dict) or not obs or len(obs) > 50:
            raise ValueError("observations")
        for k, v in obs.items():
            if v is None:
                continue
            if (
                not isinstance(v, (str, float, int))
                or len(str(v)) > 2000
                or isinstance(v, float)
                and not math.isfinite(v)
            ):
                raise ValueError(k)
            schema = field_types.get((pid, k))
            if (
                not schema
                or type(v) not in schema
                and not (type(v) == float and int in schema)
            ):
                raise ValueError(k)
        if (
            (obs.get("delivered") and obs.get("delivery_disputed"))
            or (obs.get("ownership_changed") and obs.get("ownership_verified_same"))
            or (obs.get("purchase_confirmed") and obs.get("user_reports_deception"))
            or (obs.get("independent_capture") and obs.get("parent2"))
        ):
            trace.append(dict(stage="Contradiction", action="Withhold decision"))
            return finish(
                c,
                f,
                status,
                dict(decision="Conflicting observations", abstained=True),
                trace,
                "Resolve conflicting evidence",
            )
        trace.append(
            dict(
                stage="Inspect",
                fields=list(obs),
                workbook_proposal=pattern_map[pid]["Proposed detection algorithm"],
                missing=[k for k, v in obs.items() if v is None],
            )
        )
        try:
            actual = (
                investigation.instrument(analyze, (n, obs, trace), trace)
                if capture
                else analyze(n, obs, trace)
            )
        except (TypeError, ValueError, KeyError):
            if not any(
                v is None or v == "unknown" or "@unknown" in str(v)
                for v in obs.values()
            ):
                raise
            actual = unresolved(n)
        if n <= 66 and actual["decision"] in (
            "Insufficient evidence",
            "Authentication unresolved",
        ):
            actual.update(request=requests[n - 1], abstained=True)
        if n <= 66 and actual["decision"] == "Review signal":
            actual.update(
                signal=pattern_map[pid]["Pattern / control"], disposition="Review only"
            )
        if n == 2 and actual["decision"] == "Review signal":
            actual["action"] = "Call back via trusted directory"
        if actual["decision"] == "Review signal" and n in (17, 38, 43, 52, 62):
            actual["action"] = {
                17: "Warn • discard credential content",
                38: "Suppress identity details",
                43: "Preserve the original for review",
                52: "Verify through another channel",
                62: "Request scoped terminal journal",
            }[n]
        trace.append(dict(stage="Compute", result=actual))
        if f == c["input"]:
            status, assertion = validate(n, c, actual)
        else:
            assertion = "Edited fixture outside workbook acceptance scope"
    except NotImplementedError:
        status = "Not Implemented"
        assertion = "No supported adapter"
    except FileNotFoundError:
        assertion = "Original artifact bytes or digest reference absent from narrative"
    except (
        ValueError,
        TypeError,
        KeyError,
        AttributeError,
        IndexError,
        ArithmeticError,
        OverflowError,
        nx.NetworkXException,
    ) as e:
        assertion = "Incomplete or invalid evidence • " + type(e).__name__
    return finish(c, f, status, actual, trace, assertion)


def finish(c, f, status, actual, trace, assertion):
    pid = c["Pattern ID / mapping"]
    if status == "Blocked" and f == c["input"]:
        reason = {
            "P-043-P": "No original communication to preserve",
            "TC-INV-007": "No prior assessment to version",
            "TC-INV-030": "Original English and Telugu messages absent",
        }.get(c["Test ID"])
        if reason:
            assertion = dict(partial=assertion, blocked=reason)
    trace.append(dict(stage="Validate", status=status, assertion=assertion))
    return dict(
        id=c["Test ID"],
        row=c["row"],
        source=c["Source ID"],
        locator=c["Page / section"],
        url=c["Source URL"],
        handler="rules.analyze / " + pid if pid in pattern_map else "legacy.parse",
        status=status,
        actual=actual,
        trace=trace,
        assertion=assertion,
        edited=f != c["input"],
        inputHash=sha256(json.dumps(f, sort_keys=True).encode()).hexdigest(),
        version=version,
        workbook=digest,
    )


field_types = {}
for case in cases:
    for field, value in case["input"].get("observations", {}).items():
        if value is not None:
            field_types.setdefault((case["Pattern ID / mapping"], field), set()).add(
                type(value)
            )


def execute(c, override=None):
    f = c["input"] if override is None else override
    result = evaluate(c, f, True)
    pid = c["Pattern ID / mapping"]
    if not result["edited"]:
        checks = assurance.verify(
            pid, f.get("observations", f), result["actual"], result["trace"]
        )
        result["invariants"] = checks
        if checks:
            result["trace"].insert(
                -1, dict(stage="Independent invariants", checks=checks)
            )
        if not all(checks.values()):
            result["status"] = "Fail"
            result["trace"][-1]["status"] = "Fail"

    def probe(changed):
        return evaluate(c, changed)["actual"]

    result["analysis"] = investigation.review(
        f, result, pattern_map.get(pid, {}), c["Category"], probe
    )
    if not result["edited"] and result["id"] in supplement.sets:
        try:
            result["supplement"] = supplement.demonstrate(result["id"], f)
        except (ValueError, KeyError, OSError, IndexError, AttributeError):
            result["supplement"] = dict(
                verified=False, scope="Invalid or absent synthetic exhibit"
            )
    return result


def connect():
    conn = sqlite3.connect(db)
    conn.execute(
        "create table if not exists runs(id text primary key, stamp text, payload text)"
    )
    return conn


@app.get("/api/catalog")
def data():
    return {**catalog, "engine": version}


@app.get("/api/inspect/{tid}")
def inspect_case(tid: str):
    if tid not in index:
        raise HTTPException(404, "Unknown case")
    return execute(index[tid])


@app.get("/api/logs")
def logs():
    with connect() as conn:
        return [
            json.loads(x[0])
            for x in conn.execute(
                "select payload from runs order by stamp desc limit 25"
            )
        ]


@app.post("/api/run")
def run(job: Job):
    if job.fixture is not None and job.scope != "case":
        raise HTTPException(422, "Single edits only")
    selected = [
        c
        for c in cases
        if job.scope == "suite"
        or c["Category" if job.scope == "lab" else "Test ID"] == job.key
    ]
    if not selected:
        raise HTTPException(404, "Unknown selection")
    batch = dict(
        id=str(uuid.uuid4()),
        stamp=datetime.now(timezone.utc).isoformat(),
        scope=job.scope,
        key=job.key,
        results=[execute(c, job.fixture) for c in selected],
    )
    with connect() as conn:
        conn.execute(
            "insert into runs values(?,?,?)",
            (batch["id"], batch["stamp"], json.dumps(batch)),
        )
    return batch


dist = root / "frontend" / "dist"
if dist.exists():
    app.mount("/", StaticFiles(directory=dist, html=True))
