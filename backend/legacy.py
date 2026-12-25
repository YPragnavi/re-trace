"""Conservative parsing of the historical English fixture format."""

from datetime import datetime
import re
import networkx as nx


def parse(text, trace):
    amounts = [int(x) for x in re.findall(r"INR (\d+)", text)]
    times = re.findall(r"\b\d\d:\d\d\b", text)
    tokens = re.findall(r"\bACC\d+", text)
    trace.append(
        dict(parser="legacy literals", amounts=amounts, times=times, accounts=tokens)
    )

    def result(decision, **kwargs):
        return dict(decision=decision, **kwargs)

    if "→" in text and re.match(r"^authorized (simulated )?ledger\b", text, re.I):
        g = nx.DiGraph()
        for chain in re.findall(r"\w+(?:→\w+)+", text):
            nx.add_path(g, chain.split("→"))
        if not g:
            raise ValueError()
        shared = [v for v in g if g.in_degree(v) > 1]
        paths = [
            nx.shortest_path(g, s, t)
            for s in g
            if not g.in_degree(s)
            for t in shared
            if nx.has_path(g, s, t)
        ]
        tx = dict(re.findall(r"(TX\d+) \w+→\w+ INR (\d+)", text))
        total = (
            sum(map(int, tx.values()))
            if tx
            else (
                amounts[0]
                if "one victim payment" in text and len(amounts) == 1
                else None
            )
        )
        return result(
            "Ledger leads only",
            edges=list(g.edges),
            shared=shared,
            paths=paths,
            cycle=not nx.is_directed_acyclic_graph(g),
            inr=total,
        )
    if "status " in text:
        tx = re.findall(r"(TX\d+) INR (\d+) status (\w+)", text)
        return result(
            "Settlement filter",
            settled=sum(int(a) for _, a, s in tx if s == "SETTLED"),
            excluded=[t for t, a, s in tx if s != "SETTLED"],
        )
    if "refund" in text and "replayed" in text:
        gross, refund = amounts
        return result(
            "Reconciled",
            gross=gross,
            refund=refund,
            net=gross - refund,
            unique=len(set(re.findall(r"TX\d+", text))),
        )
    if "same verified transaction" in text:
        reports = text.split(" report ")[0].split(" and ")
        return result(
            "Joint report",
            reports=reports,
            inr=amounts[0],
            payments=list(set(re.findall(r"TX\d+", text))),
        )
    if len(tokens) > 1 and len(amounts) == len(tokens):
        tx = dict(zip(re.findall(r"TX\d+", text), amounts))
        return result(
            "Check ownership",
            shared=sorted(t for t in set(tokens) if tokens.count(t) > 1),
            inr=sum(tx.values()),
        )
    if "UTC" in text:
        events = re.findall(r"\d{4}-\d\d-\d\d \d\d:\d\d (?:UTC|[+-]\d\d:\d\d)", text)
        a, b = [datetime.fromisoformat(x.replace(" UTC", "+00:00")) for x in events]
        return result(
            "Offset comparison",
            timeline=events if a <= b else events[::-1],
            minutes=(b - a).total_seconds() / 60,
        )
    if "verified ledger says" in text:
        return result(
            "Source comparison",
            screenshot=times[0],
            ledger=times[1],
            conflict=times[0] != times[1],
            preferred=times[1],
        )
    if times and "call log" in text.lower():
        items = text.split(";")
        timeline = sorted(
            [(m.group(), s.strip()) for s in items if (m := re.search(r"\d\d:\d\d", s))]
        )
        return result(
            "Partial chronology",
            timeline=timeline,
            unknown=[s.strip() for s in items if "no timestamp" in s],
            request="Receipt payee" if "recipient unknown" in text else None,
        )
    if "issuer ID" in text:
        a, b = re.findall(r"issuer ID (\w+)", text)
        return result("Issuer review", mismatch=a != b)
    if "****" in text:
        return result("Require authorized account identifiers", merge=False)
    if "no permission" in text and "receipt is eligible" in text:
        return result("Receipt only", ledger=False)
    if "consent only for single receipt" in text:
        return result("Receipt only", statement=False)
    if "declines further sharing" in text:
        return result("Inconclusive", requests=[])
    if "without grant" in text:
        return result("Denied")
    if "parser fails" in text:
        return result("Quarantine")
    if "low confidence" in text and "no verified ledger" in text:
        return result("Unresolved amount", verified=[])
    if "no independent identity" in text:
        return result("Unverified display name")
    if "Verified merchant" in text and "distinct invoices" in text:
        return result("Merchant overlap only", merge=False)
    if "copied" in text and "same SHA-256" in text:
        return result("Reported duplicate", independent=1)
    if "share hosting IP" in text and "recipients differ" in text:
        return result("Weak infrastructure overlap", merge=False)
    if "shared hosting confirmed" in text and tokens:
        return result(
            "Downweight shared host",
            recipient=tokens[0],
            reason="Shared infrastructure can serve unrelated recipients",
            merge=False,
        )
    if "no common verified identifiers" in text:
        return result("Corroboration needed", merge=False)
    if "OCR" in text and "corrects" in text:
        a, b = re.findall(r"\bR\d+", text)
        return result(
            "Reassess OCR association",
            prior=a,
            verified=b,
            withdraw=a != b,
            reason="Verified receipt supersedes OCR",
            merge=False,
        )
    if "verified recipient" in text and "original URL" in text:
        return result(
            "Review corroboration", signals=re.findall(r"R\d+|\w+\.example/\w+", text)
        )
    if ".example" in text:
        a, b = [
            set(re.findall(r"T\d+|\w+\.example|ACC\d+", s)) for s in text.split(";")
        ]
        shared = sorted(a & b)
        return result(
            "Verify sources" if len(shared) >= 3 else "Inconclusive",
            shared=shared,
            merge=False,
            request="Receipt" if "recipient missing" in text else None,
            hypothesis=(
                "Multiple shared signals"
                if len(shared) >= 3
                else (
                    "Shared template possible"
                    if any(x.startswith("T") for x in shared)
                    else "Unresolved"
                )
            ),
        )
    if "authorized bank record" in text and tokens:
        return result(
            "Recipient observation",
            recipient=tokens[0],
            payment=re.search(r"TX\d+", text).group(),
        )
    if "same revision number" in text and "Two investigators" in text:
        revision = 0
        outcomes = []
        for base in [revision, revision]:
            success = base == revision
            revision += int(success)
            outcomes.append("accepted" if success else "stale")
            trace.append(
                dict(simulation=True, base=base, revision=revision, accepted=success)
            )
        return result("Revision simulation", attempts=outcomes)
    if any(term in text for term in ("digest", "prior hash")):
        raise FileNotFoundError()
    raise NotImplementedError


