// Build the interactive terminal's virtual filesystem from the site content.

import { ContentError } from './content.mjs';
import { toBlocks } from './markdown-blocks.mjs';

const dir = () => ({ type: 'dir', children: {} });
// Markdown files also carry their parsed blocks so the browser never parses Markdown.
const file = (content, name) => (name?.endsWith('.md') ? { type: 'file', content, blocks: toBlocks(content) } : { type: 'file', content });

function projectReadme(p) {
	const meta = [...p.tags, ...(p.status ? [p.status] : [])].join(' · ');
	const links = [`repo  → ${p.repo}`];
	if (p.url) links.push(`live  → ${p.url}`);
	if (p.paper) links.push(`paper → ${p.paper.title} ${p.paper.href}`);
	return `# ${p.name}\n\n${meta}\n\n${p.body}\n\n## Links\n${links.join('\n')}\n`;
}

// Walk/create directories for `parts`, returning the parent dir node.
function ensureDir(root, parts, sourcePath) {
	let node = root;
	for (const part of parts) {
		const next = node.children[part];
		if (next && next.type !== 'dir') {
			throw new ContentError(sourcePath, `conflicts with generated file "${part}"`);
		}
		node = node.children[part] ??= dir();
	}
	return node;
}

export function buildTerminalData(content) {
	const user = dir();

	const projects = (user.children.projects = dir());
	for (const p of content.projects) {
		projects.children[p.id] = { type: 'dir', children: { 'README.md': file(projectReadme(p), 'README.md') } };
	}

	const blog = (user.children.blog = dir());
	const oldestFirst = [...content.posts].reverse();
	oldestFirst.forEach((post, i) => {
		const name = `${String(i).padStart(2, '0')}-${post.id}.md`;
		blog.children[name] = file(`# ${post.title}\n> **${post.date}**\n\n${post.body}`, name);
	});

	for (const entry of content.about) {
		const name = entry.id === 'whoami' ? 'about.md' : `${entry.id}.md`;
		user.children[name] = file(`# ${entry.title}\n\n${entry.body}`, name);
	}

	for (const extra of content.extras) {
		const source = `extras/${extra.path}`;
		const parts = extra.path.split('/');
		const name = parts.pop();
		const parent = ensureDir(user, parts, source);
		if (parent.children[name]) {
			throw new ContentError(source, `would overwrite a generated file at ~/${extra.path}`);
		}
		parent.children[name] = file(extra.content, name);
	}

	const tree = { type: 'dir', children: { home: { type: 'dir', children: { user } } } };
	return { tree, fortunes: [...content.fortunes], projectIds: content.projects.map(p => p.id) };
}
