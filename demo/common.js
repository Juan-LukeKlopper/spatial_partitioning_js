(function () {
	function clamp(value, min, max) {
		return value < min ? min : value > max ? max : value;
	}

	function formatNumber(value) {
		return Math.round(value).toLocaleString('en-US');
	}

	function formatMs(ms) {
		if (!Number.isFinite(ms)) return '—';
		if (ms >= 1000) return (ms / 1000).toFixed(2) + ' s';
		if (ms >= 100) return ms.toFixed(0) + ' ms';
		if (ms >= 10) return ms.toFixed(1) + ' ms';
		return ms.toFixed(2) + ' ms';
	}

	class FpsGraph {
		constructor(canvas, color) {
			this.canvas = canvas;
			this.ctx = canvas.getContext('2d');
			this.width = 292;
			this.height = 52;
			this.samples = new Array(160).fill(0);
			this.index = 0;
			this.last = performance.now();
			this.frames = 0;
			this.acc = 0;
			this.fps = 60;
			this.color = color || '#096f4c';
			this.resize();
			if (typeof ResizeObserver === 'function') {
				this.observer = new ResizeObserver(() => this.resize());
				this.observer.observe(canvas);
			}
			window.addEventListener('resize', () => this.resize());
		}

		resize() {
			const rect = this.canvas.getBoundingClientRect();
			const width = Math.max(120, Math.round(rect.width || 292));
			const height = Math.max(32, Math.round(rect.height || 52));
			const dpr = Math.min(window.devicePixelRatio || 1, 3);
			const pixelWidth = Math.round(width * dpr);
			const pixelHeight = Math.round(height * dpr);

			if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
				this.canvas.width = pixelWidth;
				this.canvas.height = pixelHeight;
			}
			this.width = width;
			this.height = height;
			this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			this.draw();
		}

		update(now) {
			const dt = now - this.last;
			this.last = now;
			if (dt > 0 && dt < 1000) {
				this.acc += dt;
				this.frames++;
				if (this.acc >= 200) {
					this.fps = 1000 * this.frames / this.acc;
					this.frames = 0;
					this.acc = 0;
					this.samples[this.index] = this.fps;
					this.index = (this.index + 1) % this.samples.length;
					this.draw();
				}
			}
			return this.fps;
		}

		reset() {
			this.samples = new Array(160).fill(0);
			this.index = 0;
			this.frames = 0;
			this.acc = 0;
			this.last = performance.now();
			this.draw();
		}

		draw() {
			const ctx = this.ctx;
			const w = this.width;
			const h = this.height;
			ctx.clearRect(0, 0, w, h);

			const maxFps = 120;
			const top = 6;
			const bottom = h - 6;
			const mid = (top + bottom) / 2;

			ctx.strokeStyle = 'rgba(17, 22, 16, 0.16)';
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(0, bottom);
			ctx.lineTo(w, bottom);
			ctx.moveTo(0, mid);
			ctx.lineTo(w, mid);
			ctx.stroke();

			ctx.beginPath();
			for (let i = 0; i < this.samples.length; i++) {
				const value = this.samples[(this.index + i) % this.samples.length];
				const x = (i / (this.samples.length - 1)) * w;
				const y = bottom - Math.min(value, maxFps) / maxFps * (bottom - top);
				if (i === 0) ctx.moveTo(x, y);
				else ctx.lineTo(x, y);
			}
			ctx.strokeStyle = this.color;
			ctx.lineWidth = 2.5;
			ctx.stroke();
			ctx.lineTo(w, bottom);
			ctx.lineTo(0, bottom);
			ctx.closePath();
			ctx.fillStyle = this.color + '26';
			ctx.fill();
			ctx.fillStyle = 'rgba(17, 22, 16, 0.65)';
			ctx.font = `600 ${h < 46 ? 10 : 11}px Karla, sans-serif`;
			if (h >= 46) ctx.fillText('120', 5, 14);
			ctx.fillText('60', 5, mid + 4);
		}
	}

	window.Demo = { clamp, formatNumber, formatMs, FpsGraph };
}());
