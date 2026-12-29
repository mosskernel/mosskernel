import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent, ContentError } from '../lib/content.mjs';

export const FIXTURES = fileURLToPath(new URL('./fixtures/content', import.meta.url));

async function copyFixtures() {
	const dir = await mkdtemp(join(tmpdir(), 'content-'));
	await cp(FIXTURES, dir, { recursive: true });
	return dir;
}

async function editFile(dir, rel, fn) {
	const p = join(dir, rel);
	await writeFile(p, fn(await readFile(p, 'utf8')));
}

async function expectContentError(dir, pathFragment) {
	await assert.rejects(loadContent(dir), (err) => {
		assert.ok(err instanceof ContentError, `expected ContentError, got ${err}`);
		assert.match(err.message, new RegExp(pathFragment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
		return true;
	});
}

test('loads and sorts', async () => {
	const c = await loadContent(FIXTURES);
	assert.deepEqual(c.projects.map(p => p.id), ['beta', 'alpha']);
	assert.deepEqual(c.posts.map(p => p.id), ['new-post', 'old-post']);
	assert.deepEqual(c.about.map(a => a.id), ['whoami', 'contact']);
	assert.equal(c.projects[1].statusKind, 'active');
	assert.equal(c.projects[1].paper.title, 'A Paper Title');
	assert.match(c.projects[1].html, /<p>/);
	assert.equal(c.posts[0].date, '2026-07-14');
	assert.equal(c.site.links.length, 2);
});

test('reads extras and fortunes', async () => {
	const c = await loadContent(FIXTURES);
	assert.deepEqual(c.extras.map(e => e.path), ['.secret', 'projects/alpha/examples/x.bp']);
	assert.equal(c.extras[0].content, 'secret\n');
	assert.deepEqual(c.fortunes, ['fortune one', 'fortune two']);
});

test('rejects project missing repo', async () => {
	const dir = await copyFixtures();
	await editFile(dir, 'projects/beta.md', s => s.replace(/^repo:.*\n/m, ''));
	await expectContentError(dir, 'projects/beta.md');
});

test('rejects project with empty tags', async () => {
	const dir = await copyFixtures();
	await editFile(dir, 'projects/beta.md', s => s.replace('tags: [C]', 'tags: []'));
	await expectContentError(dir, 'projects/beta.md');
});

test('rejects non-https repo', async () => {
	const dir = await copyFixtures();
	await editFile(dir, 'projects/beta.md', s => s.replace('https://github.com/example/beta', 'http://github.com/example/beta'));
	await expectContentError(dir, 'projects/beta.md');
});

test('rejects unknown status_kind', async () => {
	const dir = await copyFixtures();
	await editFile(dir, 'projects/alpha.md', s => s.replace('status_kind: active', 'status_kind: dead'));
	await expectContentError(dir, 'projects/alpha.md');
});

test('rejects invalid post date', async () => {
	const dir = await copyFixtures();
	await editFile(dir, 'blog/old-post.md', s => s.replace('2026-06-19', '2026-13-40'));
	await expectContentError(dir, 'blog/old-post.md');
});

test('rejects post missing title', async () => {
	const dir = await copyFixtures();
	await editFile(dir, 'blog/old-post.md', s => s.replace(/^title:.*\n/m, ''));
	await expectContentError(dir, 'blog/old-post.md');
});

test('rejects invalid id', async () => {
	const dir = await copyFixtures();
	await rename(join(dir, 'about/contact.md'), join(dir, 'about/Bad_Name.md'));
	await expectContentError(dir, 'about/Bad_Name.md');
});

test('rejects duplicate id across sections', async () => {
	const dir = await copyFixtures();
	await writeFile(join(dir, 'about/alpha.md'), '---\ntitle: dup\norder: 3\n---\nx\n');
	await expectContentError(dir, 'about/alpha.md');
});

test('rejects missing site.yaml', async () => {
	const dir = await copyFixtures();
	await rename(join(dir, 'site.yaml'), join(dir, 'site.old'));
	await expectContentError(dir, 'site.yaml');
});
