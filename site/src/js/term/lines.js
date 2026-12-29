// Shell output tokens → grid lines at a given width.

import { blocksToLines, textWidth, wrapRuns } from '../grid/text.js';

const STYLE = {
	text: 'text',
	muted: 'muted',
	accent: 'glowberry',
	error: 'redstone',
	warning: 'glowberry',
	heading: 'core b',
	subhead: 'moss b',
};

const MOTD = [
	[{ t: 'twankuipers.nl', s: 'glowberry' }, { t: '  ~  the page, as a terminal', s: 'subtle' }],
	[{ t: 'type ', s: 'subtle' }, { t: 'hub', s: 'prismarine' }, { t: ' to browse, ', s: 'subtle' }, { t: 'help', s: 'prismarine' }, { t: ' for commands', s: 'subtle' }],
];

function motd(width) {
	const w = Math.min(52, width);
	if (w < 6) return MOTD.flatMap(l => wrapRuns(l, width));
	const inner = w - 4;
	const out = [[{ t: '╭' + '─'.repeat(w - 2) + '╮', s: 'muted' }]];
	for (const l of MOTD) {
		for (const line of wrapRuns(l, inner)) {
			const pad = inner - textWidth(line.map(r => r.t).join(''));
			out.push([{ t: '│ ', s: 'muted' }, ...line, { t: ' '.repeat(Math.max(0, pad)) + ' │', s: 'muted' }]);
		}
	}
	out.push([{ t: '╰' + '─'.repeat(w - 2) + '╯', s: 'muted' }]);
	return out;
}

function lsGrid(entries, width) {
	const names = entries.map(e => ({ t: e.name + (e.type === 'dir' ? '/' : ''), s: e.type === 'dir' ? 'moss b' : 'text' }));
	const colW = Math.max(...names.map(n => textWidth(n.t))) + 2;
	const perRow = Math.max(1, Math.floor(width / colW));
	const out = [];
	for (let i = 0; i < names.length; i += perRow) {
		const row = names.slice(i, i + perRow).flatMap((n, j, arr) => (j < arr.length - 1 ? [n, { t: ' '.repeat(colW - textWidth(n.t)) }] : [n]));
		out.push(...wrapRuns(row, width));
	}
	return out;
}

const KEYWORDS = new Set(['blueprint', 'class', 'public', 'input', 'output', 'default', 'ensures', 'requires', 'throws', 'fn', 'let', 'if', 'else', 'while', 'return', 'struct', 'import']);
const TYPES = new Set(['u32', 'u64', 'i32', 'i64', 'f64', 'f32', 'bool', 'char', 'str', 'void']);
const TOKEN = /("(?:[^"\\]|\\.)*")|(\/\/.*)|([A-Za-z_]\w*)|(\d+(?:\.\d+)?)|(==>|->)|([^"\/A-Za-z_\d=-]+|.)/g;

/** One line of Blueprint source → styled runs. */
export function highlightBlueprint(line) {
	const runs = [];
	for (const m of line.matchAll(TOKEN)) {
		const [all, str, comment, word, num, arrow] = m;
		let s = 'text';
		if (str) s = 'moss';
		else if (comment) s = 'muted i';
		else if (num) s = 'glowberry';
		else if (arrow) s = 'subtle';
		else if (word) {
			if (TYPES.has(word)) s = 'prismarine';
			else if (KEYWORDS.has(word)) s = 'core';
			else if (line[m.index + all.length] === '(') s = 'lapis';
		} else s = /^\s+$/.test(all) ? 'text' : 'subtle';
		runs.push({ t: all, s });
	}
	return runs;
}

function plain(text, s, width) {
	return text.split('\n').flatMap(l => wrapRuns([{ t: l, s }], width));
}

export function tokensToLines(tokens, width) {
	width = Math.max(1, width);
	const out = [];
	for (const tok of tokens) {
		switch (tok.type) {
			case 'spacer': out.push([]); break;
			case 'runs': out.push(...wrapRuns(tok.runs, width)); break;
			case 'help-table':
				for (const [cmd, desc] of tok.rows) {
					out.push(...wrapRuns([{ t: '  ' + cmd.padEnd(18), s: 'prismarine' }, { t: desc, s: 'subtle' }], width));
				}
				break;
			case 'ls-grid': out.push(...lsGrid(tok.entries, width)); break;
			case 'project-row':
				out.push(...wrapRuns([{ t: '  ' + tok.name, s: 'glowberry' }, { t: '  ' + tok.path, s: 'muted' }], width));
				break;
			case 'preformatted': out.push(...plain(tok.text, 'text', width)); break;
			case 'markdown': out.push(...blocksToLines(tok.blocks ?? [], width)); break;
			case 'blueprint':
				for (const l of tok.text.split('\n')) out.push(...wrapRuns(highlightBlueprint(l.replace(/\t/g, '    ')), width));
				break;
			case 'motd': out.push(...motd(width)); break;
			default: out.push(...plain(tok.text ?? '', STYLE[tok.type] ?? 'text', width));
		}
	}
	return out;
}
