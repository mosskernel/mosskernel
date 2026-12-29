import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toBlocks } from '../lib/markdown-blocks.mjs';

test('inline styles map to runs', () => {
	const blocks = toBlocks('Hello **b** *i* `c` [l](https://x.y) [in](#alpha)');
	assert.equal(blocks.length, 1);
	assert.equal(blocks[0].type, 'p');
	const runs = blocks[0].runs;
	assert.deepEqual(runs.find(r => r.t === 'b'), { t: 'b', s: 'b' });
	assert.deepEqual(runs.find(r => r.t === 'i'), { t: 'i', s: 'i' });
	assert.deepEqual(runs.find(r => r.t === 'c'), { t: 'c', s: 'moss' });
	assert.deepEqual(runs.find(r => r.t === 'l'), { t: 'l', s: 'lapis u', href: 'https://x.y' });
	assert.deepEqual(runs.find(r => r.t === 'in'), { t: 'in', s: 'lapis u', href: '#alpha' });
	assert.equal(runs.map(r => r.t).join(''), 'Hello b i c l in');
});

test('block types', () => {
	const blocks = toBlocks('# T\n\n- a\n- b\n\n> q\n\n```\nx  y\n```\n\n---');
	assert.deepEqual(blocks.map(b => b.type), ['h', 'list', 'quote', 'code', 'hr']);
	assert.equal(blocks[0].runs[0].s, 'core b');
	assert.deepEqual(blocks[1].items.map(i => i.map(r => r.t).join('')), ['a', 'b']);
	assert.equal(blocks[1].ordered, false);
	assert.equal(blocks[3].text, 'x  y');
});

test('entities are decoded', () => {
	const runs = toBlocks('a & b "q" it\'s')[0].runs;
	assert.equal(runs.map(r => r.t).join(''), 'a & b "q" it\'s');
});

const links = md => toBlocks(md).flatMap(b => b.runs ?? b.items?.flat() ?? []).filter(r => r.href);

test('bare https URLs become links', () => {
	assert.deepEqual(links('repo  → https://github.com/x/y').map(r => r.href), ['https://github.com/x/y']);
});

test('only http(s), mailto and #id links keep their href', () => {
	const hrefs = links('[a](javascript:alert(1)) [b](mailto:a@b.c) [c](#x) [d](data:text/html,x) [e](http://ok.nl)').map(r => r.href);
	assert.deepEqual(hrefs, ['mailto:a@b.c', '#x', 'http://ok.nl']);
});
