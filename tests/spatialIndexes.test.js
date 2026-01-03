const GameObject = require('../src/gameObject');
const SpatialGrid = require('../src/spatialGrid');
const Quadtree = require('../src/quadtree');
const BruteForceIndex = require('../src/bruteForceIndex');
const Geometry = require('../src/geometry');
const exported = require('../index');

function mulberry32(seed) {
	return function () {
		let t = seed += 0x6D2B79F5;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function makeIndexes() {
	return [
		new SpatialGrid(40),
		new Quadtree({ x: 0, y: 0, width: 500, height: 500, capacity: 6, maxDepth: 6 }),
		new BruteForceIndex()
	];
}

function ids(objects) {
	return objects.map(obj => obj.id).sort((a, b) => a - b);
}

test('index.js exports all public classes', () => {
	expect(exported.GameObject).toBe(GameObject);
	expect(exported.SpatialGrid).toBe(SpatialGrid);
	expect(exported.Quadtree).toBe(Quadtree);
	expect(exported.BruteForceIndex).toBe(BruteForceIndex);
});

test('grid, quadtree and brute force agree on all query types', () => {
	const rng = mulberry32(42);
	const objects = [];
	for (let i = 0; i < 250; i++) {
		const obj = new GameObject(
			rng() * 490,
			rng() * 490,
			1 + rng() * 8,
			1 + rng() * 8
		);
		obj.id = i;
		objects.push(obj);
	}

	const indexes = makeIndexes();
	for (const index of indexes) {
		for (const obj of objects) index.insert(obj);
	}

	for (let i = 0; i < 25; i++) {
		const minX = rng() * 400;
		const minY = rng() * 400;
		const maxX = minX + 30 + rng() * 100;
		const maxY = minY + 30 + rng() * 100;
		const cx = rng() * 500;
		const cy = rng() * 500;
		const radius = 20 + rng() * 80;
		const px = rng() * 500;
		const py = rng() * 500;

		const contained = indexes.map(index => ids(index.retrieve(minX, minY, maxX, maxY)));
		expect(contained[1]).toEqual(contained[0]);
		expect(contained[2]).toEqual(contained[0]);

		const intersecting = indexes.map(index => ids(index.queryIntersecting(minX, minY, maxX, maxY)));
		expect(intersecting[1]).toEqual(intersecting[0]);
		expect(intersecting[2]).toEqual(intersecting[0]);

		const circled = indexes.map(index => ids(index.queryCircle(cx, cy, radius)));
		expect(circled[1]).toEqual(circled[0]);
		expect(circled[2]).toEqual(circled[0]);

		const nearest = indexes.map(index => index.nearest(px, py, 5));
		const nearestDistances = nearest.map(results =>
			results.map(obj => Geometry.pointRectDistanceSq(px, py, obj.getBounds())).sort((a, b) => a - b)
		);
		expect(nearestDistances[1]).toEqual(expect.arrayContaining(nearestDistances[0]));
		expect(nearestDistances[1].length).toBe(nearestDistances[0].length);
		for (let j = 0; j < nearestDistances[0].length; j++) {
			expect(nearestDistances[1][j]).toBeCloseTo(nearestDistances[0][j], 6);
			expect(nearestDistances[2][j]).toBeCloseTo(nearestDistances[0][j], 6);
		}
	}
});

test('grid, quadtree and brute force agree on raycasts', () => {
	const rng = mulberry32(7);
	const indexes = makeIndexes();
	for (let i = 0; i < 150; i++) {
		const obj = new GameObject(rng() * 480, rng() * 480, 2 + rng() * 8, 2 + rng() * 8);
		obj.id = i;
		for (const index of indexes) index.insert(obj);
	}

	for (let i = 0; i < 100; i++) {
		const ox = rng() * 500;
		const oy = rng() * 500;
		const angle = rng() * Math.PI * 2;
		const dx = Math.cos(angle);
		const dy = Math.sin(angle);
		const maxDistance = 50 + rng() * 600;

		const hits = indexes.map(index => index.raycast(ox, oy, dx, dy, maxDistance));
		const [gridHit, quadHit, bruteHit] = hits;

		if (bruteHit === null) {
			expect(gridHit).toBeNull();
			expect(quadHit).toBeNull();
		} else {
			expect(gridHit).not.toBeNull();
			expect(quadHit).not.toBeNull();
			expect(gridHit.distance).toBeCloseTo(bruteHit.distance, 6);
			expect(quadHit.distance).toBeCloseTo(bruteHit.distance, 6);
			expect(gridHit.object.id).toBe(bruteHit.object.id);
		}
	}
});

test('remove, update and clear keep all indexes in agreement', () => {
	const indexes = makeIndexes();
	const objects = [];
	for (let i = 0; i < 40; i++) {
		const obj = new GameObject(i * 10 % 400, (i * 37) % 400, 5, 5);
		obj.id = i;
		objects.push(obj);
		for (const index of indexes) index.insert(obj);
	}

	const moved = objects[0];
	for (const index of indexes) {
		if (index instanceof SpatialGrid) index.move(moved, 300, 300);
		else {
			moved.x = 300;
			moved.y = 300;
			index.update(moved);
		}
	}

	const afterMove = indexes.map(index => ids(index.queryIntersecting(290, 290, 320, 320)));
	expect(afterMove[1]).toEqual(afterMove[0]);
	expect(afterMove[2]).toEqual(afterMove[0]);
	expect(afterMove[0]).toContain(moved.id);

	for (const index of indexes) index.remove(objects[1]);
	const afterRemove = indexes.map(index => ids(index.queryIntersecting(-1000, -1000, 1000, 1000)));
	expect(afterRemove[1]).toEqual(afterRemove[0]);
	expect(afterRemove[2]).toEqual(afterRemove[0]);
	expect(afterRemove[0]).not.toContain(objects[1].id);

	for (const index of indexes) index.clear();
	for (const index of indexes) {
		expect(index.queryIntersecting(-1000, -1000, 1000, 1000)).toEqual([]);
	}
});
