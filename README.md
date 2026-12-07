# Polani Group of Investments

This repository contains the static website for Polani Group of Investments. The landing page includes a rotating project showcase, a scroll-driven development journey, a property portfolio, and an inquiry form preview.

[View the live website](https://polani-group-of-investments.vercel.app/)

## Run locally

Use Python 3 to serve the repository root. The site uses plain HTML, CSS, and JavaScript and requires no build step.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

[Open the local preview](http://127.0.0.1:8000/)

## Edit the site

- `index.html` contains the page, navigation, slideshow, and development journey.
- `assets/` and `review/` contain images and logos used by the page.
- `portfolio-returns.css` and `portfolio-returns.js` control the return charts.
- `portfolio-returns.json` contains publication-approved return data. The live site shows an unavailable state for missing figures. Localhost can show clearly labeled sample data.

The inquiry form previews submissions in the browser. It does not deliver them.

## Deploy

The site is hosted as static files on Vercel. Deploy the repository root to the existing Polani project with no build command.
