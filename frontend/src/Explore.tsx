import React, { lazy, Suspense, useState } from "react";
import { ScanSearch } from "lucide-react";
const Workspace = lazy(() => import("./Workspace"));
export const views = [
  "Cross-incident network",
  "Financial flow",
  "Threat intelligence",
  "Evidence fragments",
  "Pattern decisions",
  "Incident timeline",
  "Hypothesis tree",
  "Contradictions",
  "Forensic provenance",
  "Amount anomalies",
  "Algorithm execution",
  "Threat response",
  "Intelligence updates",
  "Financial Sankey",
  "Missing evidence",
  "Counterfactual comparison",
];
export const groups = [
  [0, 2, 3, 8],
  [1, 13, 9, 5],
  [4, 6, 7, 14],
  [10, 11, 15, 12],
];
export const groupNames = ["Discovery", "Payments", "Reasoning", "Review"];
export function Explore({
  cases,
  start = 0,
  open,
  ioc,
  focus,
  children,
  compact = false,
}: any) {
  const [mode, M] = useState<number | null>(null);
  const c = cases[0],
    book = c?.sc?.c;
  const actions = book
    ? [4, 10, 6, 15]
    : compact
      ? [start]
      : [
          start,
          ...([1, 9, 13].includes(start)
            ? [1, 9, 13, 5]
            : [6, 7, 14].includes(start)
              ? [6, 7, 14, 15]
              : [0, 2, 1, 6, 10]),
        ];
  return (
    <>
      <div className="actions explore">
        {children ? (
          <button className="light" onClick={() => M(start)}>
            {children}
          </button>
        ) : (
          [...new Set(actions)].map((i, j) => (
            <button
              className={j ? "light" : "mainbtn"}
              key={i}
              onClick={() => M(i)}
            >
              {!j && <ScanSearch />}
              {i === 1
                ? "Explore financial flow"
                : i === 9
                  ? "Inspect anomaly"
                  : i === 6
                    ? "Explore hypothesis tree"
                    : views[i]}
            </button>
          ))
        )}
      </div>
      {mode != null && (
        <Suspense fallback={<p role="status">Loading analysis…</p>}>
          <Workspace
            initial={mode}
            cases={cases}
            ioc={ioc || JSON.parse(localStorage.getItem("ioc20") || "[]")}
            focus={focus}
            open={open}
            close={() => M(null)}
          />
        </Suspense>
      )}
    </>
  );
}
