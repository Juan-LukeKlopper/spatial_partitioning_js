(function (root, factory) {
	if (typeof module === 'object' && module.exports) {
		module.exports = factory(require('./geometry'));
	} else {
		root.SpatialGrid = factory(root.Geometry);
	}
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Geometry) {
	class SpatialGrid {
		/**
		 * Constructs a grid for spatial partitioning, with cells of a given size.
		 * @param {number} [cellSize=10] - The size of each grid cell (default is 10 units).
		 */
		constructor(cellSize = 10) {
			// Ensure the cell size is a positive value
			if (cellSize <= 0) {
				throw new Error('Cell size must be a positive value.');
			}
			this.cellSize = cellSize;
			this.grid = {};
		}

		/**
		  * Converts a coordinate into grid cell coordinates.
		  * @param {number} x - The x-coordinate.
		  * @param {number} y - The y-coordinate.
		  * @returns {Object} - The grid cell coordinates (cellX, cellY) based on the object's position.
		  */
		_getCellCoords(x, y) {
			return {
				cellX: Math.floor(x / this.cellSize),
				cellY: Math.floor(y / this.cellSize)
			};
		}

		/**
		    * Inserts a game object into the appropriate grid cells based on its bounding box.
		    * @param {GameObject} gameObject - The object to be inserted into the grid.
		    */
		insert(gameObject) {
			const { minX, minY, maxX, maxY } = gameObject.getBounds();

			for (let x = Math.floor(minX / this.cellSize); x <= Math.floor(maxX / this.cellSize); x++) {
				for (let y = Math.floor(minY / this.cellSize); y <= Math.floor(maxY / this.cellSize); y++) {
					const key = `${x},${y}`;
					if (!this.grid[key]) {
						this.grid[key] = [];
					}
					this.grid[key].push(gameObject);
				}
			}
		}

		_removeFromBounds(gameObject, bounds) {
			const { minX, minY, maxX, maxY } = bounds;
			let removed = false;

			for (let x = Math.floor(minX / this.cellSize); x <= Math.floor(maxX / this.cellSize); x++) {
				for (let y = Math.floor(minY / this.cellSize); y <= Math.floor(maxY / this.cellSize); y++) {
					const key = `${x},${y}`;
					const cell = this.grid[key];
					if (!cell) continue;

					const filtered = cell.filter(obj => obj !== gameObject);
					if (filtered.length === cell.length) continue;

					removed = true;
					if (filtered.length > 0) {
						this.grid[key] = filtered;
					} else {
						delete this.grid[key];
					}
				}
			}

			return removed;
		}

		remove(gameObject) {
			return this._removeFromBounds(gameObject, gameObject.getBounds());
		}

		update(gameObject, previousBounds = null) {
			const oldBounds = previousBounds || gameObject.getBounds();
			this._removeFromBounds(gameObject, oldBounds);
			this.insert(gameObject);
		}

		move(gameObject, x, y) {
			const previousBounds = gameObject.getBounds();
			gameObject.x = x;
			gameObject.y = y;
			this.update(gameObject, previousBounds);
		}

		clear() {
			this.grid = {};
		}

		_collectFromRect(minX, minY, maxX, maxY, predicate) {
			const minCellX = Math.floor(minX / this.cellSize);
			const maxCellX = Math.floor(maxX / this.cellSize);
			const minCellY = Math.floor(minY / this.cellSize);
			const maxCellY = Math.floor(maxY / this.cellSize);

			if (minCellX === maxCellX && minCellY === maxCellY) {
				const cell = this.grid[`${minCellX},${minCellY}`];
				if (!cell) return [];
				return cell.filter(predicate);
			}

			const results = new Set();

			for (let x = minCellX; x <= maxCellX; x++) {
				for (let y = minCellY; y <= maxCellY; y++) {
					const key = `${x},${y}`;
					const cell = this.grid[key];
					if (cell) {
						for (const obj of cell) results.add(obj);
					}
				}
			}

			return Array.from(results).filter(predicate);
		}

		/**
		     * Retrieves all objects located within the specified rectangular area.
		     * @param {number} minX - The left boundary of the area.
		     * @param {number} minY - The bottom boundary of the area.
		     * @param {number} maxX - The right boundary of the area.
		     * @param {number} maxY - The top boundary of the area.
		     * @returns {Array} - The list of objects fully contained within the area.
		     */
		retrieve(minX, minY, maxX, maxY) {
			return this._collectFromRect(minX, minY, maxX, maxY, obj => {
				const bounds = obj.getBounds();
				return bounds.minX >= minX && bounds.maxX <= maxX &&
					bounds.minY >= minY && bounds.maxY <= maxY;
			});
		}

		queryIntersecting(minX, minY, maxX, maxY) {
			const query = { minX, minY, maxX, maxY };
			return this._collectFromRect(minX, minY, maxX, maxY, obj => {
				return Geometry.rectsIntersect(obj.getBounds(), query);
			});
		}

		queryCircle(cx, cy, radius) {
			if (radius < 0) return [];
			const minX = cx - radius;
			const minY = cy - radius;
			const maxX = cx + radius;
			const maxY = cy + radius;
			return this._collectFromRect(minX, minY, maxX, maxY, obj => {
				return Geometry.circleIntersectsRect(cx, cy, radius, obj.getBounds());
			});
		}

		nearest(x, y, count = 1, maxDistance = Infinity) {
			if (count <= 0 || maxDistance < 0) return [];

			const cellSize = this.cellSize;
			const originCellX = Math.floor(x / cellSize);
			const originCellY = Math.floor(y / cellSize);
			const maxDistSq = maxDistance === Infinity ? Infinity : maxDistance * maxDistance;
			const seen = new Set();
			const best = [];

			const consider = obj => {
				if (seen.has(obj)) return;
				seen.add(obj);
				const d2 = Geometry.pointRectDistanceSq(x, y, obj.getBounds());
				if (d2 > maxDistSq) return;
				let index = 0;
				while (index < best.length && best[index].d2 <= d2) index++;
				best.splice(index, 0, { obj, d2 });
				if (best.length > count) best.pop();
			};

			const checkCell = (gx, gy) => {
				const cell = this.grid[`${gx},${gy}`];
				if (!cell) return;
				for (const obj of cell) consider(obj);
			};

			let ring = 0;
			while (ring < 100000) {
				if (ring === 0) {
					checkCell(originCellX, originCellY);
				} else {
					const minCellX = originCellX - ring;
					const maxCellX = originCellX + ring;
					const minCellY = originCellY - ring;
					const maxCellY = originCellY + ring;

					for (let gx = minCellX; gx <= maxCellX; gx++) {
						checkCell(gx, minCellY);
						checkCell(gx, maxCellY);
					}
					for (let gy = minCellY + 1; gy <= maxCellY - 1; gy++) {
						checkCell(minCellX, gy);
						checkCell(maxCellX, gy);
					}
				}

				const blockMinX = (originCellX - ring) * cellSize;
				const blockMaxX = (originCellX + ring + 1) * cellSize;
				const blockMinY = (originCellY - ring) * cellSize;
				const blockMaxY = (originCellY + ring + 1) * cellSize;
				const distOutside = Math.min(
					x - blockMinX,
					blockMaxX - x,
					y - blockMinY,
					blockMaxY - y
				);
				const distOutsideSq = distOutside * distOutside;

				if (best.length >= count && best[count - 1].d2 <= distOutsideSq) break;
				if (maxDistSq !== Infinity && distOutsideSq > maxDistSq) break;
				ring++;
			}

			return best.map(entry => entry.obj);
		}

		raycast(ox, oy, dx, dy, maxDistance = Infinity) {
			const length = Math.hypot(dx, dy);
			if (length === 0 || !Number.isFinite(length) || maxDistance < 0) return null;

			dx /= length;
			dy /= length;

			let cellX = Math.floor(ox / this.cellSize);
			let cellY = Math.floor(oy / this.cellSize);
			const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
			const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;
			const tDeltaX = dx !== 0 ? this.cellSize / Math.abs(dx) : Infinity;
			const tDeltaY = dy !== 0 ? this.cellSize / Math.abs(dy) : Infinity;
			let tMaxX = dx > 0 ? ((cellX + 1) * this.cellSize - ox) / dx
				: dx < 0 ? (cellX * this.cellSize - ox) / dx : Infinity;
			let tMaxY = dy > 0 ? ((cellY + 1) * this.cellSize - oy) / dy
				: dy < 0 ? (cellY * this.cellSize - oy) / dy : Infinity;

			let best = null;
			let bestT = maxDistance;
			const checked = new Set();

			for (let guard = 0; guard < 1000000; guard++) {
				const cell = this.grid[`${cellX},${cellY}`];
				if (cell) {
					for (const obj of cell) {
						if (checked.has(obj)) continue;
						checked.add(obj);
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
				}

				const cellExitT = Math.min(tMaxX, tMaxY);
				if (best !== null && bestT <= cellExitT) break;
				if (cellExitT > maxDistance) break;

				if (tMaxX <= tMaxY) {
					cellX += stepX;
					tMaxX += tDeltaX;
				} else {
					cellY += stepY;
					tMaxY += tDeltaY;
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

		/**
		     * Checks if one object is completely covered by another object.
		     * @param {GameObject} obj1 - The object to check.
		     * @param {GameObject} obj2 - The potential covering object.
		     * @returns {boolean} - True if obj1 is fully covered by obj2, false otherwise.
		     */
		isCovered(obj1, obj2) {
			if (obj1 === obj2) return false;
			const bounds1 = obj1.getBounds();
			const bounds2 = obj2.getBounds();
			return bounds1.minX >= bounds2.minX && bounds1.minY >= bounds2.minY &&
				bounds1.maxX <= bounds2.maxX && bounds1.maxY <= bounds2.maxY;
		}

		/**
		     * Checks if a given object is completely covered by any other object in the grid.
		     * @param {GameObject} targetObj - The object to check for coverage.
		     * @returns {boolean} - True if the object is covered by any other object, false otherwise.
		     */
		isCoveredByAny(targetObj) {
			const { minX, minY, maxX, maxY } = targetObj.getBounds();
			const checkedObjects = new Set();

			// Iterate over the grid cells the target object occupies
			for (let x = Math.floor(minX / this.cellSize); x <= Math.floor(maxX / this.cellSize); x++) {
				for (let y = Math.floor(minY / this.cellSize); y <= Math.floor(maxY / this.cellSize); y++) {
					const key = `${x},${y}`;

					// Check each object in the same cell
					if (this.grid[key]) {
						for (const obj of this.grid[key]) {
							// Avoid checking the target object against itself and avoid duplicate checks
							if (obj !== targetObj && !checkedObjects.has(obj)) {
								if (this.isCovered(targetObj, obj)) {
									return true;
								}
								checkedObjects.add(obj);
							}
						}
					}
				}
			}
			return false;
		}
	}

	return SpatialGrid;
}));
