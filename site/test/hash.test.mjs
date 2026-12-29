import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveHash, hashEntries } from '../src/js/hash.js';

const entries = [
	{ id: 'proj-1', tab: 'projects' },
	{ id: 'proj-2', tab: 'projects' },
	{ id: 'blog-1', tab: 'blog' },
];

test('resolveHash finds a matching entry', () => {
	assert.deepEqual(resolveHash('#blog-1', entries), { id: 'blog-1', tab: 'blog' });
});

test('resolveHash falls back to the first entry', () => {
	for (const hash of ['#axon', '', '#']) {
		assert.deepEqual(resolveHash(hash, entries), { id: 'proj-1', tab: 'projects' });
	}
});

test('resolveHash survives malformed percent-encoding', () => {
	for (const hash of ['#%', '#100%', '#%E0%A4%A']) {
		assert.deepEqual(resolveHash(hash, entries), { id: 'proj-1', tab: 'projects' });
	}
});

test('hashEntries flattens hub tabs', () => {
	const data = { tabs: [{ id: 'projects', entries: [{ id: 'a' }] }, { id: 'blog', entries: [{ id: 'b' }] }] };
	assert.deepEqual(hashEntries(data), [{ id: 'a', tab: 'projects' }, { id: 'b', tab: 'blog' }]);
});
