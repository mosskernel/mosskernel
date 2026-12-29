// The shell: a scrollback and a prompt, drawn on the grid. Commands come from
// commands.js; special tokens become intents for the host.
//
// key()/act() return an intent, true (handled, redraw) or null (not ours).

import { buildCommands } from './commands.js';
import { tokensToLines } from './lines.js';
import { charWidth } from '../grid/text.js';

const MAX_ITEMS = 1000;

export const prompt = cwd => [
	{ t: 'twan@twankuipers', s: 'moss' },
	{ t: ':', s: 'muted' },
	{ t: cwd, s: 'core' },
	{ t: '$ ', s: 'muted' },
];

function parseArgs(raw) {
	const args = [];
	let current = '';
	let inQuote = false;
	for (const ch of raw) {
		if (ch === '"') { inQuote = !inQuote; continue; }
		if (ch === ' ' && !inQuote) {
			if (current) { args.push(current); current = ''; }
		} else current += ch;
	}
	if (current) args.push(current);
	return args;
}

export class Shell {
	constructor({ fs, fortunes = [], projectIds = [], entryIds = [] }) {
		this.fs = fs;
		this.commands = buildCommands(fs, { fortunes, projectIds, entryIds });
		this.items = []; // output tokens, one per item
		this.input = '';
		this.pos = 0; // cursor index into [...input]
		this.history = [];
		this.histIdx = -1;
		this.pending = '';
		this.offset = 0; // lines scrolled up from the bottom
		this.cache = { width: 0, lines: [], count: 0 };
	}

	get title() {
		return null;
	}

	get cwd() {
		return this.fs.displayCwd();
	}

	// ── output ──────────────────────────────────────────────

	print(tokens) {
		this.items.push(...tokens);
		if (this.items.length > MAX_ITEMS) {
			this.items.splice(0, this.items.length - MAX_ITEMS);
			this.cache = { width: 0, lines: [], count: 0 };
		}
		this.offset = 0;
	}

	/** Swap the last output item (boot's animated dots). */
	replaceLast(tokens) {
		this.items.pop();
		this.cache.count = Math.min(this.cache.count, this.items.length);
		this.cache.width = null;
		this.print(tokens);
	}

	echo(text) {
		this.print([{ type: 'runs', runs: [...prompt(this.cwd), { t: text }] }]);
	}

	clear() {
		this.items = [];
		this.cache = { width: 0, lines: [], count: 0 };
		this.offset = 0;
	}

	// ── input ───────────────────────────────────────────────

	_chars() {
		return [...this.input];
	}

	_setInput(text) {
		this.input = text;
		this.pos = [...text].length;
	}

	insert(text) {
		const chars = this._chars();
		const add = [...text.replace(/[\r\n]+/g, ' ')];
		chars.splice(this.pos, 0, ...add);
		this.input = chars.join('');
		this.pos += add.length;
		this.offset = 0;
		return true;
	}

	key(key, mods = {}) {
		if (mods.meta || mods.alt) return null;
		if (mods.ctrl) {
			switch (key) {
				case 'c':
					this.echo(this.input + '^C');
					this._setInput('');
					return true;
				case 'l':
					this.clear();
					return true;
				case 'u':
					this._setInput('');
					return true;
				case 'd':
					if (!this.input) return { type: 'exit' };
					return this.key('Delete');
				default:
					return null;
			}
		}
		const chars = this._chars();
		switch (key) {
			case 'Enter': return this.execute(this.input);
			case 'Tab':
				if (!this.input.trim()) return null;
				this._complete();
				return true;
			case 'Backspace':
				if (this.pos > 0) {
					chars.splice(this.pos - 1, 1);
					this.input = chars.join('');
					this.pos--;
				}
				return true;
			case 'Delete':
				chars.splice(this.pos, 1);
				this.input = chars.join('');
				return true;
			case 'ArrowLeft': this.pos = Math.max(0, this.pos - 1); return true;
			case 'ArrowRight': this.pos = Math.min(chars.length, this.pos + 1); return true;
			case 'Home': this.pos = 0; return true;
			case 'End': this.pos = chars.length; return true;
			case 'ArrowUp':
				if (!this.history.length) return true;
				if (this.histIdx === -1) this.pending = this.input;
				this.histIdx = Math.min(this.histIdx + 1, this.history.length - 1);
				this._setInput(this.history[this.histIdx]);
				return true;
			case 'ArrowDown':
				if (this.histIdx === -1) return true;
				this.histIdx--;
				this._setInput(this.histIdx === -1 ? this.pending : this.history[this.histIdx]);
				return true;
			case 'PageUp': this.offset += 10; return true;
			case 'PageDown': this.offset = Math.max(0, this.offset - 10); return true;
			default:
				if ([...key].length === 1) return this.insert(key);
				return null;
		}
	}

	act() {
		return null;
	}

	wheel(x, y, delta) {
		this.offset = Math.max(0, this.offset - Math.sign(delta) * 3);
		return true;
	}

