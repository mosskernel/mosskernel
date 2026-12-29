import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FileSystem } from '../src/js/term/filesystem.js';

function makeFs() {
	const fs = new FileSystem();
	fs.init({ type: 'dir', children: { home: { type: 'dir', children: { user: { type: 'dir', children: {
		'about.md': { type: 'file', content: 'hi' },
		projects: { type: 'dir', children: { a: { type: 'dir', children: {} } } },
	} } } } } }, {});
	return fs;
}

test('~ resolves to the home directory', () => {
	const fs = makeFs();
	fs.cd('projects');
	assert.equal(fs.resolve('~'), '/home/user');
	assert.equal(fs.resolve('~/about.md'), '/home/user/about.md');
	assert.equal(fs.read('~/about.md').content, 'hi');
	assert.equal(fs.cd('~'), null);
	assert.equal(fs.cwd, '/home/user');
});

test('relative paths still resolve from cwd', () => {
	const fs = makeFs();
	fs.cd('projects');
	assert.equal(fs.resolve('a'), '/home/user/projects/a');
	assert.equal(fs.resolve('../about.md'), '/home/user/about.md');
});
