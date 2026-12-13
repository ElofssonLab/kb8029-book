/* Session 5. Train and use the profile HMM from the lecture alignment. */
(() => {
  "use strict";

  const alphabet = "ACDEFGHIKLMNPQRSTVWY";
  const alignment = ["MAKLT---K-D", "MAKLT---RP-", "-GKSR---RTE", "MARS-QNAHYN", "MARSR---HWQ"];
  const example = "MGLTARPQ";
  const demonstratedPath = ["M1", "M2", "D3", "M4", "M5", "I5", "M6", "M7", "M8"];
  const allMatchPath = Array.from({ length: 8 }, (_, index) => `M${index + 1}`);

  function trainProfile(rows, pseudocount) {
    let position = 0;
    const columns = [...rows[0]].map((_, index) => {
      const occupied = rows.filter(row => row[index] !== "-").length;
      const match = occupied > rows.length / 2;
      if (match) position++;
      return { position, occupied, match };
    });
    const last = position;
    const states = ["B", "I0"];
    for (let i = 1; i <= last; i++) states.push(`M${i}`, `D${i}`, `I${i}`);
    states.push("E");

    const transitions = {};
    const emissions = {};
    for (const state of states) {
      const kind = state[0];
      const i = Number(state.slice(1));
      let destinations;
      if (state === "B") {
        destinations = ["M1", "D1", "I0"];
      } else if (state === "E") {
        destinations = [];
      } else if (i === last) {
        destinations = [`I${i}`, "E"];
      } else {
        destinations = [`M${i + 1}`, `D${i + 1}`, `I${i}`];
      }
      transitions[state] = Object.fromEntries(destinations.map(dest => [dest, 0]));
      if (kind === "M" || kind === "I") {
        emissions[state] = Object.fromEntries([...alphabet].map(residue => [residue, 0]));
      }
    }

    const paths = rows.map(row => {
      const path = [{ state: "B", residue: null, column: null }];
      for (const [index, column] of columns.entries()) {
        const residue = row[index];
        if (column.match || residue !== "-") {
          const kind = column.match ? (residue === "-" ? "D" : "M") : "I";
          path.push({ state: kind + column.position, residue: residue === "-" ? null : residue, column: index });
        }
      }
      path.push({ state: "E", residue: null, column: null });
      for (let index = 1; index < path.length; index++) {
        const { state, residue } = path[index];
        transitions[path[index - 1].state][state]++;
        if (residue) emissions[state][residue]++;
      }
      return path;
    });

    function normalize(data) {
      return Object.fromEntries(Object.entries(data).map(([state, counts]) => {
        const entries = Object.entries(counts);
        const total = entries.reduce((sum, [, count]) => sum + count + pseudocount, 0);
        return [state, Object.fromEntries(entries.map(([key, count]) => [
          key, { count, total, probability: total ? (count + pseudocount) / total : null },
        ]))];
      }));
    }

    return { rows, columns, paths, states, transition: normalize(transitions), emission: normalize(emissions), pseudocount };
  }

  function scorePath(model, sequence, path) {
    if (!sequence.length || sequence.length > 40 || [...sequence].some(residue => !alphabet.includes(residue))) {
      throw new Error("Enter 1–40 amino acids using the 20 standard one-letter codes.");
    }
    const route = [...path];
    if (route[0] !== "B") route.unshift("B");
    if (route.at(-1) !== "E") route.push("E");
    let cursor = 0;
    let logScore = 0;
    let uncertain = false;
    const steps = route.slice(1).map((state, index) => {
      const from = route[index];
      const edge = model.transition[from]?.[state];
      if (!edge) throw new Error(`The model has no transition from ${from} to ${state}.`);
      const residue = model.emission[state] ? sequence[cursor++] : null;
      if (residue === undefined) throw new Error(`${state} needs an amino acid, but this sequence has already ended.`);
      const emission = residue ? model.emission[state][residue].probability : null;
      for (const factor of residue ? [edge.probability, emission] : [edge.probability]) {
        if (factor === null) uncertain = true;
        else logScore += Math.log2(factor);
      }
      return {
        from, state, residue, cursor, transition: edge.probability, emission,
        cumulative: logScore === -Infinity ? 0 : (uncertain ? null : 2 ** logScore),
      };
    });
    if (cursor !== sequence.length) {
      throw new Error(`The path consumed ${cursor} of the ${sequence.length} amino acids. Match and insert states each need one amino acid.`);
    }
    return { sequence, route, steps, probability: steps.at(-1).cumulative };
  }

  function viterbi(model, sequence) {
    // Process shorter query prefixes first. Within one prefix, silent
    // transitions go to later states in model order.
    const scores = Array.from({ length: sequence.length + 1 }, () => ({}));
    const previous = Array.from({ length: sequence.length + 1 }, () => ({}));
    scores[0].B = 0;
    for (let index = 0; index <= sequence.length; index++) {
      for (const from of model.states) {
        const prior = scores[index][from];
        if (prior === undefined) continue;
        for (const [state, edge] of Object.entries(model.transition[from])) {
          const emitting = Boolean(model.emission[state]);
          const next = index + Number(emitting);
          if (next > sequence.length || (state === "E" && next !== sequence.length)) continue;
          const emission = emitting ? model.emission[state][sequence[index]].probability : 1;
          if (!edge.probability || !emission) continue;
          const score = prior + Math.log2(edge.probability) + Math.log2(emission);
          if (score > (scores[next][state] ?? -Infinity)) {
            scores[next][state] = score;
            previous[next][state] = { index, state: from };
          }
        }
      }
    }
    const traceback = [];
    let path = null;
    if (scores[sequence.length].E !== undefined) {
      let cell = { index: sequence.length, state: "E" };
      while (cell) {
        traceback.push(cell);
        cell = previous[cell.index][cell.state];
      }
      path = traceback.map(({ state }) => state).reverse();
    }
    return { path, scores, previous, traceback };
  }

  function bestPath(model, sequence) {
    return viterbi(model, sequence).path;
  }

  function parseAlignedSequence(value) {
    const aligned = value.toUpperCase().replace(/\s/g, "").replace(/[–—−]/g, "-");
    if (!/^(?:\[[A-Z]+\])?(?:[A-Z-](?:\[[A-Z]+\])?)+$/.test(aligned)) {
      throw new Error("Use one-letter amino acid codes, a dash for a deletion, and brackets such as [NA] for an insertion.");
    }
    let position = 0;
    let deletions = 0;
    let insertions = 0;
    let sequence = "";
    const path = ["B"];
    for (const token of aligned.match(/\[[A-Z]+\]|[A-Z-]/g)) {
      if (token.startsWith("[")) {
        const residues = token.slice(1, -1);
        insertions += residues.length;
        sequence += residues;
        for (const residue of residues) path.push("I" + position);
      } else {
        position++;
        if (token === "-") {
          deletions++;
          path.push("D" + position);
        } else {
          sequence += token;
          path.push("M" + position);
        }
      }
    }
    if (position !== allMatchPath.length) {
      throw new Error("Enter exactly " + allMatchPath.length + " profile positions outside brackets, counting each dash as one position.");
    }
    if (deletions > 2 || insertions > 2) {
      throw new Error("Use at most two deletions and two inserted residues in total.");
    }
    if ([...sequence].some(residue => !alphabet.includes(residue))) {
      throw new Error("Use the 20 standard one-letter amino acid codes.");
    }
    path.push("E");
    return { sequence, path };
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { alphabet, alignment, example, demonstratedPath, allMatchPath, trainProfile, scorePath, bestPath, viterbi, parseAlignedSequence };
  }
  if (typeof document === "undefined") return;

  const models = [trainProfile(alignment, 0), trainProfile(alignment, 1)];
  const stateName = state => state.replace(/\d/g, digit => "₀₁₂₃₄₅₆₇₈₉"[digit]);
  const probability = (value, scientific = false) => {
    if (value === null) return "Unestimated";
    if (value === 0) return "0";
    return scientific || value < 0.001 ? value.toExponential(3) : value.toFixed(4).replace(/\.?0+$/, "");
  };

  function estimate(entry, pseudo) {
    if (entry.total === 0) return "Unestimated";
    return (entry.count + pseudo) + "/" + entry.total + " = " + probability(entry.probability);
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(text, action, className = "btn btn-sm btn-outline-primary") {
    const node = element("button", className, text);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }

  function select(labelText, options, value, change) {
    const label = element("label", "form-label mb-0", labelText);
    const field = element("select", "form-select form-select-sm mt-1");
    for (const [optionValue, title] of options) {
      const option = element("option", "", title);
      option.value = optionValue;
      field.append(option);
    }
    field.value = value;
    field.addEventListener("change", change);
    label.append(field);
    return { label, field };
  }

  function input(labelText, value, textClass, maxLength) {
    const label = element("label", "form-label mb-2 w-100", labelText);
    const field = element("input", "form-control form-control-sm mt-1 " + textClass);
    field.type = "text";
    field.value = value;
    field.spellcheck = false;
    field.autocomplete = "off";
    field.maxLength = maxLength;
    label.append(field);
    return { label, field };
  }

  function checkbox(text, checked, change) {
    const label = element("label", "form-check mb-2");
    const field = element("input", "form-check-input");
    field.type = "checkbox";
    field.checked = checked;
    field.addEventListener("change", change);
    label.append(field, element("span", "form-check-label", text));
    return { label, field };
  }

  function tablePane(caption, columns) {
    const pane = element("div", "table-responsive");
    pane.tabIndex = 0;
    pane.setAttribute("role", "region");
    pane.setAttribute("aria-label", caption);
    const table = element("table", "table table-sm table-bordered text-center align-middle mb-2");
    const thead = element("thead");
    const header = element("tr");
    for (const title of columns) {
      const th = element("th", "text-nowrap", title);
      th.scope = "col";
      header.append(th);
    }
    thead.append(header);
    const body = element("tbody");
    table.append(thead, body);
    pane.append(table);
    return { pane, header, body };
  }

  function row(body, cells) {
    const tr = element("tr");
    for (const cell of cells) tr.append(element("td", "text-nowrap", cell));
    body.append(tr);
    return tr;
  }

  function renderTraining(mount) {
    const container = element("div", "border rounded p-3 mb-3");
    const msa = tablePane("Training alignment", ["Protein"]);
    const classification = element("p", "small mb-2");
    classification.setAttribute("role", "status");
    const pathSummary = element("p", "d-flex flex-wrap align-items-center gap-1 small mb-3");
    const summary = element("p", "mb-2");
    summary.setAttribute("role", "status");
    const counts = element("div");
    let columnIndex = 4;
    let protein = 3;
    let source = null;
    let destination = null;
    const proteinControl = select("Trace this protein", alignment.map((_, i) => [i, "Protein " + (i + 1)]), protein, () => {
      protein = Number(proteinControl.field.value);
      updateAlignment();
      updatePath();
    });
    const prior = checkbox("Add 1 pseudocount per allowed transition and per amino acid", false, drawCounts);
    const unseen = checkbox("List every amino acid", false, drawCounts);
    const reset = button("Clear state selection", () => {
      source = null;
      destination = null;
      updateSelection();
    }, "btn btn-sm btn-outline-secondary");

    const headerButtons = models[1].columns.map((_, index) => {
      const th = element("th", "p-1");
      th.scope = "col";
      const control = button(String(index + 1), () => {
        columnIndex = index;
        updateAlignment();
        updatePath();
      });
      control.setAttribute("aria-label", "Inspect alignment column " + (index + 1));
      th.append(control);
      msa.header.append(th);
      return control;
    });
    const msaRows = alignment.map((sequence, i) => {
      const residues = [...sequence].map((residue, index) =>
        residue === "-" && !models[1].columns[index].match ? "." : residue);
      const tr = row(msa.body, ["Protein " + (i + 1), ...residues]);
      const first = element("th", "text-nowrap fw-normal", "Protein " + (i + 1));
      first.scope = "row";
      tr.firstChild.replaceWith(first);
      return tr;
    });

    const graph = window.renderProfileHMMGraph({
      states: models[1].states,
      outgoing: state => Object.keys(models[1].transition[state]),
      onState(state) {
        if (source === null || destination !== null) {
          source = state;
          destination = null;
        } else {
          destination = state;
        }
        updateSelection();
      },
    });

    function updateAlignment() {
      headerButtons.forEach((control, index) => {
        const selected = index === columnIndex;
        control.classList.toggle("active", selected);
        control.setAttribute("aria-pressed", String(selected));
      });
      msaRows.forEach((tr, index) => {
        tr.classList.toggle("table-active", index === protein);
        Array.from(tr.cells).slice(1).forEach((cell, column) => {
          cell.classList.toggle("table-primary", column === columnIndex);
        });
      });
      const { position, occupied, match } = models[1].columns[columnIndex];
      const kind = match
        ? "a match column for " + stateName("M" + position) + ". A gap here uses " + stateName("D" + position) + "."
        : "an insertion column for " + stateName("I" + position) + ". A gap here contributes no state or residue.";
      classification.textContent = "Column " + (columnIndex + 1) + " has letters in " +
        occupied + " of " + alignment.length + " rows. It is " + kind;
    }

    function updatePath() {
      const path = models[1].paths[protein];
      pathSummary.replaceChildren();
      for (const [index, { state, residue, column }] of path.entries()) {
        if (index > 0) pathSummary.append(element("span", "text-body-secondary", "→"));
        const piece = element("span", column === columnIndex ? "badge text-bg-primary" : "badge text-bg-light border",
          residue ? stateName(state) + " · " + residue : stateName(state));
        pathSummary.append(piece);
      }
      updateGraph();
    }

    function updateGraph() {
      graph.update({ source, destination, trace: models[1].paths[protein].map(({ state }) => state) });
    }

    function updateSelection() {
      updateGraph();
      drawCounts();
    }

    function drawCounts() {
      const model = models[Number(prior.field.checked)];
      const keepFocus = document.activeElement === unseen.field;
      counts.replaceChildren();
      if (!source) {
        summary.textContent = "Choose a state to begin.";
        return;
      }
      const name = stateName(source);
      if (destination !== null) {
        const target = stateName(destination);
        const entry = model.transition[source][destination];
        if (!entry) {
          summary.textContent = "There is no transition from " + name + " to " + target + ". Click a state to start a new selection.";
          return;
        }
        const rawTotal = Object.values(model.transition[source]).reduce((sum, edge) => sum + edge.count, 0);
        const estimateText = estimate(entry, model.pseudocount);
        summary.textContent = name + " → " + target + ": " + estimateText;
        const countNote = entry.count + " of " + rawTotal + " observed departures from " + name + " use this arrow.";
        counts.append(element("p", "small mb-0", countNote));
        if (entry.total === 0) {
          counts.append(element("p", "small mb-0", "Add pseudocounts to estimate this probability from an unvisited state."));
        }
        return;
      }

      const emissions = model.emission[source];
      summary.textContent = emissions
        ? "Emissions at " + name + ". Click a destination to inspect a transition."
        : name + " emits no residue." + (source === "E" ? " End has no outgoing transitions." : " Click a destination to inspect a transition.");
      if (!emissions) return;
      const entries = Object.entries(emissions);
      const unseenEntries = entries.filter(([, entry]) => entry.count === 0);
      const table = tablePane("Emission probabilities at " + name, ["Amino acid", "Training count", "Probability"]);
      if (unseenEntries.length) counts.append(unseen.label);
      for (const [residue, entry] of entries) {
        if (entry.count || unseen.field.checked) row(table.body, [residue, entry.count, estimate(entry, model.pseudocount)]);
      }
      if (!unseen.field.checked && unseenEntries.length) {
        row(table.body, ["Other " + unseenEntries.length + " amino acids (each)", 0,
          estimate(unseenEntries[0][1], model.pseudocount)]);
      }
      counts.append(table.pane);
      if (!entries[0][1].total) {
        counts.append(element("p", "small mb-0", "No training residue was emitted here. Add pseudocounts to estimate this distribution."));
      }
      if (keepFocus && counts.contains(unseen.field)) unseen.field.focus();
    }

    const traceControls = element("div", "d-flex align-items-start flex-wrap gap-2 mb-2");
    traceControls.append(proteinControl.label);
    const instructions = element("p", "small mb-2",
      "Select one Match or Insert state for its emissions. Select a second state for the transition from the first. Select an Insert state twice for its loop.");
    const inspectorControls = element("div", "d-flex align-items-start flex-wrap gap-2 justify-content-between mt-2");
    inspectorControls.append(prior.label, reset);
    container.append(msa.pane, classification, traceControls, pathSummary, instructions, graph.pane,
      inspectorControls, summary, counts);
    mount.replaceChildren(container);
    updateAlignment();
    updatePath();
    drawCounts();
  }

  function renderScoring(mount) {
    const container = element("form", "border rounded p-3 mb-3");
    const optionalHeader = document.querySelector("#sec-s05-hmm-viterbi .callout-header[aria-expanded]");
    const optionalOpen = () => optionalHeader?.getAttribute("aria-expanded") === "true";

    const source = element("p", "small mb-3");
    const trainingLink = element("a", "", "training widget");
    trainingLink.href = "#sec-s05-hmm-training-widget";
    source.append("Both modes use the transition and emission probabilities already calculated from Proteins 1–5 in the ", trainingLink, ". The +1 option selects the pseudocount estimates for that same profile.");

    const modeChoice = element("fieldset", "mb-3");
    modeChoice.append(element("legend", "fs-6 fw-semibold mb-1", "Choose what to do"));
    const scoreMode = modeOption("Score path", true);
    const bestMode = modeOption("Find best path (Viterbi)", false);
    modeChoice.append(scoreMode.label, bestMode.label);

    const aligned = sequenceInput(
      "Choose an alignment", "Aligned sequence", "Enter an alignment",
      [
        ["MGKLTRPQ", "Eight matches"],
        ["MG-LTRPQ", "Deletion at position 3"],
        ["MGKLT[NA]RPQ", "Two inserts after position 5"],
        ["MG-LT[A]RPQ", "Illustrated traceback"],
      ],
      "Use eight profile positions. Write a dash for each deletion and bracket inserted residues, as in MG-LT[A]RPQ. Use at most two deletions and two inserted residues.",
      "aligned",
    );
    const unaligned = sequenceInput(
      "Choose a query", "Unaligned sequence", "Enter a sequence",
      [
        ["MGLTARPQ", "Traceback example"],
        ["MGLTRPQ", "Seven residues"],
        ["MGKLTNARPQ", "Ten residues"],
      ],
      "Enter 6–10 standard one-letter amino acid codes. Viterbi places the deletions and insertions.",
      "unaligned",
    );

    const prior = checkbox("Use the +1 training estimates", true, clearOutput);
    const submit = element("button", "btn btn-sm btn-primary mb-2");
    submit.type = "submit";
    const status = element("div", "mb-2");
    status.setAttribute("role", "status");
    const results = element("div");

    function modeOption(text, checked) {
      const label = element("label", "form-check");
      const field = element("input", "form-check-input");
      field.type = "radio";
      field.name = "s05-hmm-scoring-mode";
      field.checked = checked;
      field.addEventListener("change", updateMode);
      label.append(field, element("span", "form-check-label", text));
      return { label, field };
    }

    function sequenceInput(chooseLabel, inputLabel, customOption, examples, hint, kind) {
      const pane = element("div", "mb-2");
      const custom = input(inputLabel, "", "font-monospace", 80);
      const description = element("p", "small mb-2", hint);
      description.id = "s05-hmm-" + kind + "-help";
      custom.field.setAttribute("aria-describedby", description.id);
      custom.label.classList.add("d-none");
      description.hidden = true;
      const picker = select(chooseLabel,
        [...examples.map(([value, label]) => [value, value + " · " + label]), ["", customOption]],
        examples[0][0], () => {
          const choosingCustom = picker.field.value === "";
          custom.label.classList.toggle("d-none", !choosingCustom);
          description.hidden = !choosingCustom;
          clearOutput();
          if (choosingCustom) custom.field.focus();
        });
      custom.field.addEventListener("input", clearOutput);
      pane.append(picker.label, custom.label, description);
      return { pane, value: () => picker.field.value || custom.field.value };
    }

    function clearOutput() {
      status.className = "mb-2";
      status.replaceChildren();
      results.replaceChildren();
    }

    function updateMode() {
      const findBest = bestMode.field.checked;
      aligned.pane.hidden = findBest;
      unaligned.pane.hidden = !findBest;
      submit.textContent = findBest ? "Run Viterbi" : "Score alignment";
      clearOutput();
    }

    function syncBestMode() {
      const closed = !optionalOpen();
      bestMode.label.classList.toggle("d-none", closed);
      bestMode.field.disabled = closed;
      if (closed && bestMode.field.checked) {
        scoreMode.field.checked = true;
        updateMode();
      }
    }

    function display(event) {
      event.preventDefault();
      const findBest = bestMode.field.checked;
      if (findBest && !optionalOpen()) return;
      const model = models[Number(prior.field.checked)];
      clearOutput();
      try {
        let sequence;
        let path;
        let computed;
        if (findBest) {
          sequence = unaligned.value().toUpperCase().replace(/\s/g, "");
          if (sequence.length < 6 || sequence.length > 10 || [...sequence].some(residue => !alphabet.includes(residue))) {
            throw new Error("Enter 6–10 standard one-letter amino acid codes for the query.");
          }
          computed = viterbi(model, sequence);
          path = computed.path;
          if (!path) {
            status.classList.add("text-danger");
            status.textContent = "There is no complete positive-probability path with these estimates.";
            results.append(...drawViterbiViews(sequence, model, computed));
            return;
          }
        } else {
          ({ sequence, path } = parseAlignedSequence(aligned.value()));
        }
        const scored = scorePath(model, sequence, path);
        status.classList.add("border", "border-primary", "rounded", "bg-light", "p-2");
        status.append(
          element("div", "fw-semibold", findBest ? "Best path score" : "Final score of the aligned sequence"),
          element("strong", "fs-5 font-monospace", probability(scored.probability, true)),
          element("div", "small", "Joint probability of the sequence and path through End"),
        );
        results.append(element("p", "small mb-2", "Observed sequence: " + sequence));
        drawSteps(scored, model, computed);
      } catch (error) {
        status.classList.add("text-danger");
        status.textContent = error.message;
      }
    }

    function drawViterbiViews(sequence, model, computed) {
      const { scores, previous, traceback } = computed;
      const scoreAt = (state, index) => {
        const logScore = scores[index][state];
        return logScore === undefined ? "–" : probability(2 ** logScore);
      };
      const cellName = (state, index) => stateName(state) + ", " + index;
      const matrix = element("details", "mb-2");
      matrix.append(
        element("summary", "fw-semibold mb-2", "Dynamic programming matrix"),
        element("p", "small mb-2",
          "Each cell gives the best partial path probability for a state and a query prefix. Column 0 is the empty prefix. A dash marks a cell with no positive-probability path. The highlighted cells trace the best path."),
      );
      const prefixColumns = [...sequence].map((residue, index) => (index + 1) + " · " + residue);
      const grid = tablePane("Viterbi scores by state and query prefix", ["State", "0 · empty", ...prefixColumns]);
      grid.pane.style.maxHeight = "28rem";
      grid.pane.style.overflowY = "auto";
      grid.header.parentElement.className = "sticky-top bg-body";
      const marked = new Set(traceback.map(({ state, index }) => cellName(state, index)));
      for (const state of model.states) {
        const tr = row(grid.body, scores.map((_, index) => scoreAt(state, index)));
        const header = element("th", "text-nowrap position-sticky bg-body", stateName(state));
        header.scope = "row";
        header.style.left = "0";
        for (const [index, cell] of Array.from(tr.cells).entries()) {
          if (marked.has(cellName(state, index))) {
            cell.className = "text-nowrap table-primary fw-semibold";
            cell.setAttribute("aria-label", cell.textContent + ", on the best path");
          }
        }
        tr.prepend(header);
      }
      matrix.append(grid.pane);

      const trace = element("details", "mb-2");
      trace.append(element("summary", "fw-semibold mb-2", "Traceback from End to Begin"));
      if (traceback.length === 0) {
        trace.append(element("p", "small mb-2", "End has no predecessor with these estimates."));
        return [matrix, trace];
      }
      trace.append(element("p", "small mb-2",
        "Read down the table, following each recorded predecessor back to Begin. The prefix gets one letter shorter when tracing back from a Match or Insert state and stays the same when tracing back from Delete or End."));
      const steps = tablePane("Viterbi traceback", ["State, prefix length", "Cell score", "Emitted on arrival", "Previous state, prefix length"]);
      for (const { state, index } of traceback) {
        const predecessor = previous[index][state];
        row(steps.body, [
          cellName(state, index),
          scoreAt(state, index),
          model.emission[state] ? sequence[index - 1] : "–",
          predecessor ? cellName(predecessor.state, predecessor.index) : "–",
        ]);
      }
      trace.append(steps.pane);
      return [matrix, trace];
    }

    function drawSteps(scored, model, computed) {
      const aligned = scored.steps.filter(({ state }) => state !== "E");
      const pathTable = tablePane("Alignment implied by this path", ["Path", ...aligned.map(({ state }) => stateName(state))]);
      row(pathTable.body, ["Profile position", ...aligned.map(({ state }) => state[0] === "I" ? "–" : state.slice(1))]);
      row(pathTable.body, ["Query residue", ...aligned.map(({ residue }) => residue ?? "–")]);
      const details = element("details", "mt-2");
      details.open = true;
      details.append(element("summary", "fw-semibold mb-2", "Probability factors"));
      const factors = tablePane("Probability factors along the path",
        ["Move", "Emitted", "Query letters used", "Trained transition probability", "Trained emission probability", "Running product"]);
      for (const step of scored.steps) {
        const stepRow = row(factors.body, [
          `${stateName(step.from)} → ${stateName(step.state)}`,
          step.residue ?? "–",
          step.cursor,
          estimate(model.transition[step.from][step.state], model.pseudocount),
          step.residue ? estimate(model.emission[step.state][step.residue], model.pseudocount) : "–",
          probability(step.cumulative, true),
        ]);
        if (step.state === "E") stepRow.className = "table-primary fw-semibold";
      }
      details.append(factors.pane);
      const scrollHint = element("p", "d-sm-none small text-muted mb-2",
        "Scroll the tables sideways to see the full alignment and all probability factors.");
      results.append(scrollHint, pathTable.pane);
      if (computed) results.append(...drawViterbiViews(scored.sequence, model, computed));
      results.append(details);
      if (!model.pseudocount && scored.steps.some(step => step.transition === null || (step.residue && step.emission === null))) {
        results.append(element("p", "small mb-0",
          "An unestimated factor has no training counts for that distribution. The +1 estimates give every allowed event a probability."));
      }
    }

    container.append(source, modeChoice, aligned.pane, unaligned.pane, prior.label, submit, status, results);
    container.addEventListener("submit", display);
    mount.replaceChildren(container);
    syncBestMode();
    updateMode();
    if (optionalHeader) {
      new MutationObserver(syncBestMode).observe(optionalHeader, { attributeFilter: ["aria-expanded"] });
    }
  }

  function init() {
    const training = document.getElementById("s05-hmm-training");
    const scoring = document.getElementById("s05-hmm-scoring");
    if (training) renderTraining(training);
    if (scoring) renderScoring(scoring);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