	execute(raw) {
		this.echo(raw);
		this._setInput('');
		this.histIdx = -1;
		const trimmed = raw.trim();
		if (!trimmed) return true;
		if (this.history[0] !== trimmed) this.history.unshift(trimmed);

		const [cmd, ...args] = parseArgs(trimmed);
		const fn = Object.hasOwn(this.commands, cmd) ? this.commands[cmd] : null;
		if (!fn) {
			this.print([{ type: 'error', text: `command not found: ${cmd}` }, { type: 'muted', text: "  type 'help' for commands, or 'hub' to browse" }]);
			return true;
		}
		const out = [];
		for (const tok of fn(args)) {
			switch (tok.type) {
				case 'clear': this.clear(); break;
				case 'enter-less': return { type: 'pager', title: tok.path, tokens: tok.tokens };
				case 'kernel-panic': return { type: 'panic' };
				case 'exit': return { type: 'exit' };
				case 'hub': return { type: 'hub', arg: tok.arg };
				default: out.push(tok);
			}
		}
		if (out.length) this.print(out);
		return true;
	}

	// ── completion ──────────────────────────────────────────

	_complete() {
		const value = this.input;
		const parts = parseArgs(value);
		if (parts.length === 1 && !value.endsWith(' ')) {
			const matches = Object.keys(this.commands).filter(c => c.startsWith(parts[0]));
			if (matches.length === 1) this._setInput(matches[0] + ' ');
			else if (matches.length > 1) {
				this.echo(value);
				this.print([{ type: 'ls-grid', entries: matches.map(name => ({ name, type: 'file' })) }]);
			}
			return;
		}
		const partial = value.endsWith(' ') ? '' : parts[parts.length - 1];
		const completions = this.fs.getCompletions(partial);
		if (completions.length === 1) {
			const head = value.endsWith(' ') ? value : value.slice(0, value.lastIndexOf(partial));
			this._setInput(head + completions[0].completion);
		} else if (completions.length > 1) {
			this.echo(value);
			this.print([{ type: 'ls-grid', entries: completions.map(c => ({ name: c.completion.replace(/\/$/, ''), type: c.isDir ? 'dir' : 'file' })) }]);
		}
	}

	_ghost() {
		if (!this.input || this.pos !== this._chars().length) return '';
		const parts = parseArgs(this.input);
		if (parts.length !== 1 || this.input.endsWith(' ')) return '';
		const matches = Object.keys(this.commands).filter(c => c.startsWith(parts[0]));
		return matches.length === 1 && matches[0] !== parts[0] ? matches[0].slice(parts[0].length) : '';
	}

	// ── drawing ─────────────────────────────────────────────

	_lines(width) {
		const c = this.cache;
		if (c.width !== width || c.count > this.items.length) {
			c.width = width;
			c.lines = [];
			c.count = 0;
		}
		if (c.count < this.items.length) {
			c.lines.push(...tokensToLines(this.items.slice(c.count), width));
			c.count = this.items.length;
		}
		return c.lines;
	}

	/** The prompt and input, hard-wrapped; returns lines and the cursor position in them. */
	_promptLines(width) {
		const cells = [];
		for (const r of prompt(this.cwd)) for (const ch of r.t) cells.push({ ch, s: r.s });
		const start = cells.length;
		for (const ch of this._chars()) cells.push({ ch, s: 'text' });
		for (const ch of this._ghost()) cells.push({ ch, s: 'muted' });
		const lines = [[]];
		let x = 0;
		let cursor = null;
		const cursorIdx = start + this.pos;
		cells.forEach((c, i) => {
			const w = charWidth(c.ch);
			if (x + w > width) { lines.push([]); x = 0; }
			if (i === cursorIdx) cursor = { x, y: lines.length - 1 };
			lines[lines.length - 1].push({ t: c.ch, s: c.s });
			x += w;
		});
		if (!cursor) {
			if (x >= width) { lines.push([]); x = 0; }
			cursor = { x, y: lines.length - 1 };
		}
		return { lines, cursor };
	}

	/** Draw the scrollback and, unless `prompt` is false (during boot), the prompt. */
	render(screen, { prompt = true } = {}) {
		const { cols, rows } = screen;
		if (cols < 1 || rows < 1) return;
		const out = this._lines(cols);
		const { lines: promptLines, cursor } = prompt ? this._promptLines(cols) : { lines: [], cursor: null };
		const all = [...out, ...promptLines];
		this.offset = Math.min(this.offset, Math.max(0, all.length - rows));
		const end = all.length - this.offset;
		const start = Math.max(0, end - rows);
		for (let i = start; i < end; i++) screen.put(0, i - start, all[i]);
		if (!cursor) return;
		const cy = out.length + cursor.y - start;
		if (cy >= 0 && cy < rows && cursor.x < cols) screen.cursor = { x: cursor.x, y: cy };
	}
}
