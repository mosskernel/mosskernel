import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../lib/content.mjs';
import { escapeHtml, externalLinks, langClass } from '../lib/html.mjs';
import { renderPage } from '../lib/render-page.mjs';

const FIXTURES = fileURLToPath(new URL('./fixtures/content', import.meta.url));
const TEMPLATE = '<title>{{title}}</title><meta content="{{description}}"><div id="plain">{{plain}}</div>{{buttons}}<script type="application/json" id="hub-data">{{data}}</script>';
const render = async (data = { projectIds: ['beta'] }) => renderPage(TEMPLATE, await loadContent(FIXTURES), data);
const plainPart = html => html.slice(html.indexOf('<div id="plain">'), html.indexOf('<nav class="buttons"'));
const dataPart = html => html.slice(html.indexOf('id="hub-data">') + 14, html.lastIndexOf('</script>'));

test('escapeHtml escapes markup and quotes', () => {
	assert.equal(escapeHtml(`<a href="x">&'`), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
});

test('externalLinks marks only http(s) anchors', () => {
	assert.equal(
		externalLinks('<a href="https://x">x</a> <a href="#y">y</a>'),
		'<a href="https://x" target="_blank" rel="noopener noreferrer">x</a> <a href="#y">y</a>',
	);
});

test('langClass slugs language names', () => {
	assert.equal(langClass('C++'), 'lang-cpp');
	assert.equal(langClass('TypeScript'), 'lang-typescript');
	assert.equal(langClass('C'), 'lang-c');
});

test('fills title and escaped description', async () => {
	const html = await render();
	assert.ok(html.includes('<title>Test Site: projects</title>'));
	assert.ok(html.includes('content="A &quot;quoted&quot; &amp; &lt;tagged&gt; description."'));
});

test('plain copy has every entry, escaped', async () => {
	const html = await render();
	for (const id of ['alpha', 'beta', 'new-post', 'old-post', 'whoami', 'contact']) assert.ok(html.includes(`<article class="entry" id="${id}"`), id);
	assert.ok(html.includes('Beta &amp; &lt;Co&gt;'));
	assert.ok(html.includes('A Paper Title'));
});

test('links in the plain copy are out of the tab order', async () => {
	const anchors = plainPart(await render()).match(/<a [^>]*>/g);
	assert.ok(anchors.length > 5);
	for (const a of anchors) assert.match(a, /tabindex="-1"/, a);
});

test('buttons link to the first entry of each tab and the site links', async () => {
	const html = await render();
	const nav = html.slice(html.indexOf('<nav class="buttons"'));
	for (const href of ['#beta', '#new-post', '#whoami', 'https://github.com/example', 'mailto:test@example.com']) {
		assert.ok(nav.includes(`href="${href}"`), href);
	}
	assert.doesNotMatch(nav.slice(0, nav.indexOf('</nav>')), /tabindex="-1"/);
});

test('data is inlined as JSON without closing the script early', async () => {
	const html = await render({ story: 'x</script><b>y' });
	const json = dataPart(html);
	assert.ok(!json.includes('</script'));
	assert.deepEqual(JSON.parse(json), { story: 'x</script><b>y' });
});
