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
