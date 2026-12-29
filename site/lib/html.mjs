// Small HTML helpers for the page renderer.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(s) {
	return String(s).replace(/[&<>"']/g, c => ESCAPES[c]);
}

export function externalLinks(html) {
	return html.replace(/<a href="(https?:\/\/[^"]*)"(?![^>]*\btarget=)/g, '<a href="$1" target="_blank" rel="noopener noreferrer"');
}

export function langClass(tag) {
	return 'lang-' + tag.toLowerCase().replace(/\+/g, 'p').replace(/#/g, 'sharp').replace(/[^a-z0-9]/g, '');
}
