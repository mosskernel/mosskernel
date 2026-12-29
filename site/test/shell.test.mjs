import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../lib/content.mjs';
import { buildTerminalData } from '../lib/terminal-data.mjs';
import { FileSystem } from '../src/js/term/filesystem.js';
import { Shell } from '../src/js/term/shell.js';
import { tokensToLines } from '../src/js/term/lines.js';
import { bootSteps } from '../src/js/term/boot.js';
import { Screen } from '../src/js/grid/screen.js';
import { textWidth } from '../src/js/grid/text.js';

const FIXTURES = fileURLToPath(new URL('./fixtures/content', import.meta.url));
const term = buildTerminalData(await loadContent(FIXTURES));
const K = {};

function shell() {
	const fs = new FileSystem();
	fs.init(structuredClone(term.tree), {});
	return new Shell({ fs, fortunes: term.fortunes, projectIds: term.projectIds });
}
function type(sh, text) {
	let last;
	for (const ch of text) last = sh.key(ch, K);
	return last;
}
function run(sh, cmd) {
	type(sh, cmd);
	return sh.key('Enter', K);
}
const screenText = (sh, cols = 80, rows = 24) => {
	const s = new Screen(cols, rows);
	sh.render(s);
	return s;
};

test('typing and Enter runs a command', () => {
	const sh = shell();
	assert.equal(run(sh, 'pwd'), true);
	assert.ok(screenText(sh).toText().includes('/home/user'));
	assert.ok(screenText(sh).toText().includes('twan@twankuipers:~$ pwd'));
});

test('unknown command', () => {
	const sh = shell();
	run(sh, 'frobnicate');
	assert.ok(screenText(sh).toText().includes('command not found: frobnicate'));
});

test('history', () => {
	const sh = shell();
	run(sh, 'pwd');
	sh.key('ArrowUp', K);
	assert.equal(sh.input, 'pwd');
	sh.key('ArrowDown', K);
	assert.equal(sh.input, '');
});

test('editing keys', () => {
	const sh = shell();
	type(sh, 'abd');
	sh.key('ArrowLeft', K);
	sh.key('c', K);
	assert.equal(sh.input, 'abcd');
	sh.key('Home', K);
	sh.key('Delete', K);
	assert.equal(sh.input, 'bcd');
	sh.key('End', K);
	sh.key('Backspace', K);
	assert.equal(sh.input, 'bc');
	sh.insert('xy');
	assert.equal(sh.input, 'bcxy');
});

test('Tab on empty input is not handled; completes a path otherwise', () => {
	const sh = shell();
	assert.equal(sh.key('Tab', K), null);
	type(sh, 'cat ab');
	assert.equal(sh.key('Tab', K), true);
	assert.equal(sh.input, 'cat about.md');
});

test('browser shortcuts are not handled; ctrl+l clears, ctrl+c cancels', () => {
	const sh = shell();
	assert.equal(sh.key('r', { ctrl: true }), null);
	assert.equal(sh.key('t', { meta: true }), null);
	run(sh, 'pwd');
	assert.equal(sh.key('l', { ctrl: true }), true);
	assert.ok(!screenText(sh).toText().includes('/home/user'));
	type(sh, 'abc');
	sh.key('c', { ctrl: true });
	assert.equal(sh.input, '');
	assert.ok(screenText(sh).toText().includes('abc^C'));
});

test('hub and open commands', () => {
	const sh = shell();
	assert.deepEqual(run(sh, 'hub blog'), { type: 'hub', arg: 'blog' });
	assert.deepEqual(run(sh, 'hub'), { type: 'hub', arg: undefined });
	assert.deepEqual(run(sh, 'open alpha'), { type: 'hub', arg: 'alpha' });
	assert.equal(run(sh, 'hub nope'), true);
	assert.ok(screenText(sh).toText().includes('hub: no such tab or entry: nope'));
});

test('less, exit and sudo rm -rf', () => {
	const sh = shell();
	const less = run(sh, 'less about.md');
	assert.equal(less.type, 'pager');
	assert.equal(less.title, 'about.md');
	assert.ok(Array.isArray(less.tokens));
	assert.deepEqual(run(sh, 'exit'), { type: 'exit' });
	assert.deepEqual(run(sh, 'sudo rm -rf /'), { type: 'panic' });
});

