// Builds the profile: content/ + theme/ + profile/ → README.md and profile/img/*.svg
// Usage: npm run profile
//
// GitHub strips CSS from a README, but not from an SVG shown as an image. Such an image
// can't load other files, so the font and wallpaper are embedded in each one.

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../site/lib/content.mjs';
import { STATUS_COLOURS } from '../site/lib/hub-data.mjs';
import { facts, extraCards, website, buttonColours, hotbar } from './content.mjs';

const file = path => new URL(path, import.meta.url);
const base64 = async path => (await readFile(file(path))).toString('base64');

const { site, projects, fortunes } = await loadContent(fileURLToPath(file('../content')));
const hero = { title: 'twan@mosskernel: ~', name: site.name, intro: site.intro, facts: [['study', site.status], ...facts], fortunes };
const cards = [...projects.filter(p => p.card), ...extraCards];
const buttons = [website, ...site.links.filter(l => l.label !== 'github')].map(l => ({ ...l, id: l.label.replace(/\W/g, '-'), colour: buttonColours[l.label] ?? 'subtle' }));

const palettes = JSON.parse(await readFile(file('../theme/palette.json'), 'utf8'));
const fonts = { 400: await base64('fonts/Regular.woff2'), 700: await base64('fonts/Bold.woff2') };
const mark = (await readFile(file('../theme/brand/mosskernel-mark.svg'), 'utf8')).replace(/^<svg[^>]*>|<\/svg>\s*$/g, '');
const wallpapers = { dark: await base64('wallpaper-dark.webp'), light: await base64('wallpaper-light.webp') };

const ADVANCE = 0.6; // JetBrains Mono: every glyph is 0.6em wide
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function wrap(text, columns) {
	const lines = [''];
	for (const word of text.split(' ')) {
		const line = lines.at(-1);
		if (line && line.length + 1 + word.length > columns) lines.push(word);
		else lines[lines.length - 1] = line ? `${line} ${word}` : word;
	}
	return lines;
}

const text = (x, y, fill, content, attrs = '') => `<text x="${x}" y="${y}" class="${fill}" ${attrs}>${esc(content)}</text>`;
const pixelMark = (x, y, size) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 8 8" shape-rendering="crispEdges">${mark}</svg>`;

