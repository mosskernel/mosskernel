// hub: the TUI over the site content. A program in the terminal: it draws onto a
// Screen and answers keys, clicks and wheel events with intents for the host.
//
// Intent = { type: 'quit' } | { type: 'open', href } | { type: 'select', id }
// key()/act() return an intent, true (handled, redraw) or null (not ours).

import { blocksToLines, charWidth, textWidth, wrapRuns } from '../grid/text.js';

const WIDE_MIN = 90;
// Rows needed for empty lines between the sections, and also inside the panes.
const GAP_MIN = 18;
const PAD_MIN = 22;
const LIST_W = 36;
const PANE_GAP = 1;

const runsWidth = runs => runs.reduce((n, r) => n + textWidth(r.t), 0);

/** Cut text to `w` cells, ending in '…' when shortened. */
function truncate(text, w) {
	if (textWidth(text) <= w) return text;
	if (w <= 0) return '';
	let out = '';
	let n = 0;
	for (const ch of text) {
		const cw = charWidth(ch);
		if (n + cw > w - 1) break;
		out += ch;
		n += cw;
	}
	return out + '…';
}

/** left + gap + right, right-aligned in `w` cells; right is dropped if it does not fit. */
function spread(left, right, w, s = '') {
	const lw = runsWidth(left);
	const rw = runsWidth(right);
	if (lw + 1 + rw > w) return left;
	return [...left, { t: ' '.repeat(w - lw - rw), s }, ...right];
}

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// Internal links (#id) become clickable acts that select the entry.
const internalToAct = line => line.map(r => (r.href?.startsWith('#') ? { t: r.t, s: r.s, act: `entry:${r.href.slice(1)}` } : r));

const COLOURS = ['text', 'muted', 'subtle', 'redstone', 'glowberry', 'core', 'lapis', 'prismarine', 'moss', 'amethyst'];

// Preview prose is subtle, emphasis is bright text; runs with their own colour keep it.
function prose(line) {
	return line.map(r => {
		const tokens = (r.s ?? '').split(' ').filter(Boolean);
		if (tokens.some(t => COLOURS.includes(t) || t === 'code')) return r;
		return { ...r, s: [...tokens, tokens.includes('b') ? 'text' : 'subtle'].join(' ') };
	});
}

// "label  value" meta lines wrap with the value hanging under itself.
function metaLines(runs, width) {
	const label = runs[0];
	if (runs.length > 1 && /^\S+\s+$/.test(label.t) && textWidth(label.t) < width / 2) {
		const w = textWidth(label.t);
		return wrapRuns(runs.slice(1), width - w).map((l, i) => [i ? { t: ' '.repeat(w) } : label, ...l]);
	}
	return wrapRuns(runs, width);
}

const HELP = [
	['j k ↓ ↑', 'move / scroll'],
	['enter l →', 'open preview'],
	['h ← esc', 'back to the list'],
	['1 2 3', 'switch tab'],
	['g G', 'top / bottom'],
	['space b', 'page down / up'],
	['/', 'filter the list'],
	['o', 'open live site or repo'],
	['?', 'this help'],
	['q', 'quit to the shell'],
];

export class Hub {
	constructor(data, { initialId, initialTab } = {}) {
		this.data = data;
		this.title = 'hub';
		this.tab = 0;
		this.sel = 0;
		this.focus = 'list';
		this.filter = '';
		this.filtering = false;
		this.help = false;
		this.scroll = new Map();
		this.listTop = 0;
		this.cache = new Map();
		this.page = 10; // preview body height of the last render
		this.wide = true;
		this.padX = 2; // empty cells and lines inside a pane's border
		this.padY = 1;

		const tabIdx = data.tabs.findIndex(t => t.id === initialTab);
		if (tabIdx >= 0) this.tab = tabIdx;
		if (initialId) {
			data.tabs.forEach((t, ti) => {
				const ei = t.entries.findIndex(e => e.id === initialId);
				if (ei >= 0) {
					this.tab = ti;
					this.sel = ei;
					this.openOnNarrow = true; // a deep link shows the entry; wide screens already do
				}
			});
		}
	}

