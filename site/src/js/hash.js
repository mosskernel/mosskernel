// Deep links: the URL hash names an entry id.

export function resolveHash(hash, entries) {
	const raw = String(hash).replace(/^#/, '');
	let id;
	try {
		id = decodeURIComponent(raw);
	} catch {
		id = raw; // malformed percent-encoding: no entry matches, so fall back below
	}
	const match = entries.find(e => e.id === id) ?? entries[0];
	return { id: match.id, tab: match.tab };
}

/** Every hub entry as { id, tab }, in tab order. */
export function hashEntries(hubData) {
	return hubData.tabs.flatMap(t => t.entries.map(e => ({ id: e.id, tab: t.id })));
}
