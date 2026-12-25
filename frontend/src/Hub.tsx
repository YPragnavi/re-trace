import React, { useState } from "react";
import { derive } from "./intel";
import { Explore } from "./Explore";
import { Tech } from "./ui";
export function Hub({ all, start, open, compact = false }: any) {
  const [group, G] = useState(""),
    [ioc, I] = useState<any[]>(() =>
      JSON.parse(localStorage.getItem("ioc20") || "[]"),
    ),
    [err, E] = useState("");
  const sets = [
    ...new Set<string>(
      all.filter((x: any) => x.group).map((x: any) => x.group),
    ),
  ];
  const scope = group || sets[0] || "";
  const cases = all
    .filter((x: any) => x.analysis && x.group === scope)
    .sort((a: any, b: any) => a.updated - b.updated);
  const d = derive(cases, ioc);
  async function ingest(f: File) {
    try {
      if (!f || f.size > 1000000) throw Error();
      const j = JSON.parse(await f.text()),
        records = j.Event?.Attribute || j.Attribute || j;
      if (!Array.isArray(records) || records.length > 1000) throw Error();
      const rows = records.map((x) => {
        if (
          typeof x.value !== "string" ||
          !x.value.trim() ||
          x.value.length > 2000
        )
          throw Error();
        return {
          value: x.value,
          source: "Local import · " + f.name,
          observation: String(x.comment || x.type || "Listed indicator"),
          timestamp: x.timestamp || null,
          imported: new Date().toISOString(),
          limit: "Imported list membership only. Verify source and recency.",
        };
      });
      localStorage.setItem("ioc20", JSON.stringify(rows));
      I(rows);
      E("");
    } catch {
      E(
        "Use JSON up to 1 MB with up to 1,000 MISP attributes containing string values.",
      );
    }
  }
  return (
    <div className="sheet">
      <div className="bar">
        <h2>{compact ? "Connected intelligence" : "Local intelligence"}</h2>
        {sets.length > 0 && (
          <select
            aria-label="Investigation group"
            value={scope}
            onChange={(e) => G(e.target.value)}
          >
            {sets.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        )}
      </div>
      {!compact && (
        <details>
          <summary>
            Local threat intelligence · {ioc.length} observations
          </summary>
          <p>
            Import an authorized MISP Event.Attribute array or a JSON list of
            value, type, comment and timestamp. Exact matches only. No live
            provider connected.
          </p>
          <input
            aria-label="Import local intelligence"
            type="file"
            accept=".json"
            onChange={(e) => ingest(e.target.files![0])}
          />
          <button
            onClick={() => {
              localStorage.removeItem("ioc20");
              I([]);
            }}
          >
            Clear indicators
          </button>
          {err && <p role="alert">{err}</p>}
        </details>
      )}
      {!cases.length ? (
        <p>
          Run the three-incident demo or explicitly include analyzed cases in a
          local group. Private cases stay separate.
        </p>
      ) : (
        <>
          <p>
            {cases.length} cases · {d.signals.length} signals ·{" "}
            {d.shared.length} shared attributes · {d.conflicts.length}{" "}
            contradictions · {d.exposure} disputed
          </p>
          <Explore
            cases={cases}
            key={scope + start}
            start={start}
            open={open}
            ioc={ioc}
            compact={compact}
          />
          {!compact && (
            <>
              <details>
                <summary>Financial review · {d.routes.length} accounts</summary>
                {d.routes.map((x) => (
                  <details key={x.root}>
                    <summary>
                      {x.root} · {x.fanIn} in / {x.fanOut} out{" "}
                      {x.cycle ? "· Cycle" : ""}
                    </summary>
                    <p>
                      BFS · {x.bfs.order.join(" → ")}
                      <br />
                      DFS · {x.dfs.order.join(" → ")}
                    </p>
                    <p>
                      Ordered two-hop paths ·{" "}
                      {x.chronological
                        .map((v: any) => v.join(" → "))
                        .join(", ") || "None"}
                      . Sequence cannot establish movement of the same funds.
                    </p>
                    <Tech value={x} />
                  </details>
                ))}
                <p>{d.issues.join(" · ")}</p>
              </details>
              <details>
                <summary>Review responses · {d.responses.length}</summary>
                {d.responses.map((v, i) => (
                  <div key={i} className="hyp">
                    <b>{v.action}</b>
                    <p>
                      {v.reason} · {v.authorization} · {v.state}
                    </p>
                  </div>
                ))}
              </details>
            </>
          )}
        </>
      )}
    </div>
  );
}
export function Inspector({ q, update }: any) {
  return (
    <div className="sheet">
      <Explore cases={[q]} start={q.sc?.c ? 4 : [3, 4, 1, 6, 8, 11][q.step]} />
      {q.analysis && (
        <button
          onClick={() =>
            update({
              ...q,
              group: q.group ? undefined : "Authorized local cases",
            })
          }
        >
          {q.group
            ? "Isolate investigation"
            : "Include in authorized local cases"}
        </button>
      )}
      <Tech name="Version history" value={q.history || []} />
    </div>
  );
}
