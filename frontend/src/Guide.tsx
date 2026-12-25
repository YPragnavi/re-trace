import React, { useState, useEffect, useRef } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MarkerType,
  Position,
} from "@xyflow/react";
import cytoscape from "cytoscape";
import {
  Play,
  Pause,
  X,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
  Maximize2,
  Route,
  ScanSearch,
} from "lucide-react";
import "./guide.css";
const format = (x: any) =>
  typeof x === "string" ? x : JSON.stringify(x, null, 2);
const show = (x: any) => String(format(x) ?? "Unknown");
function Inspect({ value }: any) {
  const entries = Object.entries(value ?? {});
  return (
    <div className="facts">
      {entries.map(([k, v]: any) => (
        <details key={k}>
          <summary>
            <b>{k.replaceAll("_", " ")}</b>
            <span>{show(v).slice(0, 100)}</span>
          </summary>
          <pre>{show(v)}</pre>
        </details>
      ))}
    </div>
  );
}
function Network({ edges, directed, onSelect }: any) {
  const host = useRef(null);
  useEffect(() => {
    const ids = Array.from(new Set<string>(edges.flat()));
    const cy = cytoscape({
      container: host.current,
      elements: [
        ...ids.map((s, i) => ({ data: { id: "v" + i, label: s } })),
        ...edges.map(([a, b]: any, i: number) => ({
          data: {
            id: "link" + i,
            source: "v" + ids.indexOf(a),
            target: "v" + ids.indexOf(b),
            index: i,
          },
        })),
      ],
      layout: {
        name: "breadthfirst",
        directed,
        spacingFactor: 1.1,
        padding: 25,
      },
      style: [
        {
          selector: "node",
          style: {
            label: "data(label)",
            "font-size": 11,
            "text-wrap": "wrap",
            "text-max-width": "122px",
            width: 138,
            height: 46,
            shape: "round-rectangle",
            "text-valign": "center",
            color: "#fff",
            "background-color": "#14283F",
          },
        },
        {
          selector: "edge",
          style: {
            width: 2,
            "curve-style": "bezier",
            "target-arrow-shape": directed ? "triangle" : "none",
            "target-arrow-color": "#007F86",
            "line-color": "#007F86",
          },
        },
        {
          selector: ":selected",
          style: { "background-color": "#3568A8", "line-color": "#D99A26" },
        },
      ],
    });
    cy.on("tap", "node, edge", (e) => {
      const t = e.target;
      onSelect(
        t.isNode()
          ? {
              node: t.data("label"),
              links: edges.filter((x: any) => x.includes(t.data("label"))),
            }
          : { link: edges[t.data("index")], directed },
      );
    });
    return () => {
      cy.destroy();
    };
  }, [edges, directed]);
  return <div className="map" ref={host} />;
}
function Process({ r, select }: any) {
  const t = r.trace;
  return (
    <div style={{ height: 270 }}>
      <ReactFlow
        fitView
        key={r.id}
        nodes={t.map((s: any, i: number) => ({
          id: String(i),
          position: { x: (i % 3) * 192, y: Math.floor(i / 3) * 110 },
          data: { label: i + 1 + " · " + (s.stage || Object.keys(s)[0]) },
          targetPosition: Position.Left,
          sourcePosition: Position.Right,
          style: { borderColor: "#007F86", fontSize: 13, width: 152 },
        }))}
        edges={t.slice(1).map((_: any, i: number) => ({
          id: String(i),
          source: String(i),
          target: String(i + 1),
          type: "smoothstep",
          markerEnd: { type: MarkerType.ArrowClosed },
        }))}
        onNodeClick={(_, n) => select(t[+n.id])}
        onEdgeClick={(_, e) => select({ from: t[+e.source], to: t[+e.target] })}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
export function stages(r: any) {
  if (!r?.analysis) return [];
  const a = r.analysis,
    c = a.cause;
  const items: any[] = [];
  const add = (
    name: string,
    why: string,
    algorithm: string,
    input: any,
    how: string,
    value: any,
    impact: string,
  ) => items.push({ name, why, algorithm, input, how, value, impact });
  add(
    "Evidence",
    "Establish exactly what the fixture supplies.",
    "Field extraction and masking",
    r.inputHash,
    "Bind the row and isolate the supplied observations or narrative. Withheld fields stay hidden.",
    a.fragments,
    "These are the limits of the evidence.",
  );
  add(
    "Execution",
    "Distinguish executed operations from a proposed method.",
    r.handler,
    a.fragments,
    "Inspect the recorded Python branches in call order. Select a node or connector.",
    r.trace,
    "Shows which transformations produced the result.",
  );
  if (Object.keys(a.conditions).length)
    add(
      "Rule conditions",
      "Test each required condition separately.",
      a.method,
      a.fragments,
      "Compare each operand. Null denotes missing information. Check special branches in Execution.",
      a.conditions,
      "A satisfied rule supports a review signal only.",
    );
  if (a.calculations.length)
    add(
      "Calculations",
      "Check the arithmetic and comparison basis.",
      a.calculations.map((x: any) => x.operation).join(" · "),
      a.fragments,
      "Expand an operation to inspect the recorded operands and value.",
      a.calculations,
      "Quantifies a difference without inferring intent.",
    );
  if (a.edges.length)
    add(
      "Observed links",
      "Identify endpoints and connected components.",
      a.directed ? "Directed adjacency" : "Undirected adjacency",
      a.fragments,
      "Build one link per observed relationship. Inspect its endpoints and input record.",
      a.edges,
      "Does not prove the same funds moved or that ownership is shared.",
    );
  if (a.relationships.length)
    add(
      "Dependencies",
      "Locate observations that influence the handler.",
      Object.keys(a.conditions).length
        ? "Predicate dependency mapping"
        : "Single-field perturbation",
      a.fragments,
      "Connect fields to evaluated clauses or measured output changes.",
      a.relationships,
      "These are software dependencies, not a chain of events.",
    );
  if (a.timeline.length)
    add(
      "Timeline",
      "Check order and distinguish unknown times.",
      r.actual?.minutes != null
        ? "UTC normalization"
        : "Observed times or event order",
      a.fragments,
      "Use only available dates, timestamps or explicit event sequence. No date is imputed.",
      a.timeline,
      "Precedence alone cannot establish causality.",
    );
  if (a.backward.length)
    add(
      "Backward trace",
      "Find possible upstream observations.",
      "Reverse breadth-first traversal",
      a.edges,
      "Walk from terminal nodes toward predecessors. Track visited vertices to bound cycles.",
      a.backward,
      "An observed source may itself have earlier unobserved predecessors.",
    );
  if (a.mutations.length)
    add(
      "What if",
      "Determine whether each field changes the output.",
      "Single-field reruns",
      a.fragments,
      "Remove or replace one field and run the same handler. Compare the decision and returned keys.",
      a.mutations,
      "An unchanged output may reflect redundancy, an ignored field or a masked condition.",
    );
  add(
    "Hypotheses",
    "Separate competing explanations.",
    "Evidence and counterevidence review",
    c.trigger,
    "Compare supporting predicates, conflicts and the benign alternative. No probabilities are assigned.",
    {
      hypothesis: c.suspected,
      support: c.support,
      contradictions: c.contradictions,
      alternative: c.alternative,
    },
    "A hypothesis requires independent corroboration.",
  );
  add(
    "Root cause",
    "Keep the decision distinct from incident causation.",
    "Bounded causal assessment",
    a.backward,
    "Relate the trigger to observed predecessors. Withhold attribution without verified causal evidence.",
    c,
    "Identifies the limits of the inference and a possible preventive control.",
  );
  add(
    "Evidence gaps",
    "Plan the least intrusive next check.",
    "Missing-value and scope review",
    c.trigger,
    "List unresolved evidence or a recommended verification step.",
    { needed: c.needed, prevention: c.prevention },
    "The recommendation is not a new observation.",
  );
  if (a.boundaries?.length)
    add(
      "Boundary tests",
      "Distinguish a masked condition from an invariant handler.",
      "Controlled evidence substitutions",
      a.fragments,
      "Apply each displayed patch independently to the original observations and recompute. Expand the row for the substituted values and resulting decision.",
      a.boundaries,
      "The experiment tests the rule boundary, not the historic incident.",
    );
  if (r.supplement)
    add(
      "Synthetic exhibit",
      "Test missing dependencies separately.",
      "Supplemental fixture replay",
      r.supplement.records,
      "Inspect independent exhibit hashes and the supplemental computation. Original status remains unchanged.",
      r.supplement,
      "Demonstrates a method without replacing original evidence.",
    );
  add(
    "Decision",
    "Inspect the assertion boundary.",
    r.handler,
    r.actual,
    "Compare computed values to the coded assertion. Review narrative exclusions separately.",
    {
      actual: r.actual,
      assertion: r.assertion,
      invariants: r.invariants,
      status: r.status,
      source: r.source,
      row: r.row,
    },
    "A matching fixture does not establish real-world validity.",
  );
  return items;
}
export function Stage({ r, item }: any) {
  const [detail, choose] = useState<any>();
  const a = r.analysis;
  const select = (x: any) =>
    choose({
      selection: x,
      method: item.algorithm,
      source: r.row,
      inputs: item.input,
    });
  const rows = Array.isArray(item.value) ? item.value : [];
  return (
    <div className="stage">
      {item.name === "Execution" && <Process r={r} select={select} />}
      {["Dependencies", "Observed links"].includes(item.name) && (
        <Network
          edges={rows}
          directed={item.name === "Dependencies" || a.directed}
          onSelect={select}
        />
      )}
      {detail && (
        <div className="picked">
          <button onClick={() => choose(null)}>
            Close inspection <X size={14} />
          </button>
          <pre>{format(detail)}</pre>
        </div>
      )}
      {item.name === "Calculations" &&
        item.value.map(
          (x: any, i: number) =>
            typeof x.result === "number" && (
              <button key={i} className="calc" onClick={() => select(x)}>
                <strong>{x.result}</strong>
                {x.operation}
              </button>
            ),
        )}
      {item.name === "What if" ? (
        <table>
          <thead>
            <tr>
              <th>Field</th>
              <th>Change</th>
              <th>Effect</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x: any, i: number) => (
              <tr key={i}>
                <td>
                  <button onClick={() => select(x)}>{x.field}</button>
                </td>
                <td>{String(x.change)}</td>
                <td>
                  <button onClick={() => select(x)}>{x.effect}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : item.name === "Hypotheses" ? (
        <table>
          <thead>
            <tr>
              <th>Explanation</th>
              <th>Evidence to review</th>
            </tr>
          </thead>
          <tbody>
            {[item.value.hypothesis, item.value.alternative].map((x, i) => (
              <tr key={i}>
                <td>
                  <button onClick={() => select(item.value)}>{x}</button>
                </td>
                <td>
                  {(i ? item.value.contradictions : item.value.support).join(
                    ", ",
                  ) || "No direct evidence recorded"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : item.name === "Timeline" || item.name === "Backward trace" ? (
        <ol className="chron">
          {rows.map((x: any, i: number) => (
            <li key={i}>
              <button onClick={() => select(x)}>
                {x.path ? x.path.join(" ← ") : show(x)}
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <Inspect value={item.value} />
      )}
      {item.name === "Execution" && (
        <details>
          <summary>Executed Python lines</summary>
          <pre>
            {r.trace
              .find((x: any) => x.lines)
              ?.lines.map((x: any) => x.line + "   " + x.operation)
              .join("\n") || "No handler lines captured"}
          </pre>
        </details>
      )}
    </div>
  );
}
export function Guide({ d, initial, close, existing }: any) {
  const [tid, set] = useState(initial),
    [r, put] = useState<any>(),
    [i, step] = useState(0),
    [playing, play] = useState(false),
    [delay, speed] = useState(5500),
    [error, fail] = useState("");
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let current = true;
    play(false);
    step(0);
    put(null);
    fail("");
    const cached = existing.get(tid);
    if (cached?.analysis && !cached.edited) put(cached);
    else
      fetch("/api/inspect/" + encodeURIComponent(tid))
        .then((x) => x.json())
        .then((x) => {
          if (current) put(x);
        })
        .catch((e) => fail(String(e)));
    return () => {
      current = false;
    };
  }, [tid]);
  const list = stages(r),
    s = list[i],
    c = d.cases.find((x: any) => x["Test ID"] === tid);
  useEffect(() => {
    if (!playing) return;
    if (i >= list.length - 1) {
      play(false);
      return;
    }
    const timer = setTimeout(() => step(i + 1), delay);
    return () => clearTimeout(timer);
  }, [playing, i, delay, list.length]);
  const jump = (k: number) => {
    play(false);
    step(k);
  };
  return (
    <div className="guide" ref={root}>
      <div className="gbar">
        <Route size={22} />
        <b>Guided Investigation</b>
        <select
          aria-label="Choose investigation"
          value={tid}
          onChange={(e) => {
            play(false);
            step(0);
            put(null);
            set(e.target.value);
          }}
        >
          {d.cases.map((x: any) => (
            <option key={x["Test ID"]} value={x["Test ID"]}>
              {x["Test ID"]} · {x.Category} / {x.Scenario}
            </option>
          ))}
        </select>
        <button
          aria-label="Full screen"
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : root.current?.requestFullscreen()
          }
        >
          <Maximize2 size={18} />
        </button>
        <button
          onClick={() => {
            if (document.fullscreenElement) document.exitFullscreen();
            close();
          }}
        >
          <X size={16} />
          Exit
        </button>
      </div>
      {!s ? (
        <p>{error || "Reading execution…"}</p>
      ) : (
        <>
          <div className="gbody">
            <nav>
              <h3>{c.Category} laboratory</h3>
              {list.map((x, k) => (
                <button
                  key={k}
                  className={k === i ? "current" : ""}
                  onClick={() => jump(k)}
                >
                  <code>{String(k + 1).padStart(2, "0")}</code>
                  {x.name}
                </button>
              ))}
            </nav>
            <div className="gmain" key={tid + i}>
              <p>
                {tid} / All Tests · Row {r.row} /{" "}
                {r.supplement ? "Supplement available" : r.status}
              </p>
              <h1>{c.Scenario}</h1>
              <section>
                <h2>
                  <ScanSearch size={18} />
                  {s.name}
                </h2>
                <Stage r={r} item={s} />
              </section>
              <p>{r.analysis.limitations}</p>
            </div>
            <div className="gnotes" key={i}>
              <h3>Investigator notes</h3>
              <h2>{s.name}</h2>
              <p>{s.why}</p>
              <h3>Algorithm</h3>
              {s.algorithm}
              <details>
                <summary>Inputs</summary>
                <pre>{format(s.input)}</pre>
              </details>
              <h3>Processing</h3>
              {s.how}
              <details>
                <summary>Output</summary>
                <pre>{format(s.value)}</pre>
              </details>
              <h3>Relevance to cause</h3>
              {s.impact}
              <h3>Next</h3>
              {list[i + 1]?.why || "Review unresolved evidence before closing."}
            </div>
          </div>
          <div className="gfoot">
            <button onClick={() => jump(0)}>
              <RotateCcw size={15} />
              Restart
            </button>
            <progress value={i + 1} max={list.length} />
            {i + 1} / {list.length}
            <button disabled={!i} onClick={() => jump(i - 1)}>
              <ChevronLeft size={16} />
              Previous
            </button>
            <button
              className="primary"
              disabled={i === list.length - 1}
              onClick={() => jump(i + 1)}
            >
              Next
              <ChevronRight size={16} />
            </button>
            <button
              onClick={() => {
                if (i === list.length - 1) step(0);
                play(!playing);
              }}
            >
              {playing ? (
                <>
                  <Pause size={16} />
                  Pause
                </>
              ) : (
                <>
                  <Play size={16} />
                  Auto Play
                </>
              )}
            </button>
            <select
              aria-label="Playback speed"
              value={delay}
              onChange={(e) => speed(+e.target.value)}
            >
              {[11000, 5500, 2750, 1375].map((v) => (
                <option key={v} value={v}>
                  {5500 / v}×
                </option>
              ))}
            </select>
          </div>
        </>
      )}
    </div>
  );
}