// Pseudo-random but repeatable, so a rebuild without changes gives the same files
function random(seed) {
	let s = seed;
	return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function svg(mode, width, height, title, body, { css = '', weights = [400, 700] } = {}) {
	const faces = weights.map(w => `@font-face{font-family:JBM;font-weight:${w};src:url(data:font/woff2;base64,${fonts[w]}) format('woff2')}`);
	const fills = Object.entries(palettes[mode]).map(([name, hex]) => `.${name}{fill:${hex}}`);
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
<title>${esc(title)}</title>
<style>${faces.join('')}
text{font-family:JBM,'JetBrains Mono',ui-monospace,monospace;font-size:13px;white-space:pre}
.b{font-weight:700}
${fills.join('')}
${css}</style>
${body}
</svg>
`;
}

function drawHero(mode, narrow) {
	const c = palettes[mode];
	const W = narrow ? 440 : 880;
	const size = narrow ? 13 : 15;
	const cell = size * ADVANCE;
	const row = narrow ? 21 : 24;
	const win = { x: narrow ? 14 : 56, y: narrow ? 84 : 130 };
	win.w = W - 2 * win.x;
	const left = win.x + (narrow ? 14 : 22);
	const columns = Math.floor((win.x + win.w - 14 - left) / cell);
	let y = win.y + 30 + row + 4;
	let clock = 0.6; // seconds since the image loaded
	const body = [];
	const css = [];

	// A typed command: a cover the colour of the window steps aside one cell at a time
	const prompt = () => text(left, y, 'moss b', '~') + text(left + 2 * cell, y, 'core b', '❯');
	const command = (id, name) => {
		const x = left + 4 * cell;
		appear(prompt());
		clock += 0.4;
		const seconds = name.length * 0.09;
		body.push(`<g class="out" style="animation-delay:${clock.toFixed(2)}s">${text(x, y, 'text', name)}</g>`
			+ `<rect id="${id}" class="base" x="${x + name.length * cell}" y="${y - size}" width="${name.length * cell + 1}" height="${size + 6}"/>`);
		css.push(`#${id}{opacity:0;animation:${id} ${seconds}s steps(${name.length}) ${clock.toFixed(2)}s backwards}@keyframes ${id}{from{opacity:1;transform:translateX(-${name.length * cell}px)}to{opacity:1;transform:none}}`);
		clock += seconds + 0.25;
	};
	const appear = (content) => {
		body.push(`<g class="out" style="animation-delay:${clock.toFixed(2)}s">${content}</g>`);
		clock += 0.09;
	};

	command('c1', 'whoami');
	y += narrow ? 14 : 16;
	const art = narrow ? 64 : 128;
	const markY = y;
	appear(pixelMark(left, markY, art));
	const x = left + art + (narrow ? 16 : 28);
	if (narrow) {
		appear(text(x, y + 15, 'core b', hero.name, 'style="font-size:17px"'));
		wrap(hero.intro, Math.floor((win.x + win.w - 12 - x) / cell)).forEach((line, i) => appear(text(x, y + 37 + i * 18, 'text', line)));
		y += art + row + 10;
	} else {
		appear(text(x, y + 16, 'core b', hero.name, 'style="font-size:20px"'));
		appear(text(x, y + 42, 'text', hero.intro));
		y += 72;
	}
	const factX = narrow ? left : x;
	for (const [key, value] of hero.facts) {
		appear(text(factX, y, 'moss', key) + text(factX + 8 * cell, y, 'subtle', value));
		y += narrow ? row : 21;
	}
	y = narrow ? y + 12 : Math.max(y, markY + art) + 28;

	command('c2', 'fortune | moss');
	y += row;
	const each = 6;
	const total = hero.fortunes.length * each;
	const share = 100 / hero.fortunes.length;
	const rows = Math.max(...hero.fortunes.map(f => wrap(f, columns).length));
	hero.fortunes.forEach((fortune, i) => {
		const lines = wrap(fortune, columns).map((line, n) => text(left, y + n * row, 'glowberry', line)).join('');
		body.push(`<g class="f" style="animation-delay:${(clock + i * each).toFixed(2)}s"${i ? ' opacity="0"' : ''}>${lines}</g>`);
	});
	css.push(`.f{animation:f ${total}s linear infinite backwards}@keyframes f{0%{opacity:0}1%,${(share - 1).toFixed(2)}%{opacity:1}${share.toFixed(2)}%,100%{opacity:0}}`);
	y += rows * row;
	appear(prompt() + `<rect class="core cur" x="${left + 4 * cell}" y="${y - size + 1}" width="${cell}" height="${size + 3}"/>`);
	win.h = y + 18 - win.y;

	const H = win.y + win.h + (narrow ? 26 : 48);
	// drawn 50 taller than the image, so that the moon sits just behind the window's top edge
	const scene = `<defs><clipPath id="r"><rect width="${W}" height="${H}" rx="8"/></clipPath></defs>
<g clip-path="url(#r)">
<image href="data:image/webp;base64,${wallpapers[mode]}" width="${W}" height="${H + 50}" y="-50" preserveAspectRatio="xMidYMax slice"/>`;

	// Fireflies over the lake and between the trees, some behind the window
	const rnd = random(7);
	const flies = Array.from({ length: narrow ? 12 : 26 }, () => {
		const fx = Math.round(rnd() * W);
		const fy = Math.round(H * (0.35 + rnd() * 0.65));
		return `<circle class="${mode === 'dark' ? 'core' : 'moss'} fly" cx="${fx}" cy="${fy}" r="${(1.2 + rnd() * 1.2).toFixed(1)}" style="animation-duration:${(6 + rnd() * 7).toFixed(1)}s;animation-delay:-${(rnd() * 12).toFixed(1)}s"/>`;
	}).join('');

	const chrome = `<rect x="${win.x}" y="${win.y}" width="${win.w}" height="${win.h}" rx="6" fill="${c.base}" stroke="${c.highlight}"/>
<path d="M${win.x + 0.5} ${win.y + 30}v-24a5.5 5.5 0 0 1 5.5 -5.5h${win.w - 12}a5.5 5.5 0 0 1 5.5 5.5v24z" fill="${c.surface}"/>
<path d="M${win.x} ${win.y + 30.5}h${win.w}" stroke="${c.highlight}"/>
${pixelMark(win.x + 10, win.y + 7, 16)}
${text(win.x + win.w / 2, win.y + 20, 'subtle', hero.title, 'text-anchor="middle" style="font-size:12px"')}
${text(win.x + win.w - 12, win.y + 20, 'subtle', '─ □ ✕', 'text-anchor="end" style="font-size:12px"')}`;

	css.push(`text{font-size:${size}px}
.out{animation:out .01s backwards}@keyframes out{from{opacity:0}}
.cur{animation:cur 1.1s steps(1) infinite}@keyframes cur{50%{opacity:0}}
.fly{opacity:.5;animation:fly 9s ease-in-out infinite}@keyframes fly{0%{opacity:0;transform:none}30%{opacity:.95}55%{opacity:.25}75%{opacity:.9}100%{opacity:0;transform:translate(18px,-70px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`);
	return svg(mode, W, H, `${hero.name}. ${hero.intro}`, `${scene}\n${flies}\n${chrome}\n${body.join('\n')}\n</g>`, { css: css.join('\n') });
}

