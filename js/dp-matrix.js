// Interactive dynamic-programming alignment matrix.
//
// No external dependencies, by design — the same rule as quiz-widget.js in
// this directory. An external asset that fails to load silently is worse than
// a plain HTML/CSS/JS element that always works, and this one has to work in
// a lab room on whatever network the university gives us that morning.
//
// Usage, from a qmd page:
//
//   ```{=html}
//   <div id="nw-step"></div>
//   <script>
//   renderDP("nw-step", {
//     mode: "step",              // "step" | "guess" | "fill" | "traceback"
//     a: "TGCATTA",              // rows,    read top to bottom
//     b: "GCATTAC",              // columns, read left to right
//     scoring: "identity",       // "identity" | "blosum62"
//     match: 3, mismatch: -1,    // used when scoring is "identity"
//     gap: -2,
//     local: false               // false = Needleman-Wunsch, true = Smith-Waterman
//   });
//   </script>
//   ```
//
// A `{=html}` block is dropped from the PDF build, so the PDF simply does not
// show the widget. Put the static worked example in the prose, not in here.
//
// The recurrence is the one in Session 4; nothing here is adapted from anyone
// else's code. Lukas Kall's alignviz does the "step through it" part well but
// is a Streamlit server with no substitution matrix, which is why this exists.

// BLOSUM62, generated from Biopython's copy of the NCBI matrix.
const BLOSUM62_ALPHA = "ARNDCQEGHILKMFPSTWYVBZX*";
const BLOSUM62_ROWS = [
  "4,-1,-2,-2,0,-1,-1,0,-2,-1,-1,-1,-1,-2,-1,1,0,-3,-2,0,-2,-1,0,-4",
  "-1,5,0,-2,-3,1,0,-2,0,-3,-2,2,-1,-3,-2,-1,-1,-3,-2,-3,-1,0,-1,-4",
  "-2,0,6,1,-3,0,0,0,1,-3,-3,0,-2,-3,-2,1,0,-4,-2,-3,3,0,-1,-4",
  "-2,-2,1,6,-3,0,2,-1,-1,-3,-4,-1,-3,-3,-1,0,-1,-4,-3,-3,4,1,-1,-4",
  "0,-3,-3,-3,9,-3,-4,-3,-3,-1,-1,-3,-1,-2,-3,-1,-1,-2,-2,-1,-3,-3,-2,-4",
  "-1,1,0,0,-3,5,2,-2,0,-3,-2,1,0,-3,-1,0,-1,-2,-1,-2,0,3,-1,-4",
  "-1,0,0,2,-4,2,5,-2,0,-3,-3,1,-2,-3,-1,0,-1,-3,-2,-2,1,4,-1,-4",
  "0,-2,0,-1,-3,-2,-2,6,-2,-4,-4,-2,-3,-3,-2,0,-2,-2,-3,-3,-1,-2,-1,-4",
  "-2,0,1,-1,-3,0,0,-2,8,-3,-3,-1,-2,-1,-2,-1,-2,-2,2,-3,0,0,-1,-4",
  "-1,-3,-3,-3,-1,-3,-3,-4,-3,4,2,-3,1,0,-3,-2,-1,-3,-1,3,-3,-3,-1,-4",
  "-1,-2,-3,-4,-1,-2,-3,-4,-3,2,4,-2,2,0,-3,-2,-1,-2,-1,1,-4,-3,-1,-4",
  "-1,2,0,-1,-3,1,1,-2,-1,-3,-2,5,-1,-3,-1,0,-1,-3,-2,-2,0,1,-1,-4",
  "-1,-1,-2,-3,-1,0,-2,-3,-2,1,2,-1,5,0,-2,-1,-1,-1,-1,1,-3,-1,-1,-4",
  "-2,-3,-3,-3,-2,-3,-3,-3,-1,0,0,-3,0,6,-4,-2,-2,1,3,-1,-3,-3,-1,-4",
  "-1,-2,-2,-1,-3,-1,-1,-2,-2,-3,-3,-1,-2,-4,7,-1,-1,-4,-3,-2,-2,-1,-2,-4",
  "1,-1,1,0,-1,0,0,0,-1,-2,-2,0,-1,-2,-1,4,1,-3,-2,-2,0,0,0,-4",
  "0,-1,0,-1,-1,-1,-1,-2,-2,-1,-1,-1,-1,-2,-1,1,5,-2,-2,0,-1,-1,0,-4",
  "-3,-3,-4,-4,-2,-2,-3,-2,-2,-3,-2,-3,-1,1,-4,-3,-2,11,2,-3,-4,-3,-2,-4",
  "-2,-2,-2,-3,-2,-1,-2,-3,2,-1,-1,-2,-1,3,-3,-2,-2,2,7,-1,-3,-2,-1,-4",
  "0,-3,-3,-3,-1,-2,-2,-3,-3,3,1,-2,1,-1,-2,-2,0,-3,-1,4,-3,-2,-1,-4",
  "-2,-1,3,4,-3,0,1,-1,0,-3,-4,0,-3,-3,-2,0,-1,-4,-3,-3,4,1,-1,-4",
  "-1,0,0,1,-3,3,4,-2,0,-3,-3,1,-1,-3,-1,0,-1,-3,-2,-2,1,4,-1,-4",
  "0,-1,-1,-1,-2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-2,0,0,-2,-1,-1,-1,-1,-1,-4",
  "-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,1"
];

const BLOSUM62 = (function () {
  const t = {};
  for (let r = 0; r < BLOSUM62_ALPHA.length; r++) {
    const row = {};
    const vals = BLOSUM62_ROWS[r].split(",");
    for (let c = 0; c < BLOSUM62_ALPHA.length; c++) row[BLOSUM62_ALPHA[c]] = parseInt(vals[c], 10);
    t[BLOSUM62_ALPHA[r]] = row;
  }
  return t;
})();

// ---------------------------------------------------------------- the engine

function dpDefaults(cfg) {
  const c = Object.assign({
    mode: "step",
    // A short pair for the general-purpose demos.
    a: "AWGHE",
    b: "AWHEA",
    scoring: "identity",
    match: 1,
    mismatch: -1,
    gap: -1,
    local: false,
    questions: 5,
    showPointers: true,
    pairScores: null,   // symmetric pair overrides, e.g. { AG: 0 }
    incomingArrows: false,
    columnFirst: false,
    viewSelect: false,
    chooseAlignment: false,
    caption: null,
    controls: false,   // show the settings bar above the matrix
    modes: null,       // several modes with a switcher, e.g. ["step","guess","fill"]
    // Two side panels, for the page where the whole matrix is filled by hand.
    // Off everywhere else: with both off the DOM is exactly what it was, which
    // the Session 4 slide screenshots depend on.
    scoringTable: false,  // the substitution matrix actually in use, beside the grid
    calculator: false,    // a four-function calculator, so the arithmetic is not in the head
    // "Reveal the answers" is right for a page someone is playing with and
    // wrong for an exercise that counts, so it is a switch rather than a rule.
    // It governs "Fill it in" only; "Guess a cell" keeps its own "Show me".
    reveal: true,
    liveCheck: false,     // mark each cell as it is typed, rather than only on demand
    tracebackStep: false  // offer the traceback once the matrix is right
  }, cfg || {});
  c.a = String(c.a).toUpperCase().replace(/[^A-Z*]/g, "");
  c.b = String(c.b).toUpperCase().replace(/[^A-Z*]/g, "");
  return c;
}

function dpScorer(cfg) {
  if (cfg.scoring === "blosum62") {
    return function (x, y) {
      const row = BLOSUM62[x] || BLOSUM62["X"];
      const v = row[y];
      return v === undefined ? BLOSUM62["X"]["X"] : v;
    };
  }
  return function (x, y) {
    return cfg.pairScores?.[x + y] ?? cfg.pairScores?.[y + x] ??
      (x === y ? cfg.match : cfg.mismatch);
  };
}

