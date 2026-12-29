// Build the site: content/ + theme/ + site/src/ → dist/.
// Usage: node site/build.mjs [--watch]

import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { watch } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './lib/content.mjs';
import { buildTerminalData } from './lib/terminal-data.mjs';
import { renderPage } from './lib/render-page.mjs';
import { buildHubData } from './lib/hub-data.mjs';
import { paletteCss } from './lib/palette.mjs';

// Where the page expects the theme's files
const THEME_FILES = {
	'brand/mosskernel-favicon.ico': 'favicon.ico',
	'brand/mosskernel-mark.svg': 'img/mosskernel-mark.svg',
	'brand/mosskernel-touch-icon.png': 'img/touch-icon.png',
	'wallpapers/mosskernel-wallpaper.webp': 'img/wallpaper-dark.webp',
	'wallpapers/mosskernel-light-wallpaper.webp': 'img/wallpaper-light.webp',
};

export async function build({ contentDir, srcDir, themeDir, outDir }) {
	const content = await loadContent(contentDir);
	const data = { hub: buildHubData(content), term: buildTerminalData(content) };
	const template = await readFile(join(srcDir, 'template.html'), 'utf8');
	const html = renderPage(template, content, data);
	const palette = JSON.parse(await readFile(join(themeDir, 'palette.json'), 'utf8'));
	const css = await readFile(join(srcDir, 'css/terminal.css'), 'utf8');

	await rm(outDir, { recursive: true, force: true });
	await mkdir(outDir, { recursive: true });
	await writeFile(join(outDir, 'index.html'), html);
	await mkdir(join(outDir, 'css'));
	await writeFile(join(outDir, 'css/terminal.css'), `${paletteCss(palette)}\n${css}`);
	await cp(join(srcDir, 'js'), join(outDir, 'js'), { recursive: true });
	await cp(join(themeDir, 'fonts'), join(outDir, 'fonts'), { recursive: true });
	for (const [from, to] of Object.entries(THEME_FILES)) await cp(join(themeDir, from), join(outDir, to));
}

const root = fileURLToPath(new URL('..', import.meta.url));
const dirs = { contentDir: join(root, 'content'), srcDir: join(root, 'site/src'), themeDir: join(root, 'theme'), outDir: join(root, 'dist') };

async function buildOnce() {
	const start = performance.now();
	await build(dirs);
	console.log(`built dist/ in ${Math.round(performance.now() - start)} ms`);
}

function startWatch() {
	let timer = null;
	let running = Promise.resolve();
	const trigger = () => {
		clearTimeout(timer);
		timer = setTimeout(() => {
			running = running.then(buildOnce).catch(err => console.error(`build failed: ${err.message}`));
		}, 100);
	};
	for (const dir of [dirs.contentDir, dirs.srcDir, dirs.themeDir]) watch(dir, { recursive: true }, trigger);
	console.log('watching content/, theme/ and site/src/ …');
	trigger();
}

const isEntry = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) {
	if (process.argv.includes('--watch')) {
		startWatch();
	} else {
		buildOnce().catch((err) => {
			console.error(`build failed: ${err.message}`);
			process.exit(1);
		});
	}
}
