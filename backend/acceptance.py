"""Independent, scoped checks for deterministic evidence and control responses."""


def contract(n, i):
    if i == 0 and n in (17, 38, 52, 62):
        return {
            "decision": "Review signal",
            "action": {
                17: "Warn • discard credential content",
                38: "Suppress identity details",
                52: "Verify through another channel",
                62: "Request scoped terminal journal",
            }[n],
        }
    if n == 50:
        return {
            "decision": [
                "Domain mismatch",
                "Domain aligned",
                "Authentication unresolved",
            ][i],
            "action": ["Warning", "Verify independently", "Inspect headers"][i],
        }
    if n == 72 and i < 2:
        return {
            "decision": ["Registry lead", "No match"][i],
            "clearance": False,
            "account": ["AC1", "AC2"][i],
            "source": "Synthetic registry observation",
        }
    if n == 88 and i < 2:
        return {"decision": ["Weak signal", "Review corroboration"][i]}
    if n == 101:
        return [
            {
                "decision": "Masked",
                "display": {
                    "input_type": "message",
                    "contains_test_otp": True,
                    "placeholder": "[REDACTED]",
                },
            },
            {
                "decision": "Clear",
                "display": {"input_type": "message", "contains_test_otp": False},
            },
            {"decision": "Quarantine", "action": "Review before release"},
        ][i]
    if n == 104:
        return (
            {
                "decision": "Review citation",
                "reference": "EV01",
                "claim": "C1",
                "certainty": "Unassessed",
            }
            if i == 1
            else {"decision": "Block claim", "review": True}
        )
    if i == 2 and n <= 66 and n not in (1, 50, 53):
        # Verify the requested evidence class separately from the decision rule.
        keyword = """authentication caller direction distribution inspection remote sim directory qr identity device fee employer usage lender communication redacted lender prospectus issuer offer ownership headers sender lending payment provider provider program compensation payout tracking session charge lender activation confirmation channel directory merchant charity authorization redacted dispute debit channel contract remittance source headers context identity registry issuer scope channel ceiling notification journal block counter terminal ownership location approval history""".split()[
            n - 1
        ]
        return {"abstained": True, "request_contains": keyword}
    if n == 99 and i == 2:
        return {"timeline": ["created"], "decision": "Observed custody only"}
    if n == 105:
        return {
            "published": False,
            "decision": "Internal lead" if i == 1 else "Publication blocked",
        }
    if n in (102, 103):
        return {"decision": "Scoped access" if i == 1 else "Denied"}
    if n == 106:
        return [
            {"decision": "Reuse", "writes": 0, "simulation_key": "case/EVT1"},
            {"decision": "Create", "writes": 1, "simulation_key": "case/EVT2"},
            {"decision": "Conflict", "writes": 0},
        ][i]
    if i == 2:
        if n in (
            67,
            68,
            69,
            70,
            71,
            74,
            75,
            76,
            77,
            79,
            81,
            84,
            87,
            88,
            89,
            91,
            92,
            97,
            98,
            100,
        ):
            return {
                "abstained": True,
                "decision": {
                    67: "Frequency baseline absent",
                    68: "Amount baseline absent",
                    69: "Counterparty history absent",
                    70: "Tenure unavailable",
                    71: "Change unavailable",
                    74: "Check eligibility and policy",
                    75: "Check account eligibility",
                    76: "Provider capability unresolved",
                    77: "Payer count unavailable",
                    79: "Incomplete endpoints",
                    81: "Timestamp unresolved",
                    84: "URL unavailable",
                    87: "Recipient confirmation needed",
                    88: "Brand prevalence unavailable",
                    89: "Unverified OCR",
                    91: "Support unavailable",
                    92: "Suspend assessment",
                    97: "Confirm consent",
                    98: "Artifact unavailable",
                    100: "No manifest reference",
                }[n],
            }
        if n in (72, 78):
            return {"decision": "Access withheld"}
        if n == 80:
            return {"verified": False, "bridges": []}
        if n == 82:
            return {"totals": {"INR": "1000"}, "excluded": ["tx2"]}
        if n == 83:
            return {
                "direct_support": None,
                "unlinked": [("A", "C")],
                "automatic_merge": False,
            }
        if n == 90:
            return {"decision": "Unresolved"}
        if n == 93:
            return {"ranked": []}
        if n == 104:
            return {"decision": "Block claim"}
    if i < 2:
        if n == 77:
            return {
                "distinct": [3, 1][i],
                "edges": [[("A", "AC1"), ("B", "AC1"), ("C", "AC1")], [("A", "AC1")]][
                    i
                ],
            }
        if n == 80:
            return {"bridges": [["B", "C"], []][i], "verified": True}
        if n == 81:
            return {
                "chronological": i == 0,
                "same_funds": "Unproven",
                "edges": [("A", "B"), ("B", "C")],
            }
        if n == 83:
            return {
                "automatic_merge": False,
                "direct_support": bool(i),
                "unlinked": [[("A", "C")], []][i],
            }
        if n == 87:
            return {
                "decision": ["Possible shared template", "No divergent template lead"][
                    i
                ],
                "merge": False,
            }
        if n == 89:
            return {
                "preferred": ["AC2", "AC1"][i],
                "ocr": "AC1",
                "decision": ["Conflict", "Aligned"][i],
            }
        if n == 90:
            return (
                {"decision": "Independent"}
                if i
                else {"independent": False, "edges": [("EV1", "EV2")]}
            )
        if n == 92:
            return {"before": ["EV1"], "after": [[], ["EV1"]][i]}
        if n == 93:
            return {"ranked": [["receipt"], ["url"]][i]}
        if n == 99:
            return {
                "decision": ["Transfer gap", "Observed custody only"][i],
                "timeline": ["created", "transferred", "reviewed"],
            }
    return None
