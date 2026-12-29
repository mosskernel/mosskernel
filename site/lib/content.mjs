// Load and validate the site's content directory.

import { readFile, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { marked } from 'marked';
import YAML from 'yaml';

export class ContentError extends Error {
	constructor(file, message) {
		super(`${file}: ${message}`);
		this.name = 'ContentError';
		this.file = file;
	}
}

const ID_RE = /^[a-z0-9][a-z0-9-]*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const STATUS_KINDS = new Set(['active', 'live', 'thesis']);

async function exists(path) {
	try {
		await readdir(path);
		return true;
	} catch {
		return false;
	}
}

function parseFrontMatter(text, file) {
	const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
	if (!m) throw new ContentError(file, 'missing front matter (--- block at the top)');
	let data;
	try {
		data = YAML.parse(m[1]) ?? {};
	} catch (e) {
		throw new ContentError(file, `invalid front matter: ${e.message}`);
	}
	if (typeof data !== 'object' || Array.isArray(data)) throw new ContentError(file, 'front matter must be a mapping');
	return { data, body: m[2].trim() };
}

function requireString(data, key, file) {
	if (typeof data[key] !== 'string' || data[key].trim() === '') {
		throw new ContentError(file, `missing required field "${key}"`);
	}
	return data[key];
}

function optionalHttps(value, key, file) {
	if (value === undefined || value === null || value === '') return undefined;
	if (typeof value !== 'string' || !value.startsWith('https://')) {
		throw new ContentError(file, `"${key}" must be an https:// URL`);
	}
	return value;
}

function requireOrder(data, file) {
	if (!Number.isFinite(data.order)) throw new ContentError(file, 'missing required numeric field "order"');
	return data.order;
}

async function readSection(rootDir, section) {
	const dir = join(rootDir, section);
	if (!(await exists(dir))) return [];
	const names = (await readdir(dir)).filter(n => n.endsWith('.md')).sort();
	return Promise.all(names.map(async (name) => {
		const file = `${section}/${name}`;
		const id = name.slice(0, -3);
		if (!ID_RE.test(id)) throw new ContentError(file, `invalid id "${id}" (use lowercase letters, digits and dashes)`);
		const { data, body } = parseFrontMatter(await readFile(join(dir, name), 'utf8'), file);
		return { file, id, data, body, html: marked.parse(body) };
	}));
}

function toProject({ file, id, data, body, html }) {
	const name = requireString(data, 'name', file);
	if (!Array.isArray(data.tags) || data.tags.length === 0 || !data.tags.every(t => typeof t === 'string' && t)) {
		throw new ContentError(file, '"tags" must be a non-empty list of strings');
	}
	const repo = optionalHttps(requireString(data, 'repo', file), 'repo', file);
	const project = { id, name, order: requireOrder(data, file), tags: data.tags, repo, body, html };
	if (data.status) project.status = String(data.status);
	if (data.status_kind) {
		if (!STATUS_KINDS.has(data.status_kind)) {
			throw new ContentError(file, `"status_kind" must be one of: ${[...STATUS_KINDS].join(', ')}`);
		}
		project.statusKind = data.status_kind;
	}
	if (data.card) project.card = String(data.card); // one or two sentences, for the GitHub profile
	const url = optionalHttps(data.url, 'url', file);
	if (url) project.url = url;
	if (data.paper) {
		const paper = data.paper;
		const title = requireString(paper, 'title', `${file} (paper)`);
		const href = optionalHttps(requireString(paper, 'href', `${file} (paper)`), 'paper.href', file);
		project.paper = { title, venue: paper.venue ? String(paper.venue) : '', href };
	}
	return project;
}

function toPost({ file, id, data, body, html }) {
	const title = requireString(data, 'title', file);
	const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : data.date;
	if (typeof date !== 'string' || !DATE_RE.test(date) || Number.isNaN(Date.parse(date + 'T00:00:00Z'))
		|| new Date(date + 'T00:00:00Z').toISOString().slice(0, 10) !== date) {
		throw new ContentError(file, '"date" must be a valid YYYY-MM-DD date');
	}
	return { id, title, date, summary: data.summary ? String(data.summary) : '', body, html };
}

function toAbout({ file, id, data, body, html }) {
	return { id, title: requireString(data, 'title', file), order: requireOrder(data, file), body, html };
}

async function readExtras(rootDir) {
	const base = join(rootDir, 'extras');
	if (!(await exists(base))) return [];
	const entries = await readdir(base, { recursive: true, withFileTypes: true });
	const files = entries.filter(e => e.isFile());
	const extras = await Promise.all(files.map(async (e) => {
		const full = join(e.parentPath ?? e.path, e.name);
		return { path: relative(base, full).split(sep).join('/'), content: await readFile(full, 'utf8') };
	}));
	return extras.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

async function readFortunes(rootDir) {
	try {
		const text = await readFile(join(rootDir, 'fortunes.txt'), 'utf8');
		return text.split('\n').map(l => l.trim()).filter(Boolean);
	} catch {
		return [];
	}
}

async function readSite(rootDir) {
	let text;
	try {
		text = await readFile(join(rootDir, 'site.yaml'), 'utf8');
	} catch {
		throw new ContentError('site.yaml', 'file not found');
	}
	const data = YAML.parse(text) ?? {};
	const site = {};
	for (const key of ['title', 'name', 'intro', 'status', 'description']) site[key] = requireString(data, key, 'site.yaml');
	site.links = (data.links ?? []).map((l, i) => {
		if (!l || typeof l.label !== 'string' || typeof l.href !== 'string') {
			throw new ContentError('site.yaml', `links[${i}] needs "label" and "href"`);
		}
		return { label: l.label, href: l.href };
	});
	return site;
}

const byOrder = (a, b) => a.order - b.order || a.name?.localeCompare(b.name ?? '') || a.id.localeCompare(b.id);

export async function loadContent(rootDir) {
	const site = await readSite(rootDir);
	const [rawProjects, rawPosts, rawAbout] = await Promise.all(
		['projects', 'blog', 'about'].map(s => readSection(rootDir, s)),
	);

	const seen = new Map();
	for (const item of [...rawProjects, ...rawPosts, ...rawAbout]) {
		if (seen.has(item.id)) throw new ContentError(item.file, `duplicate id "${item.id}" (also used by ${seen.get(item.id)})`);
		seen.set(item.id, item.file);
	}

	const projects = rawProjects.map(toProject).sort(byOrder);
	const posts = rawPosts.map(toPost).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
	const about = rawAbout.map(toAbout).sort(byOrder);
	const [extras, fortunes] = await Promise.all([readExtras(rootDir), readFortunes(rootDir)]);

	return { site, projects, posts, about, extras, fortunes };
}
