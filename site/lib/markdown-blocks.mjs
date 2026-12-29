// Markdown → a small block/run structure the browser can lay out on a character grid.
//
// Run   = { t: string, s?: string, href?: string }
// Block = { type: 'p'|'h'|'quote', runs } | { type: 'list', ordered, items: Run[][] }
//       | { type: 'code', text } | { type: 'hr' }

import { marked } from 'marked';

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#x27;': "'" };
const decode = s => s.replace(/&(amp|lt|gt|quot|#39|#x27);/g, m => ENTITIES[m]);

// Only links that are safe to put in an href survive; others keep their text.
const safeHref = href => (/^(https?:|mailto:|#)/i.test(href) ? href : undefined);

const join = (a, b) => [a, b].filter(Boolean).join(' ');

function run(t, s, href) {
	const r = { t };
	if (s) r.s = s;
	if (href) r.href = href;
	return r;
}

// Merge adjacent runs with identical style/href.
function compact(runs) {
	const out = [];
	for (const r of runs) {
		if (r.t === '') continue;
		const last = out[out.length - 1];
		if (last && last.s === r.s && last.href === r.href && r.t !== '\n' && last.t !== '\n') last.t += r.t;
		else out.push({ ...r });
	}
	return out;
}

function inline(tokens = [], style = '', href = undefined) {
	const out = [];
	for (const tok of tokens) {
		switch (tok.type) {
			case 'strong': out.push(...inline(tok.tokens, join(style, 'b'), href)); break;
			case 'em': out.push(...inline(tok.tokens, join(style, 'i'), href)); break;
			case 'del': out.push(...inline(tok.tokens, style, href)); break;
			case 'codespan': out.push(run(decode(tok.text), join(style, 'moss'), href)); break;
			case 'link': {
				const href = safeHref(tok.href);
				out.push(...inline(tok.tokens, href ? join(style, 'lapis u') : style, href));
				break;
			}
			case 'image': out.push(run(decode(tok.text || tok.title || 'image'), join(style, 'muted'), href)); break;
			case 'br': out.push(run('\n')); break;
			case 'text':
				if (tok.tokens) out.push(...inline(tok.tokens, style, href));
				else out.push(run(decode(tok.text), style, href));
				break;
			default: out.push(run(decode(tok.text ?? tok.raw ?? ''), style, href));
		}
	}
	return out;
}

// Inline runs of a container whose children may be paragraphs/text blocks (list items, quotes).
function flattenBlocks(tokens = []) {
	const out = [];
	for (const tok of tokens) {
		if (tok.type === 'space') continue;
		if (out.length) out.push(run(' '));
		if (tok.type === 'list') {
			tok.items.forEach((item, i) => {
				if (i) out.push(run(' '));
				out.push(...flattenBlocks(item.tokens));
			});
		} else if (tok.tokens) out.push(...inline(tok.tokens));
		else out.push(run(decode(tok.text ?? '')));
	}
	return out;
}

export function toBlocks(markdown) {
	const blocks = [];
	for (const tok of marked.lexer(markdown)) {
		switch (tok.type) {
			case 'space': break;
			case 'paragraph': blocks.push({ type: 'p', runs: compact(inline(tok.tokens)) }); break;
			case 'heading': blocks.push({ type: 'h', runs: compact(inline(tok.tokens, 'core b')) }); break;
			case 'list':
				blocks.push({ type: 'list', ordered: Boolean(tok.ordered), items: tok.items.map(item => compact(flattenBlocks(item.tokens))) });
				break;
			case 'blockquote': blocks.push({ type: 'quote', runs: compact(flattenBlocks(tok.tokens)) }); break;
			case 'code': blocks.push({ type: 'code', text: tok.text }); break;
			case 'hr': blocks.push({ type: 'hr' }); break;
			default: blocks.push({ type: 'p', runs: compact([run(decode(tok.text ?? tok.raw ?? '').trim())]) });
		}
	}
	return blocks;
}
