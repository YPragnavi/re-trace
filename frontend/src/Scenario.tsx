import { Explore } from "./Explore";
import React, { useState, useEffect } from "react";
import {
  change,
  validate,
  values,
  friendly,
  source,
  view,
  same,
  execute,
} from "./scenarios";
import { empty, download, formatError, money } from "./inquiries";
import { Tech, Tag, Drawer } from "./ui";
import Submit from "./Submit";

function Form({ f, set, peers }: any) {
  const data = values(f);
  function patch(k: string, x: any) {
    set(
      f.observations
        ? { ...f, observations: { ...data, [k]: x } }
        : { ...f, [k]: x },
    );
  }
  return (
    <div className="extracted">
      {Array.from(
        new Set<string>([...Object.keys(data), ...peers.flatMap(Object.keys)]),
      ).map((k) => {
        const x = data[k],
          options = peers.map((p: any) => p[k]).filter((v: any) => v != null),
          type = typeof (x ?? options[0]),
          put = (v: any) => patch(k, v);
        if (k === "edges" && f.pattern_id === "P-081" && typeof x === "string")
          return (
            <div key={k} className="full">
              {x.split(",").map((edge, i, arr) => {
                const parts = edge.split(/[>@]/);
                return (
                  <div className="extracted" key={i}>
                    {["From", "To", "Time"].map((t, j) => (
                      <label key={t}>
                        {t} · {i + 1}
                        <input
                          type={j === 2 ? "time" : "text"}
                          value={parts[j] === "unknown" ? "" : parts[j] || ""}
                          onChange={(e) => {
                            parts[j] = e.target.value;
                            arr[i] = parts[0] + ">" + parts[1] + "@" + parts[2];
                            put(arr.join(","));
                          }}
                        />
                      </label>
                    ))}
                  </div>
                );
              })}
            </div>
          );
        return (
          <label key={k}>
            {friendly(k)}
            {type === "boolean" ? (
              <select
                value={x == null ? "" : String(x)}
                onChange={(e) =>
                  put(e.target.value === "" ? null : e.target.value === "true")
                }
              >
                <option value="">Unavailable</option>
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            ) : type === "number" ? (
              <input
                type="number"
                step="any"
                value={x ?? ""}
                onChange={(e) =>
                  put(e.target.value === "" ? null : e.target.valueAsNumber)
                }
              />
            ) : k === "scenario_text" || k.includes("text") ? (
              <textarea
                rows={4}
                value={x ?? ""}
                onChange={(e) => put(e.target.value)}
              />
            ) : (
              <>
                <input
                  list={"list-" + k}
                  value={x ?? ""}
                  placeholder="Unavailable"
                  onChange={(e) => put(e.target.value)}
                />
                <datalist id={"list-" + k}>
                  {Array.from(new Set<string>(options)).map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </datalist>
              </>
            )}
            {["payers", "recipients"].includes(k) && (
              <p>Separate accounts with commas.</p>
            )}
          </label>
        );
      })}
    </div>
  );
}
function RawFields({ items, set }: any) {
  const [idx, I] = useState(0),
    a = items[idx];
  useEffect(() => {
    if (idx >= items.length) I(0);
  }, [items.length]);
  if (!a) return <p>Add at least one artifact.</p>;
  const matches = [
    ...a.text.matchAll(
      /^\d{4}-\d\d-\d\dT\S+|(?:user|sender|session|device|new_device|result|tx|from|to|status|disputed)=\S+|(?:INR|USD) [\d,.]+|https?:\/\/\S+/g,
    ),
  ];
  const replace = (m: any, x: string) =>
    set(
      items.map((b: any, i: number) =>
        i !== idx
          ? b
          : {
              ...a,
              text:
                a.text.slice(0, m.index) +
                x +
                a.text.slice(m.index + m[0].length),
            },
      ),
    );
  return (
    <>
      <label>
        Artifact
        <select value={idx} onChange={(e) => I(+e.target.value)}>
          {items.map((b: any, i: number) => (
            <option key={i} value={i}>
              {i + 1} · {b.kind} · {b.text.slice(0, 52)}
            </option>
          ))}
        </select>
      </label>
      <div className="extracted">
        {matches.map((m, i) => {
          const t = m[0],
            date = /^\d{4}-/.test(t),
            amount = /^(INR|USD) /.test(t),
            key = date
              ? "Timestamp"
              : amount
                ? "Amount"
                : t.startsWith("http")
                  ? "URL"
                  : t.split("=")[0],
            prefix = amount
              ? t.slice(0, 4)
              : date || key === "URL"
                ? ""
                : key + "=",
            v = t.slice(prefix.length),
            opts = ["new_device", "disputed"].includes(key)
              ? ["true", "false"]
              : key === "status"
                ? ["settled", "pending", "failed"]
                : key === "result"
                  ? ["success", "failure"]
                  : null;
          return (
            <label key={i}>
              {(
                {
                  to: "Recipient account",
                  tx: "Transaction ID",
                  from: "Sender account",
                } as any
              )[key] || friendly(key)}
              {date ? " · " + t.slice(19) : ""}
              {opts ? (
                <select
                  value={v}
                  onChange={(e) => replace(m, prefix + e.target.value)}
                >
                  {opts.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <input
                  type={date ? "datetime-local" : amount ? "number" : "text"}
                  step={date ? 1 : "any"}
                  value={
                    date ? v.slice(0, 19) : amount ? v.replaceAll(",", "") : v
                  }
                  onChange={(e) => {
                    const z = e.target.value;
                    replace(
                      m,
                      prefix +
                        (date
                          ? (z.length === 16 ? z + ":00" : z) + v.slice(19)
                          : z),
                    );
                  }}
                />
              )}
            </label>
          );
        })}
      </div>
      <label>
        Original record text
        <textarea
          rows={4}
          value={a.text}
          onChange={(e) =>
            set(
              items.map((b: any, i: number) =>
                idx === i ? { ...b, text: e.target.value } : b,
              ),
            )
          }
        />
      </label>
      <p>
        Changing text retains the original digest. Use Edit evidence to supply
        an independent reference or remove a record. Add a receipt to test
        contradictory evidence.
      </p>
    </>
  );
}
function Snapshot({ data }: any) {
  return (
    <>
      {Object.entries(data || {}).map(([k, v]) => (
        <div key={k} className="row">
          <b>{friendly(k)}</b>
          <div>{view(v) || "—"}</div>
        </div>
      ))}
    </>
  );
}
function project(r: any): any {
  if (r.actual !== undefined)
    return {
      Finding: r.actual?.decision || r.status,
      Conditions: r.analysis.conditions,
      Calculations: r.analysis.calculations,
      Relationships: r.analysis.edges,
      Timeline: r.analysis.timeline,
      Hypothesis: r.analysis.cause.suspected,
      Exposure: r.analysis.cause.financialImpact,
      Output: r.actual,
    };
  return {
    Finding: r.rows.flatMap((a: any) =>
      a.signals.map((x: string) => a.id + " " + x),
    ),
    Relationships: [
      ...r.links,
      ...r.ordered.map((l: any) => ({
        ...l,
        method: "UTC order and matched identifier",
      })),
      ...r.rows
        .filter((x: any) => x.fields.tx && x.fields.to)
        .map((x: any) => ({
          source: x.id,
          target: x.fields.to,
          key: x.fields.tx,
          method: "Recorded destination",
        })),
    ],
    Timeline: r.timeline.map((t: any) => [t.id, t.utc]),
    Hypothesis: r.incidents.map((x: any) => [x.tx, x.mechanism, x.immediate]),
    Contradictions: r.conflicts,
    Exposure: r.reportedTotals,
    Integrity: r.integrity.map((x: any) => [x.id, x.state]),
    Concepts: r.comparisons,
    Requests: r.incidents.map((x: any) => x.next),
  };
}
function describe(x: any) {
  return { kind: x.kind, text: x.text, note: x.manual, reference: x.reference };
}
function Compare({ q }: any) {
  const s = q.sc,
    b = project(s.base),
    a = project(s.run),
    before = s.c ? values(s.original) : s.original.map(describe),
    after = s.c ? values(s.input) : q.items.map(describe);
  const fields = [
    ...new Set([...Object.keys(before), ...Object.keys(after)]),
  ].filter((k) => !same(before[k], after[k]));
  const keys = Object.keys(b).filter((k) => !same(a[k], b[k]));
  function pair(k: string, x: any, y: any) {
    return (
      <div key={k} className="hyp">
        <b>{k}</b>
        <p>Original · {view(x) || "None"}</p>
        <p>Updated · {view(y) || "None"}</p>
      </div>
    );
  }
  return (
    <>
      <h3>Edited inputs</h3>
      {fields.map((k) =>
        pair(s.c ? friendly(k) : "Record " + (+k + 1), before[k], after[k]),
      )}
      <h3>
        {same(a.Finding, b.Finding) ? "Finding unchanged" : "Finding changed"}
      </h3>
      {pair("Finding", b.Finding, a.Finding)}
      <p>
        {s.c
          ? s.run.analysis.method +
            " · " +
            (view(a.Conditions) ||
              view(a.Calculations) ||
              s.run.analysis.cause.immediate)
          : "The engine matches identifiers and orders events in UTC. Only qualifying settled disputes contribute to exposure."}
      </p>
      {same(a.Finding, b.Finding) && (
        <p>
          {same(a.Conditions, b.Conditions) &&
          same(a.Calculations, b.Calculations)
            ? "No recorded decision condition or calculation changed. The edits did not change the returned decision for this input."
            : "The updated checks still lead to the same decision. Review the changed values below."}
        </p>
      )}
      {!s.c &&
        s.run.incidents.map((incident: any) => {
          const old = s.base.incidents.find((x: any) => x.tx === incident.tx);
          if (!old || same(old, incident)) return null;
          const paths = incident.paths.length,
            prev = old.paths.length;
          return (
            <div className="hyp" key={incident.tx}>
              <b>
                {incident.tx} ·{" "}
                {incident.conflicts.length > old.conflicts.length
                  ? "New contradiction"
                  : paths < prev
                    ? "Fewer supporting paths"
                    : paths > prev
                      ? "Additional supporting paths"
                      : incident.mechanism === old.mechanism
                        ? "Explanation unchanged"
                        : "Explanation revised"}
              </b>
              <p>
                {prev} → {paths} ordered paths · {old.conflicts.length} →{" "}
                {incident.conflicts.length} conflicts
              </p>
              {incident.mechanism}
            </div>
          );
        })}
      {keys
        .filter((k) => k !== "Finding" && k !== "Relationships")
        .map((k) => pair(k, b[k], a[k]))}
      {["Removed", "Added"].map((word, i) =>
        (i ? a : b).Relationships.filter(
          (e: any) => !(i ? b : a).Relationships.some((v: any) => same(e, v)),
        ).map((e: any, j: number) => (
          <details key={word + j}>
            <summary>
              {word} · {view(e)}
            </summary>
            <p>
              {e.method || s.run.analysis.method} ·{" "}
              {word === "Removed"
                ? "The updated records no longer return this link."
                : "The revised records now return this link."}
            </p>
            {fields
              .filter(
                (k) =>
                  s.c ||
                  [e.source, e.target].some((id) =>
                    String(id).startsWith(
                      "E" + String(+k + 1).padStart(2, "0") + ".",
                    ),
                  ),
              )
              .map((k) =>
                pair(
                  s.c ? friendly(k) : "Record " + (+k + 1),
                  before[k],
                  after[k],
                ),
              )}
          </details>
        )),
      )}
      <p>
        Record numbers follow input order. Removing a record renumbers later
        fragments. A changed explanation is not proof of cause.
      </p>
    </>
  );
}
export function ScenarioBar({ q, update }: any) {
  const [show, S] = useState(false),
    s = q.sc;
  return (
    <div className="bar">
      <Tag>{source(q)}</Tag>
      <div className="actions">
        {q.step > 0 && (
          <button
            onClick={() =>
              update({ ...q, step: 0, sc: { ...s, editing: true } })
            }
          >
            Customize Scenario
          </button>
        )}
        {s.custom && s.run && (
          <button className="light" onClick={() => S(true)}>
            Compare Results
          </button>
        )}
      </div>
      {show && (
        <Drawer title="Compare Results" close={() => S(false)}>
          <Compare q={q} />
        </Drawer>
      )}
    </div>
  );
}
export function Editor({ q, update, run }: any) {
  const s = q.sc,
    errors = validate(q),
    input = s.c ? s.input : q.items;
  const [json, J] = useState(""),
    [error, E] = useState(""),
    [quick, H] = useState(false);
  function set(v: any) {
    J("");
    E("");
    H(true);
    update(change(q, v));
  }
  useEffect(() => {
    if (
      !quick ||
      !s.c ||
      !s.custom ||
      errors.length ||
      s.run ||
      !["Fraud", "Feature", "Control"].includes(s.c.Category)
    )
      return;
    const h = setTimeout(() => {
      H(false);
      run(false);
    }, 750);
    return () => clearTimeout(h);
  }, [q, quick]);
  return (
    <>
      <p>{s.note}</p>
      {s.custom && !s.run && (
        <p role="status">
          Inputs changed · Recalculation required before review.
        </p>
      )}
      <div className="actions">
        <button
          className="light"
          onClick={() => update({ ...q, sc: { ...s, editing: !s.editing } })}
        >
          {s.editing ? "Hide controls" : "Customize Scenario"}
        </button>
        <button
          onClick={() => {
            H(false);
            E("");
            J("");
            update({
              ...change(q, s.original),
              id: empty().id,
              items: s.c ? [] : s.original,
            });
          }}
        >
          Reset to Original
        </button>
        {s.custom && (
          <button
            disabled={!!errors.length}
            onClick={() =>
              update({ ...q, id: empty().id, title: q.title + " · Copy" })
            }
          >
            Save as Custom Scenario
          </button>
        )}
      </div>
      {s.editing && (
        <>
          <h3>Customize inputs</h3>
          {s.c && (
            <label>
              Investigation name
              <input
                value={q.title}
                onChange={(e) => update({ ...q, title: e.target.value })}
              />
            </label>
          )}
          {s.c?.input.pattern_id === "P-068" &&
            s.base?.actual?.experimental_multiple &&
            input.observations.historical_median > 0 && (
              <label>
                Explore the amount boundary ·{" "}
                {input.observations.historical_median *
                  s.base.actual.experimental_multiple}
                <input
                  type="range"
                  step="1"
                  min="1"
                  max={Math.min(
                    1e12,
                    Math.ceil(
                      input.observations.historical_median *
                        s.base.actual.experimental_multiple *
                        2,
                    ),
                  )}
                  value={input.observations.observed ?? 1}
                  onChange={(e) =>
                    set({
                      ...input,
                      observations: {
                        ...input.observations,
                        observed: e.target.valueAsNumber,
                      },
                    })
                  }
                />
              </label>
            )}
          {s.c ? (
            <Form f={input} peers={s.peers} set={set} />
          ) : (
            <>
              <RawFields items={input} set={set} />
              <details>
                <summary>Include or exclude supporting evidence</summary>
                {s.original.map((a: any, i: number) => {
                  const j = q.items.findIndex((b: any) =>
                    b.reference ? b.reference === a.reference : same(a, b),
                  );
                  return (
                    <button
                      className="row"
                      key={i}
                      onClick={() => {
                        const n = [...input];
                        if (j < 0) n.splice(Math.min(i, n.length), 0, a);
                        else n.splice(j, 1);
                        set(n);
                      }}
                    >
                      {j < 0 ? "Restore original" : "Exclude"} · {i + 1} ·{" "}
                      {a.kind} · {a.text.slice(0, 36)}
                    </button>
                  );
                })}
              </details>
            </>
          )}
        </>
      )}
      {errors.map((x) => (
        <p role="alert" key={x}>
          {x}
        </p>
      ))}
      {s.c ? (
        !s.editing && <Snapshot data={values(input)} />
      ) : (
        <Submit
          q={q}
          sample={() => {}}
          update={(n: any) =>
            update(
              n.items === q.items
                ? n
                : { ...change(q, n.items), title: n.title },
            )
          }
        />
      )}
      {s.run && (
        <div className="caseLead" aria-live="polite">
          <b>
            {s.c
              ? s.run.actual?.decision || s.run.status
              : money(s.run.reportedTotals) + " · Reported exposure"}
          </b>
          {s.c && <Snapshot data={s.run.analysis.conditions} />}{" "}
          {s.run.actual?.experimental_multiple && (
            <p>
              Ratio {s.run.actual.ratio} · Review at ≥{" "}
              {s.run.actual.experimental_multiple} × baseline
            </p>
          )}
        </div>
      )}
      <details>
        <summary>Technical details</summary>
        {s.c && (
          <Tech name="Workbook row, expected output and source" value={s.c} />
        )}
        <Tech name="Original fixture" value={s.original} />
        <label>
          Advanced JSON editor
          <textarea
            rows={9}
            value={json || JSON.stringify(input, null, 2)}
            onChange={(e) => J(e.target.value)}
          />
        </label>
        <button
          onClick={() => {
            try {
              const v = JSON.parse(json),
                next = change(q, v);
              if (!s.c && !Array.isArray(v))
                throw Error("Supply a list of artifacts.");
              const issues = validate(next);
              if (issues.length) throw Error(issues.join(" "));
              set(v);
            } catch (e) {
              E(formatError(e));
            }
          }}
        >
          Apply JSON
        </button>
        {error && <p role="alert">{error}</p>}
      </details>
    </>
  );
}
export function WorkbookStage({ q }: any) {
  const r = q.sc.run,
    a = r.analysis,
    c = a.cause,
    v = r.actual || {},
    status = r.status;
  const [full, F] = useState(false);
  const edges = a.edges.length ? a.edges : a.relationships;
  const summary = {
    Scenario: q.title,
    Source: source(q),
    Finding: v.decision || status,
    Validation: status,
    Method: a.method,
    Conditions: a.conditions,
    Calculations: a.calculations,
    Relationships: a.edges,
    Hypothesis: c.suspected,
    Alternative: c.alternative,
    Impact: c.financialImpact,
    Needed: c.needed,
    Limitations: a.limitations,
  };
  return (
    <>
      {q.step === 1 ? (
        <>
          {status === "Blocked" && (
            <Tag tone="warn">Blocked · Original evidence unavailable</Tag>
          )}
          <h2>{v.decision || status}</h2>
          <Explore cases={[q]} start={4}>
            View analysis
          </Explore>
          <p>{a.method}</p>
          <Snapshot data={a.conditions} />
          {a.calculations.map((x: any, i: number) => (
            <div className="hyp" key={i}>
              {view(x)}
            </div>
          ))}
          <details>
            <summary>Result details</summary>
            <Snapshot data={v} />
            <Snapshot data={a.fragments} />
          </details>
        </>
      ) : q.step === 2 ? (
        <div className={full ? "graph-full" : ""}>
          <div className="bar">
            <h2>
              {a.edges.length
                ? "Observed connections"
                : "Processing dependencies"}
            </h2>
            <button onClick={() => F(!full)}>
              {full ? "Exit fullscreen" : "Fullscreen"}
            </button>
          </div>
          <p>
            {a.method} · {a.limitations}
          </p>
          {edges.map((e: any, i: number) => (
            <details key={i}>
              <summary>
                {Array.isArray(e) ? e.map(view).join(" → ") : view(e)}
              </summary>
              <p>{a.method}</p>
              <Snapshot data={a.fragments} />
            </details>
          ))}
          {!edges.length && <p>No supported connection returned.</p>}
          <Snapshot data={a.timeline} />
        </div>
      ) : q.step === 3 ? (
        <>
          <h2>{c.observation}</h2>
          <p>{c.immediate}</p>
          <h3>Possible explanation</h3>
          <p>{c.suspected}</p>
          <Snapshot
            data={{
              origin: c.origin,
              support: c.support,
              contradictions: c.contradictions,
              alternative: c.alternative,
              needed: c.needed,
            }}
          />
          <p>{a.limitations}</p>
        </>
      ) : q.step === 4 ? (
        <>
          <h2>{status}</h2>
          <p>
            {q.sc.custom
              ? "Edited inputs are outside workbook acceptance. The returned trace and scenario binding were checked."
              : view(r.assertion)}
          </p>
          <Snapshot data={r.invariants} />
          {r.supplement && (
            <details>
              <summary>Supplemental Synthetic Demonstration</summary>
              <Snapshot data={r.supplement} />
            </details>
          )}
          <p>{view(c.needed)}</p>
        </>
      ) : (
        <>
          <button
            className="mainbtn"
            onClick={() =>
              download(
                q.id + ".txt",
                Object.entries(summary)
                  .map(([k, x]) => k + " · " + view(x))
                  .join("\n\n"),
                "text/plain",
              )
            }
          >
            Export report
          </button>
          <Snapshot data={summary} />
          <button
            onClick={() =>
              download(q.id + ".json", JSON.stringify(q.sc, null, 2))
            }
          >
            Export appendix
          </button>
        </>
      )}
      <Tech value={r} />
    </>
  );
}
