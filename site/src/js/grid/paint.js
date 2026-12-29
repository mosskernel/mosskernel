// Screen → HTML for a <pre>. Consecutive cells with the same style, link and action
// share one element; box-drawing glyphs become one-cell spans whose lines CSS draws,
// so borders join without the gaps font glyphs leave.

const BOX = { '│': 'bx-v', '─': 'bx-h', '╭': 'bx-tl', '╮': 'bx-tr', '╰': 'bx-bl', '╯': 'bx-br', '┃': 'bx-v bx-thumb' };

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function cellHtml(c) {
	if (c.cont) return '';
	if (BOX[c.ch]) return `<span class="bx ${BOX[c.ch]}">${c.ch}</span>`;
	if (c.wide) return `<span class="w2">${esc(c.ch)}</span>`;
	return esc(c.ch);
}

function open(g) {
	const cls = g.cls ? ` class="${g.cls}"` : '';
	const act = g.act ? ` data-act="${esc(g.act)}"` : '';
	// The grid is aria-hidden, so its links stay out of the tab order (keys and clicks drive it).
	if (g.href?.startsWith('#')) return [`<a href="${esc(g.href)}" data-internal tabindex="-1"${cls}${act}>`, '</a>'];
	if (g.href) return [`<a href="${esc(g.href)}" target="_blank" rel="noopener noreferrer" tabindex="-1"${cls}${act}>`, '</a>'];
	if (cls || act) return [`<span${cls}${act}>`, '</span>'];
	return ['', ''];
}

export function toHtml(screen) {
	const { cursor } = screen;
	return screen.cells.map((row, y) => {
		let out = '';
		let group = null;
		const close = () => {
			if (!group) return;
			const [a, b] = open(group);
			out += a + group.html + b;
			group = null;
		};
		row.forEach((c, x) => {
			const isCursor = cursor && cursor.x === x && cursor.y === y;
			const cls = [c.s, isCursor ? 'cursor' : ''].filter(Boolean).join(' ');
			if (!group || group.cls !== cls || group.href !== c.href || group.act !== c.act) {
				if (!(c.cont && group)) {
					close();
					group = { cls, href: c.href, act: c.act, html: '' };
				}
			}
			group.html += cellHtml(c);
		});
		close();
		return out;
	}).join('\n');
}
