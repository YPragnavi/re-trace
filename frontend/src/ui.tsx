import React, { useEffect, useRef } from "react";
import {
  X,
  ChevronRight,
  FileSearch,
  AlertTriangle,
  ShieldCheck,
  Info,
  Check,
} from "lucide-react";
import { Inquiry, Artifact, label } from "./inquiries";
export function Drawer({ title, close, children }: any) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="drawer"
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="bar">
          <h2>{title}</h2>
          <button aria-label="Close details" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Tech({ value, name = "Technical details" }: any) {
  return (
    <details className="tech">
      <summary>{name}</summary>
      <pre>{JSON.stringify(value, null, 2)}</pre>
    </details>
  );
}
export function Tag({ children, tone = "neutral" }: any) {
  const Icon =
    tone === "good"
      ? Check
      : tone === "danger" || tone === "warn"
        ? AlertTriangle
        : Info;
  return (
    <span className={"ptag " + tone}>
      <Icon size={14} />
      {children}
    </span>
  );
}
export function NoData({ heading, children }: any) {
  return (
    <div className="nodata">
      <FileSearch />
      <h2>{heading}</h2>
      <p>{children}</p>
    </div>
  );
}
export function Evidence({ q, idx }: { q: Inquiry; idx: number }) {
  const x = q.items[idx],
    code = label(idx),
    rows = q.analysis?.rows.filter((row: any) => row.artifact === code) || [];
  if (!x) return null;
  return (
    <div className="extracted">
      <div>
        <h3>Original · {x.kind}</h3>
        {x.image ? (
          <img
            alt="Submitted evidence"
            src={
              "data:image/" +
              (x.image.startsWith("/9j") ? "jpeg" : "png") +
              ";base64," +
              x.image
            }
          />
        ) : (
          <div className="quoted">{x.text}</div>
        )}
        {x.manual && <p>Manual note · {x.manual}</p>}
      </div>
      <div>
        <h3>Automatically extracted</h3>
        {!q.analysis ? (
          <p>Analyze evidence to extract details.</p>
        ) : !rows.length ? (
          <p>No readable records. Check the source.</p>
        ) : (
          rows.map((r: any) => (
            <div key={r.id} className="values">
              <b>
                {r.origin} · Line {r.line}
              </b>
              {Object.entries({
                ...r.fields,
                Amounts: r.amounts.map((s: any) => s.join(" ")),
                URLs: r.urls,
                Time: r.timestamps,
                Identifiers: r.identifiers,
                Emails: r.emails,
                Concepts: Object.keys(r.language?.matches || {}),
              }).map(([k, v]: any) =>
                v?.length ? (
                  <div key={k}>
                    <span>{k.replaceAll("_", " ")}</span>
                    <b>{Array.isArray(v) ? v.join(", ") : v}</b>
                  </div>
                ) : null,
              )}
              {r.warnings.map((w: string) => (
                <Tag key={w} tone="warn">
                  {w}
                </Tag>
              ))}
            </div>
          ))
        )}
      </div>
      <div className="full">
        <Tech
          name="View extraction details"
          value={{
            artifact: code,
            transcript: x.image ? x.text : undefined,
            fragments: rows.map(({ signals, rules, ...z }: any) => z),
            processing:
              "Line-based extraction · ISO timestamps · normalized vocabulary · UTF-8",
          }}
        />
      </div>
    </div>
  );
}
export function Originals({ q, ids }: any) {
  const indices = [
    ...new Set<number>(
      ids.map((id: string) => Number(id.slice(1).split(".")[0]) - 1),
    ),
  ].filter((i) => q.items[i]);
  return (
    <>
      {indices.map((i) => (
        <details key={i}>
          <summary>
            {label(i)} · View original {q.items[i].kind}
          </summary>
          <Evidence q={q} idx={i} />
        </details>
      ))}
    </>
  );
}
export const pretty = (x: string) => x.replaceAll("_", " ");
