# Working rules for Claude on this website

The same rules as ~/IGT-Modeling/CLAUDE.md apply (approval before anything goes out, run on this Mac,
no secrets in files, ASD-STE100 when talking to me, chunked commands). In addition:

- The site is Quarto and builds into docs/. After a change, run `quarto render <page>.qmd` (or the whole
  site) and commit the changed docs/ files with the source, including docs/site_libs when styles.scss changes.
- Add only the files named for a change. Never `git add -A` or `git add .`.
- Do not commit: the "submitted to PsyArXiv" line in cv.qmd, recommendations.qmd's open changes, travel/ or
  docs/travel/, until I say so.
- Do not show or imitate copyrighted artworks. Do not strip C2PA tags.
- Research numbers on the site come from committed result files in IGT-Modeling. Link them at a pushed commit.