// Fills V and the pointer table. V[i][j] indexes residue i of a and j of b,
// so row 0 and column 0 are the empty-prefix border.
function computeDP(cfg) {
  const s = dpScorer(cfg);
  const n = cfg.a.length, m = cfg.b.length;
  const V = [], ptr = [];
  for (let i = 0; i <= n; i++) { V.push(new Array(m + 1).fill(0)); ptr.push([]); for (let j = 0; j <= m; j++) ptr[i].push([]); }

  V[0][0] = 0;
  for (let j = 1; j <= m; j++) { V[0][j] = cfg.local ? 0 : j * cfg.gap; if (!cfg.local) ptr[0][j] = ["left"]; }
  for (let i = 1; i <= n; i++) { V[i][0] = cfg.local ? 0 : i * cfg.gap; if (!cfg.local) ptr[i][0] = ["up"]; }

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const sub = s(cfg.a[i - 1], cfg.b[j - 1]);
      const d = V[i - 1][j - 1] + sub;
      const u = V[i - 1][j] + cfg.gap;
      const l = V[i][j - 1] + cfg.gap;
      let best = Math.max(d, u, l);
      if (cfg.local) best = Math.max(0, best);
      const p = [];
      if (d === best) p.push("diag");
      if (u === best) p.push("up");
      if (l === best) p.push("left");
      V[i][j] = best;
      ptr[i][j] = p;
    }
  }
  return { V: V, ptr: ptr, n: n, m: m, score: dpScorer(cfg) };
}

// The three candidates for one interior cell, as numbers and as prose.
function dpCandidates(cfg, dp, i, j) {
  const sub = dp.score(cfg.a[i - 1], cfg.b[j - 1]);
  return {
    sub: sub,
    diag: dp.V[i - 1][j - 1] + sub,
    up: dp.V[i - 1][j] + cfg.gap,
    left: dp.V[i][j - 1] + cfg.gap
  };
}

function dpStartCell(cfg, dp) {
  if (!cfg.local) return [dp.n, dp.m];
  let bi = 0, bj = 0, best = -Infinity;
  for (let i = 0; i <= dp.n; i++) for (let j = 0; j <= dp.m; j++) {
    if (dp.V[i][j] > best) { best = dp.V[i][j]; bi = i; bj = j; }
  }
  return [bi, bj];
}

const DP_OFFSETS = { diag: [-1, -1], up: [-1, 0], left: [0, -1] };

// Walk from the start cell. The pointer order supplies the default choice,
// while the traceback view can choose a different predecessor at a tie.
function dpTraceback(cfg, dp, choices = [], limit = Infinity) {
  let [i, j] = dpStartCell(cfg, dp);
  const path = [[i, j]];
  const score = dp.V[i][j];
  const moves = [];
  let A = "", B = "";
  while (moves.length < limit) {
    if (cfg.local && dp.V[i][j] === 0) break;
    if (i === 0 && j === 0) break;
    const p = dp.ptr[i][j];
    const chosen = choices[moves.length];
    const move = p.includes(chosen) ? chosen : p[0];
    if (!move) break;
    const [di, dj] = DP_OFFSETS[move];
    A = (di ? cfg.a[i - 1] : "-") + A;
    B = (dj ? cfg.b[j - 1] : "-") + B;
    i += di;
    j += dj;
    moves.push(move);
    path.push([i, j]);
  }
  return { path: path, a: A, b: B, score: score, moves: moves };
}

function dpMidline(A, B) {
  let s = "";
  for (let k = 0; k < A.length; k++) {
    if (A[k] === "-" || B[k] === "-") s += " ";
    else if (A[k] === B[k]) s += "|";
    else s += ".";
  }
  return s;
}

// ------------------------------------------------------------- the rendering