	// ── state ───────────────────────────────────────────────

	get entries() {
		const all = this.data.tabs[this.tab]?.entries ?? [];
		if (!this.filter) return all;
		const f = this.filter.toLowerCase();
		return all.filter(e => e.title.toLowerCase().includes(f));
	}

	get entry() {
		return this.entries[this.sel] ?? null;
	}

	/** Phones only show their keyboard when hub needs typed text. */
	get wantsKeyboard() {
		return this.filtering;
	}

	get selectedId() {
		return this.entry?.id ?? null;
	}

	_select(i) {
		const before = this.selectedId;
		this.sel = clamp(i, 0, Math.max(0, this.entries.length - 1));
		const id = this.selectedId;
		return id && id !== before ? { type: 'select', id } : true;
	}

	_setTab(i) {
		this.tab = clamp(i, 0, this.data.tabs.length - 1);
		this.filter = '';
		this.filtering = false;
		this.focus = 'list';
		this.sel = 0;
		this.listTop = 0;
		return this.selectedId ? { type: 'select', id: this.selectedId } : true;
	}

	_scrollBy(n) {
		const id = this.selectedId;
		if (!id) return true;
		this.scroll.set(id, Math.max(0, (this.scroll.get(id) ?? 0) + n));
		return true;
	}

	// ── input ───────────────────────────────────────────────

	key(key, mods = {}) {
		if (mods.meta || mods.alt) return null;
		if (mods.ctrl) {
			if (key === 'd') return this.focus === 'preview' ? this._scrollBy(this.page) : this._select(this.sel + this.page);
			if (key === 'u') return this.focus === 'preview' ? this._scrollBy(-this.page) : this._select(this.sel - this.page);
			return null;
		}
		if (key === 'Tab') return null;

		if (this.help) {
			this.help = false;
			return true;
		}

		if (this.filtering) return this._filterKey(key);

		const list = this.focus === 'list';
		switch (key) {
			case 'j': case 'ArrowDown':
				return list ? this._select(this.sel + 1) : this._scrollBy(1);
			case 'k': case 'ArrowUp':
				return list ? this._select(this.sel - 1) : this._scrollBy(-1);
			case 'l': case 'ArrowRight': case 'Enter':
				if (this.entry) this.focus = 'preview';
				return true;
			case 'h': case 'ArrowLeft': case 'Escape':
				if (!list) this.focus = 'list';
				else if (this.filter) {
					const id = this.selectedId; // read before clearing: sel indexes the filtered list
					this.filter = '';
					this.sel = Math.max(0, this.entries.findIndex(e => e.id === id));
					return this.selectedId !== id ? { type: 'select', id: this.selectedId } : true;
				}
				return true;
			case '1': case '2': case '3':
				return this._setTab(Number(key) - 1);
			case 'g':
				if (list) return this._select(0);
				this.scroll.set(this.selectedId, 0);
				return true;
			case 'G':
				if (list) return this._select(this.entries.length - 1);
				return this._scrollBy(Infinity);
			case ' ': case 'PageDown':
				return list ? this._select(this.sel + this.page) : this._scrollBy(this.page);
			case 'b': case 'PageUp':
				return list ? this._select(this.sel - this.page) : this._scrollBy(-this.page);
			case '/':
				this.filtering = true;
				this.filter = '';
				this.focus = 'list';
				return true;
			case 'o':
				return this.entry?.openUrl ? { type: 'open', href: this.entry.openUrl } : true;
			case '?':
				this.help = true;
				return true;
			case 'q':
				return { type: 'quit' };
			default:
				return null;
		}
	}

