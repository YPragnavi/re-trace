import React, { useRef, useEffect, useState, useLayoutEffect } from "react";
import { Move, RotateCcw, ZoomIn, ZoomOut, Orbit, Focus } from "lucide-react";
// @ts-ignore Three's runtime is bundled locally
import * as THREE from "three";
export const palette: any = {
  account: "#529aff",
  case: "#22d3ee",
  signal: "#ff687a",
  support: "#40d997",
  unknown: "#f5bf54",
  other: "#a9b7c9",
  link: "#2cc4bc",
  hypothesis: "#ae8bff",
  artifact: "#22d3ee",
};
const color = (x: any) => palette[x.t] || palette.other;
const home = [-0.23, 0.14, 1, 0, 0];
export function Stage3D({
  nodes,
  lines = [],
  active,
  select,
  axes = false,
  flat,
  setFlat,
}: any) {
  const div = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    drag = useRef<any>(null),
    gl = useRef<any>(null);
  const [[w, h], size] = useState([900, 520]),
    [cam, C] = useState(home),
    [pan, P] = useState(false),
    [fallback, K] = useState(false),
    [focus, F] = useState("");
  const [u, v, zoom, x, y] = cam,
    planar = flat || fallback;
  useLayoutEffect(() => {
    const ob = new ResizeObserver(([r]) =>
      size([
        Math.max(1, r.contentRect.width),
        Math.max(1, r.contentRect.height),
      ]),
    );
    ob.observe(div.current!);
    return () => ob.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (flat) return;
    const el = canvas.current!;
    try {
      const ctx = el.getContext("webgl2", {
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      });
      if (!ctx) {
        K(true);
        return;
      }
      const renderer = new THREE.WebGLRenderer({
        canvas: el,
        context: ctx,
        alpha: true,
        antialias: true,
      });
      renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
      gl.current = renderer;
      return () => {
        renderer.dispose();
        gl.current = null;
      };
    } catch {
      K(true);
    }
  }, [flat]);
  const origin = nodes.find((n: any) => n.id === focus);
  const camera = new THREE.PerspectiveCamera(37, w / h, 0.1, 5000);
  const range = Math.max(325, (360 * h) / w) / zoom;
  camera.position.set(0, 0, range / Math.tan((37 * Math.PI) / 360));
  camera.updateMatrixWorld();
  const project = (n: any) => {
    const vec = new THREE.Vector3(
      n.x - (origin?.x || 0),
      n.y - (origin?.y || 0),
      planar ? 0 : n.z - (origin?.z || 0),
    );
    if (!planar) vec.applyEuler(new THREE.Euler(v, u, 0, "YXZ"));
    vec.x += (x * 2 * range) / h;
    vec.y -= (y * 2 * range) / h;
    const p = vec.clone().project(camera);
    return {
      ...n,
      vec,
      X: ((1 + p.x) * w) / 2,
      Y: ((1 - p.y) * h) / 2,
      clip: p.z >= 1 || p.z <= -1,
    };
  };
  const pts = nodes.map(project),
    map = new Map<string, any>(pts.map((n: any) => [n.id, n]));
  const segs = lines
    .map((e: any) => ({ ...e, a: map.get(e.from), b: map.get(e.to) }))
    .filter((e: any) => e.a && e.b && !e.a.clip && !e.b.clip);
  useLayoutEffect(() => {
    if (!gl.current || planar) return;
    const r = gl.current;
    r.setSize(w, h, false);
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 1.45));
    const light = new THREE.DirectionalLight(0xffffff, 2.1);
    light.position.set(-2, 5, 4);
    scene.add(light);
    for (const n of pts) {
      if (n.guide) continue;
      const rad =
        Math.max(6, Math.min(21, (10 * range) / 350)) *
        (active === n.id ? 1.32 : 1);
      const geo =
        n.t === "account"
          ? new THREE.CylinderGeometry(rad, rad, rad * 1.7, 24)
          : n.t === "case"
            ? new THREE.IcosahedronGeometry(rad * 1.45, 1)
            : n.t === "signal"
              ? new THREE.OctahedronGeometry(rad * 1.5)
              : new THREE.SphereGeometry(rad, 18, 12);
      const obj = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({
          color: color(n),
          roughness: 0.4,
          emissive: color(n),
          emissiveIntensity: 0.22,
        }),
      );
      obj.position.copy(n.vec);
      obj.rotation.set(v, u, 0);
      scene.add(obj);
    }
    for (const e of segs) {
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([e.a.vec, e.b.vec]),
        new THREE.LineBasicMaterial({
          color: color(e),
          transparent: true,
          opacity: e.guide ? 0.28 : 0.7,
        }),
      );
      scene.add(line);
    }
    r.render(scene, camera);
    scene.traverse((o: any) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
  });
  const boxes: any[] = [],
    labels: any[] = [];
  const targets = [
    ...pts.filter((p: any) => !p.clip && p.label),
    ...segs
      .filter((e: any) => e.label)
      .map((e: any) => ({
        ...e,
        X: (e.a.X + e.b.X) / 2,
        Y: (e.a.Y + e.b.Y) / 2,
        edge: true,
      })),
  ];
  targets.sort(
    (a: any, b: any) =>
      Number(b.id === active) - Number(a.id === active) ||
      Number(!!b.edge) - Number(!!a.edge),
  );
  for (const n of targets) {
    if (n.X < 0 || n.X > w || n.Y < 0 || n.Y > h) continue;
    const text = n.label,
      sw = Math.min(
        w * 0.49,
        Math.min(zoom > 1.2 ? 222 : 164, Math.max(62, text.length * 7.4 + 23)),
      ),
      sh = 27;
    const left = Math.max(2, Math.min(w - sw - 2, n.X - sw / 2));
    for (let i = 0; i < 21; i++) {
      const top =
        n.Y +
        (i % 2 ? 1 : -1) * (Math.floor(i / 2) * 31 + (n.edge ? 2 : 16)) -
        (i % 2 ? 0 : sh);
      if (
        top < 1 ||
        top + sh > h ||
        boxes.some(
          (b) =>
            left < b.l + b.w + 4 &&
            left + sw + 4 > b.l &&
            top < b.t + sh + 2 &&
            top + sh + 2 > b.t,
        )
      )
        continue;
      boxes.push({ l: left, t: top, w: sw });
      labels.push({ ...n, left, top, sw, sh });
      break;
    }
  }
  function reset() {
    C(home);
    F("");
  }
  const click = (n: any) => {
    if (!drag.current?.moved) select(n);
  };
  return (
    <div
      className="threeArea"
      ref={div}
      data-renderer={planar ? "2D" : "WebGL"}
      onPointerDown={(e) => {
        if ((e.target as Element).closest("button")) return;
        drag.current = { x: e.clientX, y: e.clientY, cam };
      }}
      onPointerMove={(e) => {
        const r = drag.current;
        if (!r || !e.buttons) return;
        const a = e.clientX - r.x,
          b = e.clientY - r.y;
        if (Math.abs(a) + Math.abs(b) < 4) return;
        r.moved = true;
        const [i, j, k, l, m] = r.cam;
        C(
          planar || pan || e.shiftKey
            ? [i, j, k, l + a, m + b]
            : [
                i + a / 180,
                Math.max(-1.5, Math.min(1.5, j + b / 180)),
                k,
                l,
                m,
              ],
        );
      }}
      onPointerUp={() => {
        const d = drag.current;
        setTimeout(() => {
          if (d === drag.current) drag.current = null;
        }, 60);
      }}
    >
      {!planar && <canvas ref={canvas} />}
      <svg width={w} height={h} className="overlay">
        {segs.map((e: any, i: number) => {
          const { a, b } = e,
            angle = (Math.atan2(b.Y - a.Y, b.X - a.X) * 180) / Math.PI;
          const d =
            a.id === b.id
              ? "M" + a.X + " " + a.Y + " c-85 -90 85 -90 0 0"
              : "M" + a.X + " " + a.Y + " L" + b.X + " " + b.Y;
          return (
            <g key={i} onClick={() => !e.guide && click(e)}>
              <path d={d} stroke="transparent" strokeWidth={16} fill="none" />
              <path
                d={d}
                stroke={color(e)}
                opacity={e.guide ? 0.38 : 0.88}
                strokeDasharray={e.dash ? "5 5" : ""}
                strokeWidth={e.id === active ? 4 : e.guide ? 1 : 2}
                fill="none"
              />
              {e.arrow && (
                <path
                  transform={
                    "translate(" +
                    (a.X * 0.2 + b.X * 0.8) +
                    " " +
                    (a.Y * 0.2 + b.Y * 0.8) +
                    ") rotate(" +
                    angle +
                    ")"
                  }
                  d="M-7 -5 L5 0 L-7 5Z"
                  fill={color(e)}
                />
              )}
              {active === e.id &&
                !matchMedia("(prefers-reduced-motion: reduce)").matches && (
                  <circle r="5" fill="white">
                    <animateMotion key={active} path={d} dur="1.1s" />
                  </circle>
                )}
            </g>
          );
        })}
        {pts
          .filter((p: any) => !p.clip && !p.guide)
          .map((n: any) => (
            <circle
              key={n.id}
              cx={n.X}
              cy={n.Y}
              r={active === n.id ? 15 : 11}
              fill={planar ? color(n) : "transparent"}
              stroke={active === n.id ? "white" : color(n)}
              strokeOpacity={active === n.id ? 1 : 0.4}
              onClick={() => click(n)}
            />
          ))}
        {labels.map((n) => (
          <path
            key={n.id}
            d={
              "M" +
              n.X +
              " " +
              n.Y +
              " L" +
              (n.left + n.sw / 2) +
              " " +
              (n.top + n.sh / 2)
            }
            stroke={color(n)}
            opacity=".4"
            pointerEvents="none"
          />
        ))}
      </svg>
      {labels.map((n) => (
        <button
          key={n.id}
          data-point={n.id}
          title={n.label}
          style={{
            left: n.left,
            top: n.top,
            width: n.sw,
            borderColor: color(n),
          }}
          className={"pin " + (active === n.id ? "hot" : "")}
          onClick={() => select(n)}
        >
          {n.label}
        </button>
      ))}
      <span className="engineLabel">{planar ? "2D" : "3D · WebGL"}</span>
      <div className="camera">
        {!fallback && (
          <button onClick={() => setFlat(!flat)}>{flat ? "3D" : "2D"}</button>
        )}
        {!planar && (
          <button title={pan ? "Rotate" : "Pan"} onClick={() => P(!pan)}>
            {pan ? <Orbit /> : <Move />}
          </button>
        )}
        <button
          title="Zoom in"
          onClick={() => C([u, v, Math.min(4, zoom * 1.24), x, y])}
        >
          <ZoomIn />
        </button>
        <button
          title="Zoom out"
          onClick={() => C([u, v, Math.max(0.3, zoom * 0.8), x, y])}
        >
          <ZoomOut />
        </button>
        <button
          title="Focus current"
          onClick={() => {
            const n =
              map.get(active) ||
              map.get(segs.find((e: any) => e.id === active)?.to);
            if (n) {
              F(n.id);
              C([u, v, 1.45, 0, 0]);
            }
          }}
        >
          <Focus />
        </button>
        <button title="Reset camera" onClick={reset}>
          <RotateCcw />
        </button>
      </div>
    </div>
  );
}
