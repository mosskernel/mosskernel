// What only the profile README says. The rest comes from content/: the name, intro, status and
// links from site.yaml, the fortunes, and every project with a `card` text.
// After a change to any of them, or to the theme, run: npm run profile

// The facts under the name; the status in site.yaml goes first
export const facts = [
	['focus', 'Formal Methods and Tools'],
	['langs', 'C, C++, TypeScript, Python, Java'],
	['editor', 'neovim, inside a terminal'],
];

// Cards for repositories that aren't a project on the site
export const extraCards = [
	{ id: 'dotfiles', name: 'dotfiles', repo: 'https://github.com/mosskernel/dotfiles', tags: ['Lua', 'Hyprland'], card: 'More documented than my actual projects. Hyprland, kitty, neovim, waybar and rofi, all covered in moss.' },
];

export const website = { label: 'twankuipers.nl', href: 'https://twankuipers.nl' };

// Colours are names from theme/palette.json
export const buttonColours = { 'twankuipers.nl': 'core', email: 'glowberry', linkedin: 'lapis' };

// nine slots, like any respectable hotbar
export const hotbar = ['base', 'text', 'core', 'moss', 'redstone', 'glowberry', 'lapis', 'prismarine', 'amethyst'];