function dpStyle() {
  if (document.getElementById("dp-matrix-style")) return;
  const style = document.createElement("style");
  style.id = "dp-matrix-style";
  // Neutral greys are rgba so the widget sits on any page background; the few
  // fixed colours are the ones quiz-widget.js already uses, for consistency.
  style.textContent = `
    .dpm { border: 1px solid rgba(0,0,0,0.15); border-radius: 8px; padding: 1em 1.2em 1.2em; margin-bottom: 1.2em; }
    .dpm h4 { margin: 0 0 0.2em; font-size: 1em; }
    .dpm .dpm-sub { color: rgba(0,0,0,0.6); font-size: 0.88em; margin: 0 0 0.9em; }
    .dpm-scroll { overflow-x: auto; }
    .dpm table { border-collapse: collapse; font-variant-numeric: tabular-nums; margin: 0 0 0.8em; }
    .dpm td, .dpm th { border: 1px solid rgba(0,0,0,0.18); width: 3.3em; height: 2.9em; text-align: center;
      padding: 0; font-size: 0.92em; font-weight: 400; position: relative; }
    .dpm th { background: rgba(0,0,0,0.05); font-weight: 600; }
    .dpm td.dpm-empty { visibility: hidden; border: none; }
    .dpm td.dpm-border { background: rgba(0,0,0,0.03); color: rgba(0,0,0,0.65); }
    .dpm td.dpm-blank { color: transparent; }
    .dpm td.dpm-current { outline: 2px solid #0d6efd; outline-offset: -2px; background: #e7f1ff; }
    .dpm td.dpm-source { background: #fff3cd; }
    .dpm td.dpm-right { background: #eaf7ee; }
    .dpm td.dpm-wrong { background: #f8d7da; }
    /* After "reveal" every cell is marked right, so the traceback has to be a
       stronger green than a correct cell, and declared after it to win. */
    .dpm td.dpm-path { background: #a8dab5; font-weight: 600; }
    .dpm td input { width: 100%; height: 100%; border: none; background: transparent; text-align: center;
      font: inherit; font-variant-numeric: tabular-nums; color: inherit; padding: 0; }
    .dpm td input:focus { outline: 2px solid #0d6efd; outline-offset: -2px; }
    .dpm .dpm-ptr { position: absolute; top: 1px; left: 3px; font-size: 0.72em; line-height: 1;
      color: rgba(0,0,0,0.55); letter-spacing: -1px; }
    .dpm-incoming { text-align: left; }
    .dpm-incoming table { table-layout: fixed; width: 100%; min-width: 35rem; }
    .dpm-incoming th, .dpm-incoming td { height: 2.25em; width: auto; }
    .dpm .dpm-index { display: block; font-size: 0.72em; opacity: 0.72; }
    .dpm .dpm-arrow { position: absolute; z-index: 2; width: 54%; min-width: 17px; height: 7px;
      background: #65788e; pointer-events: none;
      clip-path: polygon(0 38%, 67% 38%, 67% 0, 100% 50%, 67% 100%, 67% 62%, 0 62%); }
    .dpm .dpm-arrow-left { left: 0; top: 77%; transform: translate(-50%, -50%); }
    .dpm .dpm-arrow-up { left: 23%; top: 0; transform: translate(-50%, -50%) rotate(90deg); }
    .dpm .dpm-arrow-diag { left: 0; top: 0; transform: translate(-50%, -50%) rotate(45deg); }
    .dpm .dpm-arrow.dpm-chosen { background: #064e3b; height: 11px; z-index: 3; }
    .dpm td.dpm-trace-start { box-shadow: inset 0 0 0 2px #065f46; }
    .dpm td.dpm-trace-stop { box-shadow: inset 0 0 0 2px #a34108; background: #ffe2ba; }
    .dpm td.dpm-trace-active { outline: 2px dashed #154784; outline-offset: -4px; }
    .dpm .dpm-trace-choice label { margin-right: .4em; font-weight: 600; }
    .dpm .dpm-trace-choice select { max-width: 100%; }
    /* What a neighbour offers this cell: the badge sits on the neighbour, so
       the three alternatives and the winner are visible on the matrix itself
       and not only in the line of prose underneath. */
    .dpm .dpm-cand { position: absolute; right: 2px; bottom: 1px; font-size: 0.68em; line-height: 1.25;
      padding: 0 3px; border-radius: 3px; color: rgba(0,0,0,0.6); background: rgba(255,255,255,0.8); }
    .dpm .dpm-cand.dpm-cand-win { color: #0f5132; background: #a8dab5; font-weight: 600; }
    .dpm .dpm-settings { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: flex-end;
      padding: 0.7em 0.9em; margin-bottom: 0.9em; border: 1px solid rgba(0,0,0,0.12);
      border-radius: 8px; background: rgba(0,0,0,0.02); }
    .dpm .dpm-settings label { display: block; font-size: 0.76em; color: rgba(0,0,0,0.6); margin-bottom: 2px; }
    .dpm .dpm-settings input, .dpm .dpm-settings select { font: inherit; font-size: 0.9em;
      padding: 4px 7px; border: 1px solid rgba(0,0,0,0.2); border-radius: 5px;
      background: #fff; color: inherit; }
    .dpm .dpm-settings input[type=text] { width: 10em; font-family: ui-monospace, Menlo, Consolas, monospace; }
    .dpm .dpm-settings input[type=number] { width: 4.6em; }
    .dpm .dpm-settings .dpm-hidden { display: none; }
    .dpm .dpm-modes { display: inline-flex; border: 1px solid rgba(0,0,0,0.18); border-radius: 6px; overflow: hidden; }
    .dpm .dpm-modes button { border-radius: 0; background: transparent; color: inherit;
      font-size: 0.88em; padding: 5px 13px; }
    .dpm .dpm-modes button:hover { background: rgba(0,0,0,0.06); }
    .dpm .dpm-modes button.on { background: #0d6efd; color: #fff; }
    .dpm .dpm-modes button.on:hover { background: #0b5ed7; }
    .dpm .dpm-controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 0.4em 0 0.8em; }
    .dpm button { padding: 6px 16px; border: none; border-radius: 6px; background: #0d6efd; color: white;
      cursor: pointer; font-size: 0.9em; }
    .dpm button:hover { background: #0b5ed7; }
    .dpm button:disabled { background: rgba(0,0,0,0.2); cursor: default; }
    .dpm button.dpm-secondary { background: rgba(0,0,0,0.08); color: inherit; }
    .dpm button.dpm-secondary:hover { background: rgba(0,0,0,0.14); }
    .dpm input[type=range] { flex: 1 1 180px; min-width: 140px; }
    .dpm .dpm-say { margin: 0.5em 0; font-size: 0.92em; min-height: 1.4em; }
    .dpm .dpm-feedback { margin-top: 0.6em; padding: 0.6em 0.9em; border-radius: 6px; display: none; font-size: 0.92em; }
    .dpm .dpm-feedback.correct { background: #d4edda; color: #155724; display: block; }
    .dpm .dpm-feedback.incorrect { background: #f8d7da; color: #721c24; display: block; }
    .dpm .dpm-align { font-family: ui-monospace, Menlo, Consolas, monospace; white-space: pre; overflow-x: auto;
      background: rgba(0,0,0,0.04); border-radius: 6px; padding: 0.7em 0.9em; margin-top: 0.6em; font-size: 0.9em; }
    .dpm .dpm-ask { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .dpm .dpm-ask input[type=number] { width: 5.5em; padding: 5px 8px; border: 1px solid rgba(0,0,0,0.25);
      border-radius: 6px; font: inherit; background: transparent; color: inherit; }
    /* The matrix and its two helpers side by side, stacking on a narrow screen. */
    .dpm .dpm-withaside { display: flex; flex-wrap: wrap; gap: 1.1em 1.6em; align-items: flex-start; }
    .dpm .dpm-withaside .dpm-body { flex: 1 1 22rem; min-width: 0; }
    .dpm .dpm-aside { flex: 0 1 17rem; display: flex; flex-direction: column; gap: 1em; }
    .dpm .dpm-panel { border: 1px solid rgba(0,0,0,0.14); border-radius: 8px; padding: 0.7em 0.8em 0.8em;
      background: rgba(0,0,0,0.02); }
    .dpm .dpm-panel h5 { margin: 0 0 0.45em; font-size: 0.86em; font-weight: 600; letter-spacing: 0.01em; }
    .dpm .dpm-panel .dpm-note { margin: 0.5em 0 0; font-size: 0.78em; color: rgba(0,0,0,0.6); }
    /* The substitution matrix is a reference table, not a working grid, so it
       is small enough that twenty residues still fit beside the matrix. */
    .dpm .dpm-subm table { margin: 0; }
    .dpm .dpm-subm td, .dpm .dpm-subm th { width: auto; height: auto; min-width: 1.7em;
      padding: 2px 4px; font-size: 0.86em; line-height: 1.4; }
    .dpm .dpm-subm.dpm-subm-all td, .dpm .dpm-subm.dpm-subm-all th { min-width: 1.4em;
      padding: 1px 2px; font-size: 0.72em; line-height: 1.3; }
    .dpm .dpm-subm td.dpm-sub-hit { background: #0d6efd; color: #fff; font-weight: 600; }
    .dpm .dpm-subm th.dpm-sub-hit { background: #cfe2ff; font-weight: 700; }
    .dpm .dpm-subm .dpm-scroll { max-height: 19em; overflow: auto; }
    .dpm .dpm-gapline { margin: 0.5em 0 0; font-size: 0.8em; }
    .dpm .dpm-calc-screen { font-variant-numeric: tabular-nums; font-size: 1.15em; text-align: right;
      padding: 0.3em 0.45em; border: 1px solid rgba(0,0,0,0.18); border-radius: 6px; background: #fff;
      overflow-x: auto; white-space: nowrap; min-height: 1.6em; }
    .dpm .dpm-calc-keys { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin-top: 6px; }
    .dpm .dpm-calc-keys button { padding: 7px 0; font-size: 0.95em; background: rgba(0,0,0,0.06); color: inherit; }
    .dpm .dpm-calc-keys button:hover { background: rgba(0,0,0,0.13); }
    .dpm .dpm-calc-keys button.dpm-op { background: rgba(13,110,253,0.12); }
    .dpm .dpm-calc-keys button.dpm-op:hover { background: rgba(13,110,253,0.22); }
    .dpm .dpm-calc-keys button.dpm-eq { background: #0d6efd; color: #fff; }
    .dpm .dpm-calc-keys button.dpm-eq:hover { background: #0b5ed7; }
    .dpm .dpm-calc-keys button.dpm-wide { grid-column: span 2; }
    .dpm .dpm-calc .dpm-use { width: 100%; margin-top: 6px; font-size: 0.86em; }
    .dpm .dpm-calc:focus-within { outline: 2px solid rgba(13,110,253,0.35); outline-offset: 3px; border-radius: 8px; }
  `;
  document.head.appendChild(style);
}

