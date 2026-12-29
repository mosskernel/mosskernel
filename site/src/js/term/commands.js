// commands.js — command implementations. Each returns output tokens (see lines.js);
// a few special tokens (clear, enter-less, kernel-panic, exit, hub) are handled by the shell.

const TABS = ['projects', 'blog', 'about'];

export function buildCommands(fs, { fortunes = [], projectIds = [], entryIds = [] } = {}) {
	return {

		help(args) {
			return [
				{ type: 'heading', text: 'Available commands' },
				{ type: 'spacer' },
				{ type: 'help-table', rows: [
					['ls [path]',       'list directory contents'],
					['cd <path>',       'change directory'],
					['cat <file>',      'print file contents'],
					['less <file>',     'read file interactively'],
					['pwd',             'print working directory'],
					['clear',           'clear terminal'],
					['whoami',          'about me (short)'],
					['projects',        'list my projects'],
					['hub [tab|id]',    'browse projects, blog and about'],
					['open <project>',  'open a project in hub'],
					['exit',            'close the terminal'],
					['help',            'show this message'],
					['fortune',         'get a random fortune cookie'],
				]},
				{ type: 'spacer' },
				{ type: 'subhead', text: 'New here?' },
				{ type: 'muted', text: '  hub is the browsable version of this site; q quits back here.' },
				{ type: 'muted', text: '  Try: hub  |  hub blog  |  cat about.md  |  open blueprint' },
				{ type: 'spacer' },
				{ type: 'muted', text: '  tip: tab for autocomplete  ↑↓ for history  try: ls projects/' },
			];
		},

		ls(args) {
			const path = args[0] || '';
			const entries = fs.list(path);
			if (entries === null) {
				const node = fs.get(path);
				if (node?.type === 'file') return [{ type: 'text', text: path }];
				return [{ type: 'error', text: `ls: cannot access '${path}': No such file or directory` }];
			}
			entries.sort((a, b) => {
				if (a.type === b.type) return a.name.localeCompare(b.name);
				return a.type === 'dir' ? -1 : 1;
			});

			const visible = entries.filter(e => !e.hidden);
			if (visible.length === 0) return [{ type: 'muted', text: '(empty)' }];

			return [{ type: 'ls-grid', entries: visible }];
		},

		cd(args) {
			if (!args[0]) {
				fs.cd('/home/user');
				return [];
			}
			const err = fs.cd(args[0]);
			if (err) return [{ type: 'error', text: err }];
			return [];
		},

		cat(args) {
			if (!args[0]) return [{ type: 'error', text: 'cat: missing operand' }];

			const { content, blocks, error } = fs.read(args[0]);
			if (error) return [{ type: 'error', text: `cat: ${error}` }];
			return [fileToken(args[0], content, blocks)];
		},

		less(args) {
			if (!args[0]) return [{ type: 'error', text: 'less: missing operand' }];

			const { content, blocks, error } = fs.read(args[0]);
			if (error) return [{ type: 'error', text: `less: ${error}` }];
			return [{ type: 'enter-less', path: args[0], tokens: [fileToken(args[0], content, blocks)] }];
		},

		pwd(args) {
			return [{ type: 'text', text: fs.cwd }];
		},

		clear(args) {
			return [{ type: 'clear' }];
		},

		whoami(args) {
			return [
				{ type: 'accent', text: 'developer. compiler-builder. terminal dweller.' },
				{ type: 'spacer' },
				{ type: 'muted', text: '  for more: cat ~/about.md' },
			];
		},

		projects(args) {
			const entries = fs.list('/home/user/projects') || [];
			return [
				{ type: 'subhead', text: 'Projects' },
				{ type: 'spacer' },
				...entries.map(e => ({
					type: 'project-row',
					name: e.name,
					path: `~/projects/${e.name}`
				})),
				{ type: 'spacer' },
				{ type: 'muted', text: '  cd projects/<name>  then  cat README.md   or   open <name>' },
			];
		},

		// Easter eggs
		sudo(args) {
			if (args.join(' ').includes('rm -rf')) {
				return [{ type: 'kernel-panic' }];
			}
			return [{ type: 'error', text: 'sudo: you are not in the sudoers file. this incident will be reported.' }];
		},

		echo(args) {
			return [{ type: 'text', text: args.join(' ') }];
		},

		fortune(args) {
			if (fortunes.length === 0) return [{ type: 'muted', text: 'no fortunes today.' }];
			const randomFortune = fortunes[Math.floor(Math.random() * fortunes.length)];
			return [{ type: 'text', text: randomFortune }];
		},

		open(args) {
			const id = args[0];
			if (!id) return [{ type: 'error', text: 'open: missing operand' }];
			const clean = id.replace(/^(~\/)?(projects\/)?/, '').replace(/\/$/, '');
			if (!projectIds.includes(clean)) {
				return [
					{ type: 'error', text: `open: no such project: ${id}` },
					{ type: 'muted', text: `  projects: ${projectIds.join('  ')}` },
				];
			}
			return [{ type: 'hub', arg: clean }];
		},

		hub(args) {
			const arg = args[0];
			if (arg && !TABS.includes(arg) && !entryIds.includes(arg)) {
				return [
					{ type: 'error', text: `hub: no such tab or entry: ${arg}` },
					{ type: 'muted', text: `  tabs: ${TABS.join('  ')}` },
				];
			}
			return [{ type: 'hub', arg }];
		},

		exit(args) {
			return [{ type: 'exit' }];
		},
	};

}

function fileToken(path, content, blocks) {
	const ext = path.split('.').pop();
	if (ext === 'bp') return { type: 'blueprint', text: content };
	if (ext === 'md' && blocks) return { type: 'markdown', blocks };
	return { type: 'preformatted', text: content };
}