	_filterKey(key) {
		const id = this.selectedId;
		if (key === 'Enter') {
			this.filtering = false;
			return true;
		}
		if (key === 'Escape') {
			this.filtering = false;
			this.filter = '';
			const i = this.entries.findIndex(e => e.id === id);
			return this._select(i < 0 ? 0 : i);
		}
		if (key === 'ArrowDown') return this._select(this.sel + 1);
		if (key === 'ArrowUp') return this._select(this.sel - 1);
		if (key === 'Backspace') this.filter = this.filter.slice(0, -1);
		else if ([...key].length === 1) this.filter += key;
		else return null;
		this.sel = 0;
		this.listTop = 0;
		return this.selectedId && this.selectedId !== id ? { type: 'select', id: this.selectedId } : true;
	}

	act(action) {
		const [kind, arg] = [action.slice(0, action.indexOf(':')), action.slice(action.indexOf(':') + 1)];
		if (action === 'back') {
			this.focus = 'list';
			return true;
		}
		if (kind === 'tab') {
			const i = this.data.tabs.findIndex(t => t.id === arg);
			return i < 0 ? null : this._setTab(i);
		}
		if (kind === 'key') return this.key(arg, {});
		if (kind === 'entry') {
			let i = this.entries.findIndex(e => e.id === arg);
			if (i < 0) {
				const ti = this.data.tabs.findIndex(t => t.entries.some(e => e.id === arg));
				if (ti < 0) return null;
				this._setTab(ti);
				i = this.entries.findIndex(e => e.id === arg);
			}
			this.help = false;
			const result = this._select(i);
			if (!this.wide) this.focus = 'preview';
			return result === true ? { type: 'select', id: arg } : result;
		}
		return null;
	}

	wheel(x, y, delta) {
		if (!this.entry) return false;
		const overPreview = this.wide ? x >= LIST_W : this.focus === 'preview';
		if (!overPreview) return false;
		this._scrollBy(Math.sign(delta) * 3);
		return true;
	}

	// ── drawing ─────────────────────────────────────────────

	render(screen) {
		const { cols, rows } = screen;
		if (cols < 20 || rows < 6) {
			const msg = 'window too small';
			screen.put(Math.max(0, (cols - msg.length) >> 1), rows >> 1, [{ t: msg, s: 'muted' }]);
			return;
		}
		this.wide = cols >= WIDE_MIN;
		if (this.openOnNarrow) {
			if (!this.wide && this.entry) this.focus = 'preview';
			this.openOnNarrow = false;
		}
		const gap = rows >= GAP_MIN ? 1 : 0;
		this.padX = this.wide ? 2 : 1;
		this.padY = rows >= PAD_MIN ? 1 : 0;
		this._header(screen, 0);
		this._tabs(screen, 1);
		const y = 2 + gap;
		const h = rows - y - 1 - gap;
		if (this.wide) {
			this._list(screen, 0, y, LIST_W, h);
			this._preview(screen, LIST_W + PANE_GAP, y, cols - LIST_W - PANE_GAP, h);
		} else if (this.focus === 'preview' && this.entry) {
			this._preview(screen, 0, y, cols, h);
		} else {
			this._list(screen, 0, y, cols, h);
		}
		this._keybar(screen, rows - 1);
		if (this.help) this._help(screen, y, h);
	}

	_header(screen, y) {
		const { name, intro, status } = this.data.site;
		const cols = screen.cols;
		const nameRun = { t: name, s: 'core b' };
		const intro_ = [nameRun, { t: '  ' + intro, s: 'subtle' }];
		const status_ = [{ t: status + ' ', s: 'muted' }];
		// name + intro + status, else name + intro, else name + status, else the name
		const fits = runs => runsWidth(runs) <= cols;
		const both = spread(intro_, status_, cols);
		const line = both.length > intro_.length ? both
			: fits(intro_) ? intro_
				: spread([nameRun], status_, cols).length > 1 ? spread([nameRun], status_, cols) : [nameRun];
		screen.put(0, y, line);
	}

