import { Guide, Stage, stages } from "./Guide";
import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import Editor, { loader } from "@monaco-editor/react";
import {
  LayoutDashboard,
  Library,
  FlaskConical,
  ScanSearch,
  Network,
  ShieldCheck,
  ScrollText,
  BookOpen,
  Files,
  Settings,
  Play,
  ChevronRight,
  Database,
  Layers,
  PanelLeft,
  PanelRight,
  Download,
  Search,
  Activity,
  ArrowUpRight,
  RotateCcw,
  GitFork,
} from "lucide-react";
import { PieChart, Pie, Tooltip } from "recharts";
import { Flow, Graph, Bars } from "./Visual";
import { Button } from "./button";
import "./style.css";
import Product from "./Product";
loader.config({ paths: { vs: location.origin + "/vs" } });
const names = [
  "Master Dashboard",
  "Pattern Library",
  "Test Case Explorer",
  "Detection and Pattern Analysis",
  "Evidence Intelligence and Root Cause",
  "Forensic Assurance and Validation",
  "Execution Logs",
  "Source Registry",
  "Investigation Reports",
  "Settings",
];
const icons = [
  LayoutDashboard,
  Library,
  FlaskConical,
  ScanSearch,
  Network,
  ShieldCheck,
  ScrollText,
  BookOpen,
  Files,
  Settings,
];
const phases = [
  ["Fraud", "Control", "Case", "Feature", "Proposal"],
  ["Graph", "AFHE", "NBE"],
  ["Integrity", "Privacy", "Legacy"],
];
const labs = phases.flat();
const fmt = (o: any) => JSON.stringify(o, null, 2);
const pretty = (c: any) => fmt(c.input);
const id = (c: any) => c["Test ID"];
const pid = (c: any) => c["Pattern ID / mapping"];
const phase = (lab: string) => phases.findIndex((a) => a.includes(lab)) + 1;
const sections = [
  "Fixture",
  "Workflow",
  "Evidence",
  "Timeline",
  "Analytics",
  "Root cause",
  "Pattern",
  "Algorithm",
  "Access",
  "Hypotheses",
  "Next evidence",
  "Counter-scenario",
  "Source",
  "Trace",
  "Integrity",
  "Validation",
];
const Badge = ({ s }: any) => (
  <span className={"badge " + s?.split(" ")[0]}>{s || "Pending"}</span>
);
function download(b: any) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([fmt(b)], { type: "application/json" }),
  );
  a.download = "RETRACE-" + b.id + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function Divider({ resize, right = false }: any) {
  return (
    <div
      className="divider"
      onPointerDown={(e) => {
        const x = e.clientX,
          w = (
            right
              ? e.currentTarget.nextElementSibling
              : e.currentTarget.previousElementSibling
          )!.clientWidth;
        document.onpointermove = (ev) =>
          resize(
            Math.max(
              210,
              Math.min(490, w + (ev.clientX - x) * (right ? -1 : 1)),
            ),
          );
        document.onpointerup = () => {
          document.onpointermove = null;
          document.onpointerup = null;
        };
      }}
    />
  );
}
const Raw = React.lazy(() => import("./Raw"));
function App({ d, initial }: any) {
  const [raw, openRaw] = state(false);
  const [guided, openGuide] = state(false);
  const [page, go] = state(0),
    [logs, setLogs] = state<any[]>(initial),
    [lab, L] = state("All"),
    [type, T] = state("All"),
    [query, Q] = state(""),
    [c, C] = state(d.cases[0]),
    [json, J] = state(pretty(c)),
    [tab, S] = state(0),
    [busy, B] = state(false),
    [err, E] = state(""),
    [left, A] = state(255),
    [right, R] = state(290),
    [ev, V] = state(null),
    [detail, D] = state<any>(null),
    [batch, H] = state(0),
    [compact, K] = state(localStorage.compact === "1"),
    [mini, M] = state(false);
  const last = logs[0],
    latest = new Map<string, any>();
  for (const b of logs)
    for (const r of b.results)
      if (r.version === d.engine && r.workbook === d.hash && !latest.has(r.id))
        latest.set(r.id, r);
  const r = latest.get(id(c)),
    actual = r?.actual,
    p = d.patterns.find((a: any) => a["Pattern ID"] === pid(c));
  const work = page >= 2 && page <= 5,
    scope = page >= 3 && page <= 5 ? phases[page - 3] : labs;
  const matches = (s: string) => s.toLowerCase().includes(query.toLowerCase());
  const filtered = d.cases.filter(
    (x: any) =>
      scope.includes(x.Category) &&
      (lab === "All" || lab === x.Category) &&
      (type === "All" || type === x.Type) &&
      matches([id(x), pid(x), x.Scenario, x.Category, x.Endpoint].join(" ")),
  );
  function select(x: any) {
    C(x);
    J(pretty(x));
    V(null);
    E("");
    S(0);
  }
  useEffect(() => {
    if (work && filtered.length && !filtered.includes(c)) select(filtered[0]);
  }, [page, lab, type, query]);
  function nav(i: number, l = "All", item?: any) {
    go(i);
    Q("");
    T("All");
    L(l);
    D(null);
    H(0);
    E("");
    if (item) select(item);
    else if (i >= 2 && i <= 5)
      select(
        d.cases.find((x: any) =>
          l === "All"
            ? i === 2 || phase(x.Category) === i - 2
            : x.Category === l,
        ),
      );
  }
  async function run(scope: string, key = "") {
    B(true);
    E("");
    try {
      const fixture = scope === "case" ? JSON.parse(json) : undefined;
      if (
        scope === "case" &&
        (!fixture || Array.isArray(fixture) || typeof fixture !== "object")
      )
        throw Error("Enter a JSON object");
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope, key, fixture }),
      });
      if (!res.ok) throw Error(await res.text());
      const b = await res.json();
      setLogs([b, ...logs].slice(0, 25));
      H(0);
      V(null);
      if (scope === "case") S(1);
      else nav(6);
    } catch (e) {
      E(String(e));
    } finally {
      B(false);
    }
  }
  const btn = (scope: string, key = "", label = "Run full suite") => (
    <Button disabled={busy} onClick={() => run(scope, key)}>
      <Play size={14} />
      {busy ? "Running…" : label}
    </Button>
  );
  const search = (
    <label className="search">
      <Search size={15} />
      <input
        placeholder="Search ID or keyword"
        value={query}
        onChange={(e) => Q(e.target.value)}
      />
    </label>
  );
  const counts = ["Positive", "Negative", "Edge"].map((name, i) => ({
    name,
    value: d.cases.filter((x: any) => x.Type === name).length,
    fill: ["#007F86", "#3568A8", "#D99A26"][i],
  }));
  const b = logs[batch];
  const display: any = {
    1: ["Execution"],
    2: ["Observed links", "Evidence", "Dependencies", "Synthetic exhibit"],
    3: ["Timeline"],
    4: ["Calculations", "Rule conditions", "What if"],
    5: ["Backward trace", "Root cause"],
    9: ["Hypotheses"],
    10: ["Evidence gaps"],
    11: ["What if", "Boundary tests"],
    13: ["Execution", "Synthetic exhibit"],
    15: ["Decision"],
  };
  const blocks = stages(r)
    .filter((x) => display[tab]?.includes(x.name))
    .sort(
      (x, y) =>
        Number(y.name === "Observed links") -
        Number(x.name === "Observed links"),
    );
  const content = [
    null,
    null,
    null,
    null,
    null,
    {
      signal: actual?.decision || "No computed decision",
      limitations: "A rule signal cannot establish guilt or causation.",
      alternatives: p?.["False-positive / counter-scenario"],
      corroboration: p?.["Next-best-evidence mapping"],
    },
    p,
    {
      proposed: p?.["Proposed detection algorithm"],
      handler: r?.handler,
      computedSteps: r?.trace?.slice(1, -1),
    },
    p?.["Access requirement"],
    p?.["AFHE mapping"],
    p?.["Next-best-evidence mapping"],
    p?.["False-positive / counter-scenario"],
    [
      c["Source ID"],
      c["Page / section"],
      c["Source URL"],
      c["Fixture provenance"],
    ],
    r?.trace,
    { workbook: d.hash, input: r?.inputHash, engine: r?.version },
    r && {
      expected: c["Expected output"],
      assertion: r.assertion,
      actual,
      status: r.status,
    },
  ];
  const shownEvidence =
    c["Pattern ID / mapping"] === "P-101"
      ? actual?.display || "Restricted to input editor"
      : c.input.observations || c.input.scenario_text;
  const numeric = Object.entries(actual?.totals || c.input.observations || {})
    .filter(([k, v]) => typeof v === "number" || actual?.totals)
    .map(([name, v]) => ({ name, value: Number(v) }));
  return (
    <div
      className={"app " + (compact ? "compact " : "") + (mini ? "mini" : "")}
    >
      <aside>
        <div className="brand">
          <GitFork size={28} />
          {!mini && (
            <b>
              RE<span>:</span>TRACE
            </b>
          )}
        </div>
        {names.map((n, i) => {
          const Icon = icons[i];
          return (
            <React.Fragment key={n}>
              {[0, 3, 6].includes(i) && (
                <small>
                  {
                    ["Workspace", "Investigation phases", "Administration"][
                      i / 3
                    ]
                  }
                </small>
              )}
              <button
                title={n}
                className={page === i ? "active" : ""}
                onClick={() => nav(i)}
              >
                <Icon size={18} />
                <div>
                  {i >= 3 && i <= 5 && <em>PHASE {i - 2}</em>}
                  {n}
                </div>
              </button>
            </React.Fragment>
          );
        })}
        <button title="Raw Evidence Intelligence" onClick={() => openRaw(true)}>
          <ScanSearch size={18} />
          <div>Raw Evidence Intelligence</div>
        </button>
        <button
          title="Audit & regression"
          onClick={() => (location.hash = "audit")}
        >
          <ShieldCheck size={18} />
          <div>Audit & regression</div>
        </button>
        <button
          title="Exit laboratory"
          onClick={() => (location.hash = "settings")}
        >
          <PanelLeft size={18} />
          <div>Exit laboratory</div>
        </button>
        <footer>
          <Database size={16} />
          <div>
            Local workspace
            <br />
            <span>SQLite · Research only</span>
          </div>
        </footer>
      </aside>
      <main>
        {raw && (
          <React.Suspense fallback={<p>Opening evidence workspace…</p>}>
            <Raw exit={() => openRaw(false)} />
          </React.Suspense>
        )}
        {guided && (
          <Guide
            d={d}
            initial={id(c)}
            existing={latest}
            close={() => openGuide(false)}
          />
        )}
        <header>
          <button aria-label="Toggle navigation" onClick={() => M(!mini)}>
            <PanelLeft size={18} />
          </button>
          <span>RE:TRACE</span>
          <ChevronRight size={14} />
          {names[page]}
          <div className="ml-auto flex items-center gap-3">
            <Button onClick={() => openGuide(true)}>
              Guided Investigation
            </Button>
            <ShieldCheck size={18} />
            Fixture checks only
          </div>
        </header>
        <article>
          <div className="heading">
            <div>
              <h1>
                {page >= 3 && page <= 5 ? "Phase " + (page - 2) + " · " : ""}
                {names[page]}
              </h1>
              <p>
                {page === 0
                  ? "Financial Intelligence & Root Cause Investigation Laboratory"
                  : work
                    ? "Workbook fixtures · Select a case to examine its evidence and decision."
                    : "RE:TRACE / Local research workspace"}
              </p>
            </div>
            {work ? (
              <div className="flex gap-2">
                <button
                  title="Toggle case list"
                  onClick={() => A(left ? 0 : 255)}
                >
                  <PanelLeft size={18} />
                </button>
                <button
                  title="Toggle inspector"
                  onClick={() => R(right ? 0 : 290)}
                >
                  <PanelRight size={18} />
                </button>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => run("lab", c.Category)}
                >
                  Run {c.Category} lab
                </Button>
                {btn("case", id(c), "Run case")}
              </div>
            ) : page === 0 || page === 6 ? (
              btn("suite")
            ) : null}
          </div>
          {err && <pre role="alert">{err}</pre>}
          {page === 0 && (
            <>
              <div className="metrics">
                {[
                  d.patterns.length,
                  d.cases.length,
                  labs.length,
                  latest.size,
                ].map((v, i) => {
                  const Icon = [Layers, FlaskConical, Network, Activity][i];
                  return (
                    <button key={i} onClick={() => nav([1, 2, 3, 6][i])}>
                      <div>
                        <p>
                          {
                            [
                              "Patterns & controls",
                              "Test cases",
                              "Investigation labs",
                              "Cases attempted",
                            ][i]
                          }
                        </p>
                        <strong>{v}</strong>
                        <p>
                          {
                            [
                              "10 categories",
                              "Including 36 legacy",
                              "Across 3 phases",
                              "Last 25 runs",
                            ][i]
                          }
                        </p>
                      </div>
                      <Icon />
                    </button>
                  );
                })}
              </div>
              <div className="overview">
                <section>
                  <h2>Test coverage by laboratory</h2>
                  <Bars
                    data={labs.map((name) => ({ name, value: d.labs[name] }))}
                  />
                </section>
                <section>
                  <h2>Scenario mix</h2>
                  <div className="donut">
                    <PieChart width={165} height={184}>
                      <Pie
                        data={counts}
                        dataKey="value"
                        innerRadius={54}
                        outerRadius={73}
                        paddingAngle={2}
                        isAnimationActive={false}
                      />
                      <Tooltip />
                    </PieChart>
                    <div>
                      {counts.map((x) => (
                        <p key={x.name}>
                          <i style={{ background: x.fill }} />
                          {x.name} <b>{x.value}</b>
                        </p>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
              <section>
                <h2>
                  Investigation laboratories{" "}
                  <button className="ml-auto link" onClick={() => nav(2)}>
                    Explore all cases <ArrowUpRight size={15} />
                  </button>
                </h2>
                <table>
                  <thead>
                    <tr>
                      {[
                        "Laboratory",
                        "Phase",
                        "Patterns",
                        "Cases",
                        "Attempted",
                        "Actions",
                      ].map((k) => (
                        <th key={k}>{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {labs.map((l) => {
                      const total = d.labs[l],
                        done = d.cases.filter(
                          (x: any) => x.Category === l && latest.has(id(x)),
                        ).length;
                      return (
                        <tr key={l}>
                          <td>
                            <button className="link" onClick={() => nav(2, l)}>
                              {l}
                              <ChevronRight size={14} />
                            </button>
                          </td>
                          <td>Phase {phase(l)}</td>
                          <td>
                            {d.patterns.filter((x: any) => x.Category === l)
                              .length || "—"}
                          </td>
                          <td>{total}</td>
                          <td>
                            <progress value={done} max={total} /> {done} /{" "}
                            {total}
                          </td>
                          <td>
                            <button
                              disabled={busy}
                              onClick={() => run("lab", l)}
                            >
                              <Play size={13} /> Run lab
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>
            </>
          )}
          {page === 1 && (
            <section>
              <h2>Catalogue {search}</h2>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Pattern / control</th>
                    <th>Category</th>
                    <th>Detection method</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {d.patterns
                    .filter((x: any) => matches(Object.values(x).join(" ")))
                    .map((x: any) => (
                      <tr key={x.row}>
                        <td>{x["Pattern ID"]}</td>
                        <td>
                          <button className="link" onClick={() => D(x)}>
                            {x["Pattern / control"]}
                          </button>
                        </td>
                        <td>{x.Category}</td>
                        <td>{x["Proposed detection algorithm"]}</td>
                        <td>{x["Source ID"]}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </section>
          )}
          {detail && (
            <dialog open>
              <h2>
                Pattern Library · Row {detail.row}
                <button className="ml-auto" onClick={() => D(null)}>
                  Close
                </button>
              </h2>
              <pre>{fmt(detail)}</pre>
              <Button
                onClick={() => {
                  nav(2);
                  Q(detail["Pattern ID"]);
                }}
              >
                View test cases
              </Button>
            </dialog>
          )}
          {work && (
            <div className="workspace">
              {!!left && (
                <>
                  <section style={{ width: left }}>
                    <h2>Cases · {filtered.length}</h2>
                    {search}
                    <div className="flex gap-1 p-2">
                      {[
                        [lab, L, scope],
                        [type, T, counts.map((x) => x.name)],
                      ].map(([v, set, a]: any, i) => (
                        <select
                          key={i}
                          value={v}
                          onChange={(e) => set(e.target.value)}
                        >
                          <option value="All">
                            {i ? "All types" : "All labs"}
                          </option>
                          {a.map((x: string) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      ))}
                    </div>
                    {filtered.map((x: any) => (
                      <button
                        className={"case " + (x === c ? "selected" : "")}
                        key={id(x)}
                        onClick={() => select(x)}
                      >
                        <code>
                          {id(x)} · {x.Type}
                        </code>
                        {x.Scenario}
                        <p>
                          {x.Category} ·{" "}
                          {latest.get(id(x))?.status || "Pending"}
                        </p>
                      </button>
                    ))}
                  </section>
                  <Divider resize={A} />
                </>
              )}
              <section className="flex-1 min-w-0">
                <h2>{c.Scenario}</h2>
                <p className="px-4">
                  {id(c)} · {c.Category} · All Tests row {c.row}
                </p>
                <div className="tabs">
                  {sections.map((x, i) => (
                    <button
                      className={tab === i ? "selected" : ""}
                      key={i}
                      onClick={() => S(i)}
                    >
                      {x}
                    </button>
                  ))}
                </div>
                {tab === 0 ? (
                  <>
                    <h2>
                      Input JSON{" "}
                      <button
                        className="ml-auto link"
                        onClick={() => J(pretty(c))}
                      >
                        <RotateCcw size={13} />
                        Reset
                      </button>
                    </h2>
                    <Editor
                      height="355px"
                      language="json"
                      value={json}
                      onChange={(v) => J(v || "")}
                      options={{
                        fontFamily: "JetBrains Mono",
                        fontSize: 12,
                        minimap: { enabled: false },
                        wordWrap: "on",
                        automaticLayout: true,
                        scrollBeyondLastLine: false,
                      }}
                    />
                    <p className="p-4">
                      Synthetic inputs only. Never enter real credentials.
                      Edited runs are excluded from workbook passes. Lab and
                      suite runs use original inputs.
                    </p>
                  </>
                ) : display[tab] ? (
                  !r?.analysis ? (
                    <p className="p-5">
                      Run this case to inspect computed evidence.
                    </p>
                  ) : blocks.length ? (
                    blocks.map((x) => (
                      <div key={r.id + x.name}>
                        <h2>{x.name}</h2>
                        <Stage r={r} item={x} />
                      </div>
                    ))
                  ) : (
                    <p className="p-5">
                      No applicable observations for this section.
                    </p>
                  )
                ) : (
                  <pre>
                    {fmt(content[tab] ?? "No applicable data or run available")}
                  </pre>
                )}
              </section>
              {!!right && (
                <>
                  <Divider right resize={R} />
                  <section style={{ width: right }}>
                    <h2>Decision inspector</h2>
                    <div className="p-4">
                      <Badge s={r?.status} />
                      <p>Scoped assertion only. Causation unverified.</p>
                      {r?.supplement && (
                        <p>
                          Synthetic exhibit /{" "}
                          {r.supplement.verified
                            ? "Verified separately"
                            : "Check failed"}{" "}
                          / See Evidence
                        </p>
                      )}
                      {r?.edited && <p>Edited execution</p>}
                      <h3>Expected result</h3>
                      {c["Expected output"]}
                      <h3>Latest actual result</h3>
                      {json !== pretty(c) && (
                        <p>
                          Editor has changes. Results refer to the last run.
                        </p>
                      )}
                      <pre>{fmt(actual ?? "No output")}</pre>
                      <h3>Validation assertion</h3>
                      <pre>{fmt(r?.assertion || "Awaiting execution")}</pre>
                      {r?.status === "Blocked" && (
                        <p>
                          Acceptance incomplete. Review the trace and evidence
                          requirements.
                        </p>
                      )}
                      <h3>{ev ? "Selected node" : "Workbook evidence"}</h3>
                      <pre>{fmt(ev || shownEvidence)}</pre>
                      <h3>Source reference</h3>
                      {c["Source ID"]} · {c["Page / section"]}
                      <h3>Handler</h3>
                      <code>{r?.handler || "—"}</code>
                    </div>
                  </section>
                </>
              )}
            </div>
          )}
          {(page === 6 || page === 8) && (
            <section>
              <h2>
                Recent executions · {logs.length}
                {b && (
                  <Button
                    variant="outline"
                    className="ml-auto"
                    onClick={() =>
                      download({
                        ...b,
                        results: b.results.map((x: any) => ({
                          ...x,
                          expected: d.cases[x.row - 2]["Expected output"],
                        })),
                      })
                    }
                  >
                    <Download size={14} />
                    Export JSON
                  </Button>
                )}
              </h2>
              {!b ? (
                <p className="p-5">
                  No runs recorded. Execute a case, laboratory or suite to
                  generate a report.
                </p>
              ) : (
                <>
                  <select
                    className="m-4"
                    value={batch}
                    onChange={(e) => H(Number(e.target.value))}
                  >
                    {logs.map((x, i) => (
                      <option value={i} key={x.id}>
                        {new Date(x.stamp).toLocaleString()} · {x.scope} {x.key}{" "}
                        · {x.results.length} cases
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-3 p-4">
                    {["Pass", "Fail", "Blocked", "Not Implemented"].map((s) => (
                      <Badge
                        key={s}
                        s={
                          s +
                          " · " +
                          b.results.filter((x: any) => x.status === s).length
                        }
                      />
                    ))}
                  </div>
                  {page === 8 && (
                    <p className="p-4">
                      Synthetic engineering validation only. No real-world
                      accuracy, endorsement or finding of guilt. Open any result
                      for its computation and assertion.
                    </p>
                  )}
                  {b.results.map((x: any) => (
                    <details key={x.id}>
                      <summary>
                        <code>{x.id}</code> · {d.cases[x.row - 2].Scenario}{" "}
                        <Badge s={x.status} />
                      </summary>
                      <pre>
                        {fmt({
                          ...x,
                          expected: d.cases[x.row - 2]["Expected output"],
                        })}
                      </pre>
                    </details>
                  ))}
                </>
              )}
            </section>
          )}
          {page === 7 && (
            <>
              {[
                "Source Registry",
                "MuleHunter Coverage",
                "Validation Guide",
                "Legacy 36",
                "Summary",
              ].map((k) => (
                <section key={k}>
                  <h2>{k}</h2>
                  <table>
                    <tbody>
                      {d.sheets[k].map((row: any[], i: number) => (
                        <tr key={i}>
                          {row.map((v, j) =>
                            i ? (
                              <td key={j}>
                                {String(v).startsWith("https://") ? (
                                  <a href={v} target="_blank" rel="noreferrer">
                                    Open source ↗
                                  </a>
                                ) : (
                                  v
                                )}
                              </td>
                            ) : (
                              <th key={j}>{v}</th>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              ))}
            </>
          )}
          {page === 9 && (
            <section>
              <h2>Workspace settings</h2>
              <div className="p-5">
                <label>
                  <input
                    type="checkbox"
                    checked={compact}
                    onChange={(e) => {
                      K(e.target.checked);
                      localStorage.compact = e.target.checked ? "1" : "0";
                    }}
                  />{" "}
                  Compact tables
                </label>
                <h3>Catalogue identity</h3>
                {d.source}
                <pre>{d.hash}</pre>
                <h3>Phase assignment · application convention</h3>
                {phases.map((a, i) => (
                  <p key={i}>
                    Phase {i + 1} · {a.join(", ")}
                  </p>
                ))}
                <h3>Research boundaries</h3>Local synthetic demonstrations only.
                The deviation threshold is an experimental 2× baseline. Proposal
                handlers simulate decisions only. Logs persist in SQLite. The
                interface shows the latest 25 batches.
              </div>
            </section>
          )}
        </article>
      </main>
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
window.addEventListener("hashchange", () => location.reload());
if (location.hash === "#audit")
  root.render(
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: 14, display: "flex", gap: 24, flexWrap: "wrap" }}>
        <a href="#lab">← Technical Laboratory</a>
        <a href="/audit/Regression-log.txt" target="_blank">
          Regression report
        </a>
        <a href="/audit/Audit-summary.json" target="_blank">
          Validation summary
        </a>
        <a href="/audit/Boundary-review.md" target="_blank">
          Boundary review
        </a>
      </div>
      <iframe
        title="Audit matrices"
        style={{ width: "100%", flex: 1 }}
        src="/audit/Audit.html"
      />
    </div>,
  );
else if (location.hash !== "#lab") root.render(<Product />);
else
  Promise.all(
    ["/api/catalog", "/api/logs"].map((url) =>
      fetch(url).then((r) => r.json()),
    ),
  )
    .then(([d, l]) => root.render(<App d={d} initial={l} />))
    .catch((e) =>
      root.render(<pre>Local service unavailable. {String(e)}</pre>),
    );
