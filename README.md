# OMVis Design Space Reproduction

An interactive web reproduction of the **OMVis** (Order-of-Magnitude Visualization) design space gallery, showcasing **168 non-symmetrical visualization designs** across four order-of-magnitude datasets.

🔗 **Live Demo:** https://ntu-b12505007.github.io/OMVis-Reproduction/

## Features

- **168 Non-Symmetrical Design Space:** Filters 336 theoretical visual channel combinations down to 168 non-symmetrical designs by removing symmetric duplicates (`X` / `Y` and `Column` / `Row` transposition symmetries) and enforcing mark/channel constraints.
- **Interactive Filtering:** Filter visualizations dynamically by **Dataset** (`Quantitative`, `Nominal`, `Ordinal`, `Date`), **Mark** (`Point`, `Line`, `Area`), **Visual Channel**, and **Scale** (`E+M`, `E and M`).
- **Multi-Faceted Grid Rendering:** Powered by [Observable Plot](https://observablehq.com/plot/) with custom `E+M` (exponent + mantissa) reference gridlines, discrete `1–10` mantissa scales, and dynamic facet sizing.
- **SVG Export:** Download any visualization card directly as a standalone `.svg` file.

## Tech Stack

- **Build Tool:** Vite
- **Visualization:** Observable Plot (`@observablehq/plot`)
- **Data Parsing:** Apache Parquet (`hyparquet`)
- **Deployment:** GitHub Pages via GitHub Actions

## Local Development

```bash
npm install
npm run dev
