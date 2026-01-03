(function (root, factory) {
	if (typeof module === 'object' && module.exports) {
		module.exports = factory(require('./geometry'));
	} else {
		root.Quadtree = factory(root.Geometry);
	}
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Geometry) {
	class Quadtree {
		constructor(options = {}) {
			const {
				x = 0,
				y = 0,
				width = 1000,
				height = 1000,
				capacity = 8,
				maxDepth = 8
			} = options;

			if (width <= 0 || height <= 0) {
				throw new Error('Width and height must be positive values.');
			}
			if (capacity <= 0) {
				throw new Error('Capacity must be a positive value.');
			}
			if (maxDepth < 0) {
				throw new Error('Max depth must be zero or greater.');
			}

			this.capacity = capacity;
			this.maxDepth = maxDepth;
			this.root = {
				bounds: { minX: x, minY: y, maxX: x + width, maxY: y + height },
				depth: 0,
				objects: [],
				children: null
			};
			this._locations = new Map();
		}

		_insertInto(node, gameObject, bounds) {
			if (node.children) {
				for (const child of node.children) {
					if (Geometry.rectContains(child.bounds, bounds)) {
						this._insertInto(child, gameObject, bounds);
						return;
					}
				}
				node.objects.push(gameObject);
				this._locations.set(gameObject, node);
				return;
			}

			node.objects.push(gameObject);
			this._locations.set(gameObject, node);

			if (node.objects.length > this.capacity && node.depth < this.maxDepth) {
				this._split(node);
			}
		}

		_split(node) {
			const { minX, minY, maxX, maxY } = node.bounds;
			const midX = (minX + maxX) / 2;
			const midY = (minY + maxY) / 2;
			const createChild = (childMinX, childMinY, childMaxX, childMaxY) => ({
				bounds: { minX: childMinX, minY: childMinY, maxX: childMaxX, maxY: childMaxY },
				depth: node.depth + 1,
				objects: [],
				children: null
			});

			node.children = [
				createChild(minX, minY, midX, midY),
				createChild(midX, minY, maxX, midY),
				createChild(minX, midY, midX, maxY),
				createChild(midX, midY, maxX, maxY)
			];

			const objects = node.objects;
			node.objects = [];
			for (const obj of objects) {
				this._insertInto(node, obj, obj.getBounds());
			}
		}

		insert(gameObject) {
			if (this._locations.has(gameObject)) this.remove(gameObject);
			const bounds = gameObject.getBounds();
			if (!Geometry.rectsIntersect(this.root.bounds, bounds)) return false;
			this._insertInto(this.root, gameObject, bounds);
			return true;
		}

		remove(gameObject) {
			const node = this._locations.get(gameObject);
			if (!node) return false;
			const index = node.objects.indexOf(gameObject);
			if (index !== -1) node.objects.splice(index, 1);
			this._locations.delete(gameObject);
			return index !== -1;
		}

		update(gameObject) {
			if (this._locations.has(gameObject)) this.remove(gameObject);
			return this.insert(gameObject);
		}

		clear() {
			this.root.objects = [];
			this.root.children = null;
			this._locations.clear();
		}

		retrieve(minX, minY, maxX, maxY) {
			return this._collectRect(minX, minY, maxX, maxY, true);
		}

		queryIntersecting(minX, minY, maxX, maxY) {
			return this._collectRect(minX, minY, maxX, maxY, false);
		}

		_collectRect(minX, minY, maxX, maxY, containedOnly) {
			const query = { minX, minY, maxX, maxY };
			const results = new Set();

			const visit = node => {
				if (!Geometry.rectsIntersect(node.bounds, query)) return;

				for (const obj of node.objects) {
					const bounds = obj.getBounds();
					if (containedOnly ? Geometry.rectContains(query, bounds) : Geometry.rectsIntersect(bounds, query)) {
						results.add(obj);
					}
				}

				if (node.children) {
					for (const child of node.children) visit(child);
				}
			};

			visit(this.root);
			return Array.from(results);
		}

		queryCircle(cx, cy, radius) {
			if (radius < 0) return [];
			const results = new Set();

			const visit = node => {
				if (!Geometry.circleIntersectsRect(cx, cy, radius, node.bounds)) return;

				for (const obj of node.objects) {
					if (Geometry.circleIntersectsRect(cx, cy, radius, obj.getBounds())) {
						results.add(obj);
					}
				}

				if (node.children) {
					for (const child of node.children) visit(child);
				}
			};

			visit(this.root);
			return Array.from(results);
		}

		nearest(x, y, count = 1, maxDistance = Infinity) {
			if (count <= 0 || maxDistance < 0) return [];
			const maxDistSq = maxDistance === Infinity ? Infinity : maxDistance * maxDistance;
			const best = [];

			const consider = obj => {
				const d2 = Geometry.pointRectDistanceSq(x, y, obj.getBounds());
				if (d2 > maxDistSq) return;
				let index = 0;
				while (index < best.length && best[index].d2 <= d2) index++;
				best.splice(index, 0, { obj, d2 });
				if (best.length > count) best.pop();
			};

			const visit = node => {
				const nodeDistSq = Geometry.pointRectDistanceSq(x, y, node.bounds);
				if (nodeDistSq > maxDistSq) return;
				if (best.length >= count && nodeDistSq > best[count - 1].d2) return;

				for (const obj of node.objects) consider(obj);

				if (!node.children) return;

				const children = node.children
					.map(child => ({ child, d2: Geometry.pointRectDistanceSq(x, y, child.bounds) }))
					.filter(entry => entry.d2 <= maxDistSq && (best.length < count || entry.d2 <= best[count - 1].d2))
					.sort((a, b) => a.d2 - b.d2);

				for (const entry of children) visit(entry.child);
			};

			visit(this.root);
			return best.map(entry => entry.obj);
		}

		raycast(ox, oy, dx, dy, maxDistance = Infinity) {
			const length = Math.hypot(dx, dy);
			if (length === 0 || !Number.isFinite(length) || maxDistance < 0) return null;

			dx /= length;
			dy /= length;

			let best = null;
			let bestT = maxDistance;

			const visit = node => {
				const tNode = Geometry.rayRectIntersect(ox, oy, dx, dy, node.bounds, maxDistance);
				if (tNode === null) return;
				if (best !== null && tNode > bestT) return;

				for (const obj of node.objects) {
					const t = Geometry.rayRectIntersect(
						ox, oy, dx, dy, obj.getBounds(),
						best === null ? maxDistance : bestT
					);
					if (t === null) continue;
					if (best === null ? t <= maxDistance : t < bestT) {
						best = obj;
						bestT = t;
					}
				}

				if (!node.children) return;

				const children = node.children
					.map(child => ({ child, t: Geometry.rayRectIntersect(ox, oy, dx, dy, child.bounds, maxDistance) }))
					.filter(entry => entry.t !== null)
					.sort((a, b) => a.t - b.t);

				for (const entry of children) {
					const tChild = Geometry.rayRectIntersect(
						ox, oy, dx, dy, entry.child.bounds,
						best === null ? maxDistance : bestT
					);
					if (tChild === null) continue;
					visit(entry.child);
				}
			};

			visit(this.root);
			if (!best) return null;
			return {
				object: best,
				distance: bestT,
				x: ox + dx * bestT,
				y: oy + dy * bestT
			};
		}
	}

	return Quadtree;
}));