	_tabs(screen, y) {
		const tabs = this.data.tabs.flatMap((t, i) => (i === this.tab
			? [{ t: ` ${i + 1} ${t.label} `, s: 'tabsel', act: `tab:${t.id}` }, { t: '  ' }]
			: [{ t: ` ${i + 1} ${t.label} `, s: 'muted', act: `tab:${t.id}` }, { t: '  ' }]));
		const links = this.data.site.links.flatMap((l, i) => [
			...(i ? [{ t: ' · ', s: 'muted' }] : []),
			{ t: l.label, s: 'lapis u', href: l.href },
		]);
		screen.put(0, y, spread(tabs, [...links, { t: ' ' }], screen.cols));
	}

	_list(screen, x, y, w, h) {
		const entries = this.entries;
		const { padX, padY } = this;
		const inner = h - 2 - 2 * padY;
		const iw = w - 2;
		const label = this.data.tabs[this.tab].label;
		const focused = this.focus === 'list';
		if (inner > 0) {
			if (this.sel < this.listTop) this.listTop = this.sel;
			if (this.sel >= this.listTop + inner) this.listTop = this.sel - inner + 1;
			this.listTop = clamp(this.listTop, 0, Math.max(0, entries.length - inner));
		}
		const footer = entries.length > inner && inner > 0 ? [{ t: `${this.sel + 1}/${entries.length}`, s: 'muted' }] : undefined;
		screen.box(x, y, w, h, { title: [{ t: label, s: 'core b' }], s: focused ? 'moss' : 'muted', footer });

		if (!entries.length && inner > 0) {
			screen.put(x + 1 + padX, y + 1 + padY, [{ t: this.filter ? 'no matches' : 'nothing here yet', s: 'muted' }], iw - 2 * padX);
		}
		for (let i = 0; i < inner; i++) {
			const e = entries[this.listTop + i];
			if (!e) break;
			const selected = this.listTop + i === this.sel;
			const rowStyle = selected ? (focused ? 'sel' : 'tabsel') : null;
			const left = e.left ? [{ t: e.left.t + '  ', s: rowStyle ?? e.left.s }] : [];
			const right = e.right ? [{ t: e.right.t + ' '.repeat(padX), s: rowStyle ?? e.right.s }] : [];
			const room = iw - padX - runsWidth(left) - runsWidth(right) - (right.length ? 1 : padX);
			const title = { t: truncate(e.title, Math.max(0, room)), s: rowStyle ?? 'subtle' };
			const runs = spread([{ t: ' '.repeat(padX), s: rowStyle ?? '' }, ...left, title], right, iw, rowStyle ?? '');
			const row = runsWidth(runs) < iw ? [...runs, { t: ' '.repeat(iw - runsWidth(runs)), s: rowStyle ?? '' }] : runs;
			screen.put(x + 1, y + 1 + padY + i, row.map(r => ({ ...r, act: `entry:${e.id}` })), iw);
		}
	}

	_lines(entry, width) {
		const key = `${entry.id}:${width}`;
		if (!this.cache.has(key)) {
			const lines = [];
			for (const m of entry.meta) lines.push(...(m.length ? metaLines(m, width) : [[]]));
			if (entry.meta.length) lines.push([]);
			lines.push(...blocksToLines(entry.body, width).map(prose));
			if (entry.links.length) {
				lines.push([]);
				const runs = entry.links.flatMap((l, i) => [
					{ t: (i ? '    ' : '') + '→ ', s: 'muted' },
					{ t: l.label, s: 'lapis u', href: l.href },
				]);
				lines.push(...wrapRuns(runs, width));
			}
			this.cache.set(key, lines.map(internalToAct));
		}
		return this.cache.get(key);
	}

