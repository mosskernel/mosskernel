import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Hub } from '../src/js/hub/hub.js';
import { Screen } from '../src/js/grid/screen.js';
import { textWidth } from '../src/js/grid/text.js';
import { hubData, withAlphaBody } from './fixtures/hub-data.mjs';

const K = {};
const draw = (hub, cols = 106, rows = 30) => {
	const s = new Screen(cols, rows);
	hub.render(s);
	return s;
};
const rowsOf = s => s.toText().split('\n');
const acts = s => s.cells.flat().map(c => c.act).filter(Boolean);
const longBody = n => Array.from({ length: n }, (_, i) => ({ type: 'p', runs: [{ t: `paragraph ${i}` }] }));

test('wide layout at 106×30 shows list and preview', () => {
	const rows = rowsOf(draw(new Hub(hubData)));
	assert.ok(rows[0].startsWith(hubData.site.name), rows[0]);
	assert.ok(!rows.some(r => r.includes('$ hub')), 'no command echo');
	assert.ok(rows.some(r => r.includes('╭─ projects')));
	const listRow = rows.find(r => r.startsWith('│  Beta & <Co>'));
	assert.ok(listRow, rows.join('\n'));
	assert.ok(rows.some(r => r.includes('╭─ Beta & <Co> ')), 'preview title');
	assert.ok(rows.at(-1).endsWith(' hub '));
});

test('spacer lines separate the sections, and go when rows are scarce', () => {
	const blank = r => r.trim() === '';
	const roomy = rowsOf(draw(new Hub(hubData), 106, 30));
	assert.ok(!blank(roomy[1]) && blank(roomy[2]) && blank(roomy.at(-2)));
	assert.ok(roomy[3].startsWith('╭─ projects'));
	assert.match(roomy[4], /^│ +│ │ +│$/);
	const medium = rowsOf(draw(new Hub(hubData), 106, 20));
	assert.ok(!blank(medium[1]) && blank(medium[2]) && blank(medium.at(-2)));
	assert.ok(medium[4].startsWith('│  Beta'), 'panes lose their padding first');
	const tight = rowsOf(draw(new Hub(hubData), 106, 16));
	assert.ok(!tight.some(blank));
	assert.ok(tight[2].startsWith('╭─ projects'));
	assert.ok(tight[3].startsWith('│  Beta'));
});

test('j selects next and returns select intent; k stops at the top', () => {
	const hub = new Hub(hubData);
	assert.deepEqual(hub.key('k', K), true);
	assert.equal(hub.selectedId, 'beta');
	assert.deepEqual(hub.key('j', K), { type: 'select', id: 'alpha' });
	assert.equal(hub.selectedId, 'alpha');
	assert.deepEqual(hub.key('ArrowUp', K), { type: 'select', id: 'beta' });
});

test('2 switches to blog with the first post selected; 3 to about', () => {
	const hub = new Hub(hubData);
	assert.deepEqual(hub.key('2', K), { type: 'select', id: 'new-post' });
	assert.ok(rowsOf(draw(hub)).some(r => r.includes('╭─ blog')));
	assert.deepEqual(hub.key('3', K), { type: 'select', id: 'whoami' });
});

test('initialId opens its tab', () => {
	const hub = new Hub(hubData, { initialId: 'old-post' });
	assert.equal(hub.selectedId, 'old-post');
	assert.ok(rowsOf(draw(hub)).some(r => r.includes('╭─ blog')));
	assert.equal(new Hub(hubData, { initialTab: 'about' }).selectedId, 'whoami');
	assert.equal(new Hub(hubData, { initialId: 'nope' }).selectedId, 'beta');
});

test('narrow layout at 40×20: enter opens the preview, escape goes back', () => {
	const hub = new Hub(hubData);
	let s = draw(hub, 40, 20);
	assert.ok(rowsOf(s).some(r => r.includes('╭─ projects')));
	assert.ok(!acts(s).includes('back'));
	hub.key('Enter', K);
	s = draw(hub, 40, 20);
	assert.ok(acts(s).includes('back'));
	assert.ok(rowsOf(s).some(r => r.includes('‹ back')));
	hub.key('Escape', K);
	assert.ok(rowsOf(draw(hub, 40, 20)).some(r => r.includes('╭─ projects')));
});

