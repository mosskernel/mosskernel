// theme/palette.json → the CSS variables every colour on the site comes from.

const variables = colours => Object.entries(colours).map(([name, hex]) => `--${name}: ${hex};`).join(' ');

export const paletteCss = ({ dark, light }) => `:root { ${variables(dark)} }
@media (prefers-color-scheme: light) { :root { ${variables(light)} } }
`;
