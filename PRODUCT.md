# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Developers, students and interviewers assessing a small JavaScript spatial-index library, either reading its source and README or interacting with its browser demos.

## Product Purpose

Provide a zero-dependency 2D spatial partitioning library with a clear query API, plus live browser demonstrations that make the performance difference between indexed and naive queries visible.

## Positioning

One small JavaScript package shipping grid, quadtree and brute-force indexes behind a shared query interface (rectangle, circle, nearest-neighbor and raycast), with no build step for libraries or demos and verifiable parity between implementations.

## Operating Context

Used from Node via CommonJS `require`, and from the browser through classic script tags. Demo pages are opened directly or served as static files and run offline without a bundler or backend. Developers and interviewers inspect the API, tests, benchmarks and demos side by side.

## Capabilities and Constraints

- `GameObject` with position, dimensions and bounding-box helpers.
- `SpatialGrid`, `Quadtree` and `BruteForceIndex` sharing insert, remove, update, clear, retrieval and query methods.
- Rectangle containment and intersection, circle intersection, nearest-neighbor and raycast queries.
- Dynamic updates: insert, remove, update and move.
- Jest unit, parity and performance tests; interactive canvas demos for collision, raycast lighting and live benchmarking.
- No runtime dependencies and no build step; static HTML, CSS and JavaScript with browser globals.

## Brand Commitments

The project name is spatial-partitioning (repository `spatial_partitioning_js`). The product voice is direct, technical and evidence-led: claims about speed and correctness are demonstrated live or covered by tests rather than asserted with marketing copy.

## Evidence on Hand

- Library source in `src/` and entry point `index.js`.
- Jest suites in `tests/`.
- Interactive demos in `demo/` with screenshots in `assets/`.
- README API documentation and setup/testing instructions.
- No customer testimonials, pricing or press claims exist; none should be invented.

## Product Principles

- Show the algorithm working rather than only describing it.
- Keep every query correct across all three index implementations.
- Make the library usable with the least possible setup.
- Present measurements honestly, including build time, query time and verification.

## Accessibility & Inclusion

Interactive controls use labelled inputs and buttons, visible keyboard focus, and live status regions for benchmark results. Target WCAG 2.2 AA where practical.