test('tiny screens never throw', () => {
	const hub = new Hub(hubData);
	for (const [c, r] of [[30, 10], [20, 6], [19, 5], [1, 1], [0, 0]]) draw(hub, c, r);
	assert.ok(draw(hub, 19, 5).toText().includes('too small'));
});

test('no row exceeds cols, even with a 200-char word', () => {
	const data = withAlphaBody([{ type: 'p', runs: [{ t: 'x'.repeat(200) }] }, { type: 'code', text: 'y'.repeat(300) }]);
	for (const [c, r] of [[106, 30], [60, 25], [40, 20], [20, 6]]) {
		for (const focus of [[], ['j', 'l']]) {
			const hub = new Hub(data);
			for (const k of focus) hub.key(k, K);
			for (const row of rowsOf(draw(hub, c, r))) assert.equal(textWidth(row), c, `${c}×${r}: ${row}`);
		}
	}
});

test('o opens the project url; no-op on blog posts', () => {
	const hub = new Hub(hubData, { initialId: 'alpha' });
	assert.deepEqual(hub.key('o', K), { type: 'open', href: 'https://alpha.example.com' });
	hub.key('2', K);
	assert.equal(hub.key('o', K), true);
});

test('modifier keys and Tab are not handled', () => {
	const hub = new Hub(hubData);
	assert.equal(hub.key('1', { ctrl: true }), null);
	assert.equal(hub.key('r', { meta: true }), null);
	assert.equal(hub.key('j', { alt: true }), null);
	assert.equal(hub.key('Tab', K), null);
	assert.equal(hub.key('F5', K), null);
	assert.equal(hub.selectedId, 'beta');
});

test('filter narrows the list; escape restores it', () => {
	const hub = new Hub(hubData);
	hub.key('/', K);
	hub.key('a', K);
	hub.key('l', K);
	let rows = rowsOf(draw(hub));
	assert.ok(!rows.some(r => r.startsWith('│  Beta')));
	assert.ok(rows.some(r => r.startsWith('│  Alpha')));
	assert.ok(rows.at(-1).includes('/al'));
	assert.equal(hub.selectedId, 'alpha');
	hub.key('Escape', K);
	rows = rowsOf(draw(hub));
	assert.ok(rows.some(r => r.startsWith('│  Beta')));
});

test('preview scrolls with a thumb and page indicator', () => {
	const hub = new Hub(withAlphaBody(longBody(40)), { initialId: 'alpha' });
	let s = draw(hub, 106, 12);
	assert.ok(s.cells.some(row => row.some(c => c.ch === '┃')));
	assert.match(rowsOf(s).join('\n'), / 1\/\d+ /);
	hub.key('l', K);
	hub.key('G', K);
	s = draw(hub, 106, 12);
	const m = rowsOf(s).join('\n').match(/ (\d+)\/(\d+) ╯/);
	assert.ok(m, rowsOf(s).join('\n'));
	assert.equal(m[1], m[2]);
});

test('act selects entries and tabs', () => {
	const hub = new Hub(hubData);
	assert.deepEqual(hub.act('entry:alpha'), { type: 'select', id: 'alpha' });
	assert.deepEqual(hub.act('tab:about'), { type: 'select', id: 'whoami' });
	assert.equal(hub.act('key:q').type, 'quit');
	assert.equal(hub.act('bogus'), null);
});

test('internal links in previews become entry acts', () => {
	const hub = new Hub(withAlphaBody([{ type: 'p', runs: [{ t: 'see ' }, { t: 'beta', s: 'lapis u', href: '#beta' }] }]), { initialId: 'alpha' });
	const s = draw(hub);
	assert.ok(acts(s).includes('entry:beta'));
	assert.ok(!s.cells.flat().some(c => c.href === '#beta'));
});

test('help toggles and any key closes it', () => {
	const hub = new Hub(hubData);
	hub.key('?', K);
	assert.ok(rowsOf(draw(hub)).some(r => r.includes('keys')));
	assert.equal(hub.key('j', K), true);
	assert.equal(hub.selectedId, 'beta');
	assert.ok(!rowsOf(draw(hub)).some(r => r.includes('╭─ keys')));
});

