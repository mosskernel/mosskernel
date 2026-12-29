import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Screen } from '../src/js/grid/screen.js';
import { toHtml } from '../src/js/grid/paint.js';

const strip = html => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&amp;/g, '&');

test('styles, box glyphs, escaping and wide chars', () => {
	const s = new Screen(6, 1);
	s.put(0, 0, [{ t: 'ab', s: 'b' }, { t: '│', s: 'muted' }, { t: '<' }, { t: '界' }]);
	const html = toHtml(s);
	assert.ok(html.includes('<span class="b">ab</span>'), html);
	assert.match(html, /class="bx bx-v[^"]*"/);
	assert.ok(html.includes('&lt;'));
	assert.ok(html.includes('<span class="w2">界</span>'));
	assert.equal(strip(html), 'ab│<界');
});

test('links and acts', () => {
	const s = new Screen(8, 1);
	s.put(0, 0, [{ t: 'ab', s: 'lapis u', href: 'https://x' }, { t: 'c', href: '#alpha' }, { t: 'd', act: 'tab:blog' }]);
	const html = toHtml(s);
	assert.ok(html.includes('<a href="https://x" target="_blank" rel="noopener noreferrer" tabindex="-1" class="lapis u">ab</a>'), html);
	assert.ok(html.includes('<a href="#alpha" data-internal tabindex="-1">c</a>'), html);
	assert.ok(html.includes('data-act="tab:blog"'), html);
});

test('rows joined by newlines, cursor and thumb', () => {
	const s = new Screen(3, 3);
	s.box(0, 0, 3, 3, { thumb: { start: 0, len: 1 } });
	s.cursor = { x: 1, y: 1 };
	const html = toHtml(s);
	assert.equal(html.split('\n').length, 3);
	assert.match(html, /bx bx-v bx-thumb/);
	assert.match(html, /class="cursor"/);
	assert.match(html, /bx bx-tl/);
});
