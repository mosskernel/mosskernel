// The kernel panic after `sudo rm -rf`: a full-window screen, restored by a button
// or (after a moment, so a stray key does not skip it) by any key.

import { wrapRuns } from '../grid/text.js';

const SCENARIOS = [
	{
		title: 'KERNEL PANIC - FILESYSTEM FAILURE',
		lines: [
			'EXT4-fs (nvme0n1p2): critical metadata corruption detected',
			'mount: cannot remount root filesystem (read-only)',
			'init: emergency mode entered; repair required',
		],
		hint: 'fsck required before reboot',
		reason: 'VFS: Unable to mount root fs on unknown-block(259,2)',
	},
	{
		title: 'KERNEL PANIC - REALITY BUFFER OVERFLOW',
		lines: [
			'rm: attempted to delete confidence; confidence not found',
			'scheduler: panic task promoted to CEO of bad decisions',
			'journalctl: 12,481 lines of "whoops" suppressed',
		],
		hint: 'advice: pretend this was part of a benchmark',
		reason: 'Attempted to kill init! exitcode=0x0000000b',
	},
	{
		title: 'KERNEL PANIC - OPERATOR ERROR: LEGENDARY',
		lines: [
			'sudo: bravery level exceeds safe operating limits',
			'filesystem: /dev/sanity detached unexpectedly',
			'recovery: loading backup from timeline where you typed "ls"',
		],
		hint: 'tip: aliases are cheaper than therapy',
		reason: 'Fatal exception in interrupt: human_exception_13',
	},
];

const KEY_DELAY = 800;

export class Panic {
	constructor({ rng = Math.random, now = () => Date.now(), uptime = () => 0 } = {}) {
		this.rng = rng;
		this.now = now;
		this.start = now();
		this.scenario = SCENARIOS[Math.floor(rng() * SCENARIOS.length)];
		this.details = this._details(uptime());
	}

	get title() {
		return 'panic';
	}

	_hex(n) {
		let out = '';
		for (let i = 0; i < n; i++) out += '0123456789abcdef'[Math.floor(this.rng() * 16)];
		return out;
	}

	_details(uptime) {
		const r = this.rng;
		const cpu = Math.floor(r() * 8);
		const pid = 1 + Math.floor(r() * 5000);
		const comm = ['systemd', 'kworker/0:1', 'bash', 'rm', 'swapper/0'][Math.floor(r() * 5)];
		const id = `${this._hex(8)}-${this._hex(4)}-${this._hex(4)}-${this._hex(12)}`;
		return [
			`CPU: ${cpu} PID: ${pid} Comm: ${comm} Not tainted 6.6.0-portfolio #1`,
			'Hardware name: Portfolio VM / Browser Hypervisor, BIOS 03/12/2026',
			`RIP: 0010:rm_rf+0x${this._hex(3)}/0x420`,
			'Call Trace:',
			` panic+0x${this._hex(2)}/0x2f0`,
			` __x64_sys_unlinkat+0x${this._hex(2)}/0x110`,
			` do_syscall_64+0x${this._hex(2)}/0xa0`,
			` entry_SYSCALL_64_after_hwframe+0x${this._hex(2)}/0x7a`,
			`Kernel panic - not syncing: ${this.scenario.reason}`,
			`Uptime: ${uptime.toFixed(3)}s  panic_id=${id}`,
			'---[ end Kernel panic ]---',
		];
	}

	key(key, mods = {}) {
		if (mods.ctrl || mods.meta || mods.alt) return null;
		return this.now() - this.start >= KEY_DELAY ? { type: 'restore' } : true;
	}

	act(action) {
		return action === 'btn:restore' ? { type: 'restore' } : null;
	}

	wheel() {
		return false;
	}

	render(screen) {
		const { cols, rows } = screen;
		const p = this.scenario;
		const runs = [
			[{ t: p.title, s: 'redstone b' }],
			...p.lines.map(t => [{ t, s: 'redstone' }]),
			...this.details.map(t => [{ t, s: 'redstone' }]),
			[{ t: p.hint, s: 'muted' }],
			[],
		];
		const lines = runs.flatMap(r => (r.length ? wrapRuns(r, cols) : [[]]));
		lines.push([{ t: '[ restore filesystem ]', s: 'redstone b', act: 'btn:restore' }]);
		const start = Math.max(0, lines.length - rows);
		lines.slice(start).forEach((l, i) => screen.put(0, i, l));
	}
}