test('q quits', () => {
	assert.deepEqual(new Hub(hubData).key('q', K), { type: 'quit' });
});

test('deep link keeps the list focused on wide screens, opens the preview on narrow ones', () => {
	const wide = new Hub(hubData, { initialId: 'alpha' });
	let s = draw(wide);
	assert.ok(s.cells.flat().some(c => c.s === 'sel'), 'list selection is the focused style');
	const narrow = new Hub(hubData, { initialId: 'alpha' });
	s = draw(narrow, 40, 20);
	assert.ok(acts(s).includes('back'));
});

test('preview prose is subtle; bold is text; labelled meta lines hang-indent', () => {
	const data = withAlphaBody([{ type: 'p', runs: [{ t: 'plain ' }, { t: 'bold', s: 'b' }, { t: ' code', s: 'glowberry' }] }]);
	data.tabs[0].entries.find(e => e.id === 'alpha').meta[2] = [{ t: 'paper  ', s: 'muted' }, { t: 'word '.repeat(30).trim(), s: 'redstone u', href: 'https://p' }];
	const s = draw(new Hub(data, { initialId: 'alpha' }));
	const cells = s.cells.flat();
	assert.equal(cells.find(c => c.ch === 'p' && s.cells.some(r => r.map(x => x.ch).join('').includes('plain bold'))) && 'ok', 'ok');
	const row = s.cells.find(r => r.map(c => c.ch).join('').includes('plain bold'));
	const at = row.map(c => c.ch).join('').indexOf('plain bold');
	assert.equal(row[at].s, 'subtle');
	assert.equal(row[at + 6].s, 'b text');
	assert.equal(row[at + 11].s, 'glowberry');
	const rows = s.toText().split('\n');
	const i = rows.findIndex(r => r.includes('paper  word'));
	const col = rows[i].indexOf('word');
	assert.equal(rows[i + 1].indexOf('word'), col, 'continuation aligned under the title');
});

test('header drops the status before the intro when space runs out', () => {
	const data = structuredClone(hubData);
	data.site.intro = 'i'.repeat(60);
	data.site.status = 's'.repeat(40);
	assert.ok(rowsOf(draw(new Hub(data), 106, 30))[0].includes('i'.repeat(60)));
	assert.ok(!rowsOf(draw(new Hub(data), 106, 30))[0].includes('sss'));
	assert.ok(rowsOf(draw(new Hub(data), 130, 30))[0].includes('s'.repeat(40)));
});

test('clearing a kept filter keeps the selected entry', () => {
	const hub = new Hub(hubData);
	hub.key('/', K);
	hub.key('a', K); // matches Beta and Alpha
	hub.key('Enter', K);
	hub.key('j', K);
	assert.equal(hub.selectedId, 'alpha');
	hub.key('/', K);
	hub.key('l', K); // only Alpha
	hub.key('Enter', K);
	assert.equal(hub.selectedId, 'alpha');
	assert.equal(hub.entries.length, 1);
	const r = hub.key('Escape', K);
	assert.equal(hub.entries.length, 2);
	assert.equal(hub.selectedId, 'alpha');
	assert.ok(r === true || r.id === 'alpha');
});

test('hub wants the on-screen keyboard only while filtering', () => {
	const hub = new Hub(hubData);
	assert.equal(hub.wantsKeyboard, false);
	hub.act('key:/');
	assert.equal(hub.wantsKeyboard, true);
	hub.key('Enter', K);
	assert.equal(hub.wantsKeyboard, false);
});

test('every key-bar hint maps to a key hub handles', () => {
	const hub = new Hub(hubData);
	const keyActs = [...new Set(acts(draw(hub)).filter(a => a.startsWith('key:')))];
	assert.deepEqual(keyActs, ['key:j', 'key:Enter', 'key:1', 'key:/', 'key:o', 'key:?', 'key:q']);
	for (const a of keyActs) assert.notEqual(new Hub(hubData).act(a), null, a);
});
