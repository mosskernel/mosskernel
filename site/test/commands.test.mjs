import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FileSystem } from '../src/js/term/filesystem.js';
import { buildCommands } from '../src/js/term/commands.js';

function setup() {
	const fs = new FileSystem();
	fs.init({ type: 'dir', children: { home: { type: 'dir', children: { user: { type: 'dir', children: {
		'b.md': { type: 'file', content: 'x' },
		a: { type: 'dir', children: {} },
	} } } } } }, {});
	return buildCommands(fs, { projectIds: ['a'] });
}

test('ls on a missing path reports an error', () => {
	const out = setup().ls(['nope']);
	assert.equal(out[0].type, 'error');
	assert.match(out[0].text, /No such file or directory/);
});

test('ls on a file prints its name', () => {
	assert.deepEqual(setup().ls(['b.md']), [{ type: 'text', text: 'b.md' }]);
});

test('ls lists directories first', () => {
	const grid = setup().ls([])[0];
	assert.deepEqual(grid.entries.map(e => e.name), ['a', 'b.md']);
});
