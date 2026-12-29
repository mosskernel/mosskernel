import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Pager } from '../src/js/term/pager.js';
import { Panic } from '../src/js/term/panic.js';
import { Screen } from '../src/js/grid/screen.js';
import { textWidth } from '../src/js/grid/text.js';

const K = {};
const tokens = Array.from({ length: 50 }, (_, i) => ({ type: 'text', text: `line ${i + 1}` }));
const draw = (p, cols = 40, rows = 10) => {
	const s = new Screen(cols, rows);
	p.render(s);
	return s.toText().split('\n');
};

test('pager shows a status line and scrolls', () => {
	const p = new Pager('notes.md', tokens);
	let rows = draw(p);
	assert.ok(rows[0].startsWith('line 1'));
	assert.match(rows.at(-1), /notes\.md/);
	assert.match(rows.at(-1), /lines 1-9\/50/);
	assert.equal(p.key('G', K), true);
	rows = draw(p);
	assert.match(rows.at(-1), /lines 42-50\/50/);
	p.key('g', K);
	p.key('j', K);
	assert.ok(draw(p)[0].startsWith('line 2'));
	assert.deepEqual(p.key('q', K), { type: 'quit' });
	assert.equal(p.key('r', { ctrl: true }), null);
	for (const row of draw(p, 12, 4)) assert.equal(textWidth(row), 12);
});

test('panic restores only after a short delay', () => {
	let t = 1000;
	const p = new Panic({ rng: () => 0, now: () => t });
	const rows = draw(p, 80, 30).join('\n');
	assert.ok(rows.includes('KERNEL PANIC'));
	assert.ok(rows.includes('[ restore filesystem ]'));
	assert.equal(p.key('x', K), true);
	t += 900;
	assert.deepEqual(p.key('x', K), { type: 'restore' });
	assert.deepEqual(p.act('btn:restore'), { type: 'restore' });
	assert.equal(p.act('other'), null);
	assert.equal(p.key('r', { ctrl: true }), null);
	draw(p, 10, 3);
});
