import React, { useMemo, useState, useRef, useEffect } from "react";
import { model, modes } from "./models";
import { Tech, Drawer } from "./ui";
import {
  Maximize,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Move,
  Orbit,
} from "lucide-react";
const colors: any = {
  Fragment: "#22D3EE",
  Indicator: "#22D3EE",
  Conflict: "#C83E4D",
  Alert: "#C83E4D",
  Dispute: "#C83E4D",
  Missing: "#D99A26",
  Support: "#16865C",
  Match: "#007F86",
  Context: "#64748B",
  Alternative: "#8B5CF6",
  Account: "#3568A8",
  Link: "#007F86",
  Sequence: "#8B5CF6",
  Transfer: "#64748B",
};
const mask = (x: string) =>
  String(x).replace(/\d{7,}/g, (v) => "••••" + v.slice(-3));
export default function Spatial({
  cases,
  start = 0,
  open,
  ioc = [],
  fixed = false,
}: any) {
  const [mode, M] = useState(start),
    [flat, F] = useState(false),
    [cam, C] = useState([-0.31, 0.18, 1, 0, 0]),
    [pan, P] = useState(false),
    [full, U] = useState(false),
    [focus, H] = useState(""),
    [selected, S] = useState<any>(),
    [query, Q] = useState(""),
    [type, T] = useState(""),
    [pos, B] = useState(-1),
    [play, A] = useState(false),
    [speed, V] = useState(1),
    [limit, L] = useState(50);
  const drag = useRef<any>(null),
    svg = useRef<SVGSVGElement>(null);
  const { nodes, links, d } = useMemo(
    () => model(cases, mode, ioc),
    [cases, mode, ioc],
  );
  const seq = [1, 13].includes(mode) ? links : nodes;
  useEffect(() => {
    if (!play) return;
    const h = setInterval(() => {
      if (
        document.hidden ||
        !svg.current ||
        svg.current.getBoundingClientRect().bottom < 0 ||
        svg.current.getBoundingClientRect().top > innerHeight
      )
        return;
      if (pos >= seq.length - 1) A(false);
      else B(pos + 1);
    }, 1500 / speed);
    return () => clearInterval(h);
  }, [play, pos, speed, seq.length]);
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape" && !selected) U(false);
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [selected]);
  const active = seq[pos];
  const keep = new Set([
    focus,
    ...links
      .filter((l) => l.a === focus || l.b === focus)
      .flatMap((l) => [l.a, l.b]),
  ]);
  const filtered = nodes.filter(
    (n) =>
      (!focus || keep.has(n.id)) &&
      (!type || type === n.type) &&
      (!query || (n.label + n.id).toLowerCase().includes(query.toLowerCase())),
  );
  const [u, v, zoom, dx, dy] = cam,
    a = flat ? 0 : u,
    b = flat ? 0 : v;
  const origin = nodes.find((n) => n.id === focus);
  const points = filtered
    .slice(0, limit)
    .map((n) => {
      const x = n.x - (origin?.x || 0),
        y = n.y - (origin?.y || 0),
        z = n.z - (origin?.z || 0);
      const xx = x * Math.cos(a) - z * Math.sin(a),
        zz = x * Math.sin(a) + z * Math.cos(a),
        yy = y * Math.cos(b) - zz * Math.sin(b),
        depth = y * Math.sin(b) + zz * Math.cos(b);
      const k = flat ? 1 : 1050 / Math.max(400, 1050 - depth);
      return {
        ...n,
        X: 430 + dx + xx * k * zoom,
        Y: 270 + dy + yy * k * zoom,
        k,
        depth,
      };
    })
    .sort((x, y) => x.depth - y.depth);
  const map = new Map(points.map((n) => [n.id, n]));
  const shown = links.filter((l) => map.has(l.a) && map.has(l.b));
  const pick = (x: any) => ({
    role: "button",
    tabIndex: 0,
    "aria-label": x.label,
    onClick: () => {
      if (!drag.current?.moved) S(x);
    },
    onKeyDown: (e: any) => {
      if (e.key === "Enter") S(x);
    },
  });
  const reset = () => {
    H("");
    C([-0.31, 0.18, 1, 0, 0]);
    Q("");
    T("");
    A(false);
    B(-1);
  };
  const currency = d.flows[0]?.currency;
  const bands = mode === 13 && d.flows.every((x) => x.currency === currency);
  const max = Math.max(1, ...d.flows.map((x) => x.amount));
  const caseId = selected?.data?.id || selected?.data?.ref?.split("/")[0],
    target = cases.find((q: any) => q.id === caseId);
  return (
    <div className={full ? "graph-full spatial" : "spatial"}>
      <div className="bar">
        {!fixed ? (
          <select
            aria-label="Analytical view"
            value={mode}
            onChange={(e) => {
              reset();
              M(+e.target.value);
            }}
          >
            {modes.map((t, i) => (
              <option key={i} value={i}>
                {t}
              </option>
            ))}
          </select>
        ) : (
          <h2>{modes[mode]}</h2>
        )}
        <div className="actions">
          <button onClick={() => F(!flat)}>{flat ? "3D" : "2D"}</button>
          {[
            [pan ? Orbit : Move, () => P(!pan), pan ? "Rotate" : "Pan"],
            [ZoomOut, () => C([u, v, zoom * 0.8, dx, dy]), "Zoom out"],
            [ZoomIn, () => C([u, v, zoom * 1.25, dx, dy]), "Zoom in"],
            [RotateCcw, reset, "Fit and reset"],
            [Maximize, () => U(!full), "Fullscreen"],
          ].map(([Icon, fn, t]: any) => (
            <button
              className="light"
              aria-label={t}
              title={t}
              key={t}
              onClick={fn}
            >
              <Icon />
            </button>
          ))}
        </div>
      </div>
      {mode === 5 && (
        <p>
          X · UTC time, Y · event type, Z · investigation.{" "}
          {d.events.filter((x) => !x.time).length} undated records excluded.
        </p>
      )}
      {mode === 9 && (
        <p>
          X · settlement sequence, Y · amount in recorded currency, Z · payer.
          Median uses earlier same-currency postings. Compare within one
          currency.
        </p>
      )}
      {mode === 13 && (
        <p>
          {bands
            ? "Band width scales from 0 to 36 units in proportion to the largest transfer."
            : "Mixed currencies · widths disabled."}{" "}
          Direction follows ledger entries.
        </p>
      )}
      {mode === 2 && (
        <p>
          Exact local intelligence only. No lookup leaves this device. A missing
          match does not establish safety.
        </p>
      )}
      {nodes.length ? (
        <>
          <svg
            className="space"
            data-mode={mode}
            ref={svg}
            viewBox="0 0 860 540"
            aria-label={modes[mode]}
            onPointerDown={(e) => {
              drag.current = { x: e.clientX, y: e.clientY, cam };
              if (e.target === svg.current)
                svg.current.setPointerCapture(e.pointerId);
            }}
            onPointerUp={() => {
              const prev = drag.current;
              setTimeout(() => {
                if (prev === drag.current) drag.current = null;
              }, 100);
            }}
            onPointerMove={(e) => {
              const r = drag.current;
              if (!r || !e.buttons) return;
              const x = e.clientX - r.x,
                y = e.clientY - r.y;
              if (Math.abs(x) + Math.abs(y) < 4) return;
              r.moved = true;
              const [i, j, k, l, m] = r.cam;
              C(
                flat || pan || e.shiftKey
                  ? [
                      i,
                      j,
                      k,
                      l + (x * 860) / e.currentTarget.clientWidth,
                      m + (y * 860) / e.currentTarget.clientWidth,
                    ]
                  : [i + x / 155, j + y / 155, k, l, m],
              );
            }}
          >
            {shown.map((l, i) => {
              const x = map.get(l.a),
                y = map.get(l.b),
                mid = (x.X + y.X) / 2,
                h = (x.Y + y.Y) / 2,
                highlight =
                  l === active || l.a === active?.id || l.b === active?.id;
              const path =
                l.a === l.b
                  ? "M" + x.X + " " + x.Y + "c-100 -100 100 -100 0 0"
                  : "M" +
                    x.X +
                    " " +
                    x.Y +
                    (bands
                      ? " C" + mid + " " + x.Y + " " + mid + " " + y.Y + " "
                      : " L") +
                    y.X +
                    " " +
                    y.Y;
              return (
                <g key={l.id} {...pick(l)} data-edge={l.a + "→" + l.b}>
                  <path
                    d={path}
                    stroke="transparent"
                    fill="none"
                    strokeWidth={24}
                  />
                  <path
                    d={path}
                    stroke={highlight ? "#fff" : colors[l.type] || "#3568A8"}
                    strokeWidth={
                      bands
                        ? Math.max(1, (l.data.amount / max) * 36)
                        : highlight
                          ? 5
                          : 2.6
                    }
                    fill="none"
                    strokeDasharray={
                      ["Sequence", "Conflict", "Missing"].includes(l.type)
                        ? "6 5"
                        : ""
                    }
                  />
                  <text
                    x={mid}
                    y={h - 5 + (i % 2) * 12}
                    textAnchor="middle"
                    fontSize="14"
                    fill="#fff"
                    stroke="#081422"
                    strokeWidth="4"
                    paintOrder="stroke"
                  >
                    {shown.length < 15 || highlight
                      ? mask(l.label).slice(0, 24)
                      : ""}
                  </text>
                  <path
                    transform={
                      "translate(" +
                      mid +
                      "," +
                      h +
                      ") rotate(" +
                      (Math.atan2(y.Y - x.Y, y.X - x.X) * 180) / Math.PI +
                      ")"
                    }
                    d="M-6 -5L5 0L-6 5Z"
                    fill="#fff"
                  />
                  {highlight &&
                    !matchMedia("(prefers-reduced-motion: reduce)").matches && (
                      <circle r="5" fill="#22D3EE">
                        <animateMotion
                          path={path}
                          dur={1 / speed + "s"}
                          repeatCount="1"
                        />
                      </circle>
                    )}
                </g>
              );
            })}
            {points.map((n) => (
              <g
                key={n.id}
                {...pick(n)}
                data-node={n.id}
                transform={
                  "translate(" +
                  n.X +
                  "," +
                  n.Y +
                  ") scale(" +
                  Math.min(1.35, Math.max(0.78, n.k)) +
                  ")"
                }
              >
                <circle
                  r={active === n ? 16 : 11}
                  fill={
                    n.type === "Missing"
                      ? "#081422"
                      : colors[n.type] || "#3568A8"
                  }
                  stroke={
                    active === n
                      ? "white"
                      : n.type === "Missing"
                        ? "#D99A26"
                        : "#DCE4EC"
                  }
                  strokeWidth={active === n ? 4 : 1.5}
                />
                <text
                  y={-19}
                  textAnchor="middle"
                  fontSize={points.length > 20 ? 13 : 16}
                  fill="white"
                  stroke="#081422"
                  strokeWidth="5"
                  paintOrder="stroke"
                >
                  {points.length > 22 && zoom < 1.4 && active !== n
                    ? mask(n.label).slice(0, 9)
                    : mask(n.label).slice(0, 22)}
                </text>
              </g>
            ))}
          </svg>
          <div className="legend">
            <span>
              {points.length} nodes · {shown.length} links
            </span>
            <span>
              {flat || pan ? "Drag to pan" : "Drag to rotate · Shift to pan"}
            </span>
            <span>Dashed · inferred or unresolved</span>
          </div>
          <div className="actions">
            {[...new Set(points.map((n) => n.type))].map((k) => (
              <span
                key={k}
                style={{
                  borderLeft: "6px solid " + (colors[k] || "#3568A8"),
                  paddingLeft: 5,
                }}
              >
                {k}
              </span>
            ))}
          </div>
          <div className="bar">
            <div className="actions">
              <button
                onClick={() => {
                  A(false);
                  B(Math.max(0, pos - 1));
                }}
              >
                Previous
              </button>
              <button
                onClick={() => {
                  if (pos < 0 || pos === seq.length - 1) B(0);
                  A(!play);
                }}
              >
                {play ? "Pause" : "Play"}
              </button>
              <button
                onClick={() => {
                  A(false);
                  B(Math.min(seq.length - 1, pos + 1));
                }}
              >
                Next
              </button>
              <select
                aria-label="Playback speed"
                value={speed}
                onChange={(e) => V(+e.target.value)}
              >
                {[0.5, 1, 2, 4].map((x) => (
                  <option key={x} value={x}>
                    {x}×
                  </option>
                ))}
              </select>
            </div>
            {active && (
              <button onClick={() => S(active)}>
                {pos + 1} · {mask(active.label)}
              </button>
            )}
          </div>
          <input
            type="range"
            aria-label="Analysis position"
            min={0}
            max={Math.max(0, seq.length - 1)}
            value={Math.max(0, pos)}
            onChange={(e) => B(+e.target.value)}
          />
          <details>
            <summary>Search, filter and inspect records</summary>
            <input
              type="search"
              aria-label="Search nodes"
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
            <select
              aria-label="Entity filter"
              value={type}
              onChange={(e) => T(e.target.value)}
            >
              <option value="">All entities</option>
              {[...new Set(nodes.map((n) => n.type))].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            {[...points, ...shown].map((n) => (
              <button className="row" key={n.id} onClick={() => S(n)}>
                {n.type} · {mask(n.label)}
              </button>
            ))}
          </details>
          {filtered.length > limit && (
            <button onClick={() => L(limit + 50)}>
              Expand 50 more of {filtered.length}
            </button>
          )}
        </>
      ) : (
        <p>
          No applicable records in this view. Try adding evidence or changing
          the analysis.
        </p>
      )}
      {selected && (
        <Drawer title={mask(selected.label)} close={() => S(null)}>
          <h3>{selected.type}</h3>
          {selected.a && (
            <p>
              {mask(map.get(selected.a)?.label)} →{" "}
              {mask(map.get(selected.b)?.label)}
            </p>
          )}
          <p>
            {selected.data?.method ||
              selected.data?.reason ||
              selected.data?.limit ||
              selected.data?.state ||
              selected.data?.action ||
              selected.data?.signal ||
              selected.data?.row?.signals.join(", ")}
          </p>
          {selected.data?.text && (
            <div className="quoted">
              {selected.data.offset >= 0 ? (
                <>
                  {mask(selected.data.text.slice(0, selected.data.offset))}
                  <mark>{mask(selected.data.value)}</mark>
                  {mask(
                    selected.data.text.slice(
                      selected.data.offset + String(selected.data.value).length,
                    ),
                  )}
                </>
              ) : (
                mask(selected.data.text)
              )}
            </div>
          )}
          {selected.data?.bfs && (
            <>
              {["bfs", "dfs"].map((k) => (
                <details key={k}>
                  <summary>
                    {k.toUpperCase()} · {selected.data[k].order.join(" → ")}
                  </summary>
                  {selected.data[k].steps.map((x: any) => (
                    <p key={x.current}>
                      {x.current} → {x.next.join(", ")} · Frontier{" "}
                      {x.frontier.join(", ")}
                    </p>
                  ))}
                </details>
              ))}
              <p>
                Fan-in {selected.data.fanIn} · Fan-out {selected.data.fanOut} ·
                Cycle {selected.data.cycle ? "present" : "absent"}
              </p>
            </>
          )}
          {selected.data?.tx && (
            <p>
              {selected.data.tx} · {selected.data.currency}{" "}
              {selected.data.amount} {selected.data.time}
            </p>
          )}
          {!selected.a && (
            <button
              className="light"
              onClick={() => {
                H(selected.id);
                C([0, 0, 0.62, 0, 0]);
                T("");
                Q("");
                S(null);
              }}
            >
              Focus and expand neighbours
            </button>
          )}
          {target && open && (
            <button
              className="mainbtn"
              onClick={() => {
                S(null);
                open(target);
              }}
            >
              Open investigation
            </button>
          )}
          {selected.data?.refs?.map((r: any) => (
            <button
              key={r.ref}
              className="row"
              onClick={() => {
                S(null);
                open?.(cases.find((x: any) => x.id === r.id));
              }}
            >
              {r.id} · {r.row.id} · {r.time || "Undated"}
            </button>
          ))}
          <Tech value={selected.data} />
        </Drawer>
      )}
    </div>
  );
}
