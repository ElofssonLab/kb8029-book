/* Keyboard-accessible profile graph for Session 5's training alignment. */
(() => {
  "use strict";

  const svgNS = "http://www.w3.org/2000/svg";
  const styles = {
    M: { name: "Match", fill: "#d5edcc", border: "#48734a" },
    D: { name: "Delete", fill: "#fff0ac", border: "#84631f" },
    I: { name: "Insert", fill: "#edd8ee", border: "#865288" },
    B: { name: "Begin", fill: "#e0e8fb", border: "#53678d" },
    E: { name: "End", fill: "#e0e8fb", border: "#53678d" },
  };
  const row = { M: 72, D: 146, I: 220, B: 146, E: 146 };
  const palette = { edge: "#81798e", traced: "#245a76", selected: "#5e3284", destination: "#a34b23" };
  let graphNumber = 0;

  function svgNode(tag, attrs = {}, content) {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function screenLabel(state) {
    const { name } = styles[state[0]];
    return state.length === 1 ? name : name + " " + state.slice(1) + " (" + state + ")";
  }

  function diagramLabel(state) {
    return state.replace(/\d/g, digit => "₀₁₂₃₄₅₆₇₈₉"[digit]);
  }

  function localShape(kind, extra = {}) {
    if (kind === "M") return svgNode("rect", { x: -22, y: -19, width: 44, height: 38, rx: 4, ...extra });
    if (kind === "I") return svgNode("path", { d: "M0 -21 L26 0 L0 21 L-26 0 Z", ...extra });
    return svgNode("circle", { r: 20, ...extra });
  }

  function rayBoundary(point, other, padding) {
    const dx = other.x - point.x;
    const dy = other.y - point.y;
    const distance = Math.hypot(dx, dy);
    const t = point.kind === "M" ? 1 / Math.max(Math.abs(dx) / 22, Math.abs(dy) / 19)
      : point.kind === "I" ? 1 / (Math.abs(dx) / 26 + Math.abs(dy) / 21) : 20 / distance;
    return [point.x + dx * (t + padding / distance), point.y + dy * (t + padding / distance)];
  }

  function edgePath(from, to) {
    if (from === to) {
      const { x, y } = from;
      return "M " + (x + 13) + " " + (y + 11) + " C " + (x + 35) + " " + (y + 45) +
        " " + (x - 35) + " " + (y + 45) + " " + (x - 13) + " " + (y + 12);
    }
    const [x1, y1] = rayBoundary(from, to, 1.5);
    const [x2, y2] = rayBoundary(to, from, 3);
    return "M " + x1 + " " + y1 + " L " + x2 + " " + y2;
  }

  function legend() {
    const line = document.createElement("div");
    line.className = "d-flex flex-wrap gap-3 small mt-2";
    const entries = [
      ["M", "Match emits a residue"],
      ["D", "Delete is silent"],
      ["I", "Insert emits a residue"],
      ["B", "Begin and End"],
    ];
    for (const [kind, name] of entries) {
      const item = document.createElement("span");
      item.className = "d-inline-flex align-items-center gap-1";
      const icon = svgNode("svg", { width: 17, height: 17, viewBox: "-31 -26 62 52", "aria-hidden": "true" });
      icon.append(localShape(kind, { fill: styles[kind].fill, stroke: styles[kind].border, "stroke-width": 3 }));
      item.append(icon, name);
      line.append(item);
    }
    const pathKey = document.createElement("span");
    pathKey.className = "d-inline-flex align-items-center gap-1";
    const trace = svgNode("svg", { width: 24, height: 14, viewBox: "0 0 24 14", "aria-hidden": "true" });
    trace.append(svgNode("path", { d: "M2 7 H22", stroke: palette.traced, "stroke-width": 4.5, "stroke-linecap": "round" }));
    pathKey.append(trace, "Selected protein path");
    line.append(pathKey);
    return line;
  }

  function renderProfileHMMGraph({ states, outgoing, onState }) {
    const modelSize = states.filter(state => state[0] === "M").length;
    const pitch = 98;
    const first = 126;
    const last = first + (modelSize - 1) * pitch;
    const viewWidth = last + 145;
    const positions = new Map(states.map(state => {
      const kind = state[0];
      const index = Number(state.slice(1));
      const x = kind === "B" ? 35 : kind === "E" ? last + 108
        : first + pitch * (index - 1 + (kind === "I" ? 0.5 : 0));
      return [state, { x, y: row[kind], kind }];
    }));

    const pane = document.createElement("div");
    pane.className = "mb-3";
    const scroll = document.createElement("div");
    scroll.className = "border rounded";
    scroll.style.overflowX = "auto";
    scroll.setAttribute("role", "region");
    scroll.setAttribute("aria-label", "Interactive profile HMM. Scroll horizontally to see all positions.");
    scroll.tabIndex = 0;
    const diagram = svgNode("svg", {
      viewBox: "0 0 " + viewWidth + " 278",
      width: "100%",
      "font-family": "system-ui, sans-serif",
      role: "group",
      "aria-label": "Profile states and allowed transitions",
    });
    diagram.style.display = "block";
    diagram.style.minWidth = Math.max(410, 74 * modelSize + 116) + "px";
    const markerPrefix = "s05-hmm-arrow-" + ++graphNumber + "-";
    const marker = kind => "url(#" + markerPrefix + kind + ")";
    const defs = svgNode("defs");
    for (const kind of ["edge", "traced", "selected"]) {
      const size = kind === "edge" ? 7 : 10;
      const arrow = svgNode("marker", {
        id: markerPrefix + kind, viewBox: "0 0 8 8", refX: 7.1, refY: 4, markerWidth: size, markerHeight: size,
        orient: "auto", markerUnits: "userSpaceOnUse",
      });
      arrow.append(svgNode("path", { d: "M0 0 L8 4 L0 8 Z", fill: palette[kind] }));
      defs.append(arrow);
    }
    diagram.append(defs, svgNode("rect", { width: viewWidth, height: 278, fill: "#faf9fc" }));
    const labels = svgNode("g", { "font-size": 15, "font-weight": 640, "text-anchor": "middle", fill: "#474152", "aria-hidden": "true" });
    for (let i = 1; i <= modelSize; i++) {
      const x = positions.get("M" + i).x;
      labels.append(svgNode("text", { x, y: 32 }, String(i)));
    }
    diagram.append(labels);
    const lines = svgNode("g", { "aria-hidden": "true", "pointer-events": "none" });
    const edges = new Map();
    for (const state of states) {
      for (const next of outgoing(state)) {
        const line = svgNode("path", {
          d: edgePath(positions.get(state), positions.get(next)),
          fill: "none",
          "stroke-linecap": "round",
          "data-edge": state + "-" + next,
        });
        lines.append(line);
        edges.set(state + "-" + next, line);
      }
    }
    diagram.append(lines);

    const nodes = new Map();
    for (const state of states) {
      const { x, y, kind } = positions.get(state);
      const control = svgNode("g", {
        transform: "translate(" + x + " " + y + ")",
        role: "button",
        tabindex: 0,
        "aria-label": screenLabel(state),
        "aria-pressed": "false",
        "data-state": state,
      });
      control.style.cursor = "pointer";
      const focus = svgNode("rect", {
        x: -31, y: -27, width: 62, height: 54, rx: 6, fill: "none", opacity: 0,
        stroke: "#0a71ae", "stroke-width": 2,
      });
      const shape = localShape(kind, { fill: styles[kind].fill });
      const text = svgNode("text", {
        y: 6, "text-anchor": "middle", "font-size": 19, "font-weight": 700, fill: "#30283a",
        "pointer-events": "none",
      }, diagramLabel(state));
      control.append(focus, shape, text);
      control.addEventListener("focus", () => focus.setAttribute("opacity", "1"));
      control.addEventListener("blur", () => focus.setAttribute("opacity", "0"));
      control.addEventListener("click", () => onState(state));
      control.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onState(state);
        }
      });
      nodes.set(state, { control, shape, kind });
      diagram.append(control);
    }
    scroll.append(diagram);
    pane.append(scroll, legend());

    function update({ source = null, destination = null, trace = [] } = {}) {
      const path = new Set(trace.slice(1).map((state, i) => trace[i] + "-" + state));
      const selected = source + "-" + destination;
      for (const [key, line] of edges) {
        const kind = key === selected ? "selected" : path.has(key) ? "traced" : "edge";
        line.setAttribute("stroke", palette[kind]);
        line.setAttribute("stroke-width", kind === "selected" ? 5.5 : kind === "traced" ? 4.5 : 1.2);
        line.setAttribute("opacity", path.size && kind === "edge" ? 0.33 : 1);
        line.setAttribute("marker-end", marker(kind));
        if (kind !== "edge") lines.append(line);
      }
      if (edges.has(selected)) lines.append(edges.get(selected));
      for (const [state, { control, shape, kind }] of nodes) {
        const currentRole = state === source ? "source" : state === destination ? "destination" : "";
        control.setAttribute("aria-pressed", String(Boolean(currentRole)));
        control.setAttribute("data-selected-as", currentRole);
        shape.setAttribute("stroke-width", currentRole ? "3.2" : "1.5");
        shape.setAttribute("stroke", currentRole === "source" ? palette.selected
          : currentRole === "destination" ? palette.destination : styles[kind].border);
      }
    }
    update();
    return { pane, update };
  }

  window.renderProfileHMMGraph = renderProfileHMMGraph;
})();