function dpEl(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function dpArrows(p) {
  let s = "";
  if (p.indexOf("diag") >= 0) s += "↖";
  if (p.indexOf("up") >= 0) s += "↑";
  if (p.indexOf("left") >= 0) s += "←";
  return s;
}

// Builds the table once; every mode then just toggles classes and text.
function dpTable(cfg, dp, opts) {
  const table = dpEl("table");
  function header(value, index, scope) {
    const th = dpEl("th", null, value);
    th.scope = scope;
    if (cfg.columnFirst && index > 0) th.appendChild(dpEl("span", "dpm-index", String(index)));
    return th;
  }
  const head = dpEl("tr");
  head.appendChild(dpEl("td", "dpm-empty"));
  head.appendChild(header(cfg.columnFirst ? "0" : "–", 0, "col"));
  for (let j = 0; j < dp.m; j++) head.appendChild(header(cfg.b[j], j + 1, "col"));
  table.appendChild(head);

  const cells = [];
  for (let i = 0; i <= dp.n; i++) {
    const tr = dpEl("tr");
    tr.appendChild(header(i === 0 ? (cfg.columnFirst ? "0" : "–") : cfg.a[i - 1], i, "row"));
    cells.push([]);
    for (let j = 0; j <= dp.m; j++) {
      const td = dpEl("td");
      td.dataset.i = i;
      td.dataset.j = j;
      if (i === 0 || j === 0) td.classList.add("dpm-border");
      if (opts && opts.inputs && i > 0 && j > 0) {
        const inp = document.createElement("input");
        inp.type = "text";
        inp.inputMode = "numeric";
        inp.setAttribute("aria-label", "value for row " + i + ", column " + j);
        td.appendChild(inp);
      }
      cells[i].push(td);
      tr.appendChild(td);
    }
    table.appendChild(tr);
  }
  const wrap = dpEl("div", "dpm-scroll");
  if (cfg.incomingArrows) {
    wrap.tabIndex = 0;
    wrap.setAttribute("role", "region");
    wrap.setAttribute("aria-label", "Alignment score matrix");
  }
  wrap.appendChild(table);
  return { wrap: wrap, cells: cells };
}

function dpShowValue(cfg, dp, td, i, j, withPointers) {
  td.textContent = dpNum(dp.V[i][j]);
  td.classList.remove("dpm-blank");
  if (withPointers && cfg.incomingArrows) {
    for (const move of dp.ptr[i][j]) {
      const arrow = dpEl("span", "dpm-arrow dpm-arrow-" + move);
      arrow.setAttribute("aria-hidden", "true");
      td.appendChild(arrow);
    }
    return;
  }
  if (withPointers && i > 0 && j > 0 && dp.ptr[i][j].length) {
    const s = dpEl("span", "dpm-ptr", dpArrows(dp.ptr[i][j]));
    td.appendChild(s);
  }
}

// Puts each neighbour's offer on the neighbour, and marks the one that wins.
// In a local alignment the floor of zero is a fourth alternative, so it gets a
// badge of its own in the cell being decided.
function dpShowCandidates(cfg, dp, cells, i, j) {
  const c = dpCandidates(cfg, dp, i, j);
  const best = dp.V[i][j];
  function badge(td, value, text) {
    td.appendChild(dpEl("span", "dpm-cand" + (value === best ? " dpm-cand-win" : ""), text));
  }
  badge(cells[i - 1][j - 1], c.diag, dpNum(c.diag));
  badge(cells[i - 1][j], c.up, dpNum(c.up));
  badge(cells[i][j - 1], c.left, dpNum(c.left));
  if (cfg.local) badge(cells[i][j], 0, "0");
}

function dpSettingsLine(cfg) {
  let scheme = cfg.scoring === "blosum62"
    ? "BLOSUM62"
    : "match " + dpSigned(cfg.match) + ", mismatch " + dpSigned(cfg.mismatch);
  if (cfg.scoring !== "blosum62" && cfg.pairScores) {
    scheme += ", " + Object.entries(cfg.pairScores).map(function ([pair, score]) {
      return pair.split("").join("–") + " " + dpNum(score);
    }).join(", ");
  }
  return (cfg.local ? "Smith–Waterman (local)" : "Needleman–Wunsch (global)") +
    " · " + scheme + " · gap " + dpSigned(cfg.gap);
}

function dpSigned(v) { return v >= 0 ? "+" + v : "−" + Math.abs(v); }
function dpNum(v) { return v < 0 ? "−" + Math.abs(v) : String(v); }

function dpCoord(cfg, row, col) {
  return cfg.columnFirst ? col + "," + row : row + "," + col;
}

function dpRecurrence(cfg, dp, i, j) {
  const c = dpCandidates(cfg, dp, i, j);
  const parts = [
    "V(" + dpCoord(cfg, i - 1, j - 1) + ") + s(" +
      (cfg.columnFirst ? cfg.b[j - 1] + "," + cfg.a[i - 1] : cfg.a[i - 1] + "," + cfg.b[j - 1]) + ") = " +
      dpNum(dp.V[i - 1][j - 1]) + " + (" + dpNum(c.sub) + ") = " + dpNum(c.diag),
    "V(" + dpCoord(cfg, i - 1, j) + ") + gap = " + dpNum(dp.V[i - 1][j]) + " + (" + dpNum(cfg.gap) + ") = " + dpNum(c.up),
    "V(" + dpCoord(cfg, i, j - 1) + ") + gap = " + dpNum(dp.V[i][j - 1]) + " + (" + dpNum(cfg.gap) + ") = " + dpNum(c.left)
  ];
  if (cfg.local) parts.push("0");
  return "V(" + dpCoord(cfg, i, j) + ") = max( " + parts.join(";  ") + " ) = " + dpNum(dp.V[i][j]);
}

function dpAlignmentBox(cfg, dp, tb = dpTraceback(cfg, dp), complete = true) {
  const box = dpEl("div", "dpm-align");
  const [top, bottom] = cfg.columnFirst ? [tb.b, tb.a] : [tb.a, tb.b];
  const labels = cfg.columnFirst ? ["x  ", "   ", "y  "] : ["", "", ""];
  box.textContent = labels[0] + top + "\n" + labels[1] + dpMidline(top, bottom) + "\n" + labels[2] + bottom +
    (complete ? "\n\nscore " + dpNum(tb.score) : "");
  return { box: box, tb: tb };
}

// ------------------------------------------------------- the two side panels

const DP_PROTEIN_ORDER = "ACDEFGHIKLMNPQRSTVWY";

// Which letters the table should show. The two sequences are what the student
// needs; the whole alphabet is one click away, because a student who only ever
// sees five residues of BLOSUM62 learns that it is a lookup and not that it is
// a model of which substitutions are tolerated.
function dpPanelLetters(cfg, all) {
  if (all) {
    const order = dpGuessAlphabet(cfg) === "dna" ? "ACGT" : DP_PROTEIN_ORDER;
    return order.split("");
  }
  const seen = {};
  (cfg.a + cfg.b).split("").forEach(function (c) { seen[c] = true; });
  const order = dpGuessAlphabet(cfg) === "dna" ? "ACGT" : DP_PROTEIN_ORDER;
  const known = order.split("").filter(function (c) { return seen[c]; });
  const rest = Object.keys(seen).filter(function (c) { return order.indexOf(c) < 0; }).sort();
  return known.concat(rest);
}

// The substitution matrix this run is actually scoring with: BLOSUM62 when
// that is selected, and the match/mismatch grid when it is not, so the panel
// never disagrees with the matrix beside it. Returns a `highlight` that marks
// one pair, which is how focusing a cell answers "what do these two score?"
// without the student hunting for the row.
function dpScoringPanel(cfg) {
  const score = dpScorer(cfg);
  const el = dpEl("div", "dpm-panel dpm-subm");
  const head = dpEl("h5", null, cfg.scoring === "blosum62" ? "BLOSUM62" : "Match and mismatch");
  el.appendChild(head);
  const host = dpEl("div");
  el.appendChild(host);

  const gap = dpEl("p", "dpm-gapline");
  gap.innerHTML = "Gap <strong>" + dpSigned(cfg.gap) + "</strong> per position.";
  el.appendChild(gap);

  let all = false;
  const toggle = dpEl("button", "dpm-secondary", "Show every residue");
  toggle.style.fontSize = "0.8em";
  toggle.style.padding = "4px 10px";
  toggle.style.marginTop = "6px";

  let cells = {};
  function build() {
    const letters = dpPanelLetters(cfg, all);
    cells = {};
    host.textContent = "";
    const table = dpEl("table");
    const hr = dpEl("tr");
    hr.appendChild(dpEl("th", null, ""));
    letters.forEach(function (c) {
      const th = dpEl("th", null, c);
      th.scope = "col";
      th.dataset.col = c;
      hr.appendChild(th);
    });
    table.appendChild(hr);
    letters.forEach(function (x) {
      const tr = dpEl("tr");
      const th = dpEl("th", null, x);
      th.scope = "row";
      th.dataset.row = x;
      tr.appendChild(th);
      cells[x] = {};
      letters.forEach(function (y) {
        const td = dpEl("td", null, dpNum(score(x, y)));
        cells[x][y] = td;
        tr.appendChild(td);
      });
      table.appendChild(tr);
    });
    const scroll = dpEl("div", "dpm-scroll");
    scroll.appendChild(table);
    host.appendChild(scroll);
  }
  build();

  // Only worth offering when it would actually show more than is there.
  if (dpPanelLetters(cfg, true).length > dpPanelLetters(cfg, false).length) {
    toggle.onclick = function () {
      all = !all;
      toggle.textContent = all ? "Only these sequences" : "Show every residue";
      el.classList.toggle("dpm-subm-all", all);
      build();
    };
    el.appendChild(toggle);
  }

  function clear() {
    host.querySelectorAll(".dpm-sub-hit").forEach(function (n) { n.classList.remove("dpm-sub-hit"); });
  }

  return {
    el: el,
    // `x` is the row residue (sequence A), `y` the column residue (sequence B).
    highlight: function (x, y) {
      clear();
      if (!x || !y) return;
      const td = cells[x] && cells[x][y];
      if (!td) return;
      td.classList.add("dpm-sub-hit");
      const rowTh = host.querySelector('th[data-row="' + x + '"]');
      const colTh = host.querySelector('th[data-col="' + y + '"]');
      if (rowTh) rowTh.classList.add("dpm-sub-hit");
      if (colTh) colTh.classList.add("dpm-sub-hit");
      if (td.scrollIntoView) td.scrollIntoView({ block: "nearest", inline: "nearest" });
    },
    clear: clear
  };
}

// A four-function calculator. Deliberately not an expression parser: the sums
// here are two small integers at a time, and a calculator that behaves like
// every other calculator is one less thing to explain. `onUse` receives the
// displayed value when the student presses the button under the keys.
function dpCalculator(onUse) {
  const el = dpEl("div", "dpm-panel dpm-calc");
  el.tabIndex = 0;
  el.appendChild(dpEl("h5", null, "Calculator"));
  const screen = dpEl("div", "dpm-calc-screen", "0");
  screen.setAttribute("role", "status");
  screen.setAttribute("aria-live", "polite");
  el.appendChild(screen);

  let acc = null;      // the left operand, once an operator is pending
  let op = null;       // the pending operator
  let entry = "0";     // what the screen shows
  let typing = false;  // has anything been keyed since the last operator?

  function show() { screen.textContent = entry.replace(/-/g, "−"); }
  function value() { return parseFloat(entry); }
  function fmt(v) {
    if (!isFinite(v)) return "0";
    return String(Math.round(v * 1e6) / 1e6);
  }

  function digit(d) {
    if (!typing) { entry = d === "." ? "0." : d; typing = true; }
    else if (d === ".") { if (entry.indexOf(".") < 0) entry += "."; }
    else entry = entry === "0" ? d : entry + d;
    show();
  }

  function compute(a, o, b) {
    if (o === "+") return a + b;
    if (o === "-") return a - b;
    if (o === "*") return a * b;
    if (o === "/") return b === 0 ? NaN : a / b;
    return b;
  }

  function operator(next) {
    // Nothing keyed since the last operator means the student is changing
    // their mind about the operator, not asking for another sum.
    if (op !== null && typing) acc = compute(acc, op, value());
    else acc = value();
    entry = fmt(acc);
    op = next;
    typing = false;
    show();
  }

  function equals() {
    if (op === null) { typing = false; return; }
    acc = compute(acc, op, value());
    entry = fmt(acc);
    op = null;
    typing = false;
    show();
  }

  function clearAll() { acc = null; op = null; entry = "0"; typing = false; show(); }
  function negate() { entry = entry.charAt(0) === "-" ? entry.slice(1) : "-" + entry; typing = true; show(); }
  function back() { entry = entry.length > 1 ? entry.slice(0, -1) : "0"; if (entry === "-") entry = "0"; show(); }

  const KEYS = [
    ["C", clearAll, "dpm-op"], ["±", negate, "dpm-op"], ["⌫", back, "dpm-op"], ["÷", function () { operator("/"); }, "dpm-op"],
    ["7", null, ""], ["8", null, ""], ["9", null, ""], ["×", function () { operator("*"); }, "dpm-op"],
    ["4", null, ""], ["5", null, ""], ["6", null, ""], ["−", function () { operator("-"); }, "dpm-op"],
    ["1", null, ""], ["2", null, ""], ["3", null, ""], ["+", function () { operator("+"); }, "dpm-op"],
    ["0", null, "dpm-wide"], [".", null, ""], ["=", equals, "dpm-eq"]
  ];
  const keys = dpEl("div", "dpm-calc-keys");
  KEYS.forEach(function (k) {
    const b = dpEl("button", k[2] || null, k[0]);
    b.type = "button";
    b.onclick = k[1] || function () { digit(k[0]); };
    keys.appendChild(b);
  });
  el.appendChild(keys);

  if (onUse) {
    const use = dpEl("button", "dpm-secondary dpm-use", "Put it in the cell");
    use.type = "button";
    use.onclick = function () { onUse(entry); };
    el.appendChild(use);
    el.appendChild(dpEl("p", "dpm-note", "Puts the answer in the matrix cell you were last in."));
  }

  // Keys work while the focus is anywhere in this panel, so a student can key
  // a sum without reaching for the mouse. Outside it, typing goes to the matrix.
  el.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k >= "0" && k <= "9") digit(k);
    else if (k === ".") digit(".");
    else if (k === "+" || k === "-" || k === "*" || k === "/") operator(k);
    else if (k === "=" || k === "Enter") equals();
    else if (k === "Backspace") back();
    else if (k === "Escape") clearAll();
    else return;
    e.preventDefault();
  });

  return { el: el, value: function () { return entry; } };
}

