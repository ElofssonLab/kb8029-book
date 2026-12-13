(() => {
  "use strict";

  const root = document.getElementById("s04-msa-activity");
  if (!root) return;

  const sequences = {A: "MKTAV", B: "MKSAV", C: "MKAI", D: "MKAL"};
  const names = Object.keys(sequences);
  const singles = Object.fromEntries(names.map(name => [name, [sequences[name]]]));
  const moves = [
    {id: "both", left: 1, right: 1},
    {id: "left", left: 1, right: 0},
    {id: "right", left: 0, right: 1},
  ];

  function columns(rows) {
    return rows[0].split("").map((_, i) => rows.map(row => row[i]));
  }

  function crossScore(left, right) {
    let score = 0;
    for (const l of left) {
      for (const r of right) {
        if (l === "-" && r === "-") continue;
        score += l === r ? 1 : -1;
      }
    }
    return score;
  }

  // Each step keeps both original groups' columns intact.
  function alignmentProblem(leftRows, rightRows) {
    const left = columns(leftRows);
    const right = columns(rightRows);
    const leftGap = leftRows.map(() => "-");
    const rightGap = rightRows.map(() => "-");

    function options(i, j) {
      return moves
        .filter(move => i + move.left <= left.length && j + move.right <= right.length)
        .map(move => {
          const l = move.left ? left[i] : leftGap;
          const r = move.right ? right[j] : rightGap;
          return {
            ...move, i: i + move.left, j: j + move.right,
            column: [...l, ...r], score: crossScore(l, r),
          };
        });
    }

    const suffix = Array.from({length: left.length + 1}, () => Array(right.length + 1));
    suffix[left.length][right.length] = 0;
    for (let i = left.length; i >= 0; i--) {
      for (let j = right.length; j >= 0; j--) {
        if (i === left.length && j === right.length) continue;
        suffix[i][j] = Math.max(...options(i, j).map(move => move.score + suffix[move.i][move.j]));
      }
    }
    return {
      left, right, options, suffix,
      finished(i, j) { return i === left.length && j === right.length; },
    };
  }

  function pairDistance(a, b) {
    const problem = alignmentProblem(singles[a], singles[b]);
    let i = 0;
    let j = 0;
    let matches = 0;
    let length = 0;
    while (!problem.finished(i, j)) {
      const move = problem.options(i, j).find(option =>
        option.score + problem.suffix[option.i][option.j] === problem.suffix[i][j]);
      if (move.column[0] === move.column[1]) matches++;
      length++;
      i = move.i;
      j = move.j;
    }
    return 1 - matches / length;
  }

  const distances = {};
  names.forEach((a, i) => names.slice(i + 1).forEach(b => {
    distances[a + b] = pairDistance(a, b);
  }));

  function clusterDistance(a, b) {
    let sum = 0;
    for (const left of a) {
      for (const right of b) sum += distances[[left, right].sort().join("")];
    }
    return sum / (a.length * b.length);
  }

  function label(cluster) {
    return cluster.length === 1 ? cluster : cluster.split("").join(" + ");
  }

  function rowsFromPath(path, size) {
    return Array.from({length: size}, (_, index) => path.map(move => move.column[index]).join(""));
  }

  root.innerHTML = /* html */ String.raw`
    <style>
      #s04-msa-activity { --msa-ink: #17364a; --msa-accent: #0e6664; --msa-border: #adc2c8;
        color: var(--msa-ink); background: #f1f7f8; border: 1px solid var(--msa-border);
        border-radius: .65rem; margin: 1.25rem 0; padding: clamp(.7rem, 3vw, 1.15rem); }
      #s04-msa-activity h4 { margin: 0 0 .45rem; color: var(--msa-ink); }
      #s04-msa-activity p { margin: 0 0 .7rem; }
      #s04-msa-activity .msa-layout { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: .85rem; }
      #s04-msa-activity .msa-pane { min-width: 0; }
      #s04-msa-activity .msa-sequences { display: flex; align-items: center; flex-wrap: wrap; gap: .35rem 1rem; margin-bottom: .85rem; }
      #s04-msa-activity .msa-sequences span { display: inline-flex; gap: .3rem; align-items: center; }
      #s04-msa-activity code { color: inherit; background: #fff; border-radius: .2rem; }
      #s04-msa-activity .msa-caption { font-weight: 700; }
      #s04-msa-activity .msa-status { min-height: 1.5rem; margin: .75rem 0 .45rem; font-weight: 600; }
      #s04-msa-activity .msa-scroll { overflow-x: auto; margin-bottom: .35rem; }
      #s04-msa-activity table { margin: 0 0 .45rem; border-collapse: collapse; min-width: min(100%, 12rem); }
      #s04-msa-activity caption { caption-side: top; font-weight: 700; color: inherit; padding: 0 0 .35rem; text-align: left; }
      #s04-msa-activity th, #s04-msa-activity td { text-align: center; white-space: nowrap; padding: .15rem .24rem; }
      #s04-msa-activity .msa-alignment td { padding: .1rem .33rem; border-bottom: 1px solid #d4e1e4; }
      #s04-msa-activity .msa-alignment th[scope="row"] { padding-right: .55rem; text-align: left; }
      #s04-msa-activity .msa-alignment .msa-next { background: #ffe6aa; }
      #s04-msa-activity .msa-gap { color: #76520a; }
      #s04-msa-activity .msa-buttons { display: flex; flex-wrap: wrap; gap: .4rem; margin: .4rem 0; }
      #s04-msa-activity button { min-height: 2.5rem; padding: .3rem .57rem; border: 1px solid var(--msa-accent);
        border-radius: .3rem; color: var(--msa-accent); background: #fff; font: inherit; font-size: .875em; line-height: 1.2; }
      #s04-msa-activity button:hover:not(:disabled) { background: #dcf0ee; }
      #s04-msa-activity button:focus-visible { outline: .15rem solid #213b9f; outline-offset: .12rem; }
      #s04-msa-activity button:disabled { opacity: .7; cursor: default; }
      #s04-msa-activity .msa-continue { color: #fff; background: var(--msa-accent); }
      #s04-msa-activity .msa-continue:hover:not(:disabled) { background: #084c4b; }
      #s04-msa-activity .msa-score { font-variant-numeric: tabular-nums; }
      #s04-msa-activity svg { display: block; max-width: 100%; }
      #s04-msa-activity .msa-phases { display: flex; flex-wrap: wrap; gap: .3rem .65rem;
        margin: 0 0 1rem; padding: 0 0 .6rem; border-bottom: 1px solid var(--msa-border); font-size: .9em; font-weight: 600; }
      #s04-msa-activity .msa-phases [aria-current="step"] { color: var(--msa-accent);
        text-decoration: underline; text-underline-offset: .24em; text-decoration-thickness: .14em; }
      #s04-msa-activity .msa-build { display: grid; grid-template-areas: "guide" "workspace";
        grid-template-columns: minmax(0, 1fr); gap: 1rem; }
      #s04-msa-activity .msa-guide-progress { grid-area: guide; min-width: 0; margin: 0; background: #fff; border: 1px solid var(--msa-border);
        border-radius: .4rem; padding: .6rem .7rem; align-self: start; }
      #s04-msa-activity .msa-guide-progress svg { margin: .12rem auto; }
      #s04-msa-activity .msa-join-list { padding: 0; margin: 0; list-style: none; font-size: .85em; }
      #s04-msa-activity .msa-join-list li { display: flex; align-items: center; gap: .45rem;
        padding: .25rem .35rem; border-radius: .2rem; line-height: 1.25; }
      #s04-msa-activity .msa-join-list [aria-current="step"] { background: #ffefc6; font-weight: 700; }
      #s04-msa-activity .msa-join-number { display: grid; flex: 0 0 1.25rem; height: 1.25rem;
        place-items: center; border: 1px solid #778b98; border-radius: 50%; font-size: .82em; }
      #s04-msa-activity [data-join-list-state="done"] .msa-join-number { background: var(--msa-accent); color: #fff; border-color: var(--msa-accent); }
      #s04-msa-activity [aria-current="step"] .msa-join-number { background: #a34e03; color: #fff; border-color: #a34e03; }
      #s04-msa-activity .msa-join-state { display: block; font-size: .83em; }
      #s04-msa-activity .msa-workspace { grid-area: workspace; min-width: 0; }
      #s04-msa-activity .msa-inputs { grid-template-columns: repeat(auto-fit, minmax(min(100%, 8.5rem), 1fr)); }
      #s04-msa-activity .msa-inputs table { min-width: 0; }
      #s04-msa-activity .msa-origin { color: #3d5868; font-size: .85em; }
      #s04-msa-activity .msa-alignment .msa-added { background: #d7efec; }
      #s04-msa-activity .msa-alignment .msa-added code { background: transparent; }
      #s04-msa-activity { container-type: inline-size; }
      @container (min-width: 31rem) {
        #s04-msa-activity .msa-build { grid-template-areas: "guide workspace";
          grid-template-columns: minmax(9.75rem, 29%) minmax(0, 1fr); }
      }
      @container (min-width: 17rem) and (max-width: 30.99rem) {
        #s04-msa-activity .msa-guide-progress { display: grid; grid-template-columns: minmax(5.5rem, 42%) minmax(0, 1fr);
          column-gap: .55rem; align-items: center; }
        #s04-msa-activity .msa-guide-progress .msa-caption { grid-column: 1 / -1; }
      }
    </style>
    <div class="msa-phases" role="group" aria-label="Activity stages"><span>1. Build the guide tree</span><span>2. Align in tree order</span></div>
    <div class="msa-content"></div>
    <p class="msa-status" role="status" aria-live="polite" aria-atomic="true"></p>
    <button type="button" data-action="reset">Start over</button>`;

  const content = root.querySelector(".msa-content");
  const status = root.querySelector(".msa-status");
  const phases = root.querySelector(".msa-phases").children;
  let state;

  function reset() {
    state = {
      forest: [...names], branches: {}, treeSteps: [], alignments: {...singles},
      stage: "tree", join: 0, path: [], problem: null,
    };
  }

  function announce(message) {
    status.textContent = message;
  }

  function joinState(index) {
    if (state.stage === "tree") return "planned";
    if (index < state.join) return "done";
    return index === state.join ? "active" : "pending";
  }

  const stepDescriptions = {planned: "Planned", done: "Aligned", active: "Aligning now", pending: "Waiting"};
  const stepColors = {planned: "#0e6664", done: "#0e6664", active: "#a34e03", pending: "#778b98"};

  function treeDrawing() {
    const leaves = [];
    const segments = [];
    function position(key) {
      if (key.length === 1) {
        const y = 18 + 24 * leaves.length;
        leaves.push({key, y});
        return {x: 151, y, leaf: true};
      }
      const [left, right] = state.branches[key].map(position);
      const x = Math.min(left.x, right.x) - 49;
      const y = (left.y + right.y) / 2;
      const index = state.treeSteps.findIndex(step => step.merged === key);
      const leftEnd = left.x - (left.leaf ? 0 : 8.5);
      const rightEnd = right.x - (right.leaf ? 0 : 8.5);
      segments.push({key, x, y, index, path: `M ${leftEnd} ${left.y} H ${x} V ${right.y} H ${rightEnd}`});
      return {x, y};
    }
    state.forest.forEach(position);
    const description = state.treeSteps.map(({left, right}, index) =>
      `Join ${index + 1}, ${label(left)} with ${label(right)}. ${stepDescriptions[joinState(index)]}.`).join(" ");
    return `<svg viewBox="38 0 139 108" width="184" role="img"
      aria-label="Guide tree. ${description || 'Four separate leaves A, B, C, and D.'}">
      ${segments.map(({key, x, y, index, path}) => {
        const stage = joinState(index);
        const color = stepColors[stage];
        const active = stage === "active";
        return `<g data-tree-join="${key}" data-tree-state="${stage}">
          <path d="${path}" fill="none" stroke="${color}" stroke-width="${active ? 4 : 2.5}"
            stroke-linecap="round" stroke-linejoin="round"${stage === "pending" ? ' stroke-dasharray="4 3"' : ""}/>
          <circle cx="${x}" cy="${y}" r="8.5" fill="${stage === "pending" ? '#fff' : color}" stroke="${color}"/>
          <text x="${x}" y="${y}" dominant-baseline="central" text-anchor="middle"
            fill="${stage === "pending" ? '#344d5e' : '#fff'}" font-size="10" font-weight="700">${index + 1}</text>
        </g>`;
      }).join("")}
      ${leaves.map(({key, y}) => `<circle cx="151" cy="${y}" r="2.7" fill="#17364a"/>
        <text x="160" y="${y}" dominant-baseline="central" fill="#17364a" font-size="14">${key}</text>`).join("")}
    </svg>`;
  }

  function guideProgress() {
    return `<div class="msa-guide-progress" role="group" aria-label="Alignment order from the guide tree">
      <div class="msa-caption">Guide tree</div>
      ${treeDrawing()}
      <ol class="msa-join-list" aria-label="Join order">
        ${state.treeSteps.map(({left, right}, index) => {
          const stage = joinState(index);
          return `<li data-join-list-state="${stage}"${stage === "active" ? ' aria-current="step"' : ""}>
            <span class="msa-join-number" aria-hidden="true">${index + 1}</span>
            <span>${label(left)} with ${label(right)}<span class="msa-join-state">${stepDescriptions[stage]}</span></span>
          </li>`;
        }).join("")}
      </ol>
    </div>`;
  }

  function distanceTable() {
    const groups = state.forest;
    return `<div class="msa-scroll"><table>
      <caption>Current distances</caption>
      <thead><tr><td></td>${groups.map(key => `<th scope="col">${label(key)}</th>`).join("")}</tr></thead>
      <tbody>${groups.map((a, i) => `<tr><th scope="row">${label(a)}</th>
        ${groups.map((b, j) => {
          if (j === i) return "<td>—</td>";
          const distance = clusterDistance(a, b).toFixed(2);
          if (j < i) return `<td>${distance}</td>`;
          return `<td><button type="button" data-action="join" data-left="${a}" data-right="${b}"
            aria-label="Join ${label(a)} with ${label(b)}, distance ${distance}">${distance}</button></td>`;
        }).join("")}</tr>`).join("")}</tbody>
    </table></div>`;
  }

  function showTree() {
    const complete = state.forest.length === 1;
    return `<h4>Build the guide tree</h4>
      <p>${complete ? "The tree is ready. Join 1 is the first pair to align. The last join combines the two saved pair alignments."
        : "Select the smallest distance to join two groups. Distances between groups average all the original pairs that cross the two groups."}</p>
      <div class="msa-sequences" role="group" aria-label="Input sequences">
        ${names.map(name => `<span><b>${name}</b> <code>${sequences[name]}</code></span>`).join("")}
      </div>
      <div class="msa-layout">
        <div class="msa-pane">${complete
          ? '<button type="button" class="msa-continue" data-action="start">Start with join 1</button>'
          : distanceTable()}</div>
        <div class="msa-pane"><div class="msa-caption">Guide tree</div>${treeDrawing()}</div>
      </div>`;
  }

  function rowTable(caption, keys, rows, next = -1, added = -1) {
    if (rows[0].length === 0) return `<p><strong>${caption}</strong> · No columns yet</p>`;
    const colCount = rows[0].length;
    return `<div class="msa-scroll"><table class="msa-alignment">
      <caption>${caption}</caption>
      <thead><tr><td></td>${Array.from({length: colCount}, (_, i) =>
        `<th scope="col"${i === next ? ' class="msa-next" aria-label="Next column ' + (i + 1) + '"' : ""}>${i + 1}</th>`
      ).join("")}</tr></thead>
      <tbody>${rows.map((row, i) => `<tr><th scope="row">${keys[i]}</th>
        ${row.split("").map((residue, j) =>
          `<td class="${j === next ? "msa-next" : ""}${j === added ? " msa-added" : ""}${residue === "-" ? " msa-gap" : ""}"><code>${residue === "-" ? "–" : residue}</code></td>`
        ).join("")}</tr>`).join("")}</tbody>
    </table></div>`;
  }

  function coordinates() {
    return state.path.at(-1) || {i: 0, j: 0};
  }

  function inputAlignment(cluster, next) {
    const earlier = state.treeSteps.findIndex(step => step.merged === cluster);
    return `<div class="msa-pane">
      ${rowTable(label(cluster), cluster, state.alignments[cluster], next)}
      ${earlier >= 0 ? `<p class="msa-origin">Alignment saved at join ${earlier + 1}</p>` : ""}
    </div>`;
  }

  function showAlignment() {
    const {left, right, merged} = state.treeSteps[state.join];
    const nextJoin = state.treeSteps[state.join + 1];
    const {i, j} = coordinates();
    const options = state.problem.options(i, j);
    const score = state.path.reduce((sum, move) => sum + move.score, 0);
    const best = state.problem.suffix[0][0];
    const done = state.problem.finished(i, j);
    const result = rowsFromPath(state.path, merged.length);
    const moveLabels = {
      both: "Align the next columns",
      left: `Gap in ${label(right)}`,
      right: `Gap in ${label(left)}`,
    };
    return `<div class="msa-build">
      ${guideProgress()}
      <div class="msa-workspace">
        <h4>Align ${label(left)} with ${label(right)}</h4>
        <p>${done ? "All input columns are placed. Compare your score with the best score for this join."
          : "The highlighted branch joins these two groups. The shaded input columns are next. Adding a gap puts it in every row of the chosen group."}</p>
        <div class="msa-layout msa-inputs">
          ${inputAlignment(left, i)}
          ${inputAlignment(right, j)}
        </div>
        <div class="msa-buttons">
          ${moves.map(({id}) => {
            const available = options.some(option => option.id === id);
            return `<button type="button" data-action="move" data-move="${id}"${available ? "" : " disabled"}>${moveLabels[id]}</button>`;
          }).join("")}
          ${state.path.length ? '<button type="button" data-action="undo">Undo column</button>' : ""}
        </div>
        ${rowTable(`Alignment of ${label(merged)} so far`, merged, result, -1, state.path.length - 1)}
        <p class="msa-score">A match scores +1. A mismatch or residue–gap pair scores −1. Two gaps score 0.</p>
        <p class="msa-score">Between-group score: <strong>${score}</strong> · Best for this join: <strong>${best}</strong>${
          done && score < best ? " · Try undoing columns to improve the score." : ""}</p>
        ${done && score === best
          ? `<button type="button" class="msa-continue" data-action="accept">${
            nextJoin ? `Save ${label(merged)} and go to join ${state.join + 2}` : "Finish the alignment"}</button>`
          : ""}
      </div>
    </div>`;
  }

  function showResult() {
    const merged = state.treeSteps.at(-1).merged;
    const result = state.alignments[merged];
    const scores = columns(result).map(column =>
      column.reduce((total, residue, index) => total + crossScore([residue], column.slice(index + 1)), 0));
    return `<div class="msa-build">
      ${guideProgress()}
      <div class="msa-workspace">
        <h4>The completed multiple sequence alignment</h4>
        ${rowTable("Final alignment", merged, result)}
        <p>The sum-of-pairs score is <strong>${scores.reduce((total, score) => total + score, 0)}</strong>.
          This adds the scores for all six sequence pairs across the alignment, including pairs inside the two groups joined first.</p>
        <p>The C and D rows acquire a gap in the same column, which preserves the alignment formed at their first join.</p>
      </div>
    </div>`;
  }

  function render(focusSelector) {
    const views = {tree: showTree, align: showAlignment, result: showResult};
    content.innerHTML = views[state.stage]();
    [...phases].forEach((phase, index) => {
      if (index === (state.stage === "tree" ? 0 : 1)) phase.setAttribute("aria-current", "step");
      else phase.removeAttribute("aria-current");
    });
    if (focusSelector) {
      const target = focusSelector.split(", ").map(selector => root.querySelector(selector)).find(Boolean)
        || root.querySelector('[data-action="reset"]');
      target.focus({preventScroll: true});
    }
  }

  function join(a, b) {
    const smallest = Math.min(...state.forest.flatMap((left, i) =>
      state.forest.slice(i + 1).map(right => clusterDistance(left, right))));
    const distance = clusterDistance(a, b);
    if (distance - smallest > 1e-10) {
      announce(`${distance.toFixed(2)} is larger than another distance in the table. Look for the smallest.`);
      return;
    }

    const merged = a + b;
    state.forest = [...state.forest.filter(group => group !== a && group !== b), merged].sort();
    state.branches[merged] = [a, b];
    state.treeSteps.push({left: a, right: b, merged});
    render('[data-action="join"], [data-action="start"]');
    announce(`Joined ${label(a)} with ${label(b)} at distance ${distance.toFixed(2)}.`);
  }

  function activateJoin() {
    const {left, right} = state.treeSteps[state.join];
    state.stage = "align";
    state.path = [];
    state.problem = alignmentProblem(state.alignments[left], state.alignments[right]);
    render('[data-action="move"]:not(:disabled)');
    announce(`Join ${state.join + 1} of ${state.treeSteps.length}. Ready to align ${label(left)} with ${label(right)}.`);
  }

  function addColumn(id) {
    const {i, j} = coordinates();
    const move = state.problem.options(i, j).find(option => option.id === id);
    if (!move) return;

    state.path.push(move);
    const best = state.problem.suffix[0][0];
    const soFar = state.path.reduce((sum, option) => sum + option.score, 0);
    const canReachBest = soFar + state.problem.suffix[move.i][move.j] === best;
    const done = state.problem.finished(move.i, move.j);
    let message = `Added column ${state.path.length}. Its score is ${move.score}.`;
    if (!canReachBest) message += " These columns leave no way to reach the best score. You can undo a column.";
    else if (done) message += " You reached the best score for this join.";
    render(done
      ? (canReachBest ? '[data-action="accept"]' : '[data-action="undo"]')
      : '[data-move="' + id + '"]:not(:disabled), [data-action="move"]:not(:disabled)');
    announce(message);
  }

  root.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button || button.disabled) return;
    const {action, left, right, move} = button.dataset;
    switch (action) {
      case "join":
        join(left, right);
        break;
      case "start":
        activateJoin();
        break;
      case "move":
        addColumn(move);
        break;
      case "undo":
        state.path.pop();
        render('[data-action="undo"], [data-action="move"]:not(:disabled)');
        announce("Removed the last output column.");
        break;
      case "accept": {
        const {merged} = state.treeSteps[state.join];
        state.alignments[merged] = rowsFromPath(state.path, merged.length);
        if (++state.join < state.treeSteps.length) activateJoin();
        else {
          state.stage = "result";
          render();
          const title = content.querySelector("h4");
          title.tabIndex = -1;
          title.focus({preventScroll: true});
          announce("You built the guide tree and the multiple sequence alignment.");
        }
        break;
      }
      case "reset":
        reset();
        render('[data-action="join"]');
        announce("The activity is reset.");
        break;
    }
  });

  reset();
  render();
})();
