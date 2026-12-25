"""Second layer. Compare handler output against observable invariants, independent of scenario wording."""

import hashlib, re
from decimal import Decimal
from datetime import date
from .catalog import patterns
import networkx as nx

titles = {p["Pattern ID"]: p["Pattern / control"] for p in patterns}


def verify(pid, o, a, trace):
    try:
        return invariants(pid, o, a, trace)
    except (
        KeyError,
        IndexError,
        ValueError,
        TypeError,
        ArithmeticError,
        AttributeError,
        nx.NetworkXException,
    ):
        return {"valid structured output": False}


def invariants(pid, o, a, trace):
    checks = {}

    def require(key, x):
        checks[key] = bool(x)

    if not a:
        return checks
    n = int(pid[2:]) if pid.startswith("P-") else 0
    d = a["decision"]
    if n == 50 and o.get("authenticated") is None and o.get("domain") == "rbi.org.in":
        require("sender headers required", "header" in str(a.get("request")).lower())
    if not n and isinstance(o.get("scenario_text"), str):
        text = o["scenario_text"]
        if "unknown" in a:
            require(
                "all untimed events accounted for",
                a["unknown"]
                == [s.strip() for s in text.split(";") if "no timestamp" in s],
            )
            require(
                "no spurious receipt request",
                bool(a.get("request")) == ("recipient unknown" in text),
            )
        if "hypothesis" in a:
            left, right = text.split(";")

            def tokens(value):
                return set(re.findall(r"(?:ACC\d+|T\d+|[a-z0-9]+\.example)", value))

            common = tokens(left) & tokens(right)
            require("exact shared identifiers", a["shared"] == sorted(common))
            require(
                "conditional receipt request",
                bool(a.get("request")) == ("recipient missing" in text),
            )
            if not any(v.startswith("ACC") or v.startswith("T") for v in common):
                require(
                    "domain alone remains unresolved", a["hypothesis"] == "Unresolved"
                )
    if "signal" in a or d == "Review signal":
        require("signal identifies bound pattern", a.get("signal") == titles.get(pid))
    if a.get("abstained") is not None:
        require("abstention is explicit", a["abstained"] is True)
        if n <= 66 and n != 50:
            require(
                "non-conclusive outcome",
                d
                == (
                    "Incomplete evidence" if n in (54, 60) else "Insufficient evidence"
                ),
            )
        if n > 66:
            require("no invented evidence request", a.get("request") is None)
    for field, kind in [
        ("days", "Tenure only"),
        ("delta", "Balance change"),
        ("nodes", "Observed links • analyst review"),
        ("totals", "Currency ledger"),
        ("before", "Recomputed support"),
        ("reports", "Joint report"),
        ("unknown", "Partial chronology"),
        ("settled", "Settlement filter"),
        ("cycle", "Ledger leads only"),
        ("net", "Reconciled"),
        ("minutes", "Offset comparison"),
        ("screenshot", "Source comparison"),
        ("withdraw", "Reassess OCR association"),
        ("attempts", "Revision simulation"),
    ]:
        if field in a:
            require("decision corresponds to " + field, d == kind)
    if not n and "independent" in a:
        require("reported duplicate only", d == "Reported duplicate")
    if "ranked" in a:
        require(
            "ranking decision",
            d
            == (
                "Eligible options"
                if n == 94
                else (
                    "Discriminating evidence"
                    if o.get("both_eligible")
                    else "Eligibility unresolved"
                )
            ),
        )
    if "edges" in a:
        g = nx.DiGraph(a["edges"])
        if n:
            require("node count", len(g) == a.get("nodes"))
        if n in (80, 83):
            pairs = o.get("edges", o.get("case_edges")).split(",")
            require(
                "supplied links only",
                set(g.edges) == {tuple(pair.split("-")) for pair in pairs},
            )
        if n == 81:
            require(
                "timestamps bound to original endpoints",
                [u + ">" + v + "@" + t for (u, v), t in zip(a["edges"], a["timeline"])]
                == o["edges"].split(","),
            )
        if n == 0:
            text = o["scenario_text"]
            require(
                "links occur in narrative", all(u + "→" + v in text for u, v in g.edges)
            )
            require("cycle flag", a["cycle"] == (not nx.is_directed_acyclic_graph(g)))
            require(
                "shared destinations",
                set(a["shared"]) == {v for v in g if g.in_degree(v) > 1},
            )
            sources = [v for v in g if g.in_degree(v) == 0]
            require(
                "paths trace to sources",
                sorted(a["paths"])
                == sorted(
                    [
                        nx.shortest_path(g, u, v)
                        for u in sources
                        for v in a["shared"]
                        if nx.has_path(g, u, v)
                    ]
                ),
            )
            if "INR" not in text:
                require("no invented amount", a["inr"] is None)
    if n == 85 and "idna" in a:
        require(
            "round trip domain labels",
            [v.encode().decode("idna") for v in a["idna"]]
            == [o["domain1"].lower(), o["domain2"].lower()],
        )
    pred = next((t["predicates"] for t in trace if "predicates" in t), {})
    if pred:
        require("predicate trace present", len(pred) > 0)
        if d == "Review signal":
            require(
                "all required conditions hold", all(x is True for x in pred.values())
            )
            require("limited to review", a.get("disposition") == "Review only")
        elif d == "No match":
            require(
                "counterevidence present",
                False in pred.values() or o.get("delivered") is True,
            )
        elif a.get("abstained"):
            require(
                "missing or ambiguous input",
                None in pred.values()
                or o.get("fee_unknown")
                or o.get("context") == "truncated_message",
            )
    if n in (53, 72, 78, 81) and any(
        o.get(k) is False
        for k in ("lookup_authorized", "authorized", "ledger_authorized")
    ):
        require(
            "no unauthorized result fields",
            set(a) == {"decision"} and d == "Access withheld",
        )
    if "ratio" in a:
        require("configured experimental threshold", a["experimental_multiple"] == 2)
        b = o.get("baseline", o.get("historical_median", o.get("historical_distinct")))
        require(
            "ratio reconciles",
            abs(a["ratio"] * b - o.get("observed", o.get("new_distinct"))) < 1e-8,
        )
    if n == 70 and "days" in a:
        require(
            "calendar days",
            a["days"]
            == date.fromisoformat(o["as_of"]).toordinal()
            - date.fromisoformat(o["account_opened"]).toordinal(),
        )
    if n == 71 and "delta" in a:
        require(
            "closing balance reconciles",
            o["balance_before"] + a["delta"] == o["balance_after"],
        )
    if n in (77, 78) and "edges" in a:
        people = set(o["payers" if n == 77 else "recipients"].split(","))
        require("endpoint set", {x[0 if n == 77 else 1] for x in a["edges"]} == people)
        require("no duplicate links", len(a["edges"]) == len(people) == a["distinct"])
    if n == 79 and "edges" in a:
        require(
            "amount and orientation",
            a["amount"] == o["amount"] and a["edges"] == [(o["from"], o["to"])],
        )
    if n == 81 and "edges" in a:
        require("no claim of fund continuity", a.get("same_funds") == "Unproven")
    if n == 82:
        require(
            "excluded units",
            a["excluded"]
            == [k for k, s in o.items() if not s.startswith(("INR:", "USD:"))],
        )
        for unit, v in a["totals"].items():
            require(
                "reconciled " + unit,
                Decimal(v)
                == sum(
                    Decimal(s.partition(":")[2])
                    for s in o.values()
                    if s.startswith(unit + ":")
                ),
            )
    if n == 98 and "candidate" in a:
        require(
            "candidate digest matches supplied bytes",
            hashlib.sha256(o["candidate_text"].encode()).hexdigest() == a["candidate"],
        )
        require(
            "byte equality corresponds to decision",
            (o["original_text"] == o["candidate_text"]) == (d == "Equal bytes"),
        )
    if n in (101, 102, 103):
        require(
            "no secret value or cross-scope identifiers in output",
            all(x not in str(a) for x in ["TEST_ONLY", "T2", "I1"]),
        )
    if n == 105:
        require("publication disabled", a.get("published") is False)
    if n == 106:
        require("at most one simulation write", a["writes"] == int(not o["replayed"]))
    if "net" in a:
        require("gross reconciliation", a["net"] + a["refund"] == a["gross"])
    if "merge" in a:
        require("no automatic merge", a["merge"] is False)
    return checks
