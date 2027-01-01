<div align="center">

<img src="workbook/MB360logo.png" alt="MB 360 logo" width="160">

# MB 360 ELN Workbook

**Scientific Inquiry in Microbiology at the Bench: Microbial Metabolism and Genomics**

[![Publish Quarto Book to Pages](https://github.com/ccgoller/mb360workbook/actions/workflows/publish-pages.yml/badge.svg)](https://github.com/ccgoller/mb360workbook/actions/workflows/publish-pages.yml)
[![License: CC BY 4.0](https://img.shields.io/badge/License-CC%20BY%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/)

[Read the workbook](https://ccgoller.github.io/mb360workbook/)

</div>

## Table of Contents

- [Overview](#overview)
- [Chapter Index](#chapter-index)
- [Repository Structure](#repository-structure)
- [Building Locally](#building-locally)
- [Accessibility Checks](#accessibility-checks)
- [Knowledge Checks](#knowledge-checks)
- [Publishing](#publishing)
- [License and Citation](#license-and-citation)

## Overview

A [Quarto](https://quarto.org/) book for the MB 360 laboratory course at North Carolina State University. It includes eight lab modules, knowledge checks, slide decks, audio narrations, and downloadable PDF, EPUB, and DOCX editions.

## Chapter Index

| Chapter | Source | Read online |
| --- | --- | --- |
| Preface and workbook overview | [index.qmd](workbook/index.qmd) | [Open](https://ccgoller.github.io/mb360workbook/) |
| Module 1: Getting Started | [module-01.qmd](workbook/module-01.qmd), [knowledge-check-01.qmd](workbook/knowledge-check-01.qmd) | [Open](https://ccgoller.github.io/mb360workbook/module-01.html) |
| Module 2: Microbial Propagation | [module-02.qmd](workbook/module-02.qmd), [knowledge-check-02.qmd](workbook/knowledge-check-02.qmd) | [Open](https://ccgoller.github.io/mb360workbook/module-02.html) |
| Module 3: Microbial Growth Curves | [module-03.qmd](workbook/module-03.qmd), [knowledge-check-03.qmd](workbook/knowledge-check-03.qmd) | [Open](https://ccgoller.github.io/mb360workbook/module-03.html) |
| Module 4: Microbial Metabolism | [module-04.qmd](workbook/module-04.qmd), [knowledge-check-04.qmd](workbook/knowledge-check-04.qmd) | [Open](https://ccgoller.github.io/mb360workbook/module-04.html) |
| Module 5: Microbial Interactions | [module-05.qmd](workbook/module-05.qmd), [knowledge-check-05.qmd](workbook/knowledge-check-05.qmd) | [Open](https://ccgoller.github.io/mb360workbook/module-05.html) |
| Module 6: Microbial Genome Sequencing | [module-06.qmd](workbook/module-06.qmd), [knowledge-check-06.qmd](workbook/knowledge-check-06.qmd) | [Open](https://ccgoller.github.io/mb360workbook/module-06.html) |
| Module 7: Data Analysis and Experimental Design | [module-07.qmd](workbook/module-07.qmd), [knowledge-check-07.qmd](workbook/knowledge-check-07.qmd) | [Open](https://ccgoller.github.io/mb360workbook/module-07.html) |
| Module 8: Share Your Results | [module-08.qmd](workbook/module-08.qmd), [knowledge-check-08.qmd](workbook/knowledge-check-08.qmd) | [Open](https://ccgoller.github.io/mb360workbook/module-08.html) |
| Appendix A: Supplies and Reagents | [appendix-supplies-reagents.qmd](workbook/appendix-supplies-reagents.qmd) | [Open](https://ccgoller.github.io/mb360workbook/appendix-supplies-reagents.html) |
| Glossary | [glossary.qmd](workbook/glossary.qmd) | [Open](https://ccgoller.github.io/mb360workbook/glossary.html) |
| References | [references.qmd](workbook/references.qmd) | [Open](https://ccgoller.github.io/mb360workbook/references.html) |
| Figures index | [figures.qmd](workbook/figures.qmd) | [Open](https://ccgoller.github.io/mb360workbook/figures.html) |
| About the authors | [about.qmd](workbook/about.qmd), [about-camila.qmd](workbook/about-camila.qmd) | [Carlos C. Goller](https://ccgoller.github.io/mb360workbook/about.html), [Camila Loyola](https://ccgoller.github.io/mb360workbook/about-camila.html) |

## Repository Structure

| Path | Purpose |
| --- | --- |
| `workbook/` | Quarto book source (chapters, slides, audio, styles) |
| `workbook/_quarto.yml` | Quarto project configuration |
| `workbook/_book/` | Rendered output (generated; not tracked in Git) |
| `scripts/generate_audio.py` | Audio narration generation script |
| `.github/workflows/publish-pages.yml` | GitHub Pages build and deploy workflow |

## Building Locally

From the `workbook/` directory of the cloned repository:

- Render the book HTML, PDF, EPUB, and DOCX: `quarto render` (or `quarto render --to html` for HTML only)
- Regenerate the standalone Appendix A PDF download (run from the repository root): `scripts/render_appendix_pdf.sh`
- Render the slide decks into `_book/slides/`: `quarto render slides`
- Preview an individual slide deck while editing: `quarto preview slides/module-01-slides.qmd`
- Open a generated deck from `_book/slides/`, for example `_book/slides/module-01-slides.html`
- The shared accessible RevealJS theme (using **Roboto** and the accessible NC State brand palette) lives in `workbook/slides/theme-mb360.scss`
- The shared PDF typography and color header (loading the TeX Live `roboto` package and accessible `#990000` / `#1a1a1a` palette) lives in `workbook/pdf-brand-header.tex`
- Options shared by every deck (the Roboto web font in `workbook/slides/fonts.html` and always-visible navigation arrows) are set in `workbook/slides/_quarto.yml`
- The title slide for every deck is generated from `workbook/slides/title-slide.html` (module title, logo, subtitle, authors); set the module title in each deck's YAML `title`

If you want a CI-equivalent full render that includes the downloadable PDF output, install TinyTeX (`quarto install tinytex --no-prompt`), system Roboto fonts (`sudo apt-get install -y fonts-roboto`), update the TeX Live package manager (`~/.TinyTeX/bin/*/tlmgr update --self`), and install the TeX Live `roboto` package (`~/.TinyTeX/bin/*/tlmgr install roboto`).

## Accessibility Checks

Quick checks for each deck and PDF:

- Confirm the website, slides, and PDFs render in **Roboto** with the branded accessible palette (`#990000` primary red, `#1a1a1a` body ink, `#595959` muted text on `#ffffff`/`#f8f4f4`)
- Confirm the PDFs are tagged for assistive technology (`pdf-standard: ua-2` in `workbook/_quarto.yml`): `pdfinfo` should report `Tagged: yes`, `pdffonts` should list embedded Roboto faces, and, when [veraPDF](https://verapdf.org/) is available, the PDF/UA-2 profile should pass
- Confirm the first visible slide is the white title slide showing the module title, red accent bar, and MB 360 logo
- Tab through links and slide controls to verify visible focus indicators
- Verify dark-background slides keep high-contrast text and informative image alt text
- In slide decks, write sub-headings as `###` headings (add `{.column-label}` for column labels) rather than bold text, expand abbreviations at first use, and keep each slide's content above the footer

## Publishing

GitHub Pages deployment is automated through GitHub Actions using:

- [.github/workflows/publish-pages.yml](.github/workflows/publish-pages.yml)

The build job renders the book in all configured formats and the slide decks,
then uploads the Pages artifact. A separate deployment job checks that the
uploaded artifact is visible before publishing. If it remains unavailable after
12 checks, the workflow fails explicitly rather than reporting a successful deployment.

## Knowledge Checks

Each module has a nested, unnumbered knowledge-check page with its existing URL.
On the website, select an option and press **Submit answer** for each question.
Feedback and the correct answer appear only after submission; changing the
selection hides the previous feedback until you submit again.

These are client-side practice activities, not secure assessments: answer keys
are discoverable in the HTML source. JavaScript is required for submissions.
PDF, EPUB, and DOCX downloads retain the questions without answer keys or
interactive controls.

Answer positions (one-based) are defined in each knowledge-check page's
HTML-only script metadata. When editing questions, keep those positions aligned
with the options. Render with `quarto render --to html` and confirm all eight
pages have nested navigation, no preselected answers, and feedback that remains
hidden until submission.

## License and Citation

Original content in the **MB 360 Lab Workbook** (text, protocols, slides, knowledge checks, and audio narrations) is licensed under a [Creative Commons Attribution 4.0 International License (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). Third-party figures and diagrams (such as BioRender.com illustrations) remain subject to their original credits and terms; see [workbook/figures.qmd](workbook/figures.qmd) and [workbook/references.qmd](workbook/references.qmd).

**Suggested citation:**

> Goller, C. C., & Loyola, C. (2026). *MB 360 Lab Workbook: Scientific Inquiry in Microbiology at the Bench — Microbial Metabolism and Genomics*. Department of Biological Sciences, North Carolina State University. https://ccgoller.github.io/mb360workbook/

