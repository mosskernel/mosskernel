import { fileURLToPath } from 'node:url';
import { loadContent } from '../../lib/content.mjs';
import { buildHubData } from '../../lib/hub-data.mjs';

const FIXTURES = fileURLToPath(new URL('./content', import.meta.url));
export const hubData = buildHubData(await loadContent(FIXTURES));

/** A deep copy of hubData with alpha's body replaced. */
export function withAlphaBody(body) {
	const data = structuredClone(hubData);
	data.tabs[0].entries.find(e => e.id === 'alpha').body = body;
	return data;
}