// ------------------------------------------------------------------ the modes

function dpRenderStep(root, cfg, dp) {
  const total = dp.n * dp.m;
  const t = dpTable(cfg, dp, {});
  root.appendChild(t.wrap);

  const controls = dpEl("div", "dpm-controls");
  const back = dpEl("button", "dpm-secondary", "← Back");
  const next = dpEl("button", null, "Next cell →");
  const slider = document.createElement("input");
  slider.type = "range"; slider.min = 0; slider.max = total; slider.value = 0;
  slider.setAttribute("aria-label", "cells filled in");
  const all = dpEl("button", "dpm-secondary", "Fill all");
  controls.appendChild(back); controls.appendChild(next); controls.appendChild(slider); controls.appendChild(all);
  root.appendChild(controls);

  const say = dpEl("div", "dpm-say");
  root.appendChild(say);
  const out = dpEl("div");
  root.appendChild(out);

  function draw(k) {
    for (let i = 0; i <= dp.n; i++) for (let j = 0; j <= dp.m; j++) {
      const td = t.cells[i][j];
      td.className = (i === 0 || j === 0) ? "dpm-border" : "";
      td.textContent = "";
      if (i === 0 || j === 0) { dpShowValue(cfg, dp, td, i, j, cfg.incomingArrows && cfg.showPointers); continue; }
      const idx = (i - 1) * dp.m + (j - 1);
      if (idx < k) dpShowValue(cfg, dp, td, i, j, cfg.showPointers);
      else td.classList.add("dpm-blank");
    }
    if (k > 0 && (k < total || (k === total && !cfg.viewSelect))) {
      const i = Math.floor((k - 1) / dp.m) + 1, j = ((k - 1) % dp.m) + 1;
      t.cells[i][j].classList.add("dpm-current");
      t.cells[i - 1][j - 1].classList.add("dpm-source");
      t.cells[i - 1][j].classList.add("dpm-source");
      t.cells[i][j - 1].classList.add("dpm-source");
      dpShowCandidates(cfg, dp, t.cells, i, j);
      say.textContent = "Each neighbour offers a value; the biggest wins. " + dpRecurrence(cfg, dp, i, j);
    } else if (k === 0) {
      say.textContent = cfg.local ? "The boundary scores start at zero. Press Next cell." :
        "The boundary scores are the accumulated gap costs. Press Next cell.";
    }
    out.textContent = "";
    if (k === total) {
      say.textContent = "The matrix is full. The best score is in " +
        (cfg.local ? "the largest cell" : "the bottom-right cell") + ".";
      if (cfg.viewSelect) {
        const [i, j] = dpStartCell(cfg, dp);
        t.cells[i][j].classList.add("dpm-trace-start");
        say.textContent += " Choose Traceback to follow the stored arrows.";
      } else {
        const a = dpAlignmentBox(cfg, dp);
        a.tb.path.forEach(function (p) { t.cells[p[0]][p[1]].classList.add("dpm-path"); });
        out.appendChild(a.box);
      }
    }
    back.disabled = (k === 0);
    next.disabled = (k === total);
    slider.value = k;
  }

  back.onclick = function () { draw(Math.max(0, +slider.value - 1)); };
  next.onclick = function () { draw(Math.min(total, +slider.value + 1)); };
  all.onclick = function () { draw(total); };
  slider.oninput = function () { draw(+slider.value); };
  draw(0);
}

