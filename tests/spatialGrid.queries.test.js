const GameObject = require('../src/gameObject');
const SpatialGrid = require('../src/spatialGrid');

test('remove, update and move keep the grid consistent', () => {
	const grid = new SpatialGrid(10);
	const obj = new GameObject(5, 5, 2, 2);
	grid.insert(obj);
	expect(grid.retrieve(0, 0, 10, 10)).toEqual([obj]);

	grid.move(obj, 25, 25);
	expect(grid.retrieve(0, 0, 10, 10)).toEqual([]);
	expect(grid.retrieve(20, 20, 30, 30)).toEqual([obj]);

	const previousBounds = obj.getBounds();
	obj.x = 40;
	obj.y = 40;
	grid.update(obj, previousBounds);
	expect(grid.retrieve(20, 20, 30, 30)).toEqual([]);
	expect(grid.retrieve(35, 35, 45, 45)).toEqual([obj]);

	expect(grid.remove(obj)).toBe(true);
	expect(grid.remove(obj)).toBe(false);
	expect(grid.retrieve(35, 35, 45, 45)).toEqual([]);
});

test('clear empties the grid', () => {
	const grid = new SpatialGrid(10);
	grid.insert(new GameObject(1, 1, 2, 2));
	grid.clear();
	expect(grid.queryIntersecting(-100, -100, 100, 100)).toEqual([]);
});

test('queryIntersecting returns partially overlapping objects', () => {
	const grid = new SpatialGrid(10);
	const objA = new GameObject(5, 5, 5, 5);
	const objB = new GameObject(20, 20, 5, 5);
	const objC = new GameObject(8, 8, 5, 5);
	grid.insert(objA);
	grid.insert(objB);
	grid.insert(objC);

	const intersecting = grid.queryIntersecting(8, 8, 9, 9);
	expect(intersecting).toContain(objA);
	expect(intersecting).toContain(objC);
	expect(intersecting).not.toContain(objB);
	expect(grid.retrieve(8, 8, 13, 13)).toEqual([objC]);
});

test('queryCircle returns objects whose bounds intersect the circle', () => {
	const grid = new SpatialGrid(10);
	const near = new GameObject(0, 0, 4, 4);
	const edge = new GameObject(9, 0, 2, 2);
	const far = new GameObject(40, 40, 2, 2);
	grid.insert(near);
	grid.insert(edge);
	grid.insert(far);

	expect(grid.queryCircle(5, 5, 5)).toEqual(expect.arrayContaining([near, edge]));
	expect(grid.queryCircle(5, 5, 5)).not.toContain(far);
	expect(grid.queryCircle(2, 2, 0)).toEqual([near]);
	expect(grid.queryCircle(2, 2, -1)).toEqual([]);
});

test('nearest returns the closest objects in order and honors count and maxDistance', () => {
	const grid = new SpatialGrid(10);
	const obj0 = new GameObject(0, 0, 2, 2);
	const obj1 = new GameObject(10, 0, 2, 2);
	const obj2 = new GameObject(20, 0, 2, 2);
	grid.insert(obj0);
	grid.insert(obj1);
	grid.insert(obj2);

	expect(grid.nearest(1, 1)).toEqual([obj0]);
	expect(grid.nearest(1, 1, 2)).toEqual([obj0, obj1]);
	expect(grid.nearest(15, 1, 2)).toEqual([obj1, obj2]);
	expect(grid.nearest(1, 1, 5, 5)).toEqual([obj0]);
	expect(grid.nearest(1, 1, 1, 2)).toEqual([obj0]);
	expect(grid.nearest(50, 50, 1, 10)).toEqual([]);
	expect(grid.nearest(1, 1, 0)).toEqual([]);
});

test('raycast finds the nearest hit and respects maxDistance', () => {
	const grid = new SpatialGrid(10);
	const wall1 = new GameObject(10, 0, 2, 10);
	const wall2 = new GameObject(30, 0, 2, 10);
	const below = new GameObject(15, 20, 5, 5);
	grid.insert(wall1);
	grid.insert(wall2);
	grid.insert(below);

	const hit = grid.raycast(0, 5, 1, 0, 100);
	expect(hit).not.toBeNull();
	expect(hit.object).toBe(wall1);
	expect(hit.distance).toBeCloseTo(10, 5);
	expect(hit.x).toBeCloseTo(10, 5);
	expect(hit.y).toBeCloseTo(5, 5);

	expect(grid.raycast(0, 5, -1, 0, 100)).toBeNull();
	expect(grid.raycast(0, 5, 1, 0, 5)).toBeNull();
	expect(grid.raycast(0, 5, 0, 0)).toBeNull();

	const diagonal = grid.raycast(0, 5, 1, 0.2, 100);
	expect(diagonal.object).toBe(wall1);
});

test('isCovered returns false when comparing an object to itself', () => {
	const grid = new SpatialGrid(10);
	const obj = new GameObject(5, 5, 2, 2);
	grid.insert(obj);
	expect(grid.isCovered(obj, obj)).toBe(false);
});
