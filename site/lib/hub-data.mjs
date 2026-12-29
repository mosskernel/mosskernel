// Content → the data the hub TUI renders in the browser.

import { toBlocks } from './markdown-blocks.mjs';

const LANG_COLOURS = { 'c++': 'redstone', typescript: 'prismarine', javascript: 'glowberry', java: 'amethyst', c: 'moss' };
export const STATUS_COLOURS = { active: 'core', live: 'prismarine', thesis: 'amethyst' };

export const langColour = tag => LANG_COLOURS[tag.toLowerCase()] ?? 'subtle';

function projectEntry(p) {
	const meta = [[{ t: p.tags.join(' · '), s: 'subtle' }]];
	if (p.status) meta[0].push({ t: `   ● ${p.status}`, s: STATUS_COLOURS[p.statusKind] ?? 'subtle' });
	if (p.paper) {
		meta.push([]);
		meta.push([{ t: 'paper  ', s: 'muted' }, { t: p.paper.title, s: 'lapis u', href: p.paper.href }]);
		if (p.paper.venue) meta.push([{ t: '       ' + p.paper.venue, s: 'muted' }]);
	}
	const links = [{ label: 'repo', href: p.repo }];
	if (p.url) links.push({ label: new URL(p.url).host, href: p.url });
	if (p.paper) links.push({ label: 'paper (pdf)', href: p.paper.href });
	return {
		id: p.id,
		tab: 'projects',
		title: p.name,
		right: { t: p.tags[0], s: langColour(p.tags[0]) },
		meta,
		body: toBlocks(p.body),
		links,
		openUrl: p.url ?? p.repo,
	};
}

function postEntry(p) {
	return {
		id: p.id,
		tab: 'blog',
		title: p.title,
		left: { t: p.date, s: 'muted' },
		meta: [[{ t: p.date, s: 'muted' }]],
		body: toBlocks(p.body),
		links: [],
	};
}

function aboutEntry(a) {
	return { id: a.id, tab: 'about', title: a.title, meta: [], body: toBlocks(a.body), links: [] };
}

export function buildHubData(content) {
	const { name, intro, status, links } = content.site;
	return {
		site: { name, intro, status, links },
		tabs: [
			{ id: 'projects', label: 'projects', entries: content.projects.map(projectEntry) },
			{ id: 'blog', label: 'blog', entries: content.posts.map(postEntry) },
			{ id: 'about', label: 'about', entries: content.about.map(aboutEntry) },
		],
	};
}
