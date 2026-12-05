# Course redesign sketch — KB8029 Bioinformatics

Draft working document, not a final syllabus. Grounded in the VT26 course
evaluation (`~/git/undervisning/2026/bioinfo/Sammanstallning_kursvardering_KB8029_VT26.pdf`)
and the current Canvas structure (`undervisning/2026/bioinformatics-2026-export.imscc`).

## Why this reshuffle

The VT26 evaluation's main complaints, and how this sketch answers them:

- **No on-ramp** — course assumed programming/DL background that isn't an
  admission requirement (students explicitly cite never having been taught
  classes/OOP). → Sessions 1-2 below.
- **TensorFlow book, PyTorch labs, neither taught properly.** → Single
  framework (PyTorch) throughout, single narrative source (d2l.ai) instead
  of the assigned book.
- **The two halves (classical bioinformatics vs. machine learning) feel
  unrelated**, taught by different people with no throughline. → Machine
  learning is *motivated from inside* the bioinformatics material rather
  than bolted on afterward: profile scoring (Session 5) turns out to already be
  a linear model, its limits motivate the perceptron and the XOR problem
  (Session 6), and secondary-structure prediction threads continuously from
  Session 7 through the capstone.
- **Praised: the bioinformatics half's live post-lecture quiz** (Mentimeter).
  Missing on the ML half. → Every session, not just some, gets a live
  quizbinf peer-instruction quiz.

## Licensing approach

Every source below is fully open — no source restricted to non-commercial
use (this ruled out Michael Nielsen's otherwise-excellent *Neural Networks
and Deep Learning*, which is CC BY-NC). Sources used:

| Source | License | Role |
|---|---|---|
| [Dive into Deep Learning](https://d2l.ai) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Primary narrative + PyTorch notebooks for all ML sessions |
| [Wikipedia](https://en.wikipedia.org) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Conceptual/algorithmic depth for bioinformatics topics; historical notes |
| [EMBL-EBI Training](https://www.ebi.ac.uk/training/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Practical/tool-use layer for databases & alignment; feeds labs |
| [NCBI Bookshelf](https://www.ncbi.nlm.nih.gov/books/) | Public domain (US government work) | BLAST algorithm & database practicalities |
| [RCSB PDB-101](https://pdb101.rcsb.org/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (educational tier only, not general rcsb.org text) | Protein structure |

**How these sources get used — important distinction.** Students are never
assigned "go read this Wikipedia article" (or any external source)
directly. Wikipedia in particular is written to be browsed outward via its
own links, which makes "how far down should I read?" a real, unanswerable
question for students. Instead, each session gets one bounded, authored
page in `book/` — the same pattern as `ch01.qmd` — that synthesizes exactly
what's needed from the sources below. Those sources are what *we* write
from, and can additionally be listed as optional, clearly-labeled further
reading at the bottom of the page, never as an inline dependency. This also
sidesteps Wikipedia's content changing under us: the authored page is
git-versioned, so we always know exactly what version a given cohort saw.

## The sketch

Three phases: bioinformatics foundations build up to profiles (3-5); a
convergence zone (6-9) where the classical material directly motivates and
is resolved by neural networks; then a deep-learning arc (10-12) that keeps
extending the same secondary-structure-prediction thread. See the notes
after the table for how the convergence zone actually hangs together.

Lab cadence deliberately isn't one-per-day (12 full labs is still a lot) —
full lab, light guided exercise, or none, noted per session. Session 5 now
carries a genuinely full session's worth of lab: BLAST search interpretation
*and* a real Pfam profile-HMM search *and* a hand-scored PSSM, in one
continuous exercise (see the Session 5 sketch below for why merging BLAST and
profile methods into one session actually strengthens this, rather than
just compressing it).

| # | Session | Primary reading (open, linked) | Biological case study | Lab |
|---|---|---|---|---|
| 1 | **Math prerequisites** — linear algebra, calculus, probability refresher | d2l.ai, [Preliminaries](https://d2l.ai/chapter_preliminaries/index.html) (§2.3 Linear Algebra, §2.5 Calculus, §2.6 Probability & Statistics) | — | None (non-code problem set) |
| 2 | **Working like a computational biologist in Python** *(restructured 2026-09-27)* — represent, explore, use existing tools, get unstuck | [*A Byte of Python*](https://python.swaroopch.com/); library documentation (NumPy, pandas, Matplotlib/seaborn, SciPy, Biopython, PyTorch) | Becares et al. 2019 mouse liver RNA-seq (exploration, plot first/test second); the six human globin mRNAs (mini challenge) | **Full** (fill in → adapt → solve) |
| 3 | **Biological Databases** | Wikipedia: [Biological database](https://en.wikipedia.org/wiki/Biological_database), [Sequence database](https://en.wikipedia.org/wiki/Sequence_database); NCBI: [GenBank overview](https://www.ncbi.nlm.nih.gov/genbank/); practice via EMBL-EBI Training's [What is ENA?](https://www.ebi.ac.uk/training/online/courses/ena-quick-tour/what-is-ena/) and [The UniProt databases](https://www.ebi.ac.uk/training/online/courses/uniprot-quick-tour/the-uniprot-databases/) | The *HBB* (beta-globin) locus | Light exercise |
| 4 | **Sequence Alignment** | Wikipedia: [Needleman–Wunsch algorithm](https://en.wikipedia.org/wiki/Needleman%E2%80%93Wunsch_algorithm), [Smith–Waterman algorithm](https://en.wikipedia.org/wiki/Smith%E2%80%93Waterman_algorithm), [Substitution matrix](https://en.wikipedia.org/wiki/Substitution_matrix) (BLOSUM/PAM); practice: EMBL-EBI [Pairwise Sequence Alignment](https://www.ebi.ac.uk/training/online/courses/guide-to-sequence-analysis-tools/sequence-alignment/pairwise-sequence-alignment/) and [Multiple Sequence Alignment](https://www.ebi.ac.uk/training/online/courses/guide-to-sequence-analysis-tools/sequence-alignment/multiple-sequence-alignment/) | Aligning two homologous globins | **Full** (by-hand DP matrix + traceback, then parameter/E-value sensitivity, then a simple MSA) |
| 5 | **Advanced Database Search & Profile Methods (BLAST, PSSMs, HMMs)** *(merged)* | Wikipedia: [BLAST (biotechnology)](https://en.wikipedia.org/wiki/BLAST_(biotechnology)), [Hidden Markov model](https://en.wikipedia.org/wiki/Hidden_Markov_model), [Position weight matrix](https://en.wikipedia.org/wiki/Position_weight_matrix), [Sequence profiling tool](https://en.wikipedia.org/wiki/Sequence_profiling_tool); NCBI: [BLAST® Help](https://www.ncbi.nlm.nih.gov/books/NBK1762/) (public domain) | A real BLAST search on an unknown sequence, followed by PSI-BLAST/a Pfam domain search on the same family — framed explicitly as: a profile/PSSM score is a weighted sum over positions, i.e. already a linear model | **Full** (BLAST and profile/HMM search — Session 4 now has its own lab, so this one no longer also covers alignment practice) |
| 6 | **Linear models, gradient descent, the XOR problem & secondary structure prediction** | d2l.ai, [Linear Neural Networks for Regression](https://d2l.ai/chapter_linear-regression/index.html); Wikipedia [Perceptron](https://en.wikipedia.org/wiki/Perceptron), [XOR problem](https://en.wikipedia.org/wiki/Perceptrons_(book)), [Protein secondary structure](https://en.wikipedia.org/wiki/Protein_secondary_structure); [Bulyk, Johnson & Church (2002)](https://pubmed.ncbi.nlm.nih.gov/11861919/), *Nucleic Acids Research* 30(5):1255-1261; Rost & Sander (1993), *J. Mol. Biol.* 232:584-599 | Formalize Session 5's profile score as a perceptron; show its weights can be *learned* by gradient descent instead of derived from alignment statistics; **then two real-world punchlines** — Bulyk et al.'s zinc-finger microarrays (a toy-scale XOR-shaped exception to additive scoring), and Rost & Sander's PHD method (the same fix, profile input + a hidden layer, at real secondary-structure-prediction scale, pushing accuracy past 70%) | **Full** |
| 7 | **Protein Structure** | Wikipedia: [Protein structure](https://en.wikipedia.org/wiki/Protein_structure); [RCSB PDB-101](https://pdb101.rcsb.org/) | Hemoglobin's full 3D fold in PyMOL — tertiary structure, building on the secondary structure (helix/sheet/coil) and PHD method Session 6 already introduced | **Full** (PyMOL) |
| 8 | **ML foundations: regression vs. classification, data & evaluation, neurons to networks, practical PyTorch** | d2l.ai, [Softmax Regression](https://d2l.ai/chapter_linear-classification/softmax-regression.html), [Generalization in Classification](https://d2l.ai/chapter_linear-classification/generalization-classification.html) + [Builders' Guide](https://d2l.ai/chapter_builders-guide/index.html) (`nn.Module`); Ekman `Chapter-2` (3×3 patterns)/`Chapter-4` (incl. Emanuelsson's homology-reduction slides)/`Appendix-A` (evaluation metrics) | Helix fraction from composition (regression) vs. secreted/nuclear from N-terminal hydrophobicity (classification); **subcellular localization** with an MMseqs2 **homology-aware split** — homolog leakage measured (31.3% of validation proteins have a ≥30%-identity homolog in training; 0.675 vs. 0.509 accuracy); network *defined, not trained* | **Full** |
| 9 | **Backpropagation, training, regularization** | d2l.ai, [Multilayer Perceptrons](https://d2l.ai/chapter_multilayer-perceptrons/index.html); Ekman `Chapter-3`/`5`/`6` (backprop, vanishing gradients, init, batchnorm, L1/L2, dropout, housing regression) | Three datasets answering *when does a hidden layer pay off?*: breast-cancer biopsies (training loop; network = logistic regression, CV 0.979), California housing (network wins, test MAE 0.345 vs 0.534), Session 8's localization network on the homology-aware split (linear baseline wins, 0.569 vs 0.514); closes with PHD's architecture as a figure-based payoff | **Full** (MNIST: write the training loop, init symmetry, depth, SGD vs Adam, validation-set tuning) |
| 10 | **CNNs**, classic & modern *(rebuilt 2026-09-24)* | d2l.ai, [Convolutional Neural Networks](https://d2l.ai/chapter_convolutional-neural-networks/index.html) + [Modern Convolutional Neural Networks](https://d2l.ai/chapter_convolutional-modern/index.html); Ekman ch. 7-8 | ImageNet history (AlexNet → ResNet), Flowers102, translation vs rotation invariance and augmentation, breast-cancer histopathology transfer learning (ResNet-50), localization 1D-CNN, **DeepSEA** (moved here from Session 11: the original is a CNN), contact prediction | **Full** |
| 11 | **RNNs, language models & Transformers** *(rebuilt 2026-09-24)* | d2l.ai, [Recurrent Neural Networks](https://d2l.ai/chapter_recurrent-neural-networks/index.html), [Attention Mechanisms and Transformers](https://d2l.ai/chapter_attention-mechanisms-and-transformers/index.html) | RNN/LSTM (trimmed), history of language models (n-grams → word2vec → char-LSTM → seq2seq → attention → GPT/BERT), **SignalP 1.0 → 6.0** as the end-to-end case study (6.0 = ProtBERT + CRF) | **Full** |
| 12 | **AlphaFold and generative models of protein structure** *(rebuilt 2026-09-24; merges the former Sessions 12 and 13)* | Jumper et al. 2021 (AF2), Abramson et al. 2024 (AF3), Lin et al. 2023 (ESMFold); Ho et al. 2020 (diffusion); Elofsson 2026, *Proteins* 94:154 (CASP16) | The group's own history: PconsC2/PconsFold/PconsC3/PconsC4 → AF1/trRosetta → AF2 (pLDDT/PAE on beta-globin and p53) → FoldDock/pDockQ, homomers, human interactome, egg-sperm synapse → AF3 (diffusion), the ranking problem (antibody-antigen, RNA), four regions; toy diffusion; RFdiffusion + ProteinMPNN, Chroma | **Full** (AlphaFold DB, AF3 Server, ESMFold, DockQ/TM-score; rebuilt from the earlier course's AlphaFold exercises) |
| — | **Capstone:** Secondary Structure Prediction project | — | Explicitly closes the loop opened at Session 7 | The project itself |

**Why Session 5→6→7→8→9 is the real spine of the course.** This is the answer
to "the two halves feel unrelated": a profile/PSSM score (5) is
mathematically a dot product — the same computation a perceptron performs.
That reframing is what motivates 6 (if a linear/profile score is
sometimes insufficient, *why*, and what's the fix), which is a classical,
well-tested way to introduce neural networks: patterns → when not exact,
scored probabilistically as profiles → but some real dependencies between
positions are non-linear (XOR-like) and no profile can capture them → you
need a perceptron/hidden layer — and Session 6 already names the historical
method that resolved exactly this for secondary structure prediction
(Rost & Sander's PHD), not just a toy XOR example. Session 7 supplies the
structural motivation (tertiary structure, PyMOL) that PHD's *output*
feeds into; 8 supplies the missing output type (multi-class) *and* is
where students first build a real, properly structured PyTorch model
rather than a toy one; 9 delivers PHD's actual architecture as the
technical payoff. Sessions 10-12 are then a natural continuation, not a new
topic.

**On using Rost & Sander over Qian & Sejnowski specifically:** Qian &
Sejnowski's 1988 network is the more commonly cited "first" NN
secondary-structure predictor, but Rost & Sander's PHD method (*J. Mol.
Biol.* 232:584-599, 1993; *PNAS* 90:7558-7562, 1993) is the better teaching
example because it's a genuine convergence of Sessions 5-8, not just "a neural
net did this too": it takes Session 5's evolutionary-profile representation as
input, needs Session 6's hidden layer to do anything a profile alone couldn't
(introduced narratively on Session 6 itself, immediately after the XOR
problem it resolves), and produces Session 8's 3-class output. The concrete
number worth quoting:
switching from single-sequence to profile input raised accuracy by 6-8
percentage points — the single biggest jump in the field's early history,
and a genuine reason profiles (not just sequences) became standard input.

## Resolved since first draft

- **Session 2's Python/OOP source**: OpenStax's *Introduction to Python
  Programming* turned out to be CC BY-**NC**-SA 4.0 (verified on its own
  preface page) — same problem as Nielsen, ruled out. *Python for
  Bioinformatics* (bpbpublications) turned out to be the code-sample repo
  for a commercially sold, fully copyrighted book (only the repo's code
  itself is MIT-licensed) — not usable as a source. *A Byte of Python* is
  genuinely CC BY-SA 4.0 with commercial use explicitly permitted, and has
  a dedicated OOP/classes chapter — this is now Session 2's source.
- **Session 3's EMBL-EBI link**: replaced the generic training-portal link with
  two specific pages, "What is ENA?" and "The UniProt databases."
- **Session 6's XOR example**: Bulyk, Johnson & Church (2002) is a real,
  citable, openly-linkable (PubMed) example of non-additive positional
  dependence in a transcription factor binding site.
- **Session count**: originally 13 + capstone, flagged as "OK but a bit of
  a stretch" — resolved by merging the old Session 5 (BLAST) and Session 6
  (Profile Methods & HMMs) into one session (new Session 5). The merge isn't
  just compression: BLAST's own iterative variant, PSI-BLAST, *is* BLAST
  run again with a profile built from the first round's hits, so covering
  BLAST and profiles in the same session lets that connection land
  directly, in one continuous lab, instead of being a forward reference
  students have to hold onto across a week. See the Session 5 sketch below for
  what got trimmed to make this fit.

## Open items (not yet resolved)

- No open-licensed numpy/scipy/matplotlib-specific tutorial has been
  verified yet for Session 2 (as opposed to the PyTorch-tensor equivalent
  d2l.ai teaches) — likely fine license-wise (each library's own docs) but
  not checked.
- Session 11 (RNN/LSTM) remains the easiest candidate to compress further or
  drop if the course still needs to shed a session, since it's less
  load-bearing for the Session 5-9 convergence and the Session 12 AlphaFold payoff
  than the other sessions are.
- The Wikipedia link used for "XOR problem" above actually points at the
  *Perceptrons* (Minsky & Papert) book article, since Wikipedia doesn't
  seem to have a standalone "XOR problem" article — double check this is
  the best anchor once Session 6 is actually written (it already is; revisit
  if a better anchor turns up).
- Xuhua Xia's *Bioinformatics and the Cell* (2026), ch. 3, appears to cover
  very similar ground (its chapter order is BLAST → Alignment → [ch. 3,
  likely neural networks] → ... → HMMs & secondary-structure prediction)
  but is paywalled — worth Arne checking via institutional access for
  framing inspiration, not usable as a cited source.
- The merged Session 5 lab (BLAST + PSI-BLAST/Pfam + hand-scored PSSM) is
  ambitious for one session — worth a dry run once written to confirm the
  timing actually fits, and trimming the hand-scored PSSM to a smaller toy
  example if it doesn't.

## Session 1 sketch — Math prerequisites

A refresher, not a first encounter — the goal is to consolidate what's
needed for the rest of the course and, critically, to show *where* each
piece gets used later, so it doesn't feel like disconnected math-for-its-
own-sake. No coding yet (that's Session 2); this day is concepts + worked
examples + a self-check quiz.

**Learning goals:** by the end, students should be able to compute a dot
product by hand, take a partial derivative of a simple multivariable
function, explain what a gradient vector represents geometrically, and
describe what a probability distribution and expectation are.

1. **Vectors and matrices**
   - What a vector/matrix is; vector addition, scalar multiplication
   - The dot product, and why it's a weighted sum — *this is exactly the
     computation a profile score and a single artificial neuron both
     perform (Sessions 5-6)*
   - Matrix–vector and matrix–matrix multiplication (as a batch of dot
     products)
   - Source: d2l.ai [Preliminaries §2.3, Linear Algebra](https://d2l.ai/chapter_preliminaries/linear-algebra.html)

2. **Derivatives and gradients**
   - Single-variable derivative as a rate of change / slope of a tangent
   - Partial derivatives: holding all-but-one variable constant
   - The gradient vector: stacking partial derivatives; its geometric
     meaning (direction of steepest ascent) — *this is what gradient
     descent follows downhill, starting Session 6*
   - The chain rule — *the single idea backpropagation is built from
     (Session 9)*
   - Source: d2l.ai [Preliminaries §2.5, Calculus](https://d2l.ai/chapter_preliminaries/calculus.html)

3. **Probability basics**
   - Random variables, discrete vs. continuous distributions
   - Expectation and variance
   - Conditional probability and Bayes' rule — *the same idea underlying
     HMMs (Session 5) and the loss functions used from Session 6 onward*
   - Source: d2l.ai [Preliminaries §2.6, Probability and Statistics](https://d2l.ai/chapter_preliminaries/probability.html)

**Session structure:** short lecture per topic (worked examples on the
board, not slides of formulas), each followed by a 2-3 question quizbinf
peer-instruction check before moving on — three checkpoints in one
session rather than one quiz at the end, since the three topics are fairly
independent of each other.

**Take-home:** a short, non-code problem set (by-hand dot products,
derivatives, probability calculations) with worked solutions released
afterward — a diagnostic for both students and teachers before Session 2 adds
code on top of these ideas.

## Session 2 sketch — Working like a computational biologist in Python

**Restructured 2026-09-27** at the instructor's request, so that Session 2
does not read as a library tour (NumPy → pandas → matplotlib → scipy →
Biopython → Entrez). The Python content is largely the same; the framing
is four ideas: represent data, explore data, use existing tools, and
solve problems when code does not work. Sections: (1) scientific Python
objects (list → array → DataFrame → Seq/SeqRecord → tensor, with
autograd as a look ahead); (2) exploring a real dataset (Becares et al.
2019; describe() reveals the file is pre-filtered at p < 0.12);
(3) seeing the data (histogram, log-axis scatter, seaborn volcano);
(4) plot first, test second (raw Pearson r = -0.01 vs Spearman -0.42);
(5) Biopython objects; (6) data from files, compressed files and Entrez
through `with` handles; (7) getting unstuck (error messages, inspection,
documentation, AI assistants and verification, asserts, stale notebook
state); (8) a mini challenge on the six globin mRNAs that leads into the
lab (fill in → adapt → solve). Discussion notebooks 2 and 3 were swapped
to fit the segments.

The earlier sketch follows, kept for the record.

### Earlier sketch — Programming prerequisites

Part refresher, part genuinely new: functions, control flow, and basic
data structures are recap for students who've programmed before (and a
fast on-ramp for those who haven't); Object-Oriented Programming is
deliberately taught as if for the first time, since that's the specific
gap the VT26 evaluation named. The session closes by writing the same
computations from Session 1 in code, so the two days visibly connect.

**Learning goals:** by the end, students should be able to write a
function and a loop from scratch, define a simple class with an
`__init__` method and at least one other method, and compute a dot
product / matrix multiplication in code and get the same answer as their
Session 1 by-hand calculation.

1. **Python building blocks (fast recap)**
   - Functions, arguments, return values
   - Control flow: `if`/`elif`/`else`, `for`, `while`
   - Core data structures: lists, tuples, dictionaries
   - Source: *A Byte of Python* — [Functions](https://python.swaroopch.com/functions.html), [Control flow](https://python.swaroopch.com/control_flow.html), [Data Structures](https://python.swaroopch.com/data_structures.html)

2. **Object-Oriented Programming — treated as new, not review**
   - Why bundle data and behaviour together: a class as a template, an
     object as an instance
   - Defining a class, `__init__`, instance attributes, methods
   - *Direct forward reference, stated explicitly*: every PyTorch network
     from Session 8 onward is written as a Python class inheriting from
     `nn.Module` — this isn't an academic detour, it's what you'll type
     within about a week
   - Source: *A Byte of Python* — [Object Oriented Programming](https://python.swaroopch.com/oop.html)

3. **Array/tensor programming**
   - Vectors and matrices as *data* you can index, slice, and reshape —
     connecting back to Session 1's math, now made concrete in code
   - Element-wise operations and broadcasting: why you don't write an
     explicit loop over elements
   - A first look at automatic differentiation — *you will never hand-code
     a derivative in this course; the framework computes the gradients
     from Session 1 for you, starting here*
   - We use PyTorch tensors specifically (not numpy) since the whole
     course standardizes on PyTorch; the mental model transfers directly
     if students already know numpy
   - Source: d2l.ai [Preliminaries §2.1 Data Manipulation](https://d2l.ai/chapter_preliminaries/ndarray.html), [§2.2 Data Preprocessing](https://d2l.ai/chapter_preliminaries/pandas.html), [§2.5 Automatic Differentiation](https://d2l.ai/chapter_preliminaries/autograd.html)

**Session structure:** live-coded, not slides — topics 1 and 2 in short
lecture-then-immediately-code segments, each with a 2-3 question quizbinf
check; topic 3 runs as a guided notebook exercise instead of a quiz, since
"does your code produce the right number" is its own immediate feedback.

**Take-home / lab:** a short notebook with three parts — (a) write a
function and a class from scratch to a spec, (b) recompute Session 1's by-hand
dot product, derivative, and probability exercises in code and confirm
they match, (c) a first look at a real biological sequence as a Python
string/list, previewing Session 3. Scaffolded with TODO-style gaps rather than
a blank notebook, and explicitly not "ask an AI to write this" — the point
is what students can do themselves before the course leans on frameworks
that do the heavy lifting.

## Session 3 sketch — Biological Databases

**Learning goals:** explain why sequence data lives in a small number of
coordinated repositories rather than one, retrieve a specific record from
a nucleotide and a protein database and follow the cross-reference between
them, and explain what an accession number identifies.

1. **Why centralized, coordinated databases**
   - The scale problem: sequencing produces more data than any one lab can
     curate; the INSDC (GenBank/NCBI, ENA/EMBL-EBI, DDBJ) solves this by
     mirroring the same records across three sites rather than one
   - Case study: the human *HBB* (beta-globin) locus — one gene, with
     variants, an mRNA, and a protein, each in a different database
   - Source: Wikipedia [Biological database](https://en.wikipedia.org/wiki/Biological_database), [Sequence database](https://en.wikipedia.org/wiki/Sequence_database)

2. **Nucleotide vs. protein databases**
   - GenBank/ENA (nucleotide) vs. UniProt (protein): what each actually
     stores, and why a gene's DNA record and its protein record are
     separate entries that reference each other
   - Source: NCBI [GenBank overview](https://www.ncbi.nlm.nih.gov/genbank/); EMBL-EBI Training, [What is ENA?](https://www.ebi.ac.uk/training/online/courses/ena-quick-tour/what-is-ena/) and [The UniProt databases](https://www.ebi.ac.uk/training/online/courses/uniprot-quick-tour/the-uniprot-databases/)

3. **Reading a real record**
   - Accession numbers and versioning, what metadata a record carries
     (organism, features, references), following a cross-reference from a
     nucleotide entry to its protein product
   - *Forward reference*: the sequences retrieved here are exactly what
     Session 4's alignment and Session 5's BLAST search operate on

**Session structure:** lecture on the "why," then hands-on in the second
half — students look up the actual *HBB* record together, live, rather
than being shown a screenshot.

**Lab:** light guided exercise (not a full lab) — retrieve the *HBB* gene
record from ENA/GenBank, find its protein product in UniProt, and identify
the cross-reference between them. Deliverable is a short worksheet, not a
report.

## Session 4 sketch — Sequence Alignment

**Learning goals:** distinguish global from local alignment, explain why
alignment is solved with dynamic programming rather than brute-force
comparison, and compute a small alignment score by hand using a
substitution matrix.

1. **The alignment problem, and dynamic programming**
   - Why comparing two sequences isn't just "line them up": insertions,
     deletions, and substitutions all need to be accounted for
   - Global alignment (Needleman–Wunsch) vs. local alignment
     (Smith–Waterman) — same dynamic-programming idea, different boundary
     conditions, and why you'd choose one over the other
   - Source: Wikipedia [Needleman–Wunsch algorithm](https://en.wikipedia.org/wiki/Needleman%E2%80%93Wunsch_algorithm), [Smith–Waterman algorithm](https://en.wikipedia.org/wiki/Smith%E2%80%93Waterman_algorithm)

2. **Scoring an alignment**
   - Why match/mismatch alone is too crude: some substitutions are far
     more biologically plausible than others
   - Substitution matrices (BLOSUM/PAM) as a lookup table of scores; gap
     penalties
   - Source: Wikipedia [Substitution matrix](https://en.wikipedia.org/wiki/Substitution_matrix)

3. **From pairwise to multiple sequences**
   - Multiple sequence alignment as an extension of the same idea;
     progressive (ClustalW-style) vs. iterative (MUSCLE-style) approaches,
     at a conceptual level only
   - *Forward reference*: Session 5's BLAST is a fast, heuristic approximation
     to exactly the local-alignment problem introduced here, and the same
     session goes on to build a *profile* from many aligned sequences
   - Source: EMBL-EBI Training, [Pairwise Sequence Alignment](https://www.ebi.ac.uk/training/online/courses/guide-to-sequence-analysis-tools/sequence-alignment/pairwise-sequence-alignment/) and [Multiple Sequence Alignment](https://www.ebi.ac.uk/training/online/courses/guide-to-sequence-analysis-tools/sequence-alignment/multiple-sequence-alignment/)

**Session structure:** work a small alignment by hand on the board first
(fill in a DP matrix together), then show the same result produced
instantly by a real tool — the point is that students have seen what the
tool is actually doing before they're allowed to treat it as a black box.

**Lab:** a real, short, multi-step lab: fill in a small DP matrix and
trace back the optimal alignment entirely by hand (BLOSUM62, not flat
identity), self-checked by a notebook rather than computed for the
student; then explore in code how the alignment and score shift across
different gap penalties and substitution matrices; then a small,
hands-on multiple-sequence-alignment example. (Session 5's lab no longer
needs to also cover alignment practice, now that Session 4 has its own.)

## Session 5 sketch — Advanced Database Search & Profile Methods (BLAST, PSSMs, HMMs) *(merged)*

This session used to be two separate days (BLAST; Profile Methods & HMMs).
Merging them isn't just a scheduling squeeze: PSI-BLAST — BLAST's own
iterative variant — *is* BLAST run again using a profile built from the
first round's hits, so the natural bridge between "searching with one
sequence" and "searching with a profile" now lands inside a single
session instead of being a forward reference students have to carry
across a week. What got trimmed to make this fit in one session: HMMs are
covered at a purely conceptual level (what states/transitions add beyond a
PSSM — insertions and deletions — not the algorithms that train or run
one), and the "percent identity vs. E-value" nuance from the original BLAST
sketch is folded into the E-value/bit-score discussion rather than treated
as its own topic.

**Learning goals:** explain why full dynamic-programming alignment doesn't
scale to searching millions of sequences and describe BLAST's
seed-and-extend heuristic at a conceptual level; correctly interpret a real
BLAST result (E-value, bit score); explain how a position-specific scoring
matrix (PSSM) generalizes a single sequence into a probabilistic,
position-aware score; and — the load-bearing point for the rest of the
course — recognize a profile score as a weighted sum over positions.

1. **The scaling problem, and BLAST's heuristic**
   - Session 4's dynamic programming is optimal but quadratic — fine for two
     sequences, infeasible for searching an unknown sequence against every
     sequence in GenBank
   - BLAST's answer: don't guarantee the optimal alignment, guarantee a
     fast, good-enough one via short exact "seed" matches, then extend
     only the promising ones
   - Reading real output: bit score and E-value, what "statistically
     significant" means here, and why E-value depends on database size (a
     hit that's significant against a small database might not be against
     GenBank as a whole); choosing the right flavor (blastp/blastn/blastx)
     for a given question
   - Source: NCBI [BLAST® Help](https://www.ncbi.nlm.nih.gov/books/NBK1762/) (public domain); Wikipedia [BLAST (biotechnology)](https://en.wikipedia.org/wiki/BLAST_(biotechnology))

2. **From a single sequence to a profile**
   - PSI-BLAST as the bridge: it iterates the same search, but builds a
     *profile* from the hits found so far instead of reusing the original
     single sequence — immediately motivating why a profile can find
     matches a single-sequence search misses
   - A PSSM as a table of position-specific log-odds scores, built from a
     multiple alignment (Session 4) of many related sequences instead of one
   - **The framing that matters most in this course**: scoring a candidate
     sequence against a PSSM means multiplying each position's observed
     residue by its weight and *summing* — a dot product. This is Session 1's
     math and Session 4's substitution-matrix idea, generalized; it is also,
     as Session 6 will make explicit, exactly what a perceptron computes
   - Source: Wikipedia [Position weight matrix](https://en.wikipedia.org/wiki/Position_weight_matrix), [Sequence profiling tool](https://en.wikipedia.org/wiki/Sequence_profiling_tool)

3. **Hidden Markov Models, conceptually, and practical use**
   - What a PSSM can't represent: insertions and deletions relative to the
     profile. An HMM adds states and transitions to handle this — covered
     here at a conceptual level, not as an algorithm to hand-run
   - Profile HMMs as the standard tool (e.g. Pfam) for "does this sequence
     belong to this protein family"
   - Source: Wikipedia [Hidden Markov model](https://en.wikipedia.org/wiki/Hidden_Markov_model)

**Session structure:** first half consolidates Session 4's alignment concepts
and covers BLAST; build a tiny PSSM from a handful of toy sequences on the
board and score a new sequence against it by hand as a running dot
product — this by-hand score is the number the lab and Session 6 both return
to; second half moves into the combined lab below.

**Lab:** **full lab**, covering BLAST and profile methods as one
continuous exercise (Session 4 has its own short by-hand lab for alignment
practice, so this one no longer needs to cover that too) — run a real
BLAST search on an unknown sequence, then run PSI-BLAST (or a Pfam
domain search) on the same sequence and compare what the profile-based
search finds that plain BLAST didn't, then hand-compute a small PSSM
score for a toy motif to confirm understanding of the underlying
arithmetic.

## Session 6 sketch — Linear models, gradient descent, the XOR problem & secondary structure prediction

**Learning goals:** recognize a perceptron as a formalization of Session 5's
profile score; explain how such weights can be *learned* from labelled
examples via gradient descent instead of derived from alignment
statistics; explain, using a real example, why some biological patterns
cannot be captured by any linear/profile score, motivating hidden layers;
and describe, using the historical PHD method, how combining Session 5's
profile input with a hidden layer resolved exactly this kind of
limitation for real protein secondary-structure prediction.

1. **The perceptron, as Session 5's profile score formalized**
   - Same computation — weights, a weighted sum, a threshold — now framed
     as a general-purpose model rather than something specific to
     sequence profiles
   - Source: Wikipedia [Perceptron](https://en.wikipedia.org/wiki/Perceptron)

2. **Learning the weights**
   - Session 5's PSSM weights were *derived* from alignment statistics; here,
     weights are instead *learned* by gradient descent from labelled
     examples — connecting back to Session 1's gradient/chain-rule material
   - Implemented "from scratch" with raw tensors and Session 2's autograd —
     deliberately not yet using `nn.Module` (that's Session 8), so the
     mechanics stay visible
   - Source: d2l.ai, [Linear Neural Networks for Regression](https://d2l.ai/chapter_linear-regression/index.html)

3. **The punchline: when linear scoring fails**
   - Bulyk, Johnson & Church (2002) used protein-binding microarrays on a
     zinc-finger transcription factor and showed that nucleotide positions
     in its binding site are *not* independent — directly violating the
     assumption a PWM/profile score depends on
   - Positions that interact like this can defeat any linear/additive
     score, no matter how the weights are chosen — the same limitation the
     classic XOR problem illustrates for a single perceptron — and it's
     the reason to reach for a hidden layer
   - Source: [Bulyk, Johnson & Church (2002)](https://pubmed.ncbi.nlm.nih.gov/11861919/), *Nucleic Acids Research* 30(5):1255-1261; Wikipedia, [*Perceptrons* (book)](https://en.wikipedia.org/wiki/Perceptrons_(book))

4. **A real historical example at scale: secondary structure prediction**
   - A brief, Wikipedia-sourced introduction to protein secondary
     structure (alpha helix, beta sheet, coil) — the local backbone shape
     short of the full 3D fold Session 7 covers
   - For decades, single-sequence linear (PSSM-style) prediction
     plateaued around 60-65% three-state accuracy; Rost & Sander's early
     1990s **PHD** method broke past that by combining Session 5's profile
     input with a neural network that has a hidden layer — pushing
     accuracy past 70%, the same fix as the Bulyk example above, at real
     prediction-method scale rather than a toy transcription factor
   - Concrete worked example: *HBB*'s real secondary structure (PDB
     `2HHB`), fetched live — 117 of 147 residues (80%) in alpha helices,
     zero in beta strands
   - Source: Wikipedia, [Protein secondary structure](https://en.wikipedia.org/wiki/Protein_secondary_structure), [Alpha helix](https://en.wikipedia.org/wiki/Alpha_helix), [Beta sheet](https://en.wikipedia.org/wiki/Beta_sheet); Rost & Sander (1993), *J. Mol. Biol.* 232:584-599; EBI's PDBe API (live secondary-structure data)

**Session structure:** live-coded gradient descent, watched converging on
a simple case, then deliberately watched *failing* to converge on an
XOR-shaped toy dataset — the failure is the point, staged live rather than
just described.

**Lab:** **full lab** — implement gradient descent for a linear model from
scratch (raw tensors + autograd), confirm it learns a simple linearly
separable case, then demonstrate and explain its failure on an XOR-shaped
toy dataset built from the Bulyk-style interacting-positions idea.

## Session 7 sketch — Protein Structure

**Learning goals:** describe the four levels of protein structure, use
PyMOL to load and inspect a real structure, and explain why predicting
the tertiary (3D) fold from sequence alone is a harder problem than the
secondary-structure prediction Session 6 already introduced.

1. **Levels of structure**
   - Primary (sequence) → secondary (helix/sheet/coil, introduced on Session
     6 via Rost & Sander's PHD method) → tertiary (3D fold) → quaternary
     (multi-chain assemblies)
   - Source: Wikipedia [Protein structure](https://en.wikipedia.org/wiki/Protein_structure); [RCSB PDB-101](https://pdb101.rcsb.org/)

2. **From sequence to structure: why it's hard**
   - The same sequence always folds the same way, but predicting the fold
     from sequence alone is not straightforward; evolutionary information
     (Session 5's profiles) turns out to help substantially — exactly as it
     did for Session 6's secondary-structure example, now one level up in
     structural complexity

**Session structure:** PyMOL lab-first — see a real structure before the
conceptual discussion of why tertiary-structure prediction is harder
still, so that discussion has a concrete object to point at.

**Lab:** **full lab** — load hemoglobin (continuing the *HBB* thread from
Sessions 3 and 6) in PyMOL, identify the same alpha helices Session 6 already
quantified from the PDBe API, and measure a concrete geometric property
(e.g. a specific distance or angle).

## Session 8 sketch — ML foundations: regression vs. classification, data & evaluation, neurons to networks

**Status: reworked 2026-09-24 after instructor review.** The instructor
asked for (i) an extended discussion of train/validation/test with
biological examples, (ii) a clearer regression-vs-classification
distinction, (iii) evaluation moved into the data section, *before*
activation functions, (iv) the 3×3 pattern-recognition problem from
Ekman ch. 2, and (v) figures of biological networks and network
architectures. Sources: `slides/EkmanSlides-{Chapter-2,Chapter-4,
Appendix-A}.pdf` (Chapter-4 bundles Olof Emanuelsson's "Neural Networks
in bioinformatics" slides, incl. homology reduction of training sets),
`notebooks/ch01-03.ipynb`, `notebooks/appendixA.ipynb` and
`notebooks/appendix_A-MLintro.ipynb`. Overlap with Session 6 (biological
neuron via Rosenblatt's figure, linear regression by normal equations
and gradient descent, logic functions, XOR by feature engineering) was
deliberately not repeated.

**Learning goals:** tell regression from classification and pick the
matching output unit, loss and metric; explain what training,
validation and test sets are for and how biological data leaks between
them (homologs above all); compute and interpret confusion matrix,
precision/recall/F1, MCC, ROC/AUROC, RMSE/Pearson r/R²; relate
artificial to biological neurons/networks and place the Session 9-13
architectures on one map; describe softmax as Session 6's model for K
classes; write (not train) a PyTorch `nn.Module`.

**Part 1 — What learning from data means.**
1. Supervised vs. unsupervised (MMseqs2 clustering in Part 2 is the
   unsupervised example).
2. **Regression vs. classification**, with a table of biological
   examples on each side (Tm/ΔΔG, expression, pKd, relative solvent
   accessibility vs. pathogenicity, signal peptides, SS state,
   buried/exposed). Two real worked examples in one figure: helix
   fraction vs. Chou-Fasman helix-former content for Session 6's 55 PDBe
   entries (r = 0.71); secreted vs. nuclear from N-terminal Kyte-Doolittle
   hydrophobicity + K/R content (logistic regression, held-out accuracy
   0.935, weights 4.26 vs. −0.20 — the signal peptide does the work).
3. **Logistic regression** as the bridge: the perceptron's weighted sum
   through a sigmoid; introduces the sigmoid before the activation
   section.
4. **3×3 patterns** (Ekman ch. 2) as a running toy: five patterns,
   Gaussian pixel noise σ = 0.8, five one-vs-rest Day-6 perceptrons (no
   backprop needed).

**Part 2 — Data and evaluation** (the instructor's requested move).
1. Train/val/test on the 3×3 problem: epochs chosen on validation, test
   measured once (0.895).
2. Classifier metrics on the 3×3 test set: confusion matrix (errors all
   involve "cross"), precision/recall/F1/MCC (multi-class MCC 0.871),
   ROC for cross-vs-rest (AUROC 0.938). Regression metrics on held-out
   helix data (RMSE 0.159 vs. 0.234 mean baseline, r 0.760, R² 0.526).
3. Localization dataset: class imbalance ("always nucleus" accuracy
   0.263, MCC 0); balanced to 140/class = 700; split-to-split noise (ten
   random splits, 0.505-0.610) and 5-fold CV (0.540 ± 0.044).
4. **Homology leakage, measured**: MMseqs2 at 30% identity → 551
   clusters (75 multi-member, 224 proteins). 31.3% of validation
   proteins in random splits have a homolog in training; accuracy 0.675
   on those vs. 0.509 on the rest. Homology-aware splits (whole clusters
   per split) vs. random: 0.536 vs. 0.553 averaged over ten each. A
   deterministic NumPy `homology_split` gives **486/105/109**, reused by
   Sessions 9 and 10; a precomputed clustering
   (`book/notebooks/data/session08-subcell-mmseqs-30.tsv`) is downloaded when
   `mmseqs` isn't installed (Colab).
5. Other leakage: patient-level splits, batch effects, preprocessing on
   the full dataset, time (CASP as the gold-standard blind test),
   unrepresentative data.

**Part 3 — From neurons to networks.**
1. New schematic figures (`book/figs/src/session08_schematics.py`):
   biological neuron/network vs. artificial neuron/feed-forward network;
   fully vs. sparsely vs. locally connected (shared weights → Session 10);
   architecture roadmap MLP/CNN/RNN/Transformer/diffusion for Sessions 8-13.
2. Activation functions, short (step vs. sigmoid/tanh/ReLU). The
   derivative comparison, saturation table and dying-ReLU/Leaky
   ReLU/GELU material **moved to Session 9**, next to vanishing gradients.
3. Softmax on the 3×3 perceptron scores.
4. `nn.Module`: the 3×3 classifier as `nn.Linear(9, 5)` (50 parameters,
   identical predictions to the NumPy perceptrons), then the 192,389-
   parameter localization network, shape-checked and evaluated
   *untrained* on the homology-aware validation set (accuracy 0.181, MCC
   −0.027, macro AUROC 0.474 — chance level). **Not trained — that's
   Session 9.**

**Note on `notebooks/ch05.ipynb`:** despite the matching number, this
notebook is actually about CNNs, not PyTorch basics or vanishing
gradients like `EkmanSlides-Chapter-5.pdf` — it belongs to Session 10
instead and was not used here.

**Lab:** build the dataset from scratch following the notebook — fetch
and filter UniProt, balance and one-hot encode, cluster and make the
homology-aware split, measure the leakage, define the `nn.Module` and
check its output shape and untrained metrics. Don't train.

## Session 9 sketch — Backpropagation, training & regularization

**Status: rebuilt 2026-09-24** around three datasets, after the instructor
asked to bring in the earlier course's examples (California housing from
Ekman ch. 6, the breast-cancer classifier) and to shorten the PHD payoff.
All numbers below are read back from the executed notebook.

**Learning goals:** backpropagation as the chain rule; the standard
mini-batch training loop with standardization and early stopping;
cross-entropy vs. MSE; vanishing gradients and their fixes; dropout, L1/L2
and early stopping; judging *when a hidden layer pays off*; reading PHD's
architecture.

**Part 1 — backprop and the training loop.** Hand-computed backprop on a
2-1-1 network verified against autograd. Then the training loop on the
Wisconsin breast-cancer data (569 biopsies, 30 nucleus features; UCI, CC
BY 4.0), standardization fitted on the training set only: a 30-16-1
network gets test accuracy 0.953, MCC 0.900, AUROC 0.984; 5-fold CV gives
network and logistic regression the same 0.979. Cross-entropy (binary and
multi-class) checked by hand.

**Part 2 — regression with a network.** California housing (20,640
districts, 8 features): test MAE linear 0.534 vs 64/64 network 0.345 (L2
0.348, dropout 0.349, 256/256 0.338). Explanation: location is
non-additive; the discussion notebook shows the network still wins with
only latitude/longitude (0.591 vs 0.763). Activation derivatives (moved
from Session 8) and a 6-layer vanishing-gradient measurement on the housing
inputs: sigmoid ~8,000,000×, ReLU ~550×.

**Part 3 — when data is scarce.** Session 8's localization network on the
homology-aware split: training accuracy 1.000, validation peaks at 0.486
then falls to 0.438; dropout+L2 add nothing (0.476); test accuracy 0.514 /
MCC 0.394 / AUROC 0.831 vs logistic regression 0.569 / 0.461 / 0.849.
Summary table of examples per weight (0.78 / 3.0 / 0.003) → a hidden
layer pays off when the problem is non-additive *and* there is enough
data per weight. **PHD payoff** as one architecture figure
(`book/figs/src/session09_schematics.py`) plus bullets; facts verified against
the JMB and PNAS abstracts (130 chains, +6-8 points from alignments, three
network levels, 70.8%, >82% on the most reliable half, test sets purged
of similar sequences). The window size is deliberately not stated (not in
either abstract).

**Lab:** MNIST, adapted from the earlier course's "Neural Networks Session 3"
lab: students write the training loop, then explore initialization
symmetry, depth, SGD vs Adam, and validation-set tuning.

## Session 10 sketch — CNNs, and how they took over biology

**Status: rebuilt 2026-09-24.** The instructor asked that each biological
example show *what actually happened* in the development of the methods.
Every historical number was checked against the primary paper or the
official challenge/CASP assessment (verification notes kept with the
authoring session; figures from `book/figs/src/session10_history.py`). Hands-on
parts chosen by the instructor: Flowers102 + augmentation and the
localization 1D-CNN; histopathology and DeepSEA are history only.

**Part 1 — convolution and images.** Weight sharing, equivariance,
pooling. ImageNet error by year (NEC 28.2% → AlexNet 16.4% [15.3% with
extra data] → Clarifai 11.7% → GoogLeNet 6.7% / VGG 7.3% → ResNet 3.57%;
human 5.1%). Flowers102 (10 images/class): small CNN from scratch vs with
augmentation vs frozen ImageNet ResNet-18 + new head (transfer learning
wins by far). Systematic shift-vs-rotation test on 500 test images.

**Part 2 — CNNs move into biology.** Timeline figure. Biomedical images
(Ciresan 2012 ISBI EM and ICPR mitosis; U-Net 2015; Gulshan 2016; Esteva
2017; CAMELYON16 2017; the IDC histopathology patches of the old course).
DNA (DeepBind, DeepSEA, Basset and DanQ filters matching known motifs,
Basenji, Enformer). Localization 1D-CNN on the homology-aware split, plus
a first-layer filter analysis: the most secreted-selective filters are
hydrophobicity detectors firing around residues 10-13 (a learned signal
peptide). DeepLoc as the real tool.

**Part 3 — from contacts to structure.** Real contact map of β-globin
(4HHB chain B) instead of the old synthetic example; coevolution → shallow
networks → deep ResNets → AlphaFold 1, with best CASP long-range L/5
precision 21/19/27/47/>70% for CASP9-13 (CASP14 no further gain). The
secondary-structure accuracy thread continued from Session 6 (PSIPRED,
DeepCNF, NetSurfP-2.0, SPOT-1D, ceiling 88-90%).

**Lab:** MNIST, adapted from the earlier course's "Neural Networks Session 4"
lab: parameter counts, padding and stacking, VGG and ResNet blocks,
translation vs. placement, rotation augmentation.

## Session 11 sketch — Sequences, language models and SignalP

**Status: rebuilt 2026-09-24** following the agreed re-plan (Transformers
moved here from Session 12). Backbone: Nielsen, Teufel, Brunak & von Heijne
(2024), "SignalP: The Evolution of a Web Server" (MiMB 2836:331-367;
copyrighted, cited not reproduced). History facts verified against the
primary papers.

**Part 1 — recurrent networks.** Recurrence, vanishing/exploding through
time, LSTM (hand-written cell = nn.LSTMCell), bidirectional LSTM. Case
study on a new dataset: 4,910 reviewed UniProt proteins (1,936
experimentally supported signal peptides, ECO:0000269, to avoid learning
SignalP's own predictions; cytoplasmic/nuclear and transmembrane hard
negatives; hosted in `book/notebooks/data/session11-*`), homology-aware split
(3,205 MMseqs2 clusters). Per-residue MCC: sliding window 0.539, RNN
0.620, LSTM 0.631, BiLSTM 0.820.

**Part 2 — language models.** Tiny next-residue LSTM (4.071 vs 4.164
bits); history n-grams → Bengio 2003 → word2vec / king-queen → seq2seq →
attention → Transformer → ELMo/GPT/BERT → GPT-3; attention and causal mask
from scratch; protein LMs (UniRep, SeqVec, ProtTrans, ESM-1b, ESM-2; Rao
2021 contacts); ESM-2 masked prediction in a signal-peptide h-region.
3Blue1Brown LLM / Transformer / attention videos embedded.

**Part 3 — SignalP 6.0 in practice.** Version history 1.0-6.0 and what
the language model changed (few-shot Tat/SPII and Sec/SPIII; better below
60% identity; no organism input; weakly supervised regions; CD-HIT →
GraphPart). Reproduction: one-hot LR 0.745 / one-hot CNN 0.837 / frozen
ESM-2 35M + LR 0.955 test MCC; 20 labelled proteins 0.045 / 0.114 /
0.762; <30% identity 0.68 / 0.78 / 0.96. Discussions: RNN depth,
contact precision vs ESM-2 size (0.00 / 0.17 / 0.62 / 0.90 for 8M-650M),
eukaryote→bacteria transfer (one-hot 0.647 vs ESM-2 0.952).

**Lab:** merged from the earlier course's Neural Networks Session 5 (RNN vs
feed-forward, window size) and Session 6 (attention, ESM embeddings, clusters)
labs.

## Session 12 sketch — AlphaFold and generative models of protein structure

**Status: rebuilt 2026-09-24.** The course has 12 teaching sessions, so the
former Session 13 (diffusion and flow matching) was merged into Session 12.
Attention and Transformers moved to Session 11 in the same re-plan. The
content follows the instructor's own AlphaFold lecture deck
(`~/Downloads/AlphaFold*Undervisning*.pptx`), including the group's history.

1. **From the folding problem to AlphaFold 1:** Anfinsen; coevolution
   and direct coupling analysis; 3×3 contact patterns (a figure made in the
   notebook); PconsC2 → PconsFold → PconsC3 → RaptorX → PconsC4 →
   AlphaFold 1/trRosetta (distances); fold-and-dock (PconsDock).
2. **AlphaFold2 and complexes:** Evoformer and structure module; pLDDT
   and PAE on real AlphaFold DB models (beta-globin vs 4HHB, p53); scale
   and the 2024 Nobel Prize; RoseTTAFold, ColabFold, ESMFold; limits;
   FoldDock and pDockQ, AF-Multimer, homomers, large complexes, the human
   interactome, the egg-sperm fusion synapse.
3. **AlphaFold3 and generative models:** diffusion from scratch on a 2D
   toy; AF3 (Pairformer + diffusion module, hallucination); open
   reproductions; CASP16; the ranking problem (antibody-antigen, ipSAE,
   RNA); the four-regions framework (not yet published); design with
   RFdiffusion + ProteinMPNN, Chroma, DiffDock.
   Added after the merge: ESMFold2 (Biohub 2026), run on one complex per
   region, five seeds each, on aeserv22a; the models are hosted in
   `book/notebooks/data/session12-esmfold2/`. There is also a short section on
   IsoDDE (proprietary, claims only) and OpenDDE (a pipeline of open tools).

**Discussions:** contact fingerprints of helices vs sheets; does pLDDT
know where the model is wrong; memorisation vs generalisation in a toy
diffusion model.

**Lab:** new, built from the earlier course's AlphaFold exercises
(`labs/oldquizzes/AlphaFold*`). It covers AlphaFold DB, ESMFold, the
AlphaFold3 Server, TM-score and DockQ. Some answers in the old keys were wrong
and were corrected. The old GRAMM links are dead.

## Capstone sketch — Secondary Structure Prediction project

**Framing, stated explicitly to students:** this project is not a new
topic. It's the same problem posed descriptively on Session 7, using the tools
built up from Session 5 (profiles) through Session 12 (AlphaFold). Students should
be able to point to which day each part of their solution came from.

- Deliverable: a trained secondary-structure predictor, evaluated on held-
  out sequences, with a short report connecting design choices back to
  specific sessions (e.g. "used profile input because Session 5/9 showed it
  matters this much")
- Explicitly *not* scheduled to overlap exam week (a direct fix for a
  named VT26 complaint)
- Scaffolded starter code provided (data loading in particular — the VT26
  evaluation specifically flagged data-loading plumbing as eating time
  that should have gone to the actual modeling task)
