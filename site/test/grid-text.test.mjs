import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textWidth, wrapRuns, blocksToLines } from '../src/js/grid/text.js';

const text = line => line.map(r => r.t).join('');
const width = line => textWidth(text(line));

test('textWidth counts wide chars as two', () => {
	assert.equal(textWidth('a界😀'), 5);
	assert.equal(textWidth(''), 0);
});

test('wrapRuns wraps at spaces', () => {
	assert.deepEqual(wrapRuns([{ t: 'aaa bbb ccc' }], 7).map(text), ['aaa bbb', 'ccc']);
});

test('wrapRuns keeps styles across breaks', () => {
	const lines = wrapRuns([{ t: 'aa ' }, { t: 'bb cc', s: 'b' }], 5);
	assert.deepEqual(lines.map(text), ['aa bb', 'cc']);
	assert.equal(lines[1][0].s, 'b');
});

test('wrapRuns hard-breaks long words', () => {
	assert.deepEqual(wrapRuns([{ t: 'x'.repeat(12) }], 5).map(width), [5, 5, 2]);
});

test('wrapRuns never exceeds width with wide chars', () => {
	for (const line of wrapRuns([{ t: 'a 界界界' }], 4)) assert.ok(width(line) <= 4, text(line));
});

test('wrapRuns honours newline runs', () => {
	assert.deepEqual(wrapRuns([{ t: 'a' }, { t: '\n' }, { t: 'b' }], 10).map(text), ['a', 'b']);
});

test('blocksToLines: list items hang-indent', () => {
	const lines = blocksToLines([{ type: 'list', ordered: false, items: [[{ t: 'one two three' }]] }], 9);
	assert.deepEqual(lines.map(text), ['- one two', '  three']);
});

test('blocksToLines: blank line between blocks, quote prefix', () => {
	const lines = blocksToLines([{ type: 'p', runs: [{ t: 'a' }] }, { type: 'quote', runs: [{ t: 'q' }] }], 10);
	assert.deepEqual(lines.map(text), ['a', '', '│ q']);
});

test('blocksToLines: code clipped with › and code style', () => {
	const [line] = blocksToLines([{ type: 'code', text: 'x'.repeat(20) }], 8);
	assert.equal(width(line), 8);
	assert.ok(text(line).endsWith('›'));
	assert.match(line[0].s, /code/);
});

test('blocksToLines: hr fills width', () => {
	assert.deepEqual(blocksToLines([{ type: 'hr' }], 6).map(text), ['──────']);
});
