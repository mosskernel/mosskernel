// The host: owns the program stack (shell at the bottom; hub, less or the panic on
// top), routes keyboard, mouse and touch to the foreground program, turns intents
// into actions, and paints frames.

import { Screen } from './grid/screen.js';
import { toHtml } from './grid/paint.js';
import { FileSystem } from './term/filesystem.js';
import { Shell } from './term/shell.js';
import { Pager } from './term/pager.js';
import { Panic } from './term/panic.js';
import { bootSteps } from './term/boot.js';
import { Hub } from './hub/hub.js';

const TAB_IDS = ['projects', 'blog', 'about'];

export class Host {
	constructor({ pre, input, hubData, termData, onTitle = () => {}, onSelect = () => {} }) {
		this.pre = pre;
		this.input = input;
		this.hubData = hubData;
		this.onTitle = onTitle;
		this.onSelect = onSelect;
		const fs = new FileSystem();
		fs.init(termData.tree, {});
		const entryIds = hubData.tabs.flatMap(t => t.entries.map(e => e.id));
		this.shell = new Shell({ fs, fortunes: termData.fortunes, projectIds: termData.projectIds, entryIds });
		this.stack = [this.shell];
		this.cols = 80;
		this.rows = 24;
		this.cellW = 8.4;
		this.cellH = 20;
		this.booting = null;
		this.exited = false;
		this.frame = 0;
		this._bind();
	}

	get top() {
		return this.stack[this.stack.length - 1];
	}

	// ── lifecycle ───────────────────────────────────────────

	start({ boot = false, initialId = null } = {}) {
		this.resize();
		if (boot) this._boot({ initialId });
		else {
			this.shell.print([{ type: 'motd' }, { type: 'spacer' }]);
			this.shell.echo('hub');
			this._pushHub(initialId);
		}
		this.input.focus({ preventScroll: true });
		this.draw();
	}

	_boot({ initialId = null, closed = false } = {}) {
		const steps = bootSteps({ closed });
		const play = st => (st.replaceLast ? this.shell.replaceLast(st.tokens) : this.shell.print(st.tokens));
		let i = 0;
		const next = () => {
			if (i >= steps.length) {
				this.booting = null;
				this._pushHub(initialId);
				this.draw();
				return;
			}
			const step = steps[i++];
			this.booting = setTimeout(() => {
				play(step);
				this.draw();
				next();
			}, step.delay);
		};
		this._skipBoot = () => {
			clearTimeout(this.booting);
			while (i < steps.length) play(steps[i++]);
			this.booting = null;
			this._pushHub(initialId);
			this.draw();
		};
		this.booting = true;
		next();
	}

	/** Start hub on a tab or entry (from buttons, links and the hash), wherever we are. */
	runHub(arg) {
		if (this.booting) this._skipBoot();
		if (this.exited) this._reboot(false);
		const hub = this.top instanceof Hub ? this.top : null;
		if (hub) {
			const result = hub.act(TAB_IDS.includes(arg) ? `tab:${arg}` : `entry:${arg}`);
			if (result === null) return;
		} else {
			this.stack.length = 1;
			this.shell.echo(arg ? `hub ${arg}` : 'hub');
			this._pushHub(arg);
		}
		this.onSelect(this.top.selectedId);
		this.draw();
	}

	_pushHub(arg) {
		const opts = TAB_IDS.includes(arg) ? { initialTab: arg } : { initialId: arg ?? undefined };
		this.stack.push(new Hub(this.hubData, opts));
		this._inputMode();
	}

	exit() {
		if (this.booting) this._skipBoot();
		this.exited = true;
		this.stack.length = 1;
		this.draw();
	}

	_reboot(withBoot = true) {
		this.exited = false;
		this.shell.clear();
		if (withBoot) this._boot({ closed: true });
		this.draw();
	}

	// ── intents ─────────────────────────────────────────────

	_handle(result) {
		if (result === null || result === undefined || result === false) return false;
		if (result !== true) this._intent(result);
		else this._inputMode();
		this.draw();
		return true;
	}

	_intent(it) {
		switch (it.type) {
			case 'quit':
				if (this.stack.length > 1) this.stack.pop();
				break;
			case 'hub':
				this._pushHub(it.arg);
				this.onSelect(this.top.selectedId);
				break;
			case 'pager':
				this.stack.push(new Pager(it.title, it.tokens));
				break;
			case 'panic':
				this.shell.clear();
				this.stack.push(new Panic({ uptime: () => performance.now() / 1000 }));
				break;
			case 'restore':
				this.stack.pop();
				this.shell.print([
					{ type: 'accent', text: 'filesystem journal replay complete.' },
					{ type: 'muted', text: 'session restored. command history preserved.' },
				]);
				break;
			case 'exit':
				this.exit();
				break;
			case 'open':
				window.open(it.href, '_blank', 'noopener');
				break;
			case 'select':
				this.onSelect(it.id);
				break;
		}
		this._inputMode();
	}

