# ChemPath

Interactive industrial chemical identification and analytical decision support tool.

[Open ChemPath on GitHub Pages](https://lankylo.github.io/chempath/)

Start with **Load example** to explore a white powder from a water treatment store. Compare the shortlist with the site inventory, add documented screening results and review the suggested analysis. When laboratory findings arrive, reopen the saved case and add them to the evidence record.

## Offline use and privacy

Download [the standalone HTML file](https://github.com/lankylo/chempath/raw/refs/heads/main/docs/index.html) and open it in a browser. All 208 reference profiles and the sample illustrations are embedded. External reference links require internet access.

ChemPath processes entries in the browser. **Save case** downloads a JSON file. **Open case** restores it. Keep those files and any exported reports in a suitable private location. Never commit real case data to this public repository.

## Scope

The ranking uses screening rules and a limited reference library. The ranking has not been validated against representative industrial samples. A leading match is a hypothesis. Verify sample identity, composition and uncertainty with a competent laboratory. Do not use ChemPath to authorise sampling, mixing, handling, transport, treatment or disposal.

Each profile links to an ILO/WHO International Chemical Safety Card or a supplier reference. **Method & sources** in the application explains the matching rules, screening assumptions and their limitations.

## Development

Use a recent version of Node.js. The build and tests run without external packages.

```sh
node build.mjs
node tests/cases.cjs
```

- `src/reference.json` holds the reference profiles.
- `src/model.js` ranks candidates and recommends the next checks.
- `src/ui.js`, `src/layout.html`, `src/style.css` and `src/samples.webp` provide the interface.
- `tests/cases.cjs` checks reference data, matching, evidence handling and case import.
- `docs/index.html` is the generated application. Rebuild it after editing the source and commit it with those changes.

GitHub Pages uses **Deploy from a branch**, **main**, **/docs**. The published folder contains only the standalone page and the empty `.nojekyll` marker.

## Interpreting the shortlist

Scores are ordered from highest to lowest, then by fewest conflicts. The shortlist includes everyone tied with the fifth entry on both keys. The order within an exact tie reflects reference file order. Some profiles list both white and colourless to cover different appearances of the bulk solid and individual crystals.

Under **Simple tests**, choose **Other documented preparation** to enter a reported solution concentration in g/L. The reference profiles for urea, potassium chloride, calcium chloride, sodium persulphate, sodium metabisulphite and copper(II) sulphate pentahydrate include supplier values for specific concentrations. Conditions and source links are in the profile. A single reported pH is a reference point only. The scorer does not infer concentrations from notes or interpolate between concentrations. Older case files without this optional field still open.

## Reproduce the benchmark

Run from the repository root after building the HTML.

```sh
node tests/benchmark.cjs
node tests/benchmark.cjs --original
node tests/benchmark.cjs --json
```

To compare a previous build, supply the path to a trusted local copy of its HTML with `--html=path/to/index.html`. The runner executes the embedded JavaScript. It verifies the IDs and order in the generated shortlist markup using a minimal DOM stub. It does not drive a web browser.

The fixture contains 100 distinct CAS numbers. The first 20 revisit earlier examples. Four groups of five deliberately ambiguous cases cover salts, fillers, detergent chemicals and solvents. The remaining 60 cover further industrial solids and liquids. These are synthetic inputs informed by the linked reference properties. Colours, forms, sectors, rounded densities, water categories and illustrative pH readings are scenario assumptions. Reference sources may overlap with the application library. No names, inventory IDs or lab results enter the ranking. These are software comparisons, not validated detection rates or instructions to test unknown samples.

- **visual** uses state, colour, form and any recorded behaviour.
- **before** adds the process sector where given.
- **water** adds the reported water behaviour.
- **after** includes available pH and density evidence. The original preparation information is entered as g/L only when documented in those units.
- **legacy** omits the numeric concentration. **noSector** removes the process context from the screened case.
- **first5** counts the first five positions only. **anyOrder** requires the entire tie group to fit within those five. **displayed** counts the full shortlist, including additional tied entries. **uniqueFirst** requires an unshared lead.

The benchmark checks the exact profile for each chemical. A miss for one hydrate or concentration still counts as a miss even if a related form appears.

## Additional screening evidence

For a solid, the Simple tests page accepts a **true solid density** and one **positive ion screen**. Leave them blank if no suitable record exists. Never substitute bulk or tapped density. Temperature, hydration, grade, entrained air and mixtures can all affect interpretation. These are reference comparisons only. In particular, a published solubility value may coexist with a severe water-contact hazard.

- The 145 approximate density entries use International Chemical Safety Cards linked by profile, or the indicated additional source. Relative density to water is treated as approximately equal to the same numeric value in g/cm³. A reading within 6% of a value or interval adds three points. More than 18% outside subtracts three. The middle region is inconclusive. Thresholds are heuristic. Ambiguous units and some form-specific values were omitted.
- Fifty solid profiles carry a chloride, nitrate or sulphate tag based on the reported compound. A matching positive screen adds two points. Absence of a match does not exclude a candidate. An identical laboratory ion finding supersedes this contribution. Matrix effects and cross-reactivity require review.
- The model partially normalises net positive appearance and physical screening points by multiplying by the square root of one plus missing weight divided by comparable weight plus four, capped at an additional 1.5 points. There is no adjustment without comparable evidence or a positive subtotal. The coverage count uses available colour, water, pH and density comparisons. Inventory, industry, hazard signals, ion screens and laboratory evidence remain separate. The score is not a probability.
- The next check compares candidate pairs within three points of the lead. Each distinguishable pair is weighted by how close both candidates are to the lead. Ranking favours wider reference coverage and lower effort. A second choice appears when available. Reported hazards requiring specialist review take priority.

## Regression and holdout runs

The original 100-case fixture remains unchanged. The 20 holdout scenarios were reserved before scoring and have different CAS numbers from the 100. They still share reference sources with the library. Treat them as a software generalisation check. Future tuning against these examples requires a new holdout.

```sh
node tests/benchmark.cjs --holdout
node tests/benchmark.cjs --extra
node tests/benchmark.cjs --json > /tmp/chempath-results.json
```

The extra run adds synthetic true densities to 15 deliberately difficult solids and positive ion results to five of those salts. Values were selected to resemble published reference properties. It is an illustration of what extra evidence can do. Use the unchanged fixture to compare versions.

| Screened cases | First five | First five in any tie order | Including ties | Unique first |
|---|---:|---:|---:|---:|
| 100, previous build 531119b | 81 | 68 | 87 | 27 |
| 100, revised build | 88 | 73 | 98 | 30 |
| 100, revised with extra readings | 94 | 85 | 98 | 34 |
| 20 reserved, previous build | 13 | 12 | 14 | 4 |
| 20 reserved, revised build | 14 | 13 | 16 | 4 |

The median screened list expanded from six to seven on the fixed set. The larger list contributes to the increase in hits including ties. Disabling the partial normalisation alone gave the same 88 first-five hits with the revised data. The results do not establish accuracy for real samples, mixtures or materials missing from the library.
