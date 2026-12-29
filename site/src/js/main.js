// Page entry: start the terminal, wire the window, the buttons below it, the hash
// and the plain-version switch.

import { Host } from './host.js';
import { initWindow } from './window.js';
import { hashEntries, resolveHash } from './hash.js';

const html = document.documentElement;
const data = JSON.parse(document.getElementById('hub-data').textContent);
const entries = hashEntries(data.hub);
const win = document.querySelector('.window');
const titleEl = document.getElementById('win-title');

const host = new Host({
	pre: win.querySelector('.grid'),
	input: win.querySelector('.grid-input'),
	hubData: data.hub,
	termData: data.term,
	onTitle: t => {
		if (titleEl.textContent !== t) titleEl.textContent = t;
	},
	onSelect: id => {
		if (id && location.hash.slice(1) !== id) history.replaceState(null, '', `#${encodeURIComponent(id)}`);
	},
});

initWindow(win, {
	onClose: () => host.exit(),
	onRestore: () => win.querySelector('.grid-input').focus({ preventScroll: true }),
});

// Buttons below the window drive hub; without JS they are plain anchors.
document.querySelectorAll('.buttons a[data-tab]').forEach(a => {
	a.addEventListener('click', e => {
		e.preventDefault();
		if (html.classList.contains('plain')) togglePlain();
		win.classList.remove('min');
		host.runHub(a.dataset.tab);
	});
});

window.addEventListener('hashchange', () => {
	if (location.hash.length > 1) host.runHub(resolveHash(location.hash, entries).id);
});

// Skip link: switch between the terminal and the plain version.
const skip = document.querySelector('.skip');
const plainLinks = document.querySelectorAll('#plain a');
function togglePlain() {
	const plain = html.classList.toggle('plain');
	skip.textContent = plain ? 'terminal version of this page' : 'plain version of this page';
	plainLinks.forEach(a => (plain ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1')));
	if (plain) document.getElementById('plain').focus();
	else win.querySelector('.grid-input').focus({ preventScroll: true });
}
skip.addEventListener('click', e => {
	e.preventDefault();
	togglePlain();
});

const deep = location.hash.length > 1;
// The login plays on every load; any key or click skips it. A deep link
// lands on its entry once hub starts.
host.start({
	boot: true,
	initialId: deep ? resolveHash(location.hash, entries).id : null,
});
