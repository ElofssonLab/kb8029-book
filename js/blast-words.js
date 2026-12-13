// Focused word and lookup-table activity for Session 5.2.
// Load dp-matrix.js and blast-search.js before calling renderBlastWords.
function renderBlastWords(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const settings = blDefaults({ alphabet: "protein" });
  const sequence = blData(settings).query.seq;
  const score = blScore(settings);
  blStyle();

  const root = blEl("div", "bls");
  const body = blEl("div", "bls-body");
  const controls = blEl("div", "bls-chips");
  const highlighted = blEl("div", "bls-seq");
  const matrix = blEl("table", "bls-nb");
  const result = blEl("p", "bls-say");
  const lookupResult = blEl("p", "bls-say");
  const neighbourhoodSummary = blEl("p", "bls-say");
  result.setAttribute("aria-live", "polite");
  lookupResult.setAttribute("aria-live", "polite");
  neighbourhoodSummary.setAttribute("aria-live", "polite");
  highlighted.style.overflowWrap = "anywhere";

  const wordLength = blEl("select", "form-select form-select-sm");
  [2, 3].forEach(length => {
    const option = blEl("option", null, String(length));
    option.value = String(length);
    wordLength.appendChild(option);
  });
  wordLength.value = String(settings.word);

  const start = blEl("select", "form-select form-select-sm");
  const threshold = blEl("input", "form-control form-control-sm");
  threshold.type = "number";
  threshold.min = "0";
  threshold.max = "33";
  threshold.step = "1";
  threshold.value = String(settings.threshold);

  const candidate = blEl("input", "form-control form-control-sm bls-mono");
  candidate.type = "text";
  candidate.value = "GDS";
  candidate.maxLength = settings.word;
  candidate.spellcheck = false;
  candidate.autocapitalize = "characters";

  const neighbourhood = blEl("div");
  neighbourhood.style.maxHeight = "16rem";
  neighbourhood.style.overflow = "auto";
  neighbourhood.tabIndex = 0;
  neighbourhood.setAttribute("role", "region");
  neighbourhood.setAttribute("aria-label", "Qualifying words");

  function label(text, control, minimumWidth) {
    const group = blEl("label", null, text);
    group.style.minWidth = minimumWidth;
    group.appendChild(control);
    return group;
  }

  controls.append(
    label("Word length W", wordLength, "7rem"),
    label("Query start", start, "8rem"),
    label("Score threshold T", threshold, "8rem")
  );
  const input = label("Candidate word", candidate, "9rem");
  input.style.maxWidth = "12rem";

  body.append(
    blEl("p", "bls-sub", "Human β-globin, UniProt P68871, residues 26–75"),
    controls,
    highlighted,
    input,
    matrix,
    result,
    lookupResult,
    neighbourhoodSummary,
    neighbourhood
  );
  root.appendChild(body);
  container.replaceChildren(root);

  let words;
  let lookup;

  function fillStarts(position) {
    words = blWords(sequence, settings.word);
    start.replaceChildren();
    words.forEach(({ pos, word }) => {
      const option = blEl("option", null, (pos + 1) + " · " + word);
      option.value = String(pos);
      start.appendChild(option);
    });
    start.value = String(Math.min(position, words.length - 1));
  }

  function tableRow(parent, values, headers) {
    const row = blEl("tr");
    values.forEach(value => {
      const cell = blEl(headers ? "th" : "td");
      if (headers) cell.scope = "col";
      if (typeof value === "string") cell.textContent = value;
      else cell.appendChild(value);
      row.appendChild(cell);
    });
    parent.appendChild(row);
  }

  function drawCandidate() {
    const query = words[Number(start.value)].word;
    const testWord = candidate.value.trim().toUpperCase();
    matrix.replaceChildren();

    if (testWord.length !== settings.word || [...testWord].some(letter => !BL_AA.includes(letter))) {
      result.textContent = "Enter " + settings.word + " standard amino acid letters.";
      lookupResult.textContent = "";
      return;
    }

    const scores = [...query].map((letter, position) => score(letter, testWord[position]));
    const total = scores.reduce((sum, value) => sum + value, 0);
    const caption = blEl("caption", null, "BLOSUM62 score by position");
    caption.style.captionSide = "top";
    const header = blEl("thead");
    const columns = blEl("tbody");
    tableRow(header, ["Position", "Query", "Candidate", "Score"], true);
    scores.forEach((value, position) => {
      tableRow(columns, [String(position + 1), query[position], testWord[position], String(value)], false);
    });
    matrix.append(caption, header, columns);

    const membership = total >= settings.threshold ? "kept" : "excluded";
    const relation = total === settings.threshold ? "=" : total > settings.threshold ? ">" : "<";
    result.textContent = scores.join(" + ") + " = " + total + " " + relation + " T (" + settings.threshold
      + "). " + testWord + " is " + membership + " for " + query + " at start " + (Number(start.value) + 1) + ".";

    const hits = lookup.table.get(testWord);
    lookupResult.textContent = hits
      ? "Lookup for " + testWord + " → query starts " + hits.map(hit => hit.qpos + 1).join(", ") + "."
      : "Lookup for " + testWord + " → no query starts qualify.";
  }

  function drawWord() {
    const picked = words[Number(start.value)];
    const end = picked.pos + settings.word;
    highlighted.replaceChildren(
      document.createTextNode(sequence.slice(0, picked.pos)),
      blEl("span", "w", picked.word),
      document.createTextNode(sequence.slice(end))
    );

    const neighbours = blNeighbourhood(picked.word, settings.threshold, settings);
    neighbourhoodSummary.textContent = picked.word + " at query start " + (picked.pos + 1)
      + " has " + neighbours.length.toLocaleString("en") + " qualifying words out of "
      + (20 ** settings.word).toLocaleString("en") + ". Across all " + words.length
      + " starts, the lookup table has " + lookup.distinct.toLocaleString("en") + " distinct keys and "
      + lookup.generated.toLocaleString("en") + " word–position entries.";
    neighbourhood.replaceChildren();
    if (neighbours.length) {
      const table = blEl("table", "bls-nb");
      const header = blEl("thead");
      const rows = blEl("tbody");
      tableRow(header, ["Candidate", "Score"], true);
      neighbours.forEach(({ word, score }) => {
        const button = blEl("button", "btn btn-sm btn-outline-secondary bls-mono", word);
        button.type = "button";
        button.setAttribute("aria-label", "Score and look up " + word);
        button.addEventListener("click", () => {
          candidate.value = word;
          drawCandidate();
          candidate.focus();
        });
        tableRow(rows, [button, String(score)], false);
      });
      table.append(header, rows);
      neighbourhood.appendChild(table);
    }
    drawCandidate();
  }

  function buildLookup() {
    lookup = blLookup(settings);
    drawWord();
  }

  wordLength.addEventListener("change", () => {
    settings.word = Number(wordLength.value);
    fillStarts(Number(start.value));
    candidate.maxLength = settings.word;
    candidate.value = words[Number(start.value)].word;
    buildLookup();
  });
  threshold.addEventListener("input", () => {
    if (!threshold.value || !threshold.validity.valid) return;
    settings.threshold = Number(threshold.value);
    buildLookup();
  });
  threshold.addEventListener("change", () => {
    if (!threshold.value || !threshold.validity.valid) threshold.value = String(settings.threshold);
  });
  start.addEventListener("change", drawWord);
  candidate.addEventListener("input", drawCandidate);

  fillStarts(0);
  buildLookup();
}
