// less: a full-window pager over shell output tokens.

import { tokensToLines } from './lines.js';
import { textWidth } from '../grid/text.js';

export class Pager {
	constructor(title, tokens) {
		this.name = title;
		this.tokens = tokens;
		this.top = 0;
		this.page = 10;
		this.cache = { width: 0, lines: [] };
	}

	get title() {
		return 'less';
	}

	_lines(width) {
		if (this.cache.width !== width) this.cache = { width, lines: tokensToLines(this.tokens, width) };
		return this.cache.lines;
	}

	key(key, mods = {}) {
		if (mods.ctrl || mods.meta || mods.alt) return null;
		switch (key) {
			case 'j': case 'ArrowDown': case 'Enter': this.top += 1; return true;
			case 'k': case 'ArrowUp': this.top -= 1; return true;
			case ' ': case 'PageDown': case 'f': this.top += this.page; return true;
			case 'b': case 'PageUp': this.top -= this.page; return true;
			case 'g': case 'Home': this.top = 0; return true;
			case 'G': case 'End': this.top = Infinity; return true;
			case 'q': case 'Escape': return { type: 'quit' };
			default: return null;
		}
	}

	act(action) {
		return action === 'key:q' ? { type: 'quit' } : null;
	}

	wheel(x, y, delta) {
		this.top += Math.sign(delta) * 3;
		return true;
	}

	render(screen) {
		const { cols, rows } = screen;
		if (cols < 1 || rows < 2) return;
		const body = rows - 1;
		this.page = Math.max(1, body - 1);
		const lines = this._lines(cols);
		this.top = Math.max(0, Math.min(this.top, Math.max(0, lines.length - body)));
		for (let i = 0; i < body; i++) {
			const line = lines[this.top + i];
			screen.put(0, i, line ?? [{ t: '~', s: 'muted' }]);
		}
		const last = Math.min(lines.length, this.top + body);
		const status = ` ${this.name}  lines ${lines.length ? this.top + 1 : 0}-${last}/${lines.length}  (q to quit) `;
		const pad = Math.max(0, cols - textWidth(status));
		screen.put(0, rows - 1, [{ t: status + ' '.repeat(pad), s: 'rev', act: 'key:q' }]);
	}
}
