import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../lib/content.mjs';
import { buildHubData } from '../lib/hub-data.mjs';

const FIXTURES = fileURLToPath(new URL('./fixtures/content', import.meta.url));
const data = async () => buildHubData(await loadContent(FIXTURES));
const flat = lines => lines.flat();

test('tabs and entry order', async () => {
	const d = await data();
	assert.deepEqual(d.tabs.map(t => t.id), ['projects', 'blog', 'about']);
	assert.deepEqual(d.tabs[0].entries.map(e => e.id), ['beta', 'alpha']);
	assert.equal(d.site.name, 'test name');
});

test('project fields', async () => {
	const [beta, alpha] = (await data()).tabs[0].entries;
	assert.deepEqual(alpha.right, { t: 'C++', s: 'redstone' });
	assert.ok(flat(alpha.meta).some(r => r.href === 'https://example.com/paper.pdf'));
	assert.ok(flat(alpha.meta).some(r => r.t.includes('active') && r.s === 'core'));
	assert.equal(alpha.openUrl, 'https://alpha.example.com');
	assert.equal(beta.openUrl, 'https://github.com/example/beta');
	assert.deepEqual(alpha.links.map(l => l.label), ['repo', 'alpha.example.com', 'paper (pdf)']);
	assert.equal(alpha.tab, 'projects');
	assert.ok(Array.isArray(alpha.body));
});

test('blog and about fields', async () => {
	const d = await data();
	const post = d.tabs[1].entries[0];
	assert.deepEqual(post.left, { t: '2026-07-14', s: 'muted' });
	assert.equal(post.title, 'New Post');
	const about = d.tabs[2].entries[0];
	assert.equal(about.id, 'whoami');
	assert.deepEqual(about.meta, []);
});