function dpRenderTraceback(root, cfg, dp, hooks) {
  const t = dpTable(cfg, dp, {});
  root.appendChild(t.wrap);
  for (let i = 0; i <= dp.n; i++) {
    for (let j = 0; j <= dp.m; j++) dpShowValue(cfg, dp, t.cells[i][j], i, j, cfg.showPointers);
  }

  const controls = dpEl("div", "dpm-controls");
  const back = dpEl("button", "dpm-secondary", "Back one step");
  const next = dpEl("button", null, "Next traceback step");
  const all = dpEl("button", "dpm-secondary", "Show full path");
  const reset = dpEl("button", "dpm-secondary", "Reset traceback");
  const choose = dpSelect([], "");
  const choiceField = dpField("Tied predecessor", choose);
  choiceField.className = "dpm-trace-choice";
  controls.append(back, next, all, reset, choiceField);
  if (cfg.tracebackStep && hooks && hooks.setMode) {
    const again = dpEl("button", "dpm-secondary", "Fill it in again");
    again.onclick = function () { hooks.setMode("fill"); };
    controls.appendChild(again);
  }
  root.appendChild(controls);
  const status = dpEl("p", "dpm-say");
  status.setAttribute("aria-live", "polite");
  root.appendChild(status);
  const out = dpEl("div");
  root.appendChild(out);

  let moves = [], available = [];
  let marked = [];
  const [si, sj] = dpStartCell(cfg, dp);
  const where = (i, j) => "column " + j + ", row " + i;
  const directions = { diag: "Upper left", up: "Above", left: "Left" };

  function draw() {
    for (const el of marked) el.classList.remove("dpm-path", "dpm-trace-active", "dpm-trace-stop", "dpm-chosen");
    marked = [];
    const tb = dpTraceback(cfg, dp, moves, moves.length);
    tb.path.forEach(function ([i, j], step) {
      const cell = t.cells[i][j];
      cell.classList.add("dpm-path");
      marked.push(cell);
      if (step >= tb.moves.length) return;
      const arrow = cell.querySelector(".dpm-arrow-" + tb.moves[step]);
      if (arrow) {
        arrow.classList.add("dpm-chosen");
        marked.push(arrow);
      }
    });
    const [i, j] = tb.path[tb.path.length - 1];
    const score = dp.V[i][j];
    const stop = (i === 0 && j === 0) || (cfg.local && score === 0);
    t.cells[si][sj].classList.add("dpm-trace-start");
    t.cells[i][j].classList.add(stop ? "dpm-trace-stop" : "dpm-trace-active");
    available = stop ? [] : dp.ptr[i][j];
    choose.replaceChildren(...available.map(function (move) {
      const [di, dj] = DP_OFFSETS[move];
      const option = dpEl("option", null, directions[move] + " · " + where(i + di, j + dj) +
        " · score " + dpNum(dp.V[i + di][j + dj]));
      option.value = move;
      return option;
    }));
    choiceField.hidden = available.length < 2;
    next.disabled = all.disabled = stop;
    back.disabled = reset.disabled = moves.length === 0;
    if (stop) {
      status.textContent = (cfg.local ? "Reached the first zero" : "Reached the origin") + " at " + where(i, j) +
        ". Alignment score " + dpNum(tb.score) + ".";
    } else {
      status.textContent = (moves.length ? "Step " + moves.length : "Start") + " at " + where(i, j) +
        " (score " + dpNum(score) + ")." + (available.length > 1 ? " Choose a tied predecessor." : "");
    }
    out.replaceChildren();
    if (moves.length) out.appendChild(dpAlignmentBox(cfg, dp, tb, stop).box);
  }

  back.onclick = function () { moves.pop(); draw(); };
  next.onclick = function () { moves.push(choose.value || available[0]); draw(); };
  all.onclick = function () {
    moves = dpTraceback(cfg, dp, moves.concat(choose.value || available[0])).moves;
    draw();
  };
  reset.onclick = function () { moves = []; draw(); };
  draw();
}

function dpRenderGuess(root, cfg, dp) {
  const total = dp.n * dp.m;
  const t = dpTable(cfg, dp, {});
  root.appendChild(t.wrap);

  // Pick the cells to ask about: spread over the matrix, never the first row
  // or column of the interior, where the answer is nearly free.
  const pool = [];
  for (let i = 1; i <= dp.n; i++) for (let j = 1; j <= dp.m; j++) if (i + j > 2) pool.push((i - 1) * dp.m + (j - 1));
  for (let x = pool.length - 1; x > 0; x--) { const y = Math.floor(Math.random() * (x + 1)); const tmp = pool[x]; pool[x] = pool[y]; pool[y] = tmp; }
  const asked = pool.slice(0, Math.max(1, Math.min(cfg.questions, pool.length))).sort(function (p, q) { return p - q; });

  const ask = dpEl("div", "dpm-ask");
  const label = dpEl("span");
  const input = document.createElement("input");
  input.type = "number"; input.setAttribute("aria-label", "your value for this cell");
  const check = dpEl("button", null, "Check");
  const reveal = dpEl("button", "dpm-secondary", "Show me");
  ask.appendChild(label); ask.appendChild(input); ask.appendChild(check); ask.appendChild(reveal);
  root.appendChild(ask);

  const fb = dpEl("div", "dpm-feedback");
  root.appendChild(fb);
  const out = dpEl("div");
  root.appendChild(out);

  let qi = 0, answered = false, right = 0;

  function paint(upto) {
    for (let i = 0; i <= dp.n; i++) for (let j = 0; j <= dp.m; j++) {
      const td = t.cells[i][j];
      td.className = (i === 0 || j === 0) ? "dpm-border" : "";
      td.textContent = "";
      if (i === 0 || j === 0) { dpShowValue(cfg, dp, td, i, j, false); continue; }
      const idx = (i - 1) * dp.m + (j - 1);
      if (idx < upto) dpShowValue(cfg, dp, td, i, j, false);
      else td.classList.add("dpm-blank");
    }
  }

  function pose() {
    const k = asked[qi];
    const i = Math.floor(k / dp.m) + 1, j = (k % dp.m) + 1;
    paint(k);
    t.cells[i][j].classList.add("dpm-current");
    t.cells[i - 1][j - 1].classList.add("dpm-source");
    t.cells[i - 1][j].classList.add("dpm-source");
    t.cells[i][j - 1].classList.add("dpm-source");
    label.textContent = "Question " + (qi + 1) + " of " + asked.length +
      ": what goes in V(" + i + "," + j + ")?";
    input.value = ""; input.disabled = false;
    check.textContent = "Check"; check.disabled = false;
    fb.className = "dpm-feedback"; fb.textContent = "";
    out.textContent = "";
    answered = false;
    reveal.style.display = "";
  }

  function grade(giveUp) {
    const k = asked[qi];
    const i = Math.floor(k / dp.m) + 1, j = (k % dp.m) + 1;
    const want = dp.V[i][j];
    const got = parseInt(input.value, 10);
    const ok = !giveUp && got === want;
    if (ok) right++;
    fb.className = "dpm-feedback " + (ok ? "correct" : "incorrect");
    fb.textContent = (ok ? "Yes. " : (giveUp ? "" : "Not quite. ")) + dpRecurrence(cfg, dp, i, j) +
      (dp.ptr[i][j].length > 1 ? "  Two predecessors tie here, so more than one alignment is optimal." : "");
    dpShowValue(cfg, dp, t.cells[i][j], i, j, true);
    dpShowCandidates(cfg, dp, t.cells, i, j);
    t.cells[i][j].classList.remove("dpm-current");
    t.cells[i][j].classList.add(ok ? "dpm-right" : "dpm-wrong");
    input.disabled = true;
    answered = true;
    reveal.style.display = "none";
    if (qi < asked.length - 1) { check.textContent = "Next question →"; check.disabled = false; }
    else {
      check.textContent = "Done";
      check.disabled = true;
      label.textContent = right + " of " + asked.length + " right.";
      paint(total);
      const a = dpAlignmentBox(cfg, dp);
      a.tb.path.forEach(function (p) { t.cells[p[0]][p[1]].classList.add("dpm-path"); });
      out.appendChild(a.box);
    }
  }

  check.onclick = function () {
    if (!answered) { if (input.value.trim() === "") { input.focus(); return; } grade(false); }
    else { qi++; pose(); }
  };
  reveal.onclick = function () { if (!answered) grade(true); };
  input.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); check.click(); } };
  pose();
}

