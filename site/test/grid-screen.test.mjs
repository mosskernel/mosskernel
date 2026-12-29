import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Screen } from '../src/js/grid/screen.js';
import { textWidth } from '../src/js/grid/text.js';

test('box draws a titled box', () => {
	const s = new Screen(10, 3);
	s.box(0, 0, 10, 3, { title: [{ t: 'hi' }] });
	assert.equal(s.toText(), '╭─ hi ───╮\n│        │\n╰────────╯');
});

test('box footer and thumb', () => {
	const s = new Screen(10, 5);
	s.box(0, 0, 10, 5, { footer: [{ t: '1/2' }], thumb: { start: 0, len: 2 } });
	const rows = s.toText().split('\n');
	assert.equal(rows[1].at(-1), '┃');
	assert.equal(rows[2].at(-1), '┃');
	assert.equal(rows[3].at(-1), '│');
	assert.ok(rows[4].includes(' 1/2 '));
	assert.equal(s.cells[1][9].s, 'moss');
});

test('put clips and returns next x', () => {
	const s = new Screen(10, 1);
	assert.equal(s.put(0, 0, [{ t: 'ab', s: 'b' }]), 2);
	assert.equal(s.cells[0][1].s, 'b');
	s.put(0, 0, [{ t: 'x'.repeat(50) }]);
	assert.equal(textWidth(s.toText()), 10);
});

test('wide char at the edge becomes a space', () => {
	const s = new Screen(4, 1);
	s.put(3, 0, [{ t: '界' }]);
	assert.equal(s.toText(), '    ');
	s.put(0, 0, [{ t: '界' }]);
	assert.equal(s.cells[0][0].wide, true);
	assert.equal(s.cells[0][1].cont, true);
	assert.equal(s.toText(), '界  ');
});

test('out-of-range drawing does not throw', () => {
	const s = new Screen(5, 2);
	s.box(-3, -1, 20, 20);
	s.put(10, 10, [{ t: 'x' }]);
	s.fill(-2, -2, 100, 100, '.');
	for (const row of s.toText().split('\n')) assert.equal(textWidth(row), 5);
});

test('links and acts are stored on cells', () => {
	const s = new Screen(5, 1);
	s.put(0, 0, [{ t: 'ab', s: 'lapis u', href: 'https://x', act: 'tab:x' }]);
	assert.equal(s.cells[0][0].href, 'https://x');
	assert.equal(s.cells[0][1].act, 'tab:x');
});
