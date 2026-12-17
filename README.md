# Spatial Partitioning Project

[![CI](https://github.com/Juan-LukeKlopper/spatial_partitioning_js/actions/workflows/ci.yml/badge.svg)](https://github.com/Juan-LukeKlopper/spatial_partitioning_js/actions/workflows/ci.yml)
[![License: ISC](https://img.shields.io/badge/license-ISC-096f4c.svg)](LICENSE)

Grid-based spatial partitioning for 2D axis-aligned objects, plus a quadtree and a brute-force baseline with the same query interface. The library has no runtime dependencies and works from Node (CommonJS) and directly in the browser (UMD-style globals), so the demos run without a build step.

| Bullet-hell sandbox | 2D light and shadow |
| --- | --- |
| [![Bullet-hell sandbox with thousands of live projectiles](assets/bullet-hell.png)](demo/bullet-hell.html) | [![2D light and shadow with cast beams](assets/lighting.png)](demo/lighting.html) |

[![Spatial index arena benchmark](assets/arena.png)](demo/arena.html)

## Live demos

Open [`demo/index.html`](demo/index.html) directly in your browser — double-click the file. No server or build step is required; all scripts, fonts and images ship with the repository.

The GitHub Pages workflow publishes the same demos to **https://Juan-LukeKlopper.github.io/spatial_partitioning_js/demo/** when Pages is set to deploy from GitHub Actions.

- **[Bullet-hell sandbox](demo/bullet-hell.html)** — thousands of live projectiles colliding with moving targets. Toggle between spatial grid queries and a naive full scan and watch the frame rate answer: the grid holds 60 fps while the full scan drops to roughly 25–30 fps in our test browser at the default load.
- **[2D light and shadow](demo/lighting.html)** — hundreds of rays cast against dozens of walls, accelerated by DDA grid traversal versus testing every wall.
- **[Spatial index arena](demo/arena.html)** — grid, quadtree and brute force benchmarked live on the same objects and verified queries. Try intersection, circle and nearest-neighbor workloads.

## Features

- Grid-based partitioning for 2D spatial data with configurable cell size.
- Rectangle containment and intersection queries.
- Circle intersection queries.
- Nearest-neighbor queries with count and maximum distance limits.
- Raycasting against axis-aligned objects.
- Dynamic updates: insert, remove, update and move objects between cells.
- Coverage detection between objects (`SpatialGrid`).
- Quadtree implementation sharing the same query API.
- Brute-force baseline index for comparison and tests.
- Interactive browser demos and Jest tests, including large-scale performance tests.

## Project structure

```
.
├── index.js                          # Exports GameObject, SpatialGrid, Quadtree, BruteForceIndex
├── src
│   ├── gameObject.js                 # GameObject class with bounding box helpers
│   ├── spatialGrid.js                # SpatialGrid hash grid with query and raycast methods
│   ├── quadtree.js                   # Quadtree with the same query interface
│   ├── bruteForceIndex.js            # Brute-force baseline with the same query interface
│   └── geometry.js                   # Shared AABB, circle and ray intersection helpers
├── demo
│   ├── index.html                    # Demo hub
│   ├── bullet-hell.html              # Collision sandbox demo
│   ├── lighting.html                 # 2D raycast lighting demo
│   ├── arena.html                    # Live benchmark comparison
│   ├── common.js                     # FPS graph and formatting helpers
│   ├── favicon.svg                   # Demo favicon
│   ├── style.css                     # Shared demo styling
│   └── fonts                         # Self-hosted Bricolage Grotesque + Karla
├── assets                            # README screenshots
├── tests
│   ├── spatialGrid.test.js           # Core unit tests
│   ├── spatialGrid.queries.test.js   # Tests for extended grid queries
│   ├── spatialIndexes.test.js        # Cross-index agreement tests
│   └── spatialGrid.performance.test.js  # Large-scale performance tests
├── .github/workflows                 # CI matrix and GitHub Pages deployment
├── .editorconfig
├── .nvmrc
├── LICENSE
├── PRODUCT.md                        # Product truth
├── DESIGN.md                         # Demo design system and tokens
├── package.json
├── package-lock.json
└── README.md
```

## Setup

Requires Node 18 or newer (see `.nvmrc` for the default development version).

1. Clone the repository:

   ```bash
   git clone https://github.com/Juan-LukeKlopper/spatial_partitioning_js.git spatial-partitioning
   cd spatial-partitioning
   ```

2. Install dev dependencies (Jest):

   ```bash
   npm install
   ```

## Usage

### Node / CommonJS

```js
const { GameObject, SpatialGrid, Quadtree } = require('./index');

const grid = new SpatialGrid(64);
const obj = new GameObject(10, 20, 5, 5);
grid.insert(obj);

grid.retrieve(0, 0, 20, 30);            // fully contained objects
grid.queryIntersecting(8, 18, 30, 40);  // overlapping objects
grid.queryCircle(12, 22, 10);           // objects intersecting a circle
grid.nearest(12, 22, 3, 100);           // up to 3 nearest objects within 100 units
grid.raycast(0, 22, 1, 0, 200);         // { object, distance, x, y } or null

grid.move(obj, 80, 90);                 // update position in the grid
const previousBounds = obj.getBounds();
obj.x = 120;
obj.y = 130;
grid.update(obj, previousBounds);       // re-index after manual mutation
grid.remove(obj);
```

### Browser

The source files expose global constructors when loaded with script tags, which is how the demos work:

```html
<script src="src/geometry.js"></script>
<script src="src/gameObject.js"></script>
<script src="src/spatialGrid.js"></script>
<script>
  const grid = new SpatialGrid(64);
  grid.insert(new GameObject(10, 20, 5, 5));
  console.log(grid.queryIntersecting(0, 0, 20, 30));
</script>
```

## API overview

### GameObject

- `constructor(x, y, width = 1, height = 1)`
- `getBounds()` — returns `{ minX, minY, maxX, maxY }`.

### SpatialGrid

- `constructor(cellSize = 10)`
- `insert(gameObject)`
- `remove(gameObject)`
- `update(gameObject, previousBounds = null)` — removes from the previously occupied cells and re-inserts; pass the old bounds when the object has moved or resized.
- `move(gameObject, x, y)`
- `clear()`
- `retrieve(minX, minY, maxX, maxY)` — objects fully contained in the rectangle.
- `queryIntersecting(minX, minY, maxX, maxY)` — objects whose bounds intersect the rectangle.
- `queryCircle(cx, cy, radius)` — objects whose bounds intersect the circle.
- `nearest(x, y, count = 1, maxDistance = Infinity)` — nearest objects sorted by distance, optionally limited to a radius.
- `raycast(originX, originY, directionX, directionY, maxDistance = Infinity)` — returns the nearest hit as `{ object, distance, x, y }`, or `null`.
- `isCovered(obj1, obj2)` — true if `obj1` is completely covered by `obj2`.
- `isCoveredByAny(targetObj)` — true if any other object in the grid covers `targetObj`.

### Quadtree

`new Quadtree({ x = 0, y = 0, width = 1000, height = 1000, capacity = 8, maxDepth = 8 })`

Implements `insert`, `remove`, `update`, `clear`, `retrieve`, `queryIntersecting`, `queryCircle`, `nearest` and `raycast` with the same query semantics as `SpatialGrid`.

### BruteForceIndex

Implements the same insert/update/clear/query interface by scanning all stored objects. Used as the baseline in the arena demo, tests and coverage checks.

## Testing

The project uses Jest. Unit tests cover core methods and extended queries, cross-index tests verify the grid, quadtree and brute-force index return identical results, and performance tests stress the grid with large datasets.

```bash
npm test
npm run test:coverage
npm run test:watch
```

Run a specific test file:

```bash
npx jest tests/spatialGrid.test.js
```

## Continuous integration and demos

- `.github/workflows/ci.yml` runs `npm ci` and `npm test` on Node 18, 20 and 22 for pushes and pull requests.
- `.github/workflows/deploy-demos.yml` deploys the static demo pages to GitHub Pages from `main`. In repository settings, set Pages Source to GitHub Actions.
- The demo UI passes `impeccable detect` with no anti-patterns. Product truth lives in `PRODUCT.md`, and the visual system and tokens live in `DESIGN.md`.
- The generated JSDoc folder `docs/` is git-ignored.

## License

[ISC](LICENSE)
