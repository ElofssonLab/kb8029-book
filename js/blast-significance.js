// Standalone calculator for the textbook Karlin–Altschul statistics in Session 5.3.
(function () {
  "use strict";

  // NCBI BLASTP gapped BLOSUM62 parameters, gap costs (11, 1).
  const lambda = 0.267;
  const K = 0.041;
  const number = new Intl.NumberFormat("en", { maximumSignificantDigits: 3 });
  const integer = new Intl.NumberFormat("en");

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }

  function installStyles() {
    if (document.getElementById("blast-significance-style")) return;
    const style = element("style");
    style.id = "blast-significance-style";
    style.textContent = [
      ".s05-sig { border: 1px solid #cbd5e1; border-radius: .45rem; padding: 1rem; margin-block: 1rem; }",
      ".s05-sig-controls { display: flex; flex-wrap: wrap; gap: .6rem 1rem; }",
      ".s05-sig-controls label { flex: 1 1 11rem; }",
      ".s05-sig-controls input { max-width: 100%; margin-top: .22rem; }",
      ".s05-sig-bits { font-size: 1.12em; margin: .75rem 0 .45rem; }",
      ".s05-sig-table { overflow-x: auto; }",
      ".s05-sig .table { margin: 0; font-size: .9em; font-variant-numeric: tabular-nums; }",
      ".s05-sig .table :is(th, td) { padding: .36rem .44rem; }",
      ".s05-sig .table td { white-space: nowrap; }",
      ".s05-sig .s05-sig-model { font-size: .88em; margin: 0 0 .65rem; }",
      ".s05-sig [role=status] { color: inherit; }",
      ".s05-sig [role=status]:empty { margin: 0; }"
    ].join("\n");
    document.head.appendChild(style);
  }

  function control(labelText, initial, min, max) {
    const label = element("label", labelText);
    const input = element("input");
    input.className = "form-control form-control-sm";
    input.type = "number";
    input.min = String(min);
    input.max = String(max);
    input.step = "1";
    input.required = true;
    input.value = String(initial);
    label.appendChild(input);
    return { label, input };
  }

  function resultRow(title, parent) {
    const row = element("tr");
    const header = element("th", title);
    header.scope = "row";
    const space = element("td");
    const expectation = element("td");
    const probability = element("td");
    row.append(header, space, expectation, probability);
    parent.appendChild(row);
    return { space, expectation, probability };
  }

  function expectedCountText(value) {
    return value < 0.001 || value >= 10000
      ? value.toExponential(2)
      : number.format(value);
  }

  function probabilityText(value) {
    const percent = 100 * value;
    if (percent > 99.9) return ">99.9%";
    return (percent < 0.001 ? percent.toExponential(2) : number.format(percent)) + "%";
  }

  function updateRow(row, space, logChancePerPosition) {
    const E = Math.exp(Math.log(space) + logChancePerPosition);
    const P = -Math.expm1(-E);
    row.space.textContent = integer.format(space);
    row.expectation.textContent = expectedCountText(E);
    row.probability.textContent = probabilityText(P);
  }

  window.renderBlastSignificance = function renderBlastSignificance(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    installStyles();

    const root = element("div");
    root.className = "s05-sig";
    const model = element("p", "Fixed scoring uses BLOSUM62 with gap costs (11, 1), λ = 0.267 and K = 0.041.");
    model.className = "s05-sig-model";
    const controls = element("div");
    controls.className = "s05-sig-controls";
    const score = control("Raw-score cutoff S", 40, 0, 1000);
    const space = control("Effective search space", 100000, 1, 100000000000000);
    controls.append(score.label, space.label);

    const message = element("p");
    message.setAttribute("role", "status");
    const results = element("div");
    results.setAttribute("aria-live", "polite");
    const scoreLine = element("p", "Bit score S′ ");
    scoreLine.className = "s05-sig-bits";
    const bitScore = element("strong");
    scoreLine.appendChild(bitScore);
    const table = element("table");
    table.className = "table table-sm align-middle";
    table.setAttribute("aria-label", "Significance at the same cutoff in two search spaces");
    const headings = element("tr");
    for (const title of ["Search", "Effective space", "Expected chance hits E", "Chance of at least one P"]) {
      const header = element("th", title);
      header.scope = "col";
      headings.appendChild(header);
    }
    const head = element("thead");
    head.appendChild(headings);
    const body = element("tbody");
    const baseline = resultRow("Baseline", body);
    const larger = resultRow("10 × baseline", body);
    table.append(head, body);
    const tableRegion = element("div");
    tableRegion.className = "s05-sig-table";
    tableRegion.appendChild(table);
    results.append(scoreLine, tableRegion);
    root.append(model, controls, message, results);
    container.replaceChildren(root);

    function update() {
      const validScore = score.input.validity.valid;
      const validSpace = space.input.validity.valid;
      score.input.setAttribute("aria-invalid", String(!validScore));
      space.input.setAttribute("aria-invalid", String(!validSpace));
      results.hidden = !validScore || !validSpace;
      if (results.hidden) {
        message.textContent = validScore
          ? "Enter a whole-number search space from 1 to 100 trillion."
          : "Enter a whole-number raw score from 0 to 1,000.";
        return;
      }
      message.textContent = "";
      const S = score.input.valueAsNumber;
      const searchSpace = space.input.valueAsNumber;
      const logChancePerPosition = Math.log(K) - lambda * S;
      const bits = -logChancePerPosition / Math.LN2;
      bitScore.textContent = bits.toFixed(2) + " bits";
      updateRow(baseline, searchSpace, logChancePerPosition);
      updateRow(larger, 10 * searchSpace, logChancePerPosition);
    }

    score.input.addEventListener("input", update);
    space.input.addEventListener("input", update);
    update();
  };
}());