	_preview(screen, x, y, w, h) {
		const e = this.entry;
		const focused = this.focus === 'preview';
		const titleStyle = e?.tab === 'projects' ? 'glowberry b' : 'core b';
		const title = [];
		if (!this.wide) title.push({ t: '‹ back', s: 'lapis', act: 'back' }, { t: '  ', s: 'muted' });
		if (e) title.push({ t: e.title, s: titleStyle });
		const { padX, padY } = this;
		const track = h - 2; // the scrollbar runs the full height of the border
		const inner = track - 2 * padY;
		const cw = w - 2 - 2 * padX;
		if (!e || inner <= 0 || cw <= 0) {
			screen.box(x, y, w, h, { title, s: focused ? 'moss' : 'muted' });
			return;
		}
		this.page = Math.max(1, inner - 1);
		const lines = this._lines(e, cw);
		const max = Math.max(0, lines.length - inner);
		const top = clamp(this.scroll.get(e.id) ?? 0, 0, max);
		this.scroll.set(e.id, top);
		let thumb, footer;
		if (max > 0) {
			const len = Math.max(1, Math.round((track * inner) / lines.length));
			thumb = { start: Math.round((top / max) * (track - len)), len };
			const pages = Math.ceil(lines.length / inner);
			const page = top >= max ? pages : Math.floor(top / inner) + 1;
			footer = [{ t: `${page}/${pages}`, s: 'muted' }];
		}
		screen.box(x, y, w, h, { title, s: focused ? 'moss' : 'muted', thumb, footer });
		for (let i = 0; i < inner; i++) {
			const line = lines[top + i];
			if (line) screen.put(x + 1 + padX, y + 1 + padY + i, line, cw);
		}
	}

	_keybar(screen, y) {
		// The label shown for a key, and the key a tap on the hint sends.
		const KEY_FOR = { 'j/k': 'j', enter: 'Enter', '1-3': '1' };
		const hint = (k, label) => {
			const act = `key:${KEY_FOR[k] ?? k}`;
			return [{ t: k, s: 'glowberry', act }, { t: ` ${label}${this.wide ? '    ' : '  '}`, s: 'muted', act }];
		};
		const badge = [{ t: ' hub ', s: 'rev' }];
		let left;
		if (this.filtering) {
			left = [{ t: '/' + this.filter, s: 'text' }, { t: ' ', s: 'cursor' }, { t: '   enter keep  esc clear', s: 'muted' }];
		} else {
			const hints = this.focus === 'preview' && !this.wide
				? [['j/k', 'scroll'], ['h', 'back'], ['o', 'open'], ['?', 'help'], ['q', 'quit']]
				: [['j/k', 'move'], ['enter', 'open'], ['1-3', 'tabs'], ['/', 'search'], ['o', 'open link'], ['?', 'help'], ['q', 'quit']];
			if (this.data.tabs[this.tab].id !== 'projects') hints.splice(hints.findIndex(([k]) => k === 'o'), 1);
			const quit = hints.pop();
			const room = screen.cols - runsWidth(badge) - 1;
			while (hints.length && runsWidth([...hints, quit].flatMap(([k, l]) => hint(k, l))) > room) hints.pop();
			left = [...hints, quit].flatMap(([k, l]) => hint(k, l));
			if (this.filter) left.unshift({ t: '/' + this.filter + '  ', s: 'text' });
		}
		screen.put(0, y, spread(left, badge, screen.cols));
	}

	_help(screen, y, h) {
		const { padX } = this;
		const w = Math.min(48, screen.cols - 4);
		const padY = h >= HELP.length + 4 ? this.padY : 0;
		const bh = Math.min(HELP.length + 2 + 2 * padY, h);
		const x = (screen.cols - w) >> 1;
		const top = y + Math.max(0, (h - bh) >> 1);
		screen.fill(x, top, w, bh);
		screen.box(x, top, w, bh, { title: [{ t: 'keys', s: 'core b' }], s: 'moss', footer: [{ t: 'any key closes', s: 'muted' }] });
		HELP.slice(0, bh - 2 - 2 * padY).forEach(([k, label], i) => {
			screen.put(x + 1 + padX, top + 1 + padY + i, [{ t: k.padEnd(12), s: 'glowberry' }, { t: label, s: 'subtle' }], w - 2 - 2 * padX);
		});
	}
}
