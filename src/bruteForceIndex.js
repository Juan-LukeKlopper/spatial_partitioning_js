(function (root, factory) {
	if (typeof module === 'object' && module.exports) {
		module.exports = factory(require('./geometry'));
	} else {
		root.BruteForceIndex = factory(root.Geometry);
	}
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Geometry) {
	class BruteForceIndex {
		constructor() {
			this._objects = [];
			this._set = new Set();
		}

		insert(gameObject) {
			if (this._set.has(gameObject)) return false;
			this._set.add(gameObject);
			this._objects.push(gameObject);
			return true;
		}

		remove(gameObject) {
			if (!this._set.has(gameObject)) return false;
			this._set.delete(gameObject);
			const index = this._objects.indexOf(gameObject);
			if (index !== -1) this._objects.splice(index, 1);
			return true;
		}

		update(gameObject) {
			if (!this._set.has(gameObject)) return this.insert(gameObject);
			return true;
		}

		clear() {
			this._objects = [];
			this._set.clear();
		}

		retrieve(minX, minY, maxX, maxY) {
			const query = { minX, minY, maxX, maxY };
			return this._objects.filter(obj => Geometry.rectContains(query, obj.getBounds()));
		}

		queryIntersecting(minX, minY, maxX, maxY) {
			const query = { minX, minY, maxX, maxY };
			return this._objects.filter(obj => Geometry.rectsIntersect(obj.getBounds(), query));
		}

		queryCircle(cx, cy, radius) {
			if (radius < 0) return [];
			return this._objects.filter(obj => Geometry.circleIntersectsRect(cx, cy, radius, obj.getBounds()));
		}

		nearest(x, y, count = 1, maxDistance = Infinity) {
			if (count <= 0 || maxDistance < 0) return [];
			const maxDistSq = maxDistance === Infinity ? Infinity : maxDistance * maxDistance;
			const best = [];

			for (const obj of this._objects) {
				const d2 = Geometry.pointRectDistanceSq(x, y, obj.getBounds());
				if (d2 > maxDistSq) continue;
				let index = 0;
				while (index < best.length && best[index].d2 <= d2) index++;
				best.splice(index, 0, { obj, d2 });
				if (best.length > count) best.pop();
			}

			return best.map(entry => entry.obj);
		}

		raycast(ox, oy, dx, dy, maxDistance = Infinity) {
			const length = Math.hypot(dx, dy);
			if (length === 0 || !Number.isFinite(length) || maxDistance < 0) return null;

			dx /= length;
			dy /= length;

			let best = null;
			let bestT = maxDistance;

			for (const obj of this._objects) {
				const t = Geometry.rayRectIntersect(ox, oy, dx, dy, obj.getBounds(), maxDistance);
				if (t === null) continue;
				if (best === null ? t <= maxDistance : t < bestT) {
					best = obj;
					bestT = t;
				}
			}

			if (!best) return null;
			return {
				object: best,
				distance: bestT,
				x: ox + dx * bestT,
				y: oy + dy * bestT
			};
		}
	}

	return BruteForceIndex;
}));