function dpRenderFill(root, cfg, dp, hooks) {
  const t = dpTable(cfg, dp, { inputs: true });
  root.appendChild(t.wrap);
  for (let i = 0; i <= dp.n; i++) for (let j = 0; j <= dp.m; j++) {
    if (i === 0 || j === 0) dpShowValue(cfg, dp, t.cells[i][j], i, j, false);
  }

  const controls = dpEl("div", "dpm-controls");
  const check = dpEl("button", null, "Check the matrix");
  const reveal = cfg.reveal === false ? null : dpEl("button", "dpm-secondary", "Reveal the answers");
  const clear = dpEl("button", "dpm-secondary", "Clear");
  controls.appendChild(check);
  if (reveal) controls.appendChild(reveal);
  controls.appendChild(clear);
  root.appendChild(controls);

  const fb = dpEl("div", "dpm-feedback");
  root.appendChild(fb);
  const out = dpEl("div");
  root.appendChild(out);

  function each(fn) {
    for (let i = 1; i <= dp.n; i++) for (let j = 1; j <= dp.m; j++) fn(t.cells[i][j], i, j, t.cells[i][j].querySelector("input"));
  }

  // Entering a cell tells the panels which pair of residues is in question, so
  // the substitution score is pointed at rather than looked up.
  if (hooks && hooks.onCell) {
    each(function (td, i, j, inp) {
      inp.addEventListener("focus", function () { hooks.onCell(i, j, inp); });
    });
  }

  function judge(td, i, j, inp) {
    td.classList.remove("dpm-right", "dpm-wrong");
    const raw = inp.value.trim().replace(/\u2212/g, "-");
    // A lone minus, or nothing, is a cell still being typed rather than a wrong one.
    if (!/^-?\d+$/.test(raw)) return;
    td.classList.add(parseInt(raw, 10) === dp.V[i][j] ? "dpm-right" : "dpm-wrong");
  }

  // Marking as you type, for the version used in the lab. After a pause rather
  // than on every keystroke: "12" would otherwise be judged as "1" on the way
  // through, and a cell that flashes red while you are still typing it teaches
  // nothing. Leaving the cell settles it at once.
  if (cfg.liveCheck) {
    let timer = null;
    each(function (td, i, j, inp) {
      inp.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(function () { judge(td, i, j, inp); }, 400);
      });
      inp.addEventListener("blur", function () { clearTimeout(timer); judge(td, i, j, inp); });
    });
  }

  function finish() {
    const a = dpAlignmentBox(cfg, dp);
    a.tb.path.forEach(function (p) { t.cells[p[0]][p[1]].classList.add("dpm-path"); });
    out.textContent = "";
    out.appendChild(a.box);
    // The traceback is the second half of the exercise, and it is reachable
    // only from here: it draws the finished matrix, so offering it earlier
    // would be the "reveal the answers" button under another name.
    if (cfg.tracebackStep && hooks && hooks.setMode) {
      const go = dpEl("button", null, "Trace it back step by step");
      go.onclick = function () { hooks.setMode("traceback"); };
      const wrap = dpEl("div", "dpm-controls");
      wrap.appendChild(go);
      out.appendChild(wrap);
    }
  }

  check.onclick = function () {
    let wrong = 0, blank = 0;
    each(function (td, i, j, inp) {
      td.classList.remove("dpm-right", "dpm-wrong");
      const raw = inp.value.trim().replace("−", "-");
      if (raw === "") { blank++; return; }
      if (parseInt(raw, 10) === dp.V[i][j]) td.classList.add("dpm-right");
      else { td.classList.add("dpm-wrong"); wrong++; }
    });
    out.textContent = "";
    if (blank === 0 && wrong === 0) {
      fb.className = "dpm-feedback correct";
      fb.textContent = "Every cell is right. The traceback is below.";
      finish();
    } else {
      fb.className = "dpm-feedback incorrect";
      fb.textContent = (wrong ? wrong + " cell" + (wrong === 1 ? "" : "s") + " wrong" : "Nothing wrong yet") +
        (blank ? ", " + blank + " still empty" : "") +
        ". Work left to right, top to bottom: a cell only needs the three above and to its left.";
    }
  };

  if (reveal) reveal.onclick = function () {
    each(function (td, i, j, inp) { inp.value = dpNum(dp.V[i][j]); td.classList.remove("dpm-wrong"); td.classList.add("dpm-right"); });
    fb.className = "dpm-feedback correct";
    fb.textContent = "Filled in. Compare it with what you had.";
    finish();
  };

  clear.onclick = function () {
    each(function (td, i, j, inp) { inp.value = ""; td.classList.remove("dpm-right", "dpm-wrong", "dpm-path"); });
    for (let i = 0; i <= dp.n; i++) for (let j = 0; j <= dp.m; j++) t.cells[i][j].classList.remove("dpm-path");
    fb.className = "dpm-feedback"; fb.textContent = "";
    out.textContent = "";
  };
}

// ------------------------------------------------- settings, when asked for

const DP_ALPHABETS = { dna: "ACGT", protein: "ACDEFGHIKLMNPQRSTVWY" };

function dpPick(alpha) { return alpha[Math.floor(Math.random() * alpha.length)]; }

// Anything outside ACGT in either sequence means we are looking at protein.
// BLOSUM62 settles it on its own, since there is no DNA reading of it.
function dpGuessAlphabet(cfg) {
  if (cfg.scoring === "blosum62") return "protein";
  return /[^ACGT]/.test(cfg.a + cfg.b) ? "protein" : "dna";
}

function dpRandomSeq(alpha, n) {
  let s = "";
  for (let i = 0; i < n; i++) s += dpPick(alpha);
  return s;
}

// The second sequence is a mutated copy of the first, not an independent draw.
// Two random strings align into noise, which teaches nothing; a copy with a few
// substitutions and indels gives a matrix with a path worth tracing.
function dpMutate(seq, alpha) {
  let out = "";
  for (let i = 0; i < seq.length; i++) {
    const r = Math.random();
    if (r < 0.10) continue;                              // deletion
    if (r < 0.18) out += dpPick(alpha) + seq[i];         // insertion
    else if (r < 0.36) out += dpPick(alpha);             // substitution
    else out += seq[i];
  }
  return out || seq;
}

function dpField(labelText, control) {
  const wrap = dpEl("div");
  const id = "dpf" + Math.random().toString(36).slice(2, 9);
  control.id = id;
  const lab = dpEl("label", null, labelText);
  lab.setAttribute("for", id);
  wrap.appendChild(lab);
  wrap.appendChild(control);
  return wrap;
}

function dpInput(type, value) {
  const i = document.createElement("input");
  i.type = type;
  i.value = value;
  return i;
}

function dpSelect(options, value) {
  const sel = document.createElement("select");
  options.forEach(function (o) {
    const opt = document.createElement("option");
    opt.value = o[0];
    opt.textContent = o[1];
    sel.appendChild(opt);
  });
  sel.value = value;
  return sel;
}

