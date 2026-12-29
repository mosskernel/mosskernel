// A screen of character cells. Drawing outside the screen is clipped, never an error.
//
// Cell = { ch, s, href?, act?, wide?: true, cont?: true }  (cont = right half of a wide char)

import { charWidth } from './text.js';

const blank = () => ({ ch: ' ', s: '' });

export class Screen {
	constructor(cols, rows) {
		this.cols = Math.max(0, cols | 0);
		this.rows = Math.max(0, rows | 0);
		this.cells = Array.from({ length: this.rows }, () => Array.from({ length: this.cols }, blank));
		this.cursor = null;
	}

	_in(x, y) {
		return x >= 0 && y >= 0 && x < this.cols && y < this.rows;
	}

	// Set one cell, repairing any wide character it cuts in half.
	_set(x, y, cell) {
		if (!this._in(x, y)) return;
		const row = this.cells[y];
		const old = row[x];
		if (old.cont && x > 0) row[x - 1] = { ...row[x - 1], ch: ' ', wide: undefined };
		if (old.wide && x + 1 < this.cols) row[x + 1] = blank();
		row[x] = cell;
	}

	fill(x, y, w, h, ch = ' ', s = '') {
		for (let j = Math.max(0, y); j < Math.min(this.rows, y + h); j++) {
			for (let i = Math.max(0, x); i < Math.min(this.cols, x + w); i++) this._set(i, j, { ch, s });
		}
	}

	/** Draw runs from (x, y), at most maxW cells. Returns the x after the last cell. */
	put(x, y, runs, maxW = this.cols - x) {
		const limit = Math.min(this.cols, x + maxW);
		let last = null;
		for (const r of runs) {
			for (const ch of r.t) {
				if (ch === '\n') continue;
				const w = charWidth(ch);
				if (w === 0) {
					if (last) last.ch += ch;
					continue;
				}
				if (x + w > limit) {
					if (w === 2 && x < limit) this._set(x, y, { ch: ' ', s: r.s ?? '' });
					return limit;
				}
				const cell = { ch, s: r.s ?? '' };
				if (r.href) cell.href = r.href;
				if (r.act) cell.act = r.act;
				if (w === 2) cell.wide = true;
				if (x >= 0) {
					this._set(x, y, cell);
					if (w === 2) this._set(x + 1, y, { ch: '', s: cell.s, cont: true, href: r.href, act: r.act });
					last = this._in(x, y) ? cell : null;
				}
				x += w;
			}
		}
		return x;
	}

	/** Rounded box with optional title (top-left), footer (bottom-right) and scrollbar thumb. */
	box(x, y, w, h, opts = {}) {
		if (w < 2 || h < 2) return;
		const s = opts.s ?? 'muted';
		const r = x + w - 1;
		const b = y + h - 1;
		for (let i = x + 1; i < r; i++) {
			this._set(i, y, { ch: '─', s });
			this._set(i, b, { ch: '─', s });
		}
		for (let j = y + 1; j < b; j++) {
			this._set(x, j, { ch: '│', s });
			this._set(r, j, { ch: '│', s });
		}
		this._set(x, y, { ch: '╭', s });
		this._set(r, y, { ch: '╮', s });
		this._set(x, b, { ch: '╰', s });
		this._set(r, b, { ch: '╯', s });
		if (opts.title && w > 4) this.put(x + 2, y, [{ t: ' ', s }, ...opts.title, { t: ' ', s }], w - 3);
		if (opts.footer && w > 4) {
			const fw = opts.footer.reduce((n, run) => n + run.t.length, 0) + 2;
			this.put(Math.max(x + 2, r - fw), b, [{ t: ' ', s }, ...opts.footer, { t: ' ', s }], w - 3);
		}
		if (opts.thumb) {
			for (let j = 0; j < opts.thumb.len; j++) {
				const ty = y + 1 + opts.thumb.start + j;
				if (ty > y && ty < b) this._set(r, ty, { ch: '┃', s: 'moss' });
			}
		}
	}

	toText() {
		return this.cells.map(row => row.filter(c => !c.cont).map(c => c.ch).join('')).join('\n');
	}
}
