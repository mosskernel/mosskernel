import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadContent, ContentError } from '../lib/content.mjs';
import { buildTerminalData } from '../lib/terminal-data.mjs';

const FIXTURES = fileURLToPath(new URL('./fixtures/content', import.meta.url));
const load = () => loadContent(FIXTURES);
const userDir = (data) => data.tree.children.home.children.user;

test('projects become README files', async () => {
	const user = userDir(buildTerminalData(await load()));
	const alpha = user.children.projects.children.alpha.children['README.md'].content;
	assert.ok(alpha.startsWith('# Alpha\n'));
	assert.match(alpha, /C\+\+ · LLVM · active/);
	assert.match(alpha, /Alpha story/);
	assert.match(alpha, /repo  → https:\/\/github.com\/example\/alpha/);
	assert.match(alpha, /live  → https:\/\/alpha.example.com/);
	assert.match(alpha, /paper → A Paper Title https:\/\/example.com\/paper.pdf/);
	const beta = user.children.projects.children.beta.children['README.md'].content;
	assert.doesNotMatch(beta, /live  →/);
	assert.doesNotMatch(beta, /paper →/);
});

test('blog numbered oldest first', async () => {
	const user = userDir(buildTerminalData(await load()));
	assert.deepEqual(Object.keys(user.children.blog.children), ['00-old-post.md', '01-new-post.md']);
	assert.equal(user.children.blog.children['01-new-post.md'].content, '# New Post\n> **2026-07-14**\n\nNew body.');
});

test('about mapping', async () => {
	const user = userDir(buildTerminalData(await load()));
	assert.equal(user.children['about.md'].content, '# whoami\n\nHello.');
	assert.ok(user.children['contact.md']);
	assert.equal(user.children['whoami.md'], undefined);
});

test('extras mirrored', async () => {
	const user = userDir(buildTerminalData(await load()));
	assert.equal(user.children['.secret'].content, 'secret\n');
	const alpha = user.children.projects.children.alpha.children;
	assert.ok(alpha['README.md']);
	assert.equal(alpha.examples.children['x.bp'].type, 'file');
});

test('extras collision fails', async () => {
	for (const path of ['about.md', 'projects/alpha/README.md']) {
		const content = await load();
		content.extras.push({ path, content: 'x' });
		assert.throws(() => buildTerminalData(content), (err) => {
			assert.ok(err instanceof ContentError);
			assert.match(err.message, new RegExp(`extras/${path}`));
			return true;
		});
	}
});

test('fortunes passed through', async () => {
	assert.deepEqual(buildTerminalData(await load()).fortunes, ['fortune one', 'fortune two']);
});

test('projectIds and markdown blocks', async () => {
	const data = buildTerminalData(await load());
	assert.deepEqual(data.projectIds, ['beta', 'alpha']);
	const user = userDir(data);
	assert.ok(Array.isArray(user.children['about.md'].blocks));
	assert.equal(user.children['.secret'].blocks, undefined);
});
