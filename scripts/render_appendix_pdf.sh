#!/usr/bin/env bash
# Render the standalone Appendix A download (workbook/appendix-supplies-reagents.pdf)
# with the same Roboto/brand header and PDF/UA-2 tagging as the book PDF.
# Inside the book project, `quarto render <file> --to pdf` rebuilds the whole
# book, so the chapter is rendered from a temporary directory instead.
set -euo pipefail

workbook="$(cd "$(dirname "${BASH_SOURCE[0]}")/../workbook" && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

cp "$workbook/pdf-brand-header.tex" "$tmp/"
{
  cat <<'YAML'
---
title: "Appendix A: Supplies and Reagents"
subtitle: "MB 360 Lab Workbook"
lang: en
format:
  pdf:
    pdf-engine: lualatex
    pdf-standard: ua-2
    documentclass: scrartcl
    fontsize: 12pt
    geometry: margin=1in
    include-in-header: pdf-brand-header.tex
    colorlinks: true
    linkcolor: mb360red
    urlcolor: mb360red
---
YAML
  # Drop the chapter heading; it becomes the document title above.
  sed '1{/^# /d}' "$workbook/appendix-supplies-reagents.qmd"
} > "$tmp/appendix-supplies-reagents.qmd"

(cd "$tmp" && quarto render appendix-supplies-reagents.qmd --to pdf)
cp "$tmp/appendix-supplies-reagents.pdf" "$workbook/appendix-supplies-reagents.pdf"
echo "Updated $workbook/appendix-supplies-reagents.pdf"
