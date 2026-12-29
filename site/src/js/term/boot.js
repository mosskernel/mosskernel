// The boot sequence: an SSH login, the motd, then `hub`. Pure data: the host plays
// the steps into the shell, waiting `delay` ms before each, and skips on any input.
// A step with `replaceLast` swaps the last printed line (the animated dots).
// After the window was closed it opens with a remark and plays slower.

import { prompt } from './shell.js';

const runs = (...r) => ({ type: 'runs', runs: r });
const blank = { type: 'spacer' };

export function bootSteps({ closed = false } = {}) {
	const authing = dots => runs({ t: 'Authenticating ', s: 'subtle' }, ...(dots ? [{ t: '.'.repeat(dots), s: 'glowberry' }] : []));
	const steps = [
		...(closed ? [{ delay: 0, tokens: [{ type: 'muted', text: "if only someone didn't close the terminal..." }] }, { delay: 220, tokens: [blank] }] : []),
		{ delay: 40, tokens: [blank] },
		{ delay: 80, tokens: [runs({ t: 'Connecting to ', s: 'subtle' }, { t: 'twankuipers.nl', s: 'glowberry' }, { t: '...', s: 'subtle' })] },
		{ delay: 180, tokens: [blank] },
		{ delay: 60, tokens: [{ type: 'muted', text: 'SSH-2.0-OpenSSH_9.6' }] },
		{ delay: 100, tokens: [blank] },
		{ delay: 400, tokens: [authing(0)] },
		{ delay: 180, replaceLast: true, tokens: [authing(1)] },
		{ delay: 180, replaceLast: true, tokens: [authing(2)] },
		{ delay: 180, replaceLast: true, tokens: [authing(3)] },
		{ delay: 300, tokens: [runs({ t: 'Authenticated.', s: 'prismarine' })] },
		{ delay: 80, tokens: [blank] },
		{ delay: 30, tokens: [runs({ t: 'Last login: a long time ago from ', s: 'muted' }, { t: 'somewhere', s: 'subtle' })] },
		{ delay: 20, tokens: [blank] },
		{ delay: 80, tokens: [{ type: 'motd' }] },
		{ delay: 60, tokens: [blank] },
		{ delay: 100, tokens: [runs(...prompt('~'), { t: 'hub', s: 'text' })] },
	];
	if (!closed) return steps;
	return steps.map(s => ({ ...s, delay: Math.round(s.delay * 1.75) }));
}