// The bar above the matrix. Everything on it writes straight into cfg and then
// asks for a redraw, so there is one source of truth and no "apply" button to
// forget to press.
function dpSettings(cfg, redraw) {
  const bar = dpEl("div", "dpm-settings");
  const seqA = dpInput("text", cfg.a);
  const seqB = dpInput("text", cfg.b);
  // Read the alphabet off the sequences rather than off the scoring: the
  // lecture opens on protein letters scored by plain identity, and a box
  // reading "DNA" there would be wrong and would make New pair hand back DNA.
  const alpha = dpSelect([["dna", "DNA"], ["protein", "Protein"]],
                         dpGuessAlphabet(cfg));
  const len = dpInput("number", cfg.a.length);
  len.min = 2; len.max = 24;
  const fresh = dpEl("button", "dpm-secondary", "New pair");
  const scoring = dpSelect([["identity", "match / mismatch"], ["blosum62", "BLOSUM62"]], cfg.scoring);
  const match = dpInput("number", cfg.match);
  const mismatch = dpInput("number", cfg.mismatch);
  const gap = dpInput("number", cfg.gap);
  const kind = dpSelect([["global", "global (Needleman\u2013Wunsch)"],
                         ["local", "local (Smith\u2013Waterman)"]], cfg.local ? "local" : "global");
  const helpers = dpSelect([["hide", "Hidden"], ["show", "Matrix + calculator"]],
                           (cfg.scoringTable || cfg.calculator) ? "show" : "hide");

  const matchField = dpField("Match", match);
  const mismatchField = dpField("Mismatch", mismatch);

  function sync() {
    // BLOSUM62 supplies every pair score, so match and mismatch mean nothing.
    const bl = scoring.value === "blosum62";
    matchField.classList.toggle("dpm-hidden", bl);
    mismatchField.classList.toggle("dpm-hidden", bl);
  }

  function apply() {
    const on = helpers.value === "show";
    const next = dpDefaults({
      a: seqA.value || cfg.a,
      b: seqB.value || cfg.b,
      scoring: scoring.value,
      match: parseInt(match.value, 10),
      mismatch: parseInt(mismatch.value, 10),
      gap: parseInt(gap.value, 10),
      local: kind.value === "local",
      questions: cfg.questions,
      showPointers: cfg.showPointers,
      caption: cfg.caption,
      // Changing anything here is a new exercise. Staying in the traceback
      // would hand over the filled matrix for it, which is the one thing the
      // page is built not to do.
      mode: cfg.tracebackStep && cfg.mode === "traceback" ? "fill" : cfg.mode,
      modes: cfg.modes,
      controls: cfg.controls,
      scoringTable: on,
      calculator: on,
      reveal: cfg.reveal,
      liveCheck: cfg.liveCheck,
      tracebackStep: cfg.tracebackStep
    });
    Object.keys(next).forEach(function (k) { cfg[k] = next[k]; });
    seqA.value = cfg.a;
    seqB.value = cfg.b;
    sync();
    redraw();
  }

  fresh.onclick = function () {
    const letters = DP_ALPHABETS[alpha.value];
    const n = Math.max(2, Math.min(24, parseInt(len.value, 10) || 8));
    seqA.value = dpRandomSeq(letters, n);
    seqB.value = dpMutate(seqA.value, letters);
    // A protein pair with match/mismatch scoring is a wasted demonstration,
    // and BLOSUM62 on four nucleotides is meaningless, so follow the alphabet.
    scoring.value = alpha.value === "protein" ? "blosum62" : "identity";
    if (alpha.value === "protein" && parseInt(gap.value, 10) > -4) gap.value = -8;
    if (alpha.value === "dna" && parseInt(gap.value, 10) < -4) gap.value = -2;
    apply();
  };
  [seqA, seqB, scoring, match, mismatch, gap, kind, helpers].forEach(function (el) { el.onchange = apply; });

  bar.appendChild(dpField("Sequence A (rows)", seqA));
  bar.appendChild(dpField("Sequence B (columns)", seqB));
  bar.appendChild(dpField("Alphabet", alpha));
  bar.appendChild(dpField("Length", len));
  bar.appendChild(dpField("\u00a0", fresh));
  bar.appendChild(dpField("Scoring", scoring));
  bar.appendChild(matchField);
  bar.appendChild(mismatchField);
  bar.appendChild(dpField("Gap", gap));
  bar.appendChild(dpField("Alignment", kind));
  bar.appendChild(dpField("Helpers", helpers));
  sync();
  return bar;
}

// --------------------------------------------------------------- entry point

const DP_MODE_LABEL = { step: "Step through", guess: "Guess a cell", fill: "Fill it in", traceback: "Traceback" };
const DP_TITLES = {
  step: "Step through the matrix",
  guess: "What goes in this cell?",
  fill: "Fill the matrix yourself",
  traceback: "Follow the traceback"
};

function renderDP(containerId, config) {
  const container = document.getElementById(containerId);
  if (!container) return;
  dpStyle();
  const cfg = dpDefaults(config);
  if (!cfg.a.length || !cfg.b.length) { container.textContent = "renderDP: both sequences must be non-empty."; return; }

  container.textContent = "";
  const root = dpEl("div", cfg.incomingArrows ? "dpm dpm-incoming" : "dpm");
  const heading = dpEl("h4");
  const sub = dpEl("p", "dpm-sub");
  root.appendChild(heading);
  root.appendChild(sub);

  // The settings bar and the mode switcher are opt-in. Without them the markup
  // is what it has always been, which matters: the Session 4 slide frames are
  // screenshots driven by selectors into this DOM.
  if (cfg.controls) root.appendChild(dpSettings(cfg, function () { draw(); }));

  let switcher = null;
  if (cfg.viewSelect || cfg.chooseAlignment) {
    const bar = dpEl("div", "dpm-settings");
    if (cfg.chooseAlignment) {
      const alignment = dpSelect([["global", "Needleman–Wunsch (global)"], ["local", "Smith–Waterman (local)"]],
        cfg.local ? "local" : "global");
      alignment.onchange = function () { cfg.local = alignment.value === "local"; draw(); };
      bar.appendChild(dpField("Algorithm", alignment));
    }
    if (cfg.viewSelect) {
      const views = dpSelect(cfg.modes.map(function (m) {
        return [m, m === "step" ? "Fill matrix" : DP_MODE_LABEL[m]];
      }), cfg.mode);
      views.onchange = function () { cfg.mode = views.value; draw(); };
      bar.appendChild(dpField("View", views));
    }
    root.appendChild(bar);
  } else if (cfg.modes && cfg.modes.length > 1) {
    switcher = dpEl("div", "dpm-modes");
    cfg.modes.forEach(function (m) {
      const b = dpEl("button", null, DP_MODE_LABEL[m] || m);
      b.dataset.mode = m;
      b.onclick = function () { cfg.mode = m; draw(); };
      switcher.appendChild(b);
    });
    const wrap = dpEl("div", "dpm-controls");
    wrap.appendChild(switcher);
    root.appendChild(wrap);
  }

  const body = dpEl("div", "dpm-body");
  root.appendChild(body);
  container.appendChild(root);

  // The side column is put in only when something asks for it and taken out
  // again when nothing does, so a widget without the helpers has exactly the
  // DOM it has always had -- which the Session 4 slide screenshots rely on.
  let asideRow = null, asideHost = null;
  function aside(wanted) {
    if (wanted && !asideRow) {
      asideRow = dpEl("div", "dpm-withaside");
      asideHost = dpEl("div", "dpm-aside");
      root.replaceChild(asideRow, body);
      asideRow.appendChild(body);
      asideRow.appendChild(asideHost);
    } else if (!wanted && asideRow) {
      root.replaceChild(body, asideRow);
      asideRow = null;
      asideHost = null;
    }
    return asideHost;
  }

  function draw() {
    const dp = computeDP(cfg);
    heading.textContent = cfg.caption || DP_TITLES[cfg.mode] || DP_TITLES.step;
    sub.textContent = dpSettingsLine(cfg);
    if (switcher) {
      [].forEach.call(switcher.children, function (b) {
        b.classList.toggle("on", b.dataset.mode === cfg.mode);
      });
    }
    body.textContent = "";

    // The panels are rebuilt with the matrix: a new scoring scheme or a new
    // gap cost has to reach them, and a stale substitution table would be
    // worse than none at all.
    const host = aside(cfg.scoringTable || cfg.calculator);
    const hooks = { setMode: function (m) { cfg.mode = m; draw(); } };
    if (host) {
      host.textContent = "";
      let focused = null;
      const panel = cfg.scoringTable ? dpScoringPanel(cfg) : null;
      if (panel) host.appendChild(panel.el);
      if (cfg.calculator) {
        host.appendChild(dpCalculator(function (v) {
          if (!focused) return;
          focused.value = v.replace(/-/g, "\u2212");
          focused.dispatchEvent(new Event("input", { bubbles: true }));
          focused.focus();
        }).el);
      }
      hooks.onCell = function (i, j, inp) {
        focused = inp;
        if (panel) panel.highlight(cfg.a[i - 1], cfg.b[j - 1]);
      };
    }

    if (cfg.mode === "guess") dpRenderGuess(body, cfg, dp);
    else if (cfg.mode === "fill") dpRenderFill(body, cfg, dp, hooks);
    else if (cfg.mode === "traceback") dpRenderTraceback(body, cfg, dp, hooks);
    else dpRenderStep(body, cfg, dp);
  }
  draw();
}

if (typeof window !== "undefined") {
  window.renderDP = renderDP;
  // blast-search.js builds on these. Exported rather than copied: a second
  // BLOSUM62 in the tree is a second thing to keep true.
  window.BLOSUM62 = BLOSUM62;
  window.computeDP = computeDP;
  window.dpTraceback = dpTraceback;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { computeDP: computeDP, dpTraceback: dpTraceback, dpDefaults: dpDefaults, BLOSUM62: BLOSUM62 };
}
