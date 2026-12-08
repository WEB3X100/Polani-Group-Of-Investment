# Polani Group of Investments

The site is published on [Vercel](https://polani-group-of-investments.vercel.app/). The original homepage, Projects, Tara Farms Plaza, interactive map, inquiry and privacy pages build to static HTML. The resulting site serves its own page assets.

## Build locally

Run `node scripts/build-site.mjs` from the repository root with Node.js 22 or later. Serve the `dist/` directory with a static server that supports extensionless HTML URLs. Vercel uses the build command and output directory in `vercel.json`.

## Projects

The calculator runs in the browser. Its costs, availability and return inputs are illustrative. Adjust the funding schedule and defaults in `assets/project-investment.mjs`. Inquiry links open an email draft addressed to Polani. Visitors send the message from their own email app.