test('cat of markdown renders blocks, not syntax', () => {
	const sh = shell();
	run(sh, 'cat about.md');
	const text = screenText(sh).toText();
	assert.ok(text.includes('Hello.'));
	assert.ok(!text.includes('# whoami'));
});

test('rows never exceed cols and the cursor is placed', () => {
	const sh = shell();
	run(sh, 'cat projects/alpha/README.md');
	run(sh, 'ls');
	type(sh, 'x'.repeat(100));
	const s = screenText(sh, 40, 12);
	for (const row of s.toText().split('\n')) assert.equal(textWidth(row), 40, row);
	assert.ok(s.cursor);
});

test('tokensToLines covers every token type within the width', () => {
	const tokens = [
		{ type: 'text', text: 'hello world' }, { type: 'muted', text: 'm' }, { type: 'accent', text: 'a' },
		{ type: 'error', text: 'e' }, { type: 'warning', text: 'w' }, { type: 'heading', text: 'h' },
		{ type: 'subhead', text: 's' }, { type: 'spacer' }, { type: 'help-table', rows: [['ls', 'list']] },
		{ type: 'ls-grid', entries: [{ name: 'a', type: 'dir' }, { name: 'b.md', type: 'file' }] },
		{ type: 'project-row', name: 'p', path: '~/projects/p' }, { type: 'preformatted', text: 'x\n  y' },
		{ type: 'markdown', blocks: [{ type: 'p', runs: [{ t: 'md' }] }] },
		{ type: 'blueprint', text: 'fn main() -> u32 { return 1; } // c' }, { type: 'motd' },
		{ type: 'runs', runs: [{ t: 'r', s: 'b' }] },
	];
	const lines = tokensToLines(tokens, 20);
	for (const l of lines) assert.ok(textWidth(l.map(r => r.t).join('')) <= 20);
	const flat = lines.flat();
	assert.ok(flat.some(r => r.t.includes('a/')));
	assert.ok(flat.some(r => r.t === 'fn' && r.s === 'core'));
	assert.ok(flat.some(r => r.t.includes('// c') && /muted/.test(r.s)));
});

const bootText = steps => {
	const sh = shell();
	for (const st of steps) (st.replaceLast ? sh.replaceLast(st.tokens) : sh.print(st.tokens));
	return tokensToLines(sh.items, 80).map(l => l.map(r => r.t).join(''));
};

test('boot plays the ssh login, animates the dots and ends by starting hub', () => {
	const steps = bootSteps();
	const total = steps.reduce((n, s) => n + s.delay, 0);
	assert.ok(total >= 1800 && total <= 2600, `total ${total}`);
	const last = tokensToLines(steps.at(-1).tokens, 80).flat().map(r => r.t).join('');
	assert.match(last, /hub$/);
	assert.equal(steps.filter(s => s.replaceLast).length, 3);
	const text = bootText(steps);
	assert.ok(text.includes('Authenticating ...'));
	assert.ok(!text.some(l => /^Authenticating \.?\.?$/.test(l)), 'dots replace the line instead of adding lines');
	assert.ok(text.indexOf('Authenticated.') > text.indexOf('Authenticating ...'));
	assert.ok(text.some(l => l.startsWith('Connecting to twankuipers.nl')));
});

test('boot after closing the window says so and runs slower', () => {
	const plain = bootSteps();
	const closed = bootSteps({ closed: true });
	const sum = s => s.reduce((n, x) => n + x.delay, 0);
	assert.ok(sum(closed) > sum(plain) * 1.5);
	assert.equal(bootText(closed)[0], "if only someone didn't close the terminal...");
	assert.ok(!bootText(plain).some(l => l.includes('close the terminal')));
});

test('replaceLast swaps the last output item and redraws it', () => {
	const sh = shell();
	sh.print([{ type: 'muted', text: 'one' }, { type: 'muted', text: 'two' }]);
	screenText(sh, 40, 10);
	sh.replaceLast([{ type: 'muted', text: 'three' }]);
	const shown = screenText(sh, 40, 10).toText();
	assert.match(shown, /three/);
	assert.doesNotMatch(shown, /two/);
});
