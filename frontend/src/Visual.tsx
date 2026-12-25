import React, { useEffect, useRef } from "react";
import { ReactFlow, Background, Controls, MarkerType } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import cytoscape from "cytoscape";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
export function Flow({ result, pattern }: any) {
  const labels = [
    "Fixture JSON",
    pattern || "Legacy text",
    result?.actual?.decision || result?.status || "Await execution",
    result?.status || "Validation",
  ];
  return (
    <div style={{ height: 235 }}>
      <ReactFlow
        fitView
        nodes={labels.map((label, i) => ({
          id: String(i),
          position: { x: i % 2 ? 230 : 0, y: i * 90 },
          data: { label },
          style: {
            width: 190,
            borderColor: i === 2 ? "#007F86" : "#3568A8",
            color: "#172B3D",
          },
        }))}
        edges={[1, 2, 3].map((i) => ({
          id: "e" + i,
          source: String(i - 1),
          target: String(i),
          markerEnd: { type: MarkerType.ArrowClosed },
        }))}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
export function Graph({ edges, onSelect }: any) {
  const el = useRef(null);
  useEffect(() => {
    const ids = Array.from(new Set<string>(edges.flat()));
    const cy = cytoscape({
      container: el.current,
      elements: [
        ...ids.map((id) => ({ data: { id } })),
        ...edges.map(([source, target]: string[]) => ({
          data: { source, target },
        })),
      ],
      layout: { name: "circle", padding: 42 },
      style: [
        {
          selector: "node",
          style: {
            label: "data(id)",
            "background-color": "#007F86",
            "text-valign": "center",
            color: "white",
            width: 50,
            height: 50,
            "font-size": 12,
          },
        },
        {
          selector: "edge",
          style: {
            "curve-style": "bezier",
            "target-arrow-shape": "triangle",
            "line-color": "#3568A8",
            "target-arrow-color": "#3568A8",
          },
        },
      ],
    });
    cy.on("tap", "node", (e) =>
      onSelect({
        node: e.target.id(),
        incoming: e.target.indegree(),
        outgoing: e.target.outdegree(),
      }),
    );
    return () => {
      cy.destroy();
    };
  }, [edges]);
  return <div ref={el} style={{ height: 285 }} />;
}
export function Bars({ data }: any) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ left: -25, top: 12, right: 12 }}>
        <CartesianGrid vertical={false} stroke="#DCE4EC" />
        <XAxis dataKey="name" tickLine={false} fontSize={11} />
        <YAxis fontSize={11} axisLine={false} tickLine={false} />
        <Tooltip />
        <Bar
          isAnimationActive={false}
          dataKey="value"
          fill="#007F86"
          radius={[3, 3, 0, 0]}
          maxBarSize={40}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
