import React, { useEffect, useState, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Maximize,
  Minimize,
  Play,
  Pause,
  StepForward,
  StepBack,
  LayoutGrid,
  X,
  Pencil,
  FileSearch,
} from "lucide-react";
import * as G from "./Figures";
import { derive } from "./intel";
import { views, groups, groupNames } from "./Explore";
import { requests, analyze, formatError } from "./inquiries";
import { view, same, validate } from "./scenarios";
import "./workspace.css";
const figs = [
  G.CrossIncidentNetwork3D,
  G.FinancialFlowGraph3D,
  G.ThreatIntelligenceConstellation,
  G.EvidenceFragmentVisualizer,
  G.PatternDecisionTree,
  G.IncidentTimeline3D,
  G.RootCauseHypothesisTree,
  G.ContradictionComparison,
  G.ForensicProvenanceTree,
  G.BehaviouralScatterPlot3D,
  G.AlgorithmExecutionVisualizer,
  G.ThreatResponseMap,
  G.IntelligenceUpdateReplay,
  G.FinancialSankeyDiagram,
  G.MissingEvidenceVisualizer,
  G.CounterfactualComparison,
];
function changeset(old: any[], now: any[]) {
  const calc = (cases: any[]) => {
    const d = derive(cases);
    return {
      Artifacts: cases.flatMap((q) => q.items.map((x: any) => x.text)),
      Signals: d.signals.map((x) => x.signal),
      Connections: d.shared.map(([k]) => k),
      Payments: d.flows.map((f) => [f.tx, f.from, f.to, f.amount]),
      Exposure: d.exposure,
      Chronology: d.events.map((e) => [e.ref, e.time]),
      Hypotheses: cases.flatMap(
        (q) =>
          q.analysis?.incidents.map((x: any) => [
            x.tx,
            x.mechanism,
            x.immediate,
          ]) || [],
      ),
      Conflicts: d.conflicts,
      Integrity: cases.flatMap(
        (q) => q.analysis?.integrity.map((x: any) => [x.id, x.state]) || [],
      ),
      Actions: d.responses.map((r) => r.action),
      Rules: cases.flatMap(
        (q) =>
          q.analysis?.discovery?.map((r: any) => [
            r.pattern,
            r.status,
            r.actual,
          ]) ||
          q.sc?.run?.actual ||
          [],
      ),
    };
  };
  const a: any = calc(old),
    b: any = calc(now);
  return Object.keys(a)
    .sort((k) => (k === "Artifacts" ? 1 : 0))
    .filter((k) => !same(a[k], b[k]))
    .map((k) => ({ id: k, label: k, data: { before: a[k], after: b[k] } }));
}
function Edit({ cases, apply }: any) {
  const [idx, I] = useState(0),
    [draft, D] = useState<any[]>(cases.map((q: any) => q.items)),
    [omit, O] = useState<string[]>([]),
    [busy, B] = useState(false),
    [err, E] = useState("");
  const q = cases[idx];
  async function submit() {
    B(true);
    E("");
    try {
      const result = [...cases];
      for (const [i, c] of cases.entries()) {
        const items = draft[i].filter(
          (_: any, j: number) => !omit.includes(i + "-" + j),
        );
        if (same(items, c.items)) continue;
        const errors = validate({ ...c, items, sc: { custom: true } });
        if (errors.length) throw Error(errors.join(" "));
        result[i] = { ...c, items, analysis: await analyze(items) };
      }
      apply(result);
    } catch (e) {
      E(formatError(e));
    } finally {
      B(false);
    }
  }
  return (
    <>
      <h3>Test a change</h3>
      <p>
        Temporary copy · the stored original and its reference digests stay
        intact.
      </p>
      <div className="tabs">
        {cases.map((a: any, i: number) => (
          <button key={i} aria-pressed={i === idx} onClick={() => I(i)}>
            {a.title}
          </button>
        ))}
      </div>
      {draft[idx].map((x: any, j: number) => {
        const key = idx + "-" + j,
          excluded = omit.includes(key);
        const change = (text: string) =>
          D(
            draft.map((v, i) =>
              i === idx
                ? v.map((a: any, k: number) => (k === j ? { ...a, text } : a))
                : v,
            ),
          );
        return (
          <div className="editRow" key={key}>
            <label>
              <input
                type="checkbox"
                checked={!excluded}
                onChange={() =>
                  O(excluded ? omit.filter((k) => k !== key) : [...omit, key])
                }
              />{" "}
              {j + 1} · {x.kind}
            </label>
            {["Statement", "Transaction", "Receipt"].includes(x.kind) && (
              <div className="editTokens">
                {Array.from(
                  x.text.matchAll(
                    /(?:tx|to|from)=\S+|INR [\d,.]+|^\d{4}-\d\d-\d\dT\S+/g,
                  ),
                ).map((m: any, l) => {
                  const token = m[0],
                    date = token.includes("T") && /^\d/.test(token),
                    amount = token.startsWith("INR "),
                    prefix = date
                      ? ""
                      : amount
                        ? "INR "
                        : token.split("=")[0] + "=",
                    v = token.slice(prefix.length);
                  return (
                    <label key={l}>
                      {date
                        ? "Local time " + token.slice(19)
                        : amount
                          ? "Amount (INR)"
                          : (
                              {
                                tx: "Transaction ID",
                                from: "Payer",
                                to: "Recipient",
                              } as any
                            )[prefix.slice(0, -1)]}
                      <input
                        disabled={excluded || busy}
                        type={
                          date ? "datetime-local" : amount ? "number" : "text"
                        }
                        step={date ? 1 : "any"}
                        value={date ? v.slice(0, 19) : v.replaceAll(",", "")}
                        onChange={(ev) => {
                          const a = ev.target.value;
                          change(
                            x.text.slice(0, m.index) +
                              prefix +
                              (date
                                ? a +
                                  (a.length === 16 ? ":00" : "") +
                                  token.slice(19)
                                : a) +
                              x.text.slice(m.index + token.length),
                          );
                        }}
                      />
                    </label>
                  );
                })}
              </div>
            )}
            <textarea
              disabled={excluded || busy}
              aria-label={"Record " + (j + 1)}
              value={x.text}
              onChange={(e) => change(e.target.value)}
              rows={4}
            />
          </div>
        );
      })}
      {err && <p role="alert">{err}</p>}
      <button
        onClick={() =>
          D(
            draft.map((v, i) =>
              i === idx
                ? [
                    ...v,
                    {
                      text: "",
                      kind: "Receipt",
                      reference: "",
                      manual: "",
                      image: "",
                    },
                  ]
                : v,
            ),
          )
        }
      >
        Add receipt
      </button>
      <div className="applyBar">
        <button disabled={busy} onClick={submit}>
          {busy ? "Recalculating…" : "Recalculate evidence"}
        </button>
      </div>
    </>
  );
}
export default function Workspace({
  initial,
  cases: original,
  close,
  open,
  ioc,
  focus,
}: any) {
  const [cases, A] = useState<any[]>(original),
    [mode, M] = useState(initial),
    [menu, N] = useState(false),
    [inspect, S] = useState<any>(null),
    [index, I] = useState(0),
    [playing, P] = useState(false),
    [speed, V] = useState(1),
    [flat, F] = useState(false),
    [full, U] = useState(false),
    [method, T] = useState("BFS"),
    [root, R] = useState(""),
    [mobile, D] = useState(innerWidth < 720);
  const ref = useRef<HTMLDialogElement>(null);
  const d = useMemo(() => derive(cases, ioc), [cases, ioc]),
    book = cases[0]?.sc?.c;
  const before = useMemo(
    () =>
      cases === original
        ? original.map((q: any) => {
            const p = q.history?.at(-1);
            if (p) return { ...q, ...p };
            if (q.sc?.custom && q.sc.base)
              return q.sc.c
                ? { ...q, sc: { ...q.sc, run: q.sc.base } }
                : { ...q, items: q.sc.original, analysis: q.sc.base };
            return q;
          })
        : original,
    [cases, original],
  );
  const changes = useMemo(() => changeset(before, cases), [before, cases]);
  const rules = G.rules(cases);
  const incidents = cases.flatMap((q: any) => {
    if (q.sc?.c) {
      const r = q.sc.run,
        c = r.analysis.cause;
      return [
        {
          tx: r.id,
          trigger: [c.observation],
          immediate: c.immediate,
          mechanism: c.suspected,
          factors: c.contributingFactors,
          conflicts: [],
          next: c.needed || [],
          hypotheses: (c.evidenceReview || []).map((v: any) => ({
            ...v,
            name: v.hypothesis,
          })),
        },
      ];
    }
    return q.analysis.incidents.map((x: any) => ({
      ...x,
      rows: q.analysis.rows,
    }));
  });
  incidents.sort(
    (a, b) =>
      b.conflicts.length - a.conflicts.length ||
      b.trigger.length - a.trigger.length,
  );
  const hashes = cases.flatMap(
    (q: any) =>
      q.analysis?.integrity.map((x: any, i: number) => ({
        ...x,
        kind: q.items[i].kind,
        rows: q.analysis.rows.filter((r: any) => r.artifact === x.id),
      })) || [],
  );
  const gaps = cases.flatMap(requests);
  const route =
    d.routes.find((v) => v.root === root) ||
    [...d.routes].sort((a, b) => b.bfs.order.length - a.bfs.order.length)[0];
  const trace = cases.flatMap(
    (q: any) =>
      q.sc?.run?.trace ||
      q.analysis?.stages.map((s: any) => ({
        stage: s.name,
        method: s.method,
        output: Object.fromEntries(
          s.output.map((k: string) => [k, q.analysis[k]]),
        ),
      })) ||
      [],
  );
  const options = book
    ? ["Execution"]
    : [
        "BFS",
        "DFS",
        "Entity join",
        "Deviation",
        "Time order",
        "Hypotheses",
        "SHA-256",
        "Execution",
      ];
  const alg = book ? "Execution" : method;
  const data: any =
    alg === "Execution"
      ? trace
      : alg === "Entity join"
        ? d.shared.map(([key, v]) => ({
            key,
            compared: v.map((x) => [x.id, x.row.id, x.value]),
            method: "Exact attribute match · verify independence",
          }))
        : alg === "Deviation"
          ? cases.flatMap(
              (q) =>
                q.analysis.discovery?.filter(
                  (x: any) => x.pattern === "P-068",
                ) || [],
            )
          : alg === "Time order"
            ? cases.flatMap((q) =>
                q.analysis.ordered.map((x: any) => ({
                  ...x,
                  times: [x.source, x.target].map(
                    (id) => q.analysis.rows.find((r: any) => r.id === id)?.utc,
                  ),
                })),
              )
            : alg === "SHA-256"
              ? hashes
              : alg === "Hypotheses"
                ? incidents.flatMap((x: any) => x.hypotheses)
                : route?.[alg.toLowerCase()]?.steps || [];
  const seqs: any = [
    cases,
    d.flows.filter((x) => x.time),
    d.observations,
    [...d.events].sort(
      (a, b) =>
        b.row.signals.length - a.row.signals.length ||
        String(a.time).localeCompare(String(b.time)),
    ),
    rules,
    d.events.filter((x) => x.time),
    incidents,
    d.conflicts,
    hashes,
    d.history,
    data,
    d.responses,
    changes,
    d.flows,
    gaps,
    changes,
  ];
  const sequence = seqs[mode].map((v: any, i: number) => ({
    id:
      mode === 2
        ? v.value
        : mode === 11
          ? "r" + i
          : v.ref || v.id || v.tx || String(i),
    label:
      v.label ||
      v.stage ||
      v.current ||
      v.key ||
      v.tx ||
      v.name ||
      v.value ||
      v.action ||
      v.text ||
      v.title ||
      v.row?.kind ||
      v.kind ||
      v.pattern ||
      "Record " + (i + 1),
    data: v.data || v,
  }));
  const current = sequence[index] || sequence[0],
    active = current?.id;
  const select = (x: any) => {
    P(false);
    S(x);
  };
  const jump = (i: number) => {
    I(i);
    P(false);
  };
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    const change = () => D(innerWidth < 720),
      fs = () => U(!!document.fullscreenElement);
    window.addEventListener("resize", change);
    document.addEventListener("fullscreenchange", fs);
    return () => {
      el.close();
      window.removeEventListener("resize", change);
      document.removeEventListener("fullscreenchange", fs);
    };
  }, []);
  useEffect(() => {
    if (focus) {
      const k = rules.findIndex(
        (r) => r.name === focus.name && r.data.id === focus.row?.id,
      );
      if (k >= 0) I(k);
    }
  }, []);
  useEffect(() => {
    if (!playing) return;
    const h = setInterval(() => {
      if (document.hidden) return;
      if (index + 1 >= sequence.length) P(false);
      else I(index + 1);
    }, 1550 / speed);
    return () => clearInterval(h);
  }, [index, playing, speed, sequence.length]);
  function change(i: number) {
    M(i);
    jump(0);
    N(false);
    S(null);
  }
  const Figure = figs[mode],
    props = {
      before,
      d,
      cases,
      active,
      index,
      select,
      flat,
      setFlat: F,
      mobile,
      rules,
      incidents,
      hashes,
      sequence,
      jump,
      changes,
      gaps,
    };
  const context = inspect?.data;
  const id = context?.id || context?.ref?.split("/")[0];
  const q = cases.find((x) => x.id === id);
  const key = mode + ":" + (cases !== original) + (mode === 6 ? index : "");
  const message = !sequence.length
    ? [12, 15].includes(mode)
      ? "No changed results yet. Edit evidence to compare a temporary run."
      : "No applicable records. Try another view or add evidence."
    : null;
  return createPortal(
    <dialog
      className="theatre"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (inspect) S(null);
        else if (menu) N(false);
        else close();
      }}
    >
      <div className={"cinema " + (full ? "immersive" : "")} data-view={mode}>
        <div className="theatreHead">
          <button title="Back" onClick={close}>
            <ArrowLeft />
          </button>
          <div>
            <small>
              {cases !== original
                ? "Counterfactual · temporary"
                : "RE:TRACE / Analysis"}
            </small>
            <strong>{views[mode]}</strong>
          </div>
          <button aria-label="Analysis views" onClick={() => N(!menu)}>
            <LayoutGrid />
            <span>Views</span>
          </button>
          {!book && (
            <button
              aria-label="Edit evidence"
              onClick={() => select({ edit: true })}
            >
              <Pencil />
              <span>Edit evidence</span>
            </button>
          )}
          <button
            aria-label="Fullscreen"
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else await document.documentElement.requestFullscreen();
              } catch {
                U(!full);
              }
            }}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
        </div>
        {mode === 10 && (
          <div className="tabs">
            {options.map((k) => (
              <button
                key={k}
                aria-pressed={alg === k}
                onClick={() => {
                  T(k);
                  jump(0);
                }}
              >
                {k}
              </button>
            ))}
            {["DFS", "BFS"].includes(alg) && (
              <select
                aria-label="Traversal start"
                value={route?.root}
                onChange={(e) => {
                  R(e.target.value);
                  jump(0);
                }}
              >
                {d.routes.map((r) => (
                  <option key={r.root}>{r.root}</option>
                ))}
              </select>
            )}
          </div>
        )}
        <div className="viewport" key={key}>
          {message ? (
            <div className="emptyFig">{message}</div>
          ) : (
            <Figure {...props} />
          )}
        </div>
        {cases !== original && (
          <div className="revisionBar">
            <button
              onClick={() => {
                A(original);
                jump(0);
              }}
            >
              Restore original
            </button>
            <button onClick={() => change(15)}>
              {changes.length} changed outputs · Compare
            </button>
          </div>
        )}
        <div className="transport">
          <div className="controls">
            <button
              title="Previous"
              onClick={() => jump(Math.max(0, index - 1))}
            >
              <StepBack />
            </button>
            <button
              title={playing ? "Pause" : "Play"}
              onClick={() => {
                if (index >= sequence.length - 1) I(0);
                P(!playing);
              }}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <button
              title="Next"
              onClick={() => jump(Math.min(sequence.length - 1, index + 1))}
            >
              <StepForward />
            </button>
            <button onClick={() => V(speed === 1 ? 2 : speed === 2 ? 0.5 : 1)}>
              {speed}×
            </button>
          </div>
          {current && (
            <>
              <input
                type="range"
                aria-label="Step"
                min={0}
                max={sequence.length - 1}
                value={index}
                onChange={(e) => jump(+e.target.value)}
              />
              <button className="current" onClick={() => select(current)}>
                <FileSearch />
                {index + 1}/{sequence.length} · {current.label}{" "}
                {current.data?.time?.slice(11, 19)}{" "}
                {current.data?.amount ? G.cash(current.data) : ""}
              </button>
            </>
          )}
        </div>
        {menu && (
          <div className="veil" onClick={() => N(false)}>
            <div className="picker" onClick={(e) => e.stopPropagation()}>
              {groups.map((group, i) => (
                <div key={i}>
                  <h3>{groupNames[i]}</h3>
                  {group
                    .filter((j) => !book || [4, 6, 10, 12, 15].includes(j))
                    .map((j) => (
                      <button
                        key={j}
                        aria-pressed={j === mode}
                        onClick={() => change(j)}
                      >
                        {views[j]}
                      </button>
                    ))}
                </div>
              ))}
              <button onClick={() => N(false)}>Close</button>
            </div>
          </div>
        )}
        {inspect && (
          <div className="veil" onClick={() => S(null)}>
            <div className="evidencePanel" onClick={(e) => e.stopPropagation()}>
              <button title="Close details" onClick={() => S(null)}>
                <X />
              </button>
              {inspect.edit ? (
                <Edit
                  cases={cases}
                  apply={(next: any) => {
                    A(next);
                    S(null);
                    jump(0);
                  }}
                />
              ) : (
                <>
                  <h3>{inspect.label}</h3>
                  {context?.text && (
                    <div className="sourceText">{context.text}</div>
                  )}
                  {q && open && cases === original && (
                    <button
                      onClick={() => {
                        close();
                        open(q);
                      }}
                    >
                      Open investigation
                    </button>
                  )}
                  {Object.entries(context || {})
                    .filter(
                      ([k, v]) => v != null && k !== "trace" && k !== "text",
                    )
                    .slice(0, 24)
                    .map(([k, v]) => (
                      <div className="attr" key={k}>
                        <b>{k}</b>
                        {view(v).slice(0, 400)}
                      </div>
                    ))}
                  <details>
                    <summary>Technical details</summary>
                    <pre>{JSON.stringify(context, null, 2)}</pre>
                  </details>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
