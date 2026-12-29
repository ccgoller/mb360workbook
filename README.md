# MB 360 ELN Workbook

[![Publish Quarto Book to Pages](https://github.com/ccgoller/mb360workbook/actions/workflows/publish-pages.yml/badge.svg)](https://github.com/ccgoller/mb360workbook/actions/workflows/publish-pages.yml)

Live site: https://ccgoller.github.io/mb360workbook/

## Table of Contents

- [Overview](#overview)
- [Chapter Index](#chapter-index)
- [Verify Slides Locally](#verify-slides-locally)
- [Publishing](#publishing)

## Overview

This repository contains a Quarto book for the MB 360 ELN Workbook.

- Book source: `workbook/`
- Quarto config: `workbook/_quarto.yml`
- Rendered output: `workbook/_book/`

## Chapter Index

1. Preface and workbook overview  
   Source: [workbook/index.qmd](workbook/index.qmd)  
   Web: https://ccgoller.github.io/mb360workbook/
2. Module 1: Getting Started (plus [Knowledge Check 1](workbook/knowledge-check-01.qmd))  
   Source: [workbook/module-01.qmd](workbook/module-01.qmd)  
   Web: https://ccgoller.github.io/mb360workbook/module-01.html
3. Module 2: Microbial Propagation (plus [Knowledge Check 2](workbook/knowledge-check-02.qmd))  
   Source: [workbook/module-02.qmd](workbook/module-02.qmd)  
   Web: https://ccgoller.github.io/mb360workbook/module-02.html
4. Module 3: Microbial Growth Curves (plus [Knowledge Check 3](workbook/knowledge-check-03.qmd))  
   Source: [workbook/module-03.qmd](workbook/module-03.qmd)  
   Web: https://ccgoller.github.io/mb360workbook/module-03.html
5. Module 4: Microbial Metabolism (plus [Knowledge Check 4](workbook/knowledge-check-04.qmd))  
   Source: [workbook/module-04.qmd](workbook/module-04.qmd)  
   Web: https://ccgoller.github.io/mb360workbook/module-04.html
6. Module 5: Microbial Interactions (plus [Knowledge Check 5](workbook/knowledge-check-05.qmd))  
   Source: [workbook/module-05.qmd](workbook/module-05.qmd)  
   Web: https://ccgoller.github.io/mb360workbook/module-05.html
7. Module 6: Microbial Genome Sequencing (plus [Knowledge Check 6](workbook/knowledge-check-06.qmd))  
   Source: [workbook/module-06.qmd](workbook/module-06.qmd)  
   Web: https://ccgoller.github.io/mb360workbook/module-06.html
8. Module 7: Data Analysis and Experimental Design (plus [Knowledge Check 7](workbook/knowledge-check-07.qmd))  
   Source: [workbook/module-07.qmd](workbook/module-07.qmd)  
   Web: https://ccgoller.github.io/mb360workbook/module-07.html
9. Module 8: Share Your Results (plus [Knowledge Check 8](workbook/knowledge-check-08.qmd))  
   Source: [workbook/module-08.qmd](workbook/module-08.qmd)  
   Web: https://ccgoller.github.io/mb360workbook/module-08.html
10. Appendix A: Supplies and Reagents  
    Source: [workbook/appendix-supplies-reagents.qmd](workbook/appendix-supplies-reagents.qmd)  
    Web: https://ccgoller.github.io/mb360workbook/appendix-supplies-reagents.html
11. Glossary  
    Source: [workbook/glossary.qmd](workbook/glossary.qmd)  
    Web: https://ccgoller.github.io/mb360workbook/glossary.html
12. References  
    Source: [workbook/references.qmd](workbook/references.qmd)  
    Web: https://ccgoller.github.io/mb360workbook/references.html
13. About the authors: Carlos C. Goller & Camila Loyola  
    Sources: [workbook/about.qmd](workbook/about.qmd), [workbook/about-camila.qmd](workbook/about-camila.qmd)  
    Web: https://ccgoller.github.io/mb360workbook/about.html, https://ccgoller.github.io/mb360workbook/about-camila.html
14. Figures index  
    Source: [workbook/figures.qmd](workbook/figures.qmd)  
    Web: https://ccgoller.github.io/mb360workbook/figures.html

## Verify Slides and PDFs Locally

From the `workbook/` directory of the cloned repository:

- Render the book HTML, PDF, EPUB, and DOCX: `quarto render` (or `quarto render --to html` for HTML only)
- Render the standalone Appendix A downloads: `quarto render appendix-supplies-reagents.qmd --to pdf,docx`
- Render the slide decks into `_book/slides/`: `quarto render slides`
- Preview an individual slide deck while editing: `quarto preview slides/module-01-slides.qmd`
- Open a generated deck from `_book/slides/`, for example `_book/slides/module-01-slides.html`
- The shared accessible RevealJS theme (using **Roboto** and the accessible NC State brand palette) lives in `workbook/slides/theme-mb360.scss`
- The shared PDF typography and color header (loading the TeX Live `roboto` package and accessible `#990000` / `#1a1a1a` palette) lives in `workbook/pdf-brand-header.tex`
- The title slide for every deck is generated from `workbook/slides/title-slide.html` (module title, logo, subtitle, authors); set the module title in each deck's YAML `title`

Quick accessibility/rendering checks for each deck and PDF:

- Confirm the website, slides, and PDFs render in **Roboto** with the branded accessible palette (`#990000` primary red, `#1a1a1a` body ink, `#595959` muted text on `#ffffff`/`#f8f4f4`)
- Confirm the first visible slide is the white title slide showing the module title, red accent bar, and MB 360 logo
- Tab through links and slide controls to verify visible focus indicators
- Verify dark-background slides keep high-contrast text and informative image alt text

If you want a CI-equivalent full render that includes the downloadable PDF output, install TinyTeX (`quarto install tinytex --no-prompt`), system Roboto fonts (`sudo apt-get install -y fonts-roboto`), update the TeX Live package manager (`~/.TinyTeX/bin/*/tlmgr update --self`), and install the TeX Live `roboto` package (`~/.TinyTeX/bin/*/tlmgr install roboto`).

## Publishing

GitHub Pages deployment is automated through GitHub Actions using:

- [/.github/workflows/publish-pages.yml](.github/workflows/publish-pages.yml)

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

## License & Citation

Original content in the **MB 360 Lab Workbook** (text, protocols, slides, knowledge checks, and audio narrations) is licensed under a [Creative Commons Attribution 4.0 International License (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). Third-party figures and diagrams (such as BioRender.com illustrations) remain subject to their original credits and terms; see [workbook/figures.qmd](workbook/figures.qmd) and [workbook/references.qmd](workbook/references.qmd).

**Suggested citation:**

> Goller, C. C., & Loyola, C. (2026). *MB 360 Lab Workbook: Scientific Inquiry in Microbiology At the Bench — Microbial Metabolism and Genomics*. Department of Biological Sciences, North Carolina State University. https://ccgoller.github.io/mb360workbook/

