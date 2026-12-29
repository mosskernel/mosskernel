// Text measurement and layout on a character grid.
//
// Run  = { t: string, s?: string, href?: string, act?: string }
// Line = Run[]

const WIDE = /[ᄀ-ᅟ⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦\u{20000}-\u{3FFFD}]|\p{Emoji_Presentation}/u;
const ZERO = /[​-‍︀-️]|\p{M}/u;

/** Cells a single code point occupies: 0 (joiners, combining marks), 1 or 2. */
export function charWidth(ch) {
	if (ZERO.test(ch)) return 0;
	return WIDE.test(ch) ? 2 : 1;
}

export function textWidth(s) {
	let w = 0;
	for (const ch of s) w += charWidth(ch);
	return w;
}

const props = r => {
	const p = {};
	if (r.s) p.s = r.s;
	if (r.href) p.href = r.href;
	if (r.act) p.act = r.act;
	return p;
};

const same = (a, b) => a.s === b.s && a.href === b.href && a.act === b.act;

/** Styled characters → runs, merging neighbours with equal style. */
function toRuns(chars) {
	const out = [];
	for (const c of chars) {
		const last = out[out.length - 1];
		if (last && same(last, c.p)) last.t += c.ch;
		else out.push({ t: c.ch, ...c.p });
	}
	return out;
}

/**
 * Word-wrap runs to `width` cells. Styles and links survive breaks, the space at
 * a break is dropped, words longer than a line are hard-broken, '\n' forces a break.
 */
export function wrapRuns(runs, width) {
	width = Math.max(1, width);
	// Tokenize into words, spaces and newlines of styled characters.
	const tokens = [];
	let word = null;
	for (const r of runs) {
		const p = props(r);
		for (const ch of r.t) {
			if (ch === '\n') { word = null; tokens.push({ type: 'nl' }); continue; }
			if (ch === ' ') { word = null; tokens.push({ type: 'sp', chars: [{ ch, p, w: 1 }], w: 1 }); continue; }
			const w = charWidth(ch);
			if (!word) { word = { type: 'word', chars: [], w: 0 }; tokens.push(word); }
			if (w === 0 && word.chars.length) word.chars[word.chars.length - 1].ch += ch;
			else { word.chars.push({ ch, p, w }); word.w += w; }
		}
	}

	const lines = [];
	let line = [];
	let lineW = 0;
	let pending = []; // spaces waiting to see whether the next word fits
	let wrapped = false; // current line started because of a wrap
	const flush = () => { lines.push(toRuns(line)); line = []; lineW = 0; pending = []; };

	for (const tok of tokens) {
		if (tok.type === 'nl') { flush(); wrapped = false; continue; }
		if (tok.type === 'sp') {
			if (!(wrapped && lineW === 0)) pending.push(...tok.chars);
			continue;
		}
		const spaceW = pending.length;
		if (lineW > 0 && lineW + spaceW + tok.w > width) { flush(); wrapped = true; }
		else if (spaceW) {
			for (const c of pending) if (lineW < width) { line.push(c); lineW += 1; }
			pending = [];
		}
		for (const c of tok.chars) {
			if (lineW + c.w > width) { flush(); wrapped = true; }
			line.push(c);
			lineW += c.w;
		}
	}
	for (const c of pending) if (lineW < width) { line.push(c); lineW += 1; }
	if (line.length || lines.length === 0) lines.push(toRuns(line));
	return lines;
}

function prefixed(lines, first, rest) {
	return lines.map((l, i) => [i === 0 ? first : rest, ...l]);
}

function codeLine(text, width) {
	const chars = [];
	let w = 0;
	const all = Array.from(text.replace(/\t/g, '    '));
	const total = textWidth(text.replace(/\t/g, '    '));
	const room = total > width ? width - 1 : width;
	for (const ch of all) {
		const cw = charWidth(ch);
		if (w + cw > room) break;
		chars.push(ch);
		w += cw;
	}
	const line = [{ t: chars.join('') + ' '.repeat(room - w), s: 'code' }];
	if (total > width) line.push({ t: '›', s: 'code muted' });
	return line;
}

/** Lay out blocks (see lib/markdown-blocks.mjs) as lines `width` cells wide. */
export function blocksToLines(blocks, width) {
	if (width < 1) return [];
	const out = [];
	for (const b of blocks) {
		if (out.length) out.push([]);
		switch (b.type) {
			case 'p':
			case 'h':
				out.push(...wrapRuns(b.runs, width));
				break;
			case 'quote':
				out.push(...prefixed(wrapRuns(b.runs, width - 2), { t: '│ ', s: 'muted' }, { t: '│ ', s: 'muted' }));
				break;
			case 'list':
				b.items.forEach((item, i) => {
					const marker = b.ordered ? `${i + 1}. ` : '- ';
					const pad = ' '.repeat(marker.length);
					out.push(...prefixed(wrapRuns(item, width - marker.length), { t: marker, s: 'subtle' }, { t: pad }));
				});
				break;
			case 'code':
				for (const l of b.text.split('\n')) out.push(codeLine(l, width));
				break;
			case 'hr':
				out.push([{ t: '─'.repeat(width), s: 'muted' }]);
				break;
		}
	}
	return out;
}