	// Only the shell (and hub's filter prompt) wants the on-screen keyboard.
	_inputMode() {
		this.input.inputMode = !this.exited && (this.top instanceof Shell || this.top.wantsKeyboard) ? 'text' : 'none';
	}

	// ── input ───────────────────────────────────────────────

	_bind() {
		const { input, pre } = this;

		input.addEventListener('keydown', e => {
			if (e.isComposing || e.key === 'Process' || e.key === 'Unidentified') return;
			const mods = { ctrl: e.ctrlKey, meta: e.metaKey, alt: e.altKey, shift: e.shiftKey };
			if (this.booting) {
				if (mods.ctrl || mods.meta || mods.alt || e.key === 'Tab') return;
				e.preventDefault();
				this._skipBoot();
				return;
			}
			if (this.exited) {
				if (mods.ctrl || mods.meta || mods.alt || e.key === 'Tab') return;
				e.preventDefault();
				this._reboot();
				return;
			}
			if (this._handle(this.top.key(e.key, mods))) e.preventDefault();
		});

		// Soft keyboards and IMEs deliver text here rather than through keydown.
		const takeText = () => {
			const text = input.value;
			input.value = '';
			if (!text || this.booting || this.exited) return;
			if (this.top instanceof Shell) this._handle(this.shell.insert(text));
			else for (const ch of text) this._handle(this.top.key(ch, {}));
		};
		input.addEventListener('input', e => { if (!e.isComposing) takeText(); });
		input.addEventListener('compositionend', takeText);

		pre.addEventListener('click', e => {
			const internal = e.target.closest('a[data-internal]');
			const act = e.target.closest('[data-act]');
			if (this.booting) this._skipBoot();
			else if (this.exited) this._reboot();
			else if (internal) {
				e.preventDefault();
				this.runHub(decodeURIComponent(internal.getAttribute('href').slice(1)));
			} else if (act && !e.target.closest('a[href^="http"], a[href^="mailto"]')) {
				this._handle(this.top.act(act.dataset.act));
			}
			if (!e.target.closest('a[href^="http"], a[href^="mailto"]')) this.input.focus({ preventScroll: true });
		});

		pre.addEventListener('wheel', e => {
			const { x, y } = this._cellAt(e);
			if (!this.booting && !this.exited && this.top.wheel(x, y, e.deltaY)) {
				e.preventDefault();
				this.draw();
			}
		}, { passive: false });

		let touchY = null;
		pre.addEventListener('touchstart', e => { touchY = e.touches[0].clientY; }, { passive: true });
		pre.addEventListener('touchmove', e => {
			if (touchY === null || this.booting || this.exited) return;
			const dy = touchY - e.touches[0].clientY;
			if (Math.abs(dy) < this.cellH) return;
			const { x, y } = this._cellAt(e.touches[0]);
			const steps = Math.trunc(dy / this.cellH);
			touchY -= steps * this.cellH;
			let handled = false;
			for (let i = 0; i < Math.abs(steps); i++) handled = this.top.wheel(x, y, Math.sign(steps) / 3) || handled;
			if (handled) {
				e.preventDefault();
				this.draw();
			}
		}, { passive: false });

		new ResizeObserver(() => this.resize()).observe(pre);
		document.fonts?.ready.then(() => this.resize());
	}

	_cellAt(e) {
		const r = this.pre.getBoundingClientRect();
		return { x: Math.floor((e.clientX - r.left) / this.cellW), y: Math.floor((e.clientY - r.top) / this.cellH) };
	}

	// ── drawing ─────────────────────────────────────────────

	resize() {
		const probe = document.createElement('span');
		probe.className = 'cell-probe';
		probe.textContent = 'M'.repeat(100);
		this.pre.appendChild(probe);
		const w = probe.getBoundingClientRect().width / 100;
		probe.remove();
		if (w > 0) this.cellW = w;
		this.pre.style.setProperty('--cell-w', `${this.cellW}px`);
		this.cellH = parseFloat(getComputedStyle(this.pre).lineHeight) || 20;
		this.cols = Math.max(1, Math.floor(this.pre.clientWidth / this.cellW));
		this.rows = Math.max(1, Math.floor(this.pre.clientHeight / this.cellH));
		this.draw();
	}

	draw() {
		if (this.frame) return;
		this.frame = requestAnimationFrame(() => {
			this.frame = 0;
			this._paint();
		});
	}

	_paint() {
		const screen = new Screen(this.cols, this.rows);
		if (this.exited) screen.put(0, 0, [{ t: '[process exited]', s: 'muted' }, { t: '  press any key or click to restart', s: 'muted' }]);
		else this.top.render(screen, { prompt: !this.booting });
		if (this.booting || this.exited) screen.cursor = null;
		this.pre.innerHTML = toHtml(screen);
		const title = this.exited ? null : this.top.title;
		this.onTitle(`twan@twankuipers: ${this.shell.cwd}${title ? ` — ${title}` : ''}`);
	}
}
