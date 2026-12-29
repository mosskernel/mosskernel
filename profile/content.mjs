// Everything the profile images say. Edit, then run: node profile/build.mjs
// The README's alt texts and its plain version are written by hand: keep them in step.

export const hero = {
	title: 'twan@mosskernel: ~',
	name: 'twan kuipers',
	intro: 'Compilers, language design and tools close to the machine.',
	facts: [
		['study', 'MSc CS @ University of Twente'],
		['focus', 'Formal Methods and Tools'],
		['langs', 'C, C++, TypeScript, Python, Java'],
		['editor', 'neovim, inside a terminal'],
	],
	// shown in turn, forever
	fortunes: [
		'low level is not a skill. it is a personality disorder.',
		'I am the undefined behaviour.',
		"a segfault is just the computer's way of saying 'interesting choice'.",
		"requires: you know what you're doing. ensures: you don't.",
		'I have 847 lines in my init.lua. I am not sorry.',
		"I don't write defensive code. I write code that makes you defensive.",
	],
};

// colour: a name from theme/palette.json, for the status
export const cards = [
	{ id: 'blueprintscript', name: 'BlueprintScript', tags: 'C++ · LLVM', status: 'bachelor thesis', colour: 'amethyst', text: 'What if contracts made code faster? A small language that hands its contracts to the LLVM optimiser.' },
	{ id: 'blueprint', name: 'Blueprint', tags: 'C++ · LLVM', status: 'active', colour: 'core', text: 'My own programming language: object-oriented structure, functional-style generics and design by contract.' },
	{ id: 'axon', name: 'axon', tags: 'C', status: 'active', colour: 'core', text: 'A terminal editor kernel where everything is a plugin. Even moving the cursor.' },
	{ id: 'notch', name: 'notch', tags: 'C++ · GitHub Actions', status: 'active', colour: 'core', text: 'One interface to build, test and lint any repository, and automatic versions from Conventional Commits.' },
	{ id: 'track-arcade', name: 'Track Arcade', tags: 'TypeScript · NestJS · React', text: 'A party game for your Spotify playlists. Did this song come out before or after the year on the TV?' },
	{ id: 'score-card-creator', name: 'Score Card Creator', tags: 'JavaScript', status: 'live', colour: 'prismarine', text: 'Printable score cards for Qwixx-style dice games, drawn from a tiny text language.' },
	{ id: 'nvimulator', name: 'Nvimulator', tags: 'Java · jEdit', text: "A (Neo)vim emulator for jEdit, so Isabelle doesn't cost me my muscle memory." },
	{ id: 'relativelinenumbers', name: 'RelativeLineNumbers', tags: 'Java · jEdit', text: "Nvimulator's companion: shows each line's distance from the caret, matching Vim exactly." },
	{ id: 'tmux-compose', name: 'tmux-compose', tags: 'C', text: 'Makes docker compose and tmux feel like one tool: your whole stack in one session.' },
	{ id: 'dotfiles', name: 'dotfiles', tags: 'Lua · Hyprland', text: 'More documented than my actual projects. Hyprland, kitty, neovim, waybar and rofi, all covered in moss.' },
];

export const buttons = [
	{ id: 'site', label: 'twankuipers.nl', colour: 'core' },
	{ id: 'email', label: 'email', colour: 'glowberry' },
	{ id: 'linkedin', label: 'linkedin', colour: 'lapis' },
];

// nine slots, like any respectable hotbar
export const hotbar = ['base', 'text', 'core', 'moss', 'redstone', 'glowberry', 'lapis', 'prismarine', 'amethyst'];