// Pixel moss along the bottom edge, in the greens of the mark. Each seed grows its own.
function drawMoss(width, bottom, seed) {
	const px = 3;
	const rnd = random(seed * 7919);
	const [a, b] = [rnd() * 6, rnd() * 6];
	const paths = { '#8bb347': '', '#719638': '', '#5b7a2d': '', '#475f25': '' };
	const greens = Object.keys(paths);
	for (let col = 0; col * px < width; col++) {
		const height = Math.max(1, Math.round(3 + 1.8 * Math.sin(col / 9 + a) + 1.3 * Math.sin(col / 4 + b) + rnd() * 1.6));
		for (let i = 0; i < height; i++) {
			const depth = height - 1 - i; // 0 is the lit top
			paths[greens[Math.min(3, Math.floor(depth * 0.7 + rnd() * 1.7))]] += `M${col * px} ${bottom - (i + 1) * px}h${px}v${px}h-${px}z`;
		}
	}
	return `<g shape-rendering="crispEdges">${Object.entries(paths).map(([fill, d]) => `<path fill="${fill}" d="${d}"/>`).join('')}</g>`;
}

function drawCard(mode, card, index) {
	const c = palettes[mode];
	const [W, H] = [418, 152];
	const moss = drawMoss(W, H, index + 1);
	const lines = wrap(card.card, 48);
	if (lines.length > 3) throw new Error(`${card.id}: text takes ${lines.length} lines, 3 fit`);
	const status = card.status
		? text(W - 18, 31, STATUS_COLOURS[card.statusKind] ?? 'subtle', `● ${card.status}`, 'text-anchor="end" style="font-size:12px"')
		: '';
	return svg(mode, W, H, card.name, `<defs><clipPath id="r"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="6"/></clipPath></defs>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6" fill="${c.base}"/>
<g clip-path="url(#r)">${moss}</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6" fill="none" stroke="${c.highlight}"/>
${text(18, 32, 'core b', card.name, 'style="font-size:16px"')}
${status}
${text(18, 52, 'muted', card.tags.join(' · '), 'style="font-size:12px"')}
${lines.map((line, i) => text(18, 77 + i * 19, 'text', line)).join('\n')}`);
}

function drawButton(mode, button) {
	const c = palettes[mode];
	const label = `${button.label} ↗`;
	const W = Math.round(label.length * 14 * ADVANCE) + 36;
	return svg(mode, W, 38, button.label, `<rect x=".5" y=".5" width="${W - 1}" height="37" rx="4" fill="${c.surface}" stroke="${c.highlight}"/>
<rect x="1" y="34" width="${W - 2}" height="3" class="${button.colour}"/>
${text(W / 2, 23, button.colour, label, 'text-anchor="middle" style="font-size:14px"')}`, { weights: [400] });
}

const shade = (hex, by) => `#${[1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * by))).toString(16).padStart(2, '0')).join('')}`;

