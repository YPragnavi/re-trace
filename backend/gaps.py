# Evidence requests for incomplete detection predicates, keyed by pattern number.
requests = """domain authentication
redacted caller narrative
payment direction
trusted distribution source
authorized ATM inspection
remote-control request
authorized SIM change history
official contact directory
readable QR payload
independent identity channel
device security review
fee amount
employer identity and fee schedule
account usage terms
official lender list
original communication
redacted message
lender authorization
independently checked prospectus
trusted issuer record
bank offer confirmation
ownership attestation
redacted mail headers
original sender metadata
authorized lending record
redacted payment history
service provider channel
provider confirmation
official program terms
compensation terms
payout agreement
shipment tracking
device and session history
charge schedule
lender terms
official activation channel
independent bank confirmation
contact channel
independent number directory
merchant verification
charity registry
authorization record
redacted source message
transaction dispute record
scoped debit mandate
independent bank channel
contract and issuing authority
limited remittance details
independent source
authenticated email headers
payment context
independent identity channel
authorized registry access
issuer confirmation
issuer scope
authorized channel settings
verified card ceiling
authorized notification logs
ATM journal
confirmed block timestamp
verified counter-record
terminal evidence
verified ownership token
authorized location evidence
credit exception approval
account activity history""".splitlines()


def unresolved(n):
    reason = {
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
    }.get(n, "Incomplete evidence")
    return dict(
        decision=reason,
        abstained=True,
        request=requests[n - 1] if 1 <= n <= len(requests) else None,
    )