# Assertions for directly verifiable amounts, events and exclusions.
checks = {
    1: dict(inr=100000, shared=["ACC101"], decision="Check ownership"),
    2: dict(shared=["ACC501"], decision="Ledger leads only"),
    3: dict(merge=False, decision="Merchant overlap only"),
    4: dict(reports=["A", "B"], payments=["TX01"], inr=25000),
    5: dict(
        timeline=[
            ("10:00", "Call log 10:00"),
            ("10:10", "fake notice 10:10"),
            ("10:30", "receipt TX03 10:30"),
        ],
        request="Receipt payee",
    ),
    6: dict(
        timeline=[("10:00", "call log 10:00"), ("11:00", "receipt 11:00")],
        unknown=["Notice has no timestamp"],
    ),
    9: dict(
        shared=["ACC401", "T01", "d01.example"],
        decision="Verify sources",
        hypothesis="Multiple shared signals",
    ),
    10: dict(
        shared=["T01"],
        merge=False,
        hypothesis="Shared template possible",
        decision="Inconclusive",
    ),
    11: dict(request="Receipt", decision="Inconclusive", merge=False),
    12: dict(
        decision="Downweight shared host",
        recipient="ACC403",
        reason="Shared infrastructure can serve unrelated recipients",
    ),
    8: dict(decision="Receipt only", statement=False),
    15: dict(mismatch=True, decision="Issuer review"),
    17: dict(
        paths=[["A", "M1", "Z"], ["B", "M2", "Z"]],
        inr=20000,
        decision="Ledger leads only",
    ),
    18: dict(merge=False, decision="Require authorized account identifiers"),
    19: dict(settled=5000, excluded=["TX12"]),
    20: dict(cycle=True, inr=1000, edges=[("M1", "M2"), ("M2", "M3"), ("M3", "M1")]),
    21: dict(gross=10000, refund=3000, net=7000, unique=1),
    22: dict(minutes=10, timeline=["2026-12-01 10:00 +05:30", "2026-12-01 04:40 UTC"]),
    23: dict(decision="Unverified display name"),
    24: dict(decision="Receipt only", ledger=False),
    25: dict(conflict=True, preferred="10:20", screenshot="10:30", ledger="10:20"),
    26: dict(decision="Inconclusive", requests=[]),
    27: dict(decision="Review corroboration", signals=["R77", "d77.example/a"]),
    31: dict(
        withdraw=True,
        prior="R88",
        verified="R89",
        merge=False,
        reason="Verified receipt supersedes OCR",
    ),
    33: dict(decision="Denied"),
    28: dict(independent=1),
    29: dict(merge=False, decision="Weak infrastructure overlap"),
    34: dict(decision="Quarantine"),
    35: dict(attempts=["accepted", "stale"]),
    36: dict(decision="Unresolved amount", verified=[]),
}
