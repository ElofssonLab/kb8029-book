// A step-by-step view of the ungapped extension trace from blast-search.js.
// Sequences are residues 64–97 of UniProtKB P68871 and Q91473.
// Load after dp-matrix.js and blast-search.js.
(function () {
  "use strict";

  const fragmentStart = 64;
  const query = "HGKKVLGAFSDGLAHLDNLKGTFATLSELHCDKL";
  const target = "HGKTVMHGLDRAVQNLDDIKNAYTALSVMHSEKL";
  const word = 3;
  const fragmentEnd = fragmentStart + query.length - 1;
  const defaultDrop = 4;
  const seedThreshold = 11;
  const hitWindow = 40;

  function installStyles() {
    if (document.getElementById("blast-extension-style")) return;
    const style = blEl("style");
    style.id = "blast-extension-style";
    style.textContent = [
      ".s05-extend .bls-settings { align-items: center; }",
      ".s05-extend [hidden] { display: none !important; }",
      ".s05-hit-option { font-weight: 700; }",
      ".s05-hit-panel { margin-bottom: 1.4em; }",
      ".s05-hit-panel .bls-settings > div, .s05-hit-panel select { max-width: 100%; }",
      ".s05-hit-grid { display: block; width: 100%; max-width: 21rem; height: auto; }",
      ".s05-hit-results { font-size: .92em; margin-bottom: .8em; }",
      ".s05-extend .bls-steps { margin: 0; }",
      ".s05-extend button:disabled { opacity: .55; cursor: default; }",
      ".s05-extend .s05-extend-scroll { overflow-x: auto; }",
      ".s05-extend .s05-extend-align { border-collapse: collapse; font-size: .85em; }",
      ".s05-extend .s05-extend-align :is(th,td) { border: 1px solid #cad2dc; padding: .25em .55em; white-space: nowrap; }",
      ".s05-extend .s05-extend-align th[scope=row] { text-align: left; }",
      ".s05-extend .s05-extend-align :is(th[scope=col],td) { text-align: center; font-variant-numeric: tabular-nums; }",
      ".s05-extend .s05-extend-align .seed { background: #dcefe8; color: #164433; }",
      ".s05-extend .s05-extend-align .trimmed { background: #f2e6e3; color: #663629; }",
      ".s05-extend .s05-extend-align .endpoint { border-right: 3px solid #355683; }",
      ".s05-extend .s05-extend-scores { display: flex; gap: .35em 1.5em; flex-wrap: wrap; margin: .5em 0; font-variant-numeric: tabular-nums; }",
      ".s05-extend .s05-extend-scores span { white-space: nowrap; }",
      ".s05-extend .s05-extend-plot { display: block; width: 100%; max-width: 38em; height: auto; margin: .3em 0; }"
    ].join("\n");
    document.head.appendChild(style);
  }

  function labelledSelect(id, caption) {
    const field = blEl("div");
    const select = blEl("select");
    select.id = id;
    const label = blEl("label", "", caption);
    label.htmlFor = id;
    field.append(label, select);
    return { field, select };
  }

  function addOption(select, value, caption, hasHit = false) {
    const option = blEl("option", hasHit ? "s05-hit-option" : "", caption);
    option.value = value;
    select.appendChild(option);
  }

  function hitPosition(offset) {
    return fragmentStart + offset;
  }

  function hitName(hit) {
    return query.slice(hit.qpos, hit.qpos + word) + " / " + hit.word
      + " · query " + hitPosition(hit.qpos) + ", target " + hitPosition(hit.spos)
      + " · score " + hit.score;
  }

  function showLookup(containerId, hits, selectHits) {
    const panel = blEl("section", "s05-hit-panel");
    const pick = labelledSelect(containerId + "-target-word", "Salmon target word");
    const controls = blEl("div", "bls-settings");
    controls.appendChild(pick.field);
    const words = blWords(target, word);
    for (const entry of words) {
      const start = hitPosition(entry.pos);
      const hasHit = hits.some(hit => hit.spos === entry.pos);
      const caption = start + "–" + (start + word - 1) + " · " + entry.word;
      addOption(pick.select, entry.pos, caption + (hasHit ? " · ✓ Query hit" : ""), hasHit);
    }
    const positions = blEl("p", "bls-say");
    const results = blEl("div");
    results.setAttribute("aria-live", "polite");
    results.setAttribute("aria-atomic", "true");
    panel.append(
      blEl("h4", "", "Find a word hit"),
      blEl("p", "bls-say", "Read a three-residue word from the salmon sequence. BLAST looks up those exact letters in the human query’s neighbourhood table, built with BLOSUM62 and T = " + seedThreshold + ". Options marked ‘Query hit’ return at least one query start."),
      controls, positions, results
    );

    function showSelectedWord() {
      const selected = words[Number(pick.select.value)];
      const exactStarts = words.filter(entry => entry.word === selected.word)
        .map(entry => hitPosition(entry.pos)).join(", ");
      positions.textContent = selected.word + " occurs in the salmon target at "
        + (exactStarts.includes(",") ? "starts " : "start ") + exactStarts + ".";
      const matches = hits.filter(hit => hit.spos === selected.pos);
      if (matches.length) {
        const items = blEl("ul", "s05-hit-results");
        for (const hit of matches) {
          const humanWord = query.slice(hit.qpos, hit.qpos + word);
          items.appendChild(blEl("li", "", selected.word + " is in the neighbourhood of "
            + humanWord + " at human query start " + hitPosition(hit.qpos)
            + " (score " + hit.score + "). The hit is (query " + hitPosition(hit.qpos)
            + ", target " + hitPosition(hit.spos) + ")."));
        }
        results.replaceChildren(items);
      } else {
        results.replaceChildren(blEl("p", "bls-say", "The query lookup returns no hit for " + selected.word + "."));
      }
      selectHits(matches);
    }

    pick.select.addEventListener("change", showSelectedWord);
    return { panel, showSelectedWord };
  }

  function drawHitDiagonals(first, second) {
    const size = 154;
    const scale = pos => size * (pos - fragmentStart) / (fragmentEnd - fragmentStart);
    const x = pos => 97 + scale(pos);
    const y = pos => 35 + size - scale(pos);
    const svg = blSvg("svg", {
      class: "s05-hit-grid", viewBox: "0 0 302 221", role: "img",
      "aria-label": "Query starts increase to the right, and target starts increase up. "
        + "Hit A is at query " + hitPosition(first.qpos) + ", target " + hitPosition(first.spos)
        + ". Hit B is at query " + hitPosition(second.qpos) + ", target " + hitPosition(second.spos) + "."
    });
    const label = (text, px, py, size, anchor = "middle") => {
      const node = blSvg("text", {
        x: px, y: py, "text-anchor": anchor, fill: "currentColor", "font-size": size
      });
      node.textContent = text;
      svg.appendChild(node);
    };
    svg.appendChild(blSvg("rect", { x: 97, y: 35, width: size, height: size, fill: "none", stroke: "#abb7c4" }));
    label("Human query start →", 174, 15, 12);
    label("Salmon", 45, 97, 12);
    label("target start", 45, 111, 12);
    label("↑", 45, 79, 14);
    for (const endpoint of [fragmentStart, fragmentEnd]) {
      label(endpoint, x(endpoint), y(fragmentStart) + 19, 11);
      label(endpoint, x(fragmentStart) - 9, y(endpoint) + 4, 11, "end");
    }
    for (const offset of new Set([first.diag, second.diag])) {
      const lo = Math.max(fragmentStart, fragmentStart - offset);
      const hi = Math.min(fragmentEnd, fragmentEnd - offset);
      svg.appendChild(blSvg("line", {
        x1: x(lo), x2: x(hi), y1: y(lo + offset), y2: y(hi + offset),
        stroke: "#7b8695", "stroke-width": 1.6,
        "stroke-dasharray": offset === first.diag ? "none" : "5 3"
      }));
    }
    for (const [name, hit, colour, shift] of [
      ["A", first, "#215a9a", -11], ["B", second, "#247962", 13]
    ]) {
      const px = x(hitPosition(hit.qpos));
      const py = y(hitPosition(hit.spos));
      svg.appendChild(blSvg("circle", { cx: px, cy: py, r: 4, fill: colour }));
      label(name, px + 10, py + shift, 11, "start");
    }
    return svg;
  }

  function showHitComparison(containerId, hits, selectSeed) {
    const panel = blEl("section", "s05-hit-panel");
    panel.id = containerId + "-compare";
    panel.hidden = true;
    const a = labelledSelect(containerId + "-hit-a", "Hit A from the lookup");
    const b = labelledSelect(containerId + "-hit-b", "Hit B to compare");
    const controls = blEl("div", "bls-settings");
    controls.append(a.field, b.field);
    const offsets = blEl("p", "bls-say");
    const outcome = blEl("p", "bls-say");
    outcome.setAttribute("role", "status");
    const diagram = blEl("div");
    panel.append(
      blEl("h4", "", "Compare two hits"),
      blEl("p", "bls-say", "The diagonal offset is target start minus query start. Each ungapped step increases both positions by one, so their difference stays fixed."),
      controls, offsets, outcome, diagram
    );
    const equation = hit => hitPosition(hit.spos) + " − " + hitPosition(hit.qpos) + " = " + hit.diag;

    function showPair() {
      const first = hits[Number(a.select.value)];
      if (b.select.value === "") {
        offsets.textContent = "Hit A offset " + equation(first) + ".";
        outcome.textContent = "Choose Hit B to check whether extension can start.";
        diagram.replaceChildren();
        selectSeed(null);
        return;
      }
      const second = hits[Number(b.select.value)];
      const distance = Math.abs(second.qpos - first.qpos);
      offsets.textContent = "Hit A offset " + equation(first) + ". Hit B offset " + equation(second) + ".";
      diagram.replaceChildren(drawHitDiagonals(first, second));
      let seed = null;
      if (first.diag !== second.diag) {
        outcome.textContent = "Different diagonals. The offsets differ, so one ungapped path cannot pass through both hits.";
      } else if (distance < word) {
        outcome.textContent = "Same diagonal. The starts are " + distance + (distance === 1 ? " residue" : " residues")
          + " apart, so the three-residue words overlap.";
      } else if (distance > hitWindow) {
        outcome.textContent = "Same diagonal. The words are farther apart than the " + hitWindow + "-residue window.";
      } else {
        seed = first.qpos > second.qpos ? first : second;
        outcome.textContent = "Same diagonal. The starts are " + distance
          + " residues apart, so the words do not overlap and are within the " + hitWindow
          + "-residue window. This pair passes the two-hit filter.";
      }
      selectSeed(seed);
    }

    function chooseFirstHit() {
      const first = Number(a.select.value);
      b.select.replaceChildren();
      addOption(b.select, "", "Choose a hit");
      hits.forEach((hit, index) => {
        if (index !== first) addOption(b.select, index, hitName(hit));
      });
      showPair();
    }

    function showMatches(matches) {
      panel.hidden = !matches.length;
      a.select.replaceChildren();
      if (!matches.length) {
        b.select.replaceChildren();
        offsets.textContent = "";
        outcome.textContent = "";
        diagram.replaceChildren();
        selectSeed(null);
        return;
      }
      for (const hit of matches) addOption(a.select, hits.indexOf(hit), hitName(hit));
      chooseFirstHit();
    }

    a.select.addEventListener("change", chooseFirstHit);
    b.select.addEventListener("change", showPair);
    return { panel, showMatches };
  }

  function buildTrace(hit, xdrop, scorePair) {
    const cfg = { alphabet: "protein", word, xdrop };
    // Slice at the later hit to expose only the rightward walk in this view.
    const human = query.slice(hit.qpos);
    const salmon = target.slice(hit.spos);
    const extension = blExtend(cfg, human, salmon, 0, 0);
    const start = hitPosition(hit.qpos);
    const end = start + Math.min(human.length, salmon.length) - 1;
    const seedEnd = start + word - 1;
    const seedScores = Array.from(human.slice(0, word), (residue, i) => scorePair(residue, salmon[i]));
    let best = hit.score;
    let bestEnd = seedEnd;
    const points = [{ position: seedEnd, run: best, best, bestEnd }];
    for (const step of extension.trail) {
      const position = start + step.i;
      if (step.run > best) {
        best = step.run;
        bestEnd = position;
      }
      points.push({ position, run: step.run, best, bestEnd });
    }
    return { start, end, offset: hit.diag, points, seedScores, scorePair };
  }

  function drawPlot(points, axisEnd) {
    const first = points[0];
    const last = points[points.length - 1];
    const low = Math.floor((Math.min(...points.map(point => point.run)) - 1) / 5) * 5;
    const high = Math.ceil((last.best + 1) / 5) * 5;
    const x = position => 44 + 460 * (position - first.position) / (axisEnd - first.position);
    const y = score => 130 - 102 * (score - low) / (high - low);
    const svg = blSvg("svg", {
      class: "s05-extend-plot", viewBox: "0 0 520 165", role: "img",
      "aria-label": "Running score " + last.run + " and best score " + last.best
        + " at the latest tested residue, " + last.position + "."
    });
    const line = attrs => svg.appendChild(blSvg("line", attrs));
    const label = (value, px, py, anchor) => {
      const text = blSvg("text", { x: px, y: py, "text-anchor": anchor, fill: "currentColor", "font-size": 12 });
      text.textContent = value;
      svg.appendChild(text);
    };
    for (const score of [low, high]) {
      line({ x1: 44, y1: y(score), x2: 504, y2: y(score), stroke: "#abb7c4", "stroke-width": 1 });
      label(score, 37, y(score) + 4, "end");
    }
    label("Raw score", 44, 17, "start");
    label(first.position, 44, 148, "middle");
    label(axisEnd, 504, 148, "middle");
    label("Residue position", 274, 156, "middle");
    const trace = (key, colour, dash) => {
      const coordinates = points.map(point => x(point.position) + "," + y(point[key])).join(" ");
      svg.appendChild(blSvg("polyline", {
        points: coordinates, fill: "none", stroke: colour,
        "stroke-width": dash ? 3 : 2.5, "stroke-dasharray": dash
      }));
    };
    trace("best", "#238268", "7 4");
    trace("run", "#345f9a", "");
    svg.appendChild(blSvg("circle", { cx: x(last.position), cy: y(last.run), r: 4.2, fill: "#345f9a" }));
    return svg;
  }

  function drawAlignment(trace, point, done) {
    const table = blEl("table", "s05-extend-align");
    table.setAttribute("aria-label", "Aligned residue pairs and their substitution scores");
    const headers = table.createTHead().insertRow();
    const row = label => {
      const tr = table.tBodies[0].insertRow();
      const header = blEl("th", "", label);
      header.scope = "row";
      tr.appendChild(header);
      return tr;
    };
    table.createTBody();
    const humans = row("Human β-globin");
    const salmon = row("Salmon β-globin");
    const scores = row("BLOSUM62");
    const header = blEl("th", "", trace.offset ? "Human / salmon position" : "Position");
    header.scope = "col";
    headers.appendChild(header);
    for (let position = trace.start; position <= point.position; position++) {
      const i = position - fragmentStart;
      const j = i + trace.offset;
      const classes = [
        position < trace.start + word ? "seed" : "",
        position === point.bestEnd ? "endpoint" : "",
        done && position > point.bestEnd ? "trimmed" : ""
      ].join(" ");
      const th = blEl("th", classes, trace.offset ? position + " / " + (position + trace.offset) : position);
      th.scope = "col";
      headers.appendChild(th);
      for (const [tr, text] of [[humans, query[i]], [salmon, target[j]], [scores, trace.scorePair(query[i], target[j])]]) {
        tr.appendChild(blEl("td", classes, text));
      }
    }
    return table;
  }

  function renderBlastExtension(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    blStyle();
    installStyles();
    const root = blEl("div", "bls s05-extend");
    const scorePair = blScore({ alphabet: "protein" });
    const cfg = { alphabet: "protein", word, threshold: seedThreshold, custom: { query: { seq: query } } };
    const hits = blScan(cfg, target, blLookup(cfg));
    const extension = blEl("section", "s05-extension-stage");
    extension.id = containerId + "-trace";
    extension.hidden = true;
    const seedText = blEl("p", "bls-say");
    const controls = blEl("div", "bls-settings");
    const drop = labelledSelect(containerId + "-xdrop", "X-drop (raw-score points)");
    for (let x = 1; x <= 8; x++) addOption(drop.select, x, x);
    drop.select.value = defaultDrop;

    const actions = blEl("div", "bls-steps");
    const stepButton = blEl("button", "", "Extend one pair");
    const runButton = blEl("button", "", "Run to stop");
    const resetButton = blEl("button", "", "Reset extension");
    for (const button of [stepButton, runButton, resetButton]) {
      button.type = "button";
      actions.appendChild(button);
    }
    controls.append(drop.field, actions);

    const summary = blEl("div", "s05-extend-scores");
    const status = blEl("p", "bls-say");
    status.setAttribute("role", "status");
    status.setAttribute("aria-atomic", "true");
    const scroller = blEl("div", "s05-extend-scroll");
    scroller.tabIndex = 0;
    scroller.setAttribute("role", "region");
    scroller.setAttribute("aria-label", "Sequence alignment");
    const chart = blEl("div");
    const legend = blEl("p", "bls-note", "Blue line · running score. Dashed green line · best score so far.");
    extension.append(
      blEl("h4", "", "Follow the X-drop trace"),
      seedText,
      blEl("p", "bls-note", "Two-hit BLAST first checks leftward from the later hit toward the earlier hit. Here, the score trace follows the rightward walk from the later hit."),
      controls, summary, status, scroller, chart, legend
    );

    let seed;
    let trace;
    let index;
    const comparison = showHitComparison(containerId, hits, selectSeed);
    const lookup = showLookup(containerId, hits, comparison.showMatches);
    root.append(lookup.panel, comparison.panel, extension);
    container.replaceChildren(root);

    function draw() {
      const current = trace.points[index];
      const deficit = current.best - current.run;
      const done = index === trace.points.length - 1;
      const seedOnly = trace.points.length === 1;
      summary.replaceChildren(
        blEl("span", "", "Running score " + current.run),
        blEl("span", "", "Best score " + current.best + " at residue " + current.bestEnd),
        blEl("span", "", "Current drop " + deficit + " / " + drop.select.value)
      );
      if (seedOnly) {
        status.textContent = "The later hit ends at the edge of the displayed fragments. "
          + "There are no more residue pairs to its right, so the trace keeps the seed with raw score " + current.best + ".";
      } else if (done) {
        const reason = deficit >= Number(drop.select.value)
          ? "The drop reached X at query residue " + current.position + "."
          : "Reached the end of the displayed fragments at query residue " + current.position + ".";
        const trimmed = current.position - current.bestEnd;
        status.textContent = reason + " Keep query residues " + trace.start + "–" + current.bestEnd
          + " with raw score " + current.best + "."
          + (trimmed ? " Trim " + trimmed + " tested " + (trimmed === 1 ? "pair." : "pairs.") : "");
      } else if (index === 0) {
        status.textContent = "Seed score: " + trace.seedScores.join(" + ") + " = " + current.run + ".";
      } else {
        const qResidue = query[current.position - fragmentStart];
        const tResidue = target[current.position + trace.offset - fragmentStart];
        const pair = trace.scorePair(qResidue, tResidue);
        status.textContent = "Query residue " + current.position + ": " + qResidue + " / " + tResidue
          + " scores " + (pair > 0 ? "+" : "") + pair + ", giving " + current.run + " in total.";
      }
      scroller.replaceChildren(drawAlignment(trace, current, done));
      if (index) scroller.scrollLeft = scroller.scrollWidth;
      chart.hidden = legend.hidden = seedOnly;
      chart.replaceChildren(...(seedOnly ? [] : [drawPlot(trace.points.slice(0, index + 1), trace.end)]));
      const completedByKeyboard = done && [stepButton, runButton].includes(document.activeElement);
      stepButton.disabled = done;
      runButton.disabled = done;
      resetButton.disabled = seedOnly;
      drop.select.disabled = seedOnly;
      if (completedByKeyboard) resetButton.focus();
    }

    stepButton.addEventListener("click", () => {
      index++;
      draw();
    });
    runButton.addEventListener("click", () => {
      index = trace.points.length - 1;
      draw();
    });
    resetButton.addEventListener("click", restartTrace);
    drop.select.addEventListener("change", restartTrace);

    function restartTrace() {
      trace = buildTrace(seed, Number(drop.select.value), scorePair);
      index = 0;
      draw();
    }

    function selectSeed(hit) {
      seed = hit;
      extension.hidden = !seed;
      if (!seed) return;
      seedText.textContent = "Start from the later hit, " + hitName(seed) + ". Extend right one residue pair at a time.";
      restartTrace();
    }

    lookup.showSelectedWord();
  }

  window.renderBlastExtension = renderBlastExtension;
})();
