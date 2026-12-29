import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access, cp, mkdtemp, readFile, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';

const FIXTURES = fileURLToPath(new URL('./fixtures/content', import.meta.url));
const THEME = fileURLToPath(new URL('../../theme', import.meta.url));
const SRC = fileURLToPath(new URL('../src', import.meta.url));

async function setup() {
	const tmp = await mkdtemp(join(tmpdir(), 'build-'));
	const srcDir = join(tmp, 'src');
	await cp(SRC, srcDir, { recursive: true });
	return { contentDir: FIXTURES, srcDir, themeDir: THEME, outDir: join(tmp, 'dist') };
}

test('builds fixture site', async () => {
	const dirs = await setup();
	await build(dirs);
	const html = await readFile(join(dirs.outDir, 'index.html'), 'utf8');
	assert.ok(html.includes('id="alpha"'));
	assert.ok(html.startsWith('<!DOCTYPE html>'));
	const note = html.indexOf('<p class="footnote">');
	assert.ok(note > html.indexOf('<nav class="buttons"'), 'footnote sits under the buttons');
	assert.match(html, /<p class="footnote">For those who don't think this is very in<em>tui<\/em>tive<\/p>/);
	const json = html.slice(html.indexOf('id="hub-data">') + 14, html.indexOf('</script>', html.indexOf('id="hub-data">')));
	const data = JSON.parse(json);
	assert.ok(data.term.tree.children.home);
	assert.deepEqual(data.hub.tabs.map(t => t.id), ['projects', 'blog', 'about']);
	await assert.rejects(access(join(dirs.outDir, 'terminal.json')));
	await access(join(dirs.outDir, 'js/term/shell.js'));
	await access(join(dirs.outDir, 'css/terminal.css'));
	const css = await readFile(join(dirs.outDir, 'css/terminal.css'), 'utf8');
	const { dark, light } = JSON.parse(await readFile(join(THEME, 'palette.json'), 'utf8'));
	assert.ok(css.includes(`--core: ${dark.core};`) && css.includes(`--core: ${light.core};`), 'colours come from the theme');
	for (const [, path] of css.matchAll(/url\('\.\.\/([^']+)'\)/g)) await access(join(dirs.outDir, path));
	await access(join(dirs.outDir, 'favicon.ico'));
	await access(join(dirs.outDir, 'img/mosskernel-mark.svg'));
	await access(join(dirs.outDir, 'fonts/JetBrainsMono-Regular.woff2'));
	await access(join(dirs.outDir, 'fonts/OFL.txt'));
});

test('removes stale output', async () => {
	const dirs = await setup();
	await mkdir(dirs.outDir, { recursive: true });
	await writeFile(join(dirs.outDir, 'stale.txt'), 'old');
	await build(dirs);
	await assert.rejects(access(join(dirs.outDir, 'stale.txt')));
});
