(function (root, factory) {
	if (typeof module === 'object' && module.exports) {
		module.exports = factory();
	} else {
		root.Geometry = factory();
	}
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
	function rectsIntersect(a, b) {
		return a.minX <= b.maxX && a.maxX >= b.minX &&
			a.minY <= b.maxY && a.maxY >= b.minY;
	}

	function rectContains(outer, inner) {
		return inner.minX >= outer.minX && inner.maxX <= outer.maxX &&
			inner.minY >= outer.minY && inner.maxY <= outer.maxY;
	}

	function pointRectDistanceSq(x, y, rect) {
		const dx = x < rect.minX ? rect.minX - x : x > rect.maxX ? x - rect.maxX : 0;
		const dy = y < rect.minY ? rect.minY - y : y > rect.maxY ? y - rect.maxY : 0;
		return dx * dx + dy * dy;
	}

	function circleIntersectsRect(cx, cy, radius, rect) {
		return pointRectDistanceSq(cx, cy, rect) <= radius * radius;
	}

	function rayRectIntersect(ox, oy, dx, dy, rect, maxDistance = Infinity) {
		let tMin = 0;
		let tMax = maxDistance;

		if (dx !== 0) {
			let t1 = (rect.minX - ox) / dx;
			let t2 = (rect.maxX - ox) / dx;
			if (t1 > t2) {
				const temp = t1;
				t1 = t2;
				t2 = temp;
			}
			tMin = Math.max(tMin, t1);
			tMax = Math.min(tMax, t2);
			if (tMin > tMax) return null;
		} else if (ox < rect.minX || ox > rect.maxX) {
			return null;
		}

		if (dy !== 0) {
			let t1 = (rect.minY - oy) / dy;
			let t2 = (rect.maxY - oy) / dy;
			if (t1 > t2) {
				const temp = t1;
				t1 = t2;
				t2 = temp;
			}
			tMin = Math.max(tMin, t1);
			tMax = Math.min(tMax, t2);
			if (tMin > tMax) return null;
		} else if (oy < rect.minY || oy > rect.maxY) {
			return null;
		}

		return tMin;
	}

	return {
		rectsIntersect,
		rectContains,
		pointRectDistanceSq,
		circleIntersectsRect,
		rayRectIntersect
	};
}));
