import { Explore } from "./Explore";
import { derive } from "./intel";
import { source } from "./scenarios";
import React, { useState } from "react";
import {
  ShieldAlert,
  KeyRound,
  ArrowLeftRight,
  Globe,
  ArrowRight,
  Clock,
  ChevronRight,
  ChevronDown,
  FileText,
  Scale,
  FlaskConical,
  ListChecks,
  Info,
  CheckCircle2,
  TriangleAlert,
  Search,
} from "lucide-react";
import {
  Inquiry,
  label,
  money,
  analyze,
  findings,
  requests,
  formatError,
  limitations,
  download,
  title,
} from "./inquiries";
import { Drawer, Tech, Tag, Originals, NoData } from "./ui";
const messages: any = {
  "Credential request": [
    KeyRound,
    "Sensitive information requested",
    "The message pairs a credential term with a request to share or enter it.",
    "Confirm the sender through a separate trusted channel.",
  ],
  "KYC threat with link": [
    Globe,
    "Account restriction threat",
    "The message mentions identity checks and account suspension alongside a URL.",
    "Check the original sender and destination before acting.",
  ],
  "Reported new-device login": [
    ShieldAlert,
    "New device sign-in",
    "A successful login was recorded with a new-device indicator.",
    "Confirm who controlled the device at this time.",
  ],
  "Disputed transaction": [
    ArrowLeftRight,
    "Payment marked as disputed",
    "A transaction or statement entry explicitly records a dispute.",
    "Reconcile the payment against the original receipt and account record.",
  ],
};
const field = (s: string) => s.replaceAll("_", " ");
export function conditions(name: string, v: any) {
  const tags = v.language?.matches || {};
  const match = (key: string) => tags[key]?.token || "Absent";
  const options: any = {
    "Credential request": [
      ["Credential term", match("credential"), !!tags.credential],
      ["Request verb", match("disclosure"), !!tags.disclosure],
      ["Negation", match("negation"), !tags.negation],
    ],
    "KYC threat with link": [
      ["Identity check", match("identity check"), !!tags["identity check"]],
      ["Restriction", match("suspension"), !!tags.suspension],
      ["Host", v.hosts.join(", "), !!v.hosts.length],
      ["Negation", match("negation"), !tags.negation],
    ],
    "Reported new-device login": [
      ["Record type", v.kind, v.kind === "Authentication"],
      ["Result", v.fields.result, v.fields.result?.toLowerCase() === "success"],
      [
        "New device",
        v.fields.new_device,
        v.fields.new_device?.toLowerCase() === "true",
      ],
    ],
    "Disputed transaction": [
      ["Record", v.kind, ["Transaction", "Statement"].includes(v.kind)],
      [
        "Dispute flag",
        v.fields.disputed,
        v.fields.disputed?.toLowerCase() === "true",
      ],
    ],
  };
  return options[name] || [];
}
export function Patterns({ q }: { q: Inquiry }) {
  const [focused, S] = useState<any>(),
    list = findings(q.analysis),
    r = q.analysis;
  const name = focused?.name,
    v = focused?.row;
  return (
    <>
      {!list.length ? (
        <NoData heading="No supported pattern detected">
          The supplied records did not match a detection condition. Review
          missing data before drawing conclusions.
        </NoData>
      ) : (
        list.map(({ name, row }: any, i: number) => {
          const [Icon, heading, why, action] = messages[name];
          return (
            <div className="detected" key={i}>
              <div className="stamp">
                <Icon />
              </div>
              <div>
                <h2>{heading}</h2>
                <p>{why}</p>
                <div className="byline">
                  {row.kind} · {row.id} {row.fields.tx || row.fields.user}{" "}
                  {row.amounts.map((a: any) => a.join(" ")).join(" ")}
                </div>
                <div className="nextline">{action}</div>
              </div>
              <div>
                <Explore cases={[q]} start={4} focus={{ name, row }}>
                  View analysis
                </Explore>
                <button onClick={() => S({ name, row })}>Rule details</button>
              </div>
            </div>
          );
        })
      )}
      {focused && (
        <Drawer title={messages[name][1]} close={() => S(null)}>
          <p>{messages[name][2]}</p>
          <h3>Detection logic</h3>
          <p>
            {v.language
              ? "Normalized phrase matching and Boolean conditions."
              : "Structured record field comparison."}{" "}
            All listed conditions must hold. No numerical score or cutoff is
            used.
          </p>
          {conditions(name, v).map(([k, x, ok]: any) => (
            <div className="row" key={k}>
              <div>
                <b>{k}</b>
                <p>{x}</p>
              </div>
              <Tag tone={ok ? "good" : "warn"}>
                {ok ? "Meets rule" : "Not met"}
              </Tag>
            </div>
          ))}
          {v.rules
            .filter(
              (rule: any) =>
                rule.pattern ===
                (name === "Credential request" ? "P-001" : "P-046"),
            )
            .map((rule: any) => (
              <div key={rule.pattern}>
                <h3>Additional workbook check · {rule.pattern}</h3>
                <p>
                  {rule.value.decision}. The message alone cannot confirm sender
                  verification.
                </p>
                {Object.entries(rule.features).map(([k, x]) => (
                  <div className="row" key={k}>
                    {field(k)}
                    <span>{x == null ? "Unknown" : String(x)}</span>
                  </div>
                ))}
              </div>
            ))}
          <h3>Result</h3>
          {name}
          <Originals q={q} ids={[v.id]} />
          <Tech
            value={{
              method: "backend/raw.py · detect",
              input: v,
              output: name,
              checks: conditions(name, v),
              processing: r.stages[1],
            }}
          />
        </Drawer>
      )}
    </>
  );
}
function compareCases(r: any, tx: string) {
  const c = r.incidents.find((v: any) => v.tx === tx);
  return {
    explanation: c?.mechanism || "Incident absent",
    paths: c?.paths.length ?? 0,
    conflicts: c?.conflicts.length ?? 0,
    exposure: money(r.reportedTotals),
    next: c?.next[0] || "None",
  };
}
function Omit({ q, c }: any) {
  const [idx, I] = useState(0),
    [after, A] = useState<any>(),
    [err, E] = useState(""),
    [busy, B] = useState(false);
  async function test() {
    B(true);
    E("");
    A(null);
    try {
      A(await analyze(q.items.filter((_: any, i: number) => i !== idx)));
    } catch (e) {
      E(formatError(e));
    } finally {
      B(false);
    }
  }
  const before = compareCases(q.analysis, c.tx),
    now = after && compareCases(after, c.tx);
  return (
    <>
      <p>
        Exclude one artifact and rerun the analysis. The saved investigation
        will stay unchanged.
      </p>
      <label>
        Evidence to exclude
        <select
          disabled={busy}
          value={idx}
          onChange={(e) => {
            I(+e.target.value);
            A(null);
          }}
        >
          {q.items.map((v: any, i: number) => (
            <option key={i} value={i}>
              {label(i)} · {v.kind}
            </option>
          ))}
        </select>
      </label>
      <button
        className="mainbtn"
        disabled={busy || q.items.length < 2}
        onClick={test}
      >
        {busy ? "Recomputing…" : "Run comparison"}
      </button>
      {q.items.length < 2 && (
        <p>Add another artifact to enable a comparison.</p>
      )}
      {err && <p role="alert">{err}</p>}
      {after && (
        <div aria-live="polite">
          <h3>Impact on {c.tx}</h3>
          {Object.keys(before).map((k) => (
            <div key={k} className="compare">
              <b>{k === "exposure" ? "Total reported exposure" : k}</b>
              <span>Original · {(before as any)[k]}</span>
              <span>
                Without {label(idx)} · {now[k]}
              </span>
            </div>
          ))}
          <Tech value={after} />
        </div>
      )}
    </>
  );
}
export function Cause({ q }: { q: Inquiry }) {
  const r = q.analysis,
    inc = r.incidents;
  const [tx, X] = useState(
      Math.max(
        0,
        inc.findIndex((x: any) => x.trigger.length),
      ),
    ),
    [panel, P] = useState(""),
    [event, V] = useState<any>();
  const c = inc[tx];
  const timeline = (
    <>
      {r.timeline.map((t: any) => (
        <button
          className="row"
          key={t.id}
          onClick={() => {
            V(t.id);
            P("Event");
          }}
        >
          <Clock />
          <div>
            <b>
              {t.kind} · {t.id}
            </b>
            <p>{t.at.replace("T", " ").replace("+00:00", " UTC")}</p>
          </div>
          <ChevronRight />
        </button>
      ))}
      {!!r.undated.length && <p>Unordered · {r.undated.join(", ")}</p>}
      {!r.timeline.length && (
        <p>No comparable timestamps. Supply dates and time zone offsets.</p>
      )}
    </>
  );
  if (!c)
    return (
      <>
        <NoData heading="No payment identified">
          A transaction or statement with a transaction ID is needed to trace
          the origin of a payment. You can still review the evidence.
        </NoData>
        <details>
          <summary>View timeline</summary>
          {timeline}
        </details>
      </>
    );
  const paths = [...c.paths].sort((a, b) => b.length - a.length);
  const path = paths.find((p) =>
    c.factors.precedingRequests.includes(p.at(-1)),
  ) ||
    paths[0] || [c.record];
  const nodes = path.map((id: string) => r.rows.find((x: any) => x.id === id));
  const options = [
    [Clock, "View timeline"],
    [Info, "Why this explanation?"],
    [Scale, "Compare alternatives"],
    [FlaskConical, "Test without this evidence"],
    [ListChecks, "View missing evidence"],
  ];
  return (
    <>
      <div className="bar">
        <h2>Observed incident</h2>
        <select
          aria-label="Select incident"
          value={tx}
          onChange={(e) => X(+e.target.value)}
        >
          {inc.map((x: any, i: number) => (
            <option key={i} value={i}>
              {x.tx} · {x.reportedExposure || "Other transaction"}
            </option>
          ))}
        </select>
      </div>
      <div className="caseLead">
        <div className="byline">
          {c.tx} · {c.trigger.join(", ") || "No dispute signal"} ·{" "}
          {c.reportedExposure || c.qualification}
        </div>
        <h2>{c.mechanism}</h2>
        <p>{c.immediate}</p>
      </div>
      <h3>Trace back from the payment</h3>
      <div className="backpath">
        {nodes.map((v: any, i: number) => (
          <React.Fragment key={v.id}>
            {i > 0 && <ArrowRight />}
            <button
              onClick={() => {
                V(v.id);
                P("Event");
              }}
            >
              <span>
                {i === 0
                  ? "Incident"
                  : i === 1
                    ? "Preceding session"
                    : "Earlier message"}
              </span>
              <b>{v.fields.tx || v.fields.session || v.kind}</b>
              <p>{v.signals.join(" · ") || "Context only"}</p>
              <p>
                {v.id} · {v.utc ? v.utc.slice(11, 16) + " UTC" : "Time unknown"}
              </p>
            </button>
          </React.Fragment>
        ))}
      </div>
      {c.conflicts.map((v: any, i: number) => (
        <button key={i} className="notice danger" onClick={() => P("Conflict")}>
          <TriangleAlert />
          {field(v.field)} disagreement ·{" "}
          {v.values
            ?.map((x: any) => (Array.isArray(x) ? x.join(" ") : x))
            .join(" versus ")}
          <ChevronRight />
        </button>
      ))}
      {!!c.integrityExceptions.length && (
        <p role="alert">Digest mismatch · {c.integrityExceptions.join(", ")}</p>
      )}
      <p className="conclusion">
        <b>Current conclusion</b> ·{" "}
        {c.conflicts.length
          ? "Resolve the conflicting records before linking this payment to a recipient."
          : c.trigger.length
            ? "The origin remains unverified. Confirm who initiated the transaction."
            : "No disputed payment identified for this record."}
      </p>
      <div className="actions">
        {options.map(([Icon, t]: any) => (
          <button key={t} className="light" onClick={() => P(t)}>
            <Icon />
            {t}
          </button>
        ))}
      </div>
      {panel && (
        <Drawer
          title={panel === "Event" ? "Event details" : panel}
          close={() => P("")}
        >
          {panel === "Event" ? (
            <>
              <p>
                {event} ·{" "}
                {r.rows.find((v: any) => v.id === event)?.signals.join(", ") ||
                  "Context only"}
              </p>
              {r.ordered
                .filter((e: any) => [e.source, e.target].includes(event))
                .map((e: any, i: number) => (
                  <p key={i}>
                    {e.source} → {e.target} · {e.basis} · {e.key}
                  </p>
                ))}
              <Originals q={q} ids={[event]} />
              <Tech value={r.rows.find((v: any) => v.id === event)} />
            </>
          ) : panel === "View timeline" ? (
            timeline
          ) : panel === "Test without this evidence" ? (
            <Omit q={q} c={c} />
          ) : panel === "Conflict" ? (
            <>
              <p>
                Records for the same ID disagree. Neither takes precedence
                without corroboration.
              </p>
              <Originals
                q={q}
                ids={c.conflicts.flatMap((x: any) => x.records)}
              />
            </>
          ) : panel === "View missing evidence" ? (
            c.next.map((x: string) => <p key={x}>{x}</p>)
          ) : (
            <>
              <p>
                Conflicting observations require reconciliation. Ordered records
                can support a sequence. A common destination alone supplies
                context.
              </p>
              {c.hypotheses
                .slice(0, panel === "Why this explanation?" ? 1 : 4)
                .map((x: any) => (
                  <div key={x.name} className="hyp">
                    <b>{x.name}</b>
                    <p>{x.weight}</p>
                    {x.reason}
                    <p>{x.limit}</p>
                  </div>
                ))}
              <Originals q={q} ids={path} />
              <Tech value={c} />
            </>
          )}
        </Drawer>
      )}
    </>
  );
}
export function Verify({ q, update }: any) {
  const r = q.analysis,
    checks = r.integrity,
    missing = checks.filter((x: any) => x.state === "No reference").length,
    bad = checks.some((x: any) => x.state === "Mismatch"),
    req = requests(q);
  const entries = [
    [
      "Evidence integrity",
      bad ? "Contradicted" : missing ? "Unresolved" : "Verified",
      bad
        ? "A reference differs from the submitted bytes."
        : missing
          ? missing + " artifacts have no reference."
          : "All supplied digests match. This confirms byte equality only.",
      checks,
    ],
    [
      "Contradictory information",
      r.conflicts.length ? "Contradicted" : "Not observed",
      r.conflicts.length
        ? r.conflicts.map((x: any) => x.tx + " · " + field(x.field)).join(", ")
        : "No conflicts detected between comparable fields.",
      r.conflicts,
    ],
    [
      "Missing evidence",
      req.length || r.unresolvedRecords.length || r.undated.length
        ? "Unresolved"
        : "Not observed",
      req.length +
        " recommended checks · " +
        r.undated.length +
        " unordered records · " +
        r.unresolvedRecords.length +
        " unbound transactions.",
      r.unresolvedRecords,
    ],
    [
      "Authorization requirements",
      r.incidents.length ? "Unresolved" : "Not applicable",
      "A session record alone cannot verify consent. Confirm scope before requesting records.",
      r.incidents.map((x: any) => x.factors),
    ],
    [
      "Alternative explanations",
      r.incidents.length ? "Unresolved" : "Not applicable",
      "Review legitimate payments, capture errors and shared services before attribution.",
      r.assessment,
    ],
    ["Investigation limitations", "Review required", limitations, r.stages],
  ];
  return (
    <>
      {entries.map(([name, status, why, details]: any) => (
        <details key={name}>
          <summary>
            <span>{name}</span>
            <Tag
              tone={
                status === "Verified"
                  ? "good"
                  : status === "Contradicted"
                    ? "danger"
                    : status === "Unresolved"
                      ? "warn"
                      : "neutral"
              }
            >
              {status}
            </Tag>
          </summary>
          <p>{why}</p>
          {name === "Evidence integrity" && (
            <p>
              Hashes cover supplied text or image bytes. Original collection and
              chain of custody have not been independently established.
            </p>
          )}
          <Tech value={details} />
        </details>
      ))}
      <h2 className="subhead">Recommended evidence requests</h2>
      <p>Track requests locally. Nothing is sent to third parties.</p>
      {req.length ? (
        req.map((t: any) => (
          <div key={t.id} className="row">
            <div>
              <b>
                {t.tx} · {t.text}
              </b>
              <p>{t.reason}</p>
            </div>
            <button
              className="light"
              onClick={() =>
                update({
                  ...q,
                  tasks: {
                    ...q.tasks,
                    [t.id]:
                      q.tasks[t.id] === "Pending" ? "Reviewed" : "Pending",
                  },
                })
              }
            >
              {q.tasks[t.id] === "Pending"
                ? "Mark reviewed"
                : q.tasks[t.id] === "Reviewed"
                  ? "Reopen request"
                  : "Track request"}
            </button>
          </div>
        ))
      ) : (
        <p>No additional request was generated.</p>
      )}
    </>
  );
}
export function Report({ q }: { q: Inquiry }) {
  const r = q.analysis,
    [appendix, A] = useState<any>(),
    [err, E] = useState("");
  const total = money(r.reportedTotals),
    f = findings(r),
    disputed = r.incidents.filter((c: any) => c.trigger.length);
  const connected = r.links.filter((e: any) => e.method === "Shared recipient");
  const sections = [
    [
      "Executive summary",
      disputed.length +
        " disputed transactions identified across " +
        q.items.length +
        " artifacts. " +
        r.conflicts.length +
        " conflicting fields require review.",
    ],
    [
      "Reported disputed exposure",
      total === "—"
        ? "No qualifying amount recorded."
        : total +
          " · Settled disputes counted once per transaction ID. This amount is not verified loss.",
    ],
    [
      "Important patterns",
      ...f.map(
        ({ row, name }: any) =>
          row.id + " · " + name + " — " + messages[name][2],
      ),
    ],
    [
      "Connected incidents",
      ...connected.map(
        (e: any) =>
          e.source +
          " and " +
          e.target +
          " share destination " +
          e.key +
          ". Shared ownership is unconfirmed.",
      ),
    ],
    ...r.incidents.map((c: any) => [
      c.tx + " · " + (c.reportedExposure || c.qualification),
      c.immediate,
      c.mechanism,
      "Supporting records · " +
        [
          c.record,
          ...c.factors.newDeviceReports,
          ...c.factors.precedingRequests,
        ].join(", "),
      ...c.conflicts.map(
        (x: any) =>
          "Conflicting " +
          x.field +
          " · " +
          (x.values?.join(" versus ") || x.records.join(", ")),
      ),
      ...c.hypotheses.slice(0, 2).map((h: any) => h.limit),
    ]),
    [
      "Unresolved questions and recommended actions",
      ...requests(q).map((t: any) => t.tx + " · " + t.text + " " + t.reason),
    ],
    [
      "Verification",
      r.integrity.filter((v: any) => v.state === "Match").length +
        " of " +
        r.integrity.length +
        " matching references. " +
        r.integrity.filter((v: any) => v.state === "Mismatch").length +
        " mismatches.",
    ],
    [
      "Response recommendations",
      ...derive([q]).responses.map(
        (v) => v.action + " · " + v.reason + " · " + v.authorization,
      ),
    ],
    ["Limitations", limitations],
  ];
  const heading = title(q) + " · " + q.id + (" · " + source(q));
  const reportText =
    heading +
    "\n\n" +
    sections
      .map(
        ([name, ...lines]) =>
          name + "\n" + (lines.length ? lines.join("\n") : "None identified."),
      )
      .join("\n\n");
  async function inspect() {
    try {
      const data = await (await fetch("/api/catalog")).json();
      const ids = new Set([
        ...r.rows.flatMap((v: any) => v.rules.map((k: any) => k.pattern)),
        ...r.fanIn.map((k: any) => k.pattern),
      ]);
      A({
        investigation: q.id,
        workbook: data.hash,
        engine: data.engine,
        sources: data.patterns.filter((p: any) => ids.has(p["Pattern ID"])),
        implementation: [
          "backend/raw.py",
          "backend/language.py",
          "backend/rules.py",
        ],
        validation:
          "Evidence checks only. Workbook assertions are separate in the Technical Laboratory.",
        ...r,
      });
    } catch {
      E("Unable to load source references. Try again.");
    }
  }
  return (
    <>
      <div className="bar">
        <h2>Investigation report</h2>
        <button
          className="mainbtn"
          onClick={() =>
            download(q.id + ".txt", reportText, "text/plain;charset=utf-8")
          }
        >
          Export report
        </button>
      </div>
      <p>{heading}</p>
      {sections.map(([name, ...lines], i) => (
        <div className="reportsection" key={i}>
          <h3>{name}</h3>
          {lines.length ? (
            lines.map((v: string, j: number) => <p key={j}>{v}</p>)
          ) : (
            <p>None identified.</p>
          )}
        </div>
      ))}
      <button className="light" onClick={inspect}>
        Technical appendix
      </button>
      {err && <p role="alert">{err}</p>}
      {appendix && (
        <Drawer title="Technical appendix" close={() => A(null)}>
          <button
            className="light"
            onClick={() =>
              download(
                q.id + "-appendix.json",
                JSON.stringify(appendix, null, 2),
              )
            }
          >
            Export appendix
          </button>
          {Object.entries(appendix).map(([k, v]) => (
            <Tech key={k} name={field(k)} value={v} />
          ))}
        </Drawer>
      )}
    </>
  );
}