function drawHotbar(mode) {
	const c = palettes[mode];
	const [slot, W, H] = [92, 9 * 92 + 8, 122];
	const slots = hotbar.map((name, i) => {
		const x = 4 + i * slot;
		const rnd = random(name.length * 131 + i + 1);
		const pixels = Array.from({ length: 64 }, (_, n) => {
			const [col, line] = [n % 8, n >> 3];
			const edge = line === 0 || col === 0 ? 1.12 : line === 7 || col === 7 ? 0.74 : 1;
			return `<rect x="${x + 22 + col * 6}" y="${17 + line * 6}" width="6" height="6" fill="${shade(c[name], edge * (0.86 + Math.floor(rnd() * 4) * 0.06))}"/>`;
		}).join('');
		return `<rect x="${x + 4}" y="4" width="${slot - 8}" height="74" fill="${c.surface}" stroke="${c.highlight}" stroke-width="4"/>
<g shape-rendering="crispEdges">${pixels}</g>
${text(x + slot / 2, 98, 'text', name, 'text-anchor="middle" style="font-size:12px"')}
${text(x + slot / 2, 114, 'muted', c[name], 'text-anchor="middle" style="font-size:11px"')}`;
	});
	// the selected slot moves along the bar
	const css = `.sel{animation:sel 13.5s steps(9) infinite}@keyframes sel{to{transform:translateX(${9 * slot}px)}}
@media (prefers-reduced-motion:reduce){.sel{animation:none}}`;
	return svg(mode, W, H, 'The mosskernel palette', `<rect width="${W}" height="${H}" rx="6" fill="${c.base}"/>
${slots.join('\n')}
<rect class="sel" x="6" y="2" width="${slot - 4}" height="78" style="fill:none" stroke="${c.text}" stroke-width="4"/>`, { css, weights: [400] });
}

await rm(file('img/'), { recursive: true, force: true });
await mkdir(file('img/'), { recursive: true });
for (const mode of ['dark', 'light']) {
	const images = {
		hero: drawHero(mode, false),
		'hero-narrow': drawHero(mode, true),
		hotbar: drawHotbar(mode),
		...Object.fromEntries(cards.map((card, i) => [`card-${card.id}`, drawCard(mode, card, i)])),
		...Object.fromEntries(buttons.map(button => [`button-${button.id}`, drawButton(mode, button)])),
	};
	for (const [name, content] of Object.entries(images)) await writeFile(file(`img/${name}-${mode}.svg`), content);
}

// ── README.md ──────────────────────────────────────────────

const picture = (name, alt, size, narrow = false) => {
	const source = (media, image) => `<source media="${media}" srcset="profile/img/${image}.svg">`;
	const phone = narrow ? ['dark', 'light'].map(m => source(`(max-width: 600px) and (prefers-color-scheme: ${m})`, `${name}-narrow-${m}`)).join('') : '';
	return `<picture>${phone}${source('(prefers-color-scheme: dark)', `${name}-dark`)}<img src="profile/img/${name}-light.svg" alt="${esc(alt)}" ${size}></picture>`;
};
const link = (href, content) => `<a href="${esc(href)}">${content}</a>`;

const values = {
	hero: link(website.href, picture('hero', `${hero.name}. ${hero.intro} ${hero.facts.map(([key, value]) => `${key}: ${value}.`).join(' ')}`, 'width="100%"', true)),
	buttons: buttons.map(b => link(b.href, picture(`button-${b.id}`, b.label, 'height="38"'))).join('\n'),
	cards: cards.map(c => link(c.repo, picture(`card-${c.id}`, `${c.name}: ${c.card}`, 'width="418"'))).join('\n'),
	hotbar: link('theme', picture('hotbar', `The mosskernel palette as a hotbar: ${hotbar.join(', ')}`, 'width="100%"')),
	list: cards.map((c) => {
		const more = [c.url && `[${new URL(c.url).host}](${c.url})`, c.paper && `[paper](${c.paper.href})`].filter(Boolean);
		return `- **[${c.name}](${c.repo})**: ${c.card}${more.length ? ` (${more.join(', ')})` : ''}`;
	}).join('\n'),
	email: site.links.find(l => l.label === 'email').href,
};
const template = await readFile(file('README.template.md'), 'utf8');
await writeFile(file('../README.md'), template.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key]));
