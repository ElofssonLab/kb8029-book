/* Session 5. Reveal the teaching PSSM one cell at a time. */
function renderPssmMatrix(containerId) {
  const mount = document.getElementById(containerId);
  if (!mount) return;

  const background = { A: .074, R: .042, G: .074, L: .076, S: .081, T: .062, P: .050, Q: .037, I: .038 };
  const examples = {
    ungapped: ["AGLSQ", "AGLTP", "RGISP", "AALSQ", "AALSP"],
    gapped: ["AGLS-Q", "AGLTRP", "RGISRP", "AALS-Q", "AA-S-P"],
  };
  const representations = { count: "Residue count", frequency: "Residue frequency", score: "Log-odds score" };
  let preset = "ungapped";
  let alignment = examples[preset].map(row => [...row]);
  const revealed = new Set();

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(text, className, action) {
    const node = element("button", className, text);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }

  function header(text, scope) {
    const cell = element("th", "", text);
    cell.scope = scope;
    return cell;
  }

  function tablePane(label) {
    const pane = element("div", "overflow-auto");
    pane.tabIndex = 0;
    pane.setAttribute("role", "region");
    pane.setAttribute("aria-label", label);
    const table = element("table", "table table-bordered table-sm text-center align-middle mb-2");
    table.style.whiteSpace = "nowrap";
    pane.append(table);
    return { pane, table };
  }

  function selectControl(labelText, options, onChange) {
    const label = element("label", "form-label mb-0", labelText);
    const select = element("select", "form-select form-select-sm mt-1");
    for (const [value, title] of Object.entries(options)) {
      const option = element("option", "", title);
      option.value = value;
      select.append(option);
    }
    select.addEventListener("change", onChange);
    label.append(select);
    return { label, select };
  }

  function gapSummary() {
    const gaps = alignment.reduce((sum, row) => sum + row.filter(value => value === "-").length, 0);
    return { gaps, total: alignment.length * alignment[0].length };
  }

  function valueAt(position, residue, pseudo, symbolCount, gapRate, display) {
    const count = alignment.filter(row => row[position] === residue).length + pseudo;
    if (display === "count") return { text: String(count), zeroScore: false };
    const frequency = count / (alignment.length + pseudo * symbolCount);
    if (display === "frequency") return { text: frequency.toFixed(4), zeroScore: false };
    if (frequency === 0) return { text: "−∞", zeroScore: true };
    const score = Math.log2(frequency / (residue === "-" ? gapRate : background[residue]));
    return { text: score.toFixed(2).replace("-", "−"), zeroScore: false };
  }

  const root = element("div", "border rounded p-3 mb-3");
  const alignmentHeading = element("p", "fw-bold mb-1", "Alignment");
  const alignmentDescription = element("p", "small mb-2",
    "Select a residue to add a gap. Select a gap you added to restore its residue.");
  const presets = element("div", "d-flex gap-2 flex-wrap mb-2");
  const { pane: alignmentPane, table: alignmentTable } = tablePane("Edit gaps in the alignment");
  const guide = element("p", "small mb-2");
  const message = element("p", "small mb-2");
  message.setAttribute("role", "status");

  const presetControls = new Map();
  for (const [value, title] of [["ungapped", "Five-position example"], ["gapped", "Six-position gap example"]]) {
    const select = button(title, "btn btn-sm btn-outline-secondary", () => {
      if (preset === value && alignment.every((row, i) => row.join("") === examples[value][i])) return;
      preset = value;
      alignment = examples[preset].map(row => [...row]);
      revealed.clear();
      message.textContent = "Example loaded.";
      drawAlignment();
      drawMatrix();
    });
    presetControls.set(value, select);
    presets.append(select);
  }

  const matrixHeading = element("p", "fw-bold mb-1 mt-3", "Build the matrix");
  const controls = element("div", "d-flex gap-2 flex-wrap mb-2");
  const display = selectControl("Show in each cell", representations, drawMatrix);
  const pseudo = selectControl("Pseudocounts", {
    raw: "Without pseudocounts",
    smoothed: "With +1 pseudocounts",
  }, drawMatrix);
  const meaning = element("p", "small mb-2");
  controls.append(display.label, pseudo.label);
  const { pane: matrixPane, table: matrixTable } = tablePane("Click a matrix cell to reveal its value");
  const progress = element("p", "small mb-0");
  progress.setAttribute("role", "status");
  const clear = button("Clear reveals", "btn btn-sm btn-outline-secondary", () => {
    revealed.clear();
    drawMatrix();
  });
  const footer = element("div", "d-flex align-items-center gap-3 flex-wrap");
  footer.append(progress, clear);
  root.append(alignmentHeading, alignmentDescription, presets, alignmentPane, guide, message,
    matrixHeading, controls, meaning, matrixPane, footer);
  mount.replaceChildren(root);

  function changeGap(rowIndex, position, focusId) {
    const row = alignment[rowIndex];
    const previous = row[position];
    if (previous !== "-" && (row.filter(x => x !== "-").length === 1 ||
        alignment.filter(other => other[position] !== "-").length === 1)) {
      message.textContent = "Keep at least one residue in each sequence and each alignment column.";
      return;
    }
    row[position] = previous === "-" ? examples[preset][rowIndex][position] : "-";
    if (!gapSummary().gaps) {
      for (let i = 0; i < alignment[0].length; i++) revealed.delete(i + "-");
    }
    message.textContent = "Alignment changed. Revealed values have been recalculated.";
    drawAlignment(focusId);
    drawMatrix();
  }

  function drawAlignment(focusId) {
    const { gaps, total } = gapSummary();
    const head = alignmentTable.createTHead();
    head.replaceChildren();
    head.insertRow().append(header("Sequence", "col"),
      ...alignment[0].map((_, i) => header(String(i + 1), "col")));
    const body = alignmentTable.tBodies[0] || alignmentTable.createTBody();
    body.replaceChildren();
    alignment.forEach((row, rowIndex) => {
      const tr = body.insertRow();
      tr.append(header("Protein " + (rowIndex + 1), "row"));
      row.forEach((residue, position) => {
        const id = containerId + "-a-" + rowIndex + "-" + position;
        const edit = button(residue === "-" ? "–" : residue, "btn btn-sm font-monospace "
          + (residue === "-" ? "btn-outline-warning" : "btn-outline-secondary"), () => changeGap(rowIndex, position, id));
        edit.id = id;
        edit.disabled = examples[preset][rowIndex][position] === "-";
        const action = edit.disabled ? "gap in the example" : residue === "-" ? "restore residue" : residue + ", add gap";
        edit.setAttribute("aria-label", "Protein " + (rowIndex + 1) + ", position " + (position + 1) + ", " + action);
        tr.insertCell().append(edit);
      });
    });
    for (const [value, control] of presetControls) {
      control.classList.toggle("active", value === preset);
      control.setAttribute("aria-pressed", String(value === preset));
    }
    guide.textContent = gaps
      ? "Gap reference from the whole alignment: " + gaps + "/" + total + " ≈ " + (gaps / total).toFixed(3) + "."
      : "There are no gaps in this alignment.";
    if (focusId) document.getElementById(focusId)?.focus();
  }

  function drawMatrix() {
    const field = display.select.value;
    const add = Number(pseudo.select.value === "smoothed");
    const { gaps, total } = gapSummary();
    const symbols = Object.keys(background);
    if (gaps) symbols.push("-");
    const gapRate = gaps / total;
    const head = matrixTable.createTHead();
    head.replaceChildren();
    head.insertRow().append(header("Position", "col"),
      ...symbols.map(residue => header(residue === "-" ? "Gap" : residue, "col")));
    const reference = head.insertRow();
    reference.append(header("Background", "row"));
    for (const residue of symbols) {
      reference.insertCell().textContent = (residue === "-" ? gapRate : background[residue]).toFixed(3);
    }
    const body = matrixTable.tBodies[0] || matrixTable.createTBody();
    body.replaceChildren();
    alignment[0].forEach((_, i) => {
      const tr = body.insertRow();
      tr.append(header(String(i + 1), "row"));
      for (const residue of symbols) {
        const key = i + residue;
        const address = "Position " + (i + 1) + ", " + (residue === "-" ? "gap" : residue);
        const select = button("·", "btn btn-sm btn-outline-secondary font-monospace", () => {
          revealed.add(key);
          updateCell();
          updateProgress();
        });
        select.style.minWidth = "4.0rem";
        function updateCell() {
          const visible = revealed.has(key);
          const value = visible ? valueAt(i, residue, add, symbols.length, gapRate, field) : null;
          select.textContent = value ? value.text : "·";
          select.classList.toggle("btn-outline-secondary", !visible);
          select.classList.toggle("btn-outline-primary", visible);
          select.classList.toggle("text-danger-emphasis", Boolean(value?.zeroScore));
          select.classList.toggle("fw-bold", Boolean(value?.zeroScore));
          select.setAttribute("aria-label", address + (value
            ? ", " + representations[field] + " " + (value.zeroScore ? "negative infinity" : value.text)
            : ", reveal value"));
        }
        updateCell();
        tr.insertCell().append(select);
      }
    });
    if (field === "count") {
      meaning.textContent = add ? "Each count includes the +1 pseudocount." : "Counts come directly from the alignment.";
    } else if (field === "frequency") {
      const denominator = alignment.length + add * symbols.length;
      meaning.textContent = (add ? "Adjusted count" : "Observed count") + " divided by " + denominator + ".";
    } else {
      meaning.textContent = "Log₂ of the residue frequency divided by its background. Zero frequency gives −∞.";
    }
    updateProgress();
  }

  function updateProgress() {
    const total = alignment[0].length * (Object.keys(background).length + Number(gapSummary().gaps > 0));
    progress.textContent = "Cells revealed: " + revealed.size + " of " + total + ".";
    clear.disabled = revealed.size === 0;
  }

  drawAlignment();
  drawMatrix();
}
