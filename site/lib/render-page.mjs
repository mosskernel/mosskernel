// Render the static page from the template and content.

import { escapeHtml as e, externalLinks, langClass } from './html.mjs';

const ext = (href, label) => `<a href="${e(href)}">${e(label)}</a>`;

function renderHeader(site) {
	const links = site.links.map(l => ext(l.href, l.label)).join(' · ');
	return `<header class="site-header">
	<h1 class="site-name">${e(site.name)}</h1>
	<p class="site-intro">${e(site.intro)}</p>
	<p class="site-status">${e(site.status)}</p>
	<p class="site-links">${links}</p>
</header>`;
}

function hostOf(url) {
	return new URL(url).host;
}

function projectArticle(p) {
	const tags = p.tags.map((t, i) => `<li class="tag${i === 0 ? ' ' + langClass(t) : ''}">${e(t)}</li>`).join('');
	const status = p.status
		? `<span class="status${p.statusKind ? ' status-' + p.statusKind : ''}">● ${e(p.status)}</span>`
		: '';
	const paper = p.paper
		? `<div class="paper"><span class="paper-label">paper</span><a href="${e(p.paper.href)}">${e(p.paper.title)}</a>${p.paper.venue ? `<span class="paper-venue">${e(p.paper.venue)}</span>` : ''}</div>`
		: '';
	const links = [`<li>${ext(p.repo, 'repo')}</li>`];
	if (p.url) links.push(`<li>${ext(p.url, hostOf(p.url))}</li>`);
	if (p.paper) links.push(`<li>${ext(p.paper.href, 'paper (pdf)')}</li>`);
	return `<h2 class="entry-title">${e(p.name)}</h2>
		<div class="entry-meta"><ul class="tags">${tags}</ul>${status}</div>
		${paper}
		<div class="story">${p.html}</div>
		<ul class="links">${links.join('')}</ul>`;
}

function postArticle(p) {
	return `<h2 class="entry-title">${e(p.title)}</h2>
		<div class="entry-meta"><time datetime="${e(p.date)}">${e(p.date)}</time></div>
		<div class="story">${p.html}</div>`;
}

function aboutArticle(a) {
	return `<h2 class="entry-title">${e(a.title)}</h2>
		<div class="story">${a.html}</div>`;
}

const TABS = [
	{ tab: 'projects', source: 'projects', article: projectArticle },
	{ tab: 'blog', source: 'posts', article: postArticle },
	{ tab: 'about', source: 'about', article: aboutArticle },
];

// The plain, semantic copy of the whole site: what screen readers, search engines
// and no-JS visitors get. Its links are kept out of the tab order while the
// terminal is shown (see the skip link in the template).
function renderPlain(content) {
	const sections = TABS.map(({ tab, source, article }) => {
		const articles = content[source].map(x => `<article class="entry" id="${e(x.id)}" data-tab="${tab}">
		${article(x)}
	</article>`).join('\n\t');
		return `<section class="plain-section" aria-labelledby="plain-${tab}">
	<h2 id="plain-${tab}">${tab}</h2>
	${articles}
</section>`;
	}).join('\n');
	return `${renderHeader(content.site)}\n${sections}`.replace(/<a /g, '<a tabindex="-1" ');
}

function renderButtons(content) {
	const tabs = TABS.map(({ tab, source }) => {
		const first = content[source][0];
		return `<a class="btn" href="#${first ? e(first.id) : ''}" data-tab="${tab}">${tab}</a>`;
	});
	const links = content.site.links.map(l => `<a class="btn" href="${e(l.href)}">${e(l.label)}</a>`);
	return `<nav class="buttons" aria-label="site">
	${[...tabs, ...links].join('\n\t')}
</nav>`;
}

// JSON inside <script type="application/json">: only "<" needs escaping.
const inlineJson = data => JSON.stringify(data).replace(/</g, '\\u003c');

export function renderPage(template, content, data) {
	const values = {
		title: e(content.site.title),
		description: e(content.site.description),
		plain: renderPlain(content),
		buttons: renderButtons(content),
		data: inlineJson(data),
	};
	const html = template.replace(/\{\{(\w+)\}\}/g, (m, key) => (key in values ? values[key] : m));
	return externalLinks(html);
}
