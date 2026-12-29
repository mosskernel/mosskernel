// filesystem.js — virtual FS engine

export class FileSystem {
	constructor() {
		this.tree = null;
		this.cwd = '/home/user';
	}

	async init(fsConfig, projectConfigs) {
		this.tree = fsConfig;
		// Hydrate project refs with their loaded configs
		const projectsNode = this._navigate('/home/user/projects');
		if (projectsNode) {
			for (const [name, node] of Object.entries(projectsNode.children || {})) {
				if (node.ref && projectConfigs[node.ref]) {
					const proj = projectConfigs[node.ref];
					projectsNode.children[name] = {
						...proj,
						_ref: node.ref
					};
				}
			}
		}

		// Hydrate blog refs
		const blogNode = this._navigate('/home/user/blog');
		if (blogNode) {
			for (const [name, node] of Object.entries(blogNode.children || {})) {
				if (node.ref && projectConfigs[node.ref]) {
					const post = projectConfigs[node.ref];
					blogNode.children[name] = {
						...post,
						_ref: node.ref
					};
				}
			}
		}
	}

	// Resolve a path string to an absolute path, respecting cwd
	resolve(inputPath) {
		if (!inputPath || inputPath === '') return this.cwd;
		if (inputPath === '~' || inputPath.startsWith('~/')) inputPath = '/home/user' + inputPath.slice(1);

		let parts;
		if (inputPath.startsWith('/')) {
			parts = inputPath.split('/').filter(Boolean);
		} else {
			parts = [...this.cwd.split('/').filter(Boolean), ...inputPath.split('/').filter(Boolean)];
		}

		const resolved = [];
		for (const part of parts) {
			if (part === '.') continue;
			if (part === '..') { resolved.pop(); continue; }
			resolved.push(part);
		}

		return '/' + resolved.join('/');
	}

	// Walk the tree to a given absolute path, returns node or null
	_navigate(absPath) {
		const parts = absPath.split('/').filter(Boolean);
		let node = this.tree;
		for (const part of parts) {
			if (!node || node.type === 'file') return null;
			node = (node.children || {})[part];
		}
		return node || null;
	}

	// Get node at resolved path from cwd
	get(inputPath) {
		return this._navigate(this.resolve(inputPath));
	}

	// List children of a directory
	list(inputPath = '') {
		const node = this.get(inputPath);
		if (!node) return null;
		if (node.type === 'file') return null;
		return Object.entries(node.children || {}).map(([name, child]) => ({
			name,
			type: child.type,
			hidden: name.startsWith('.')
		}));
	}

	// Change directory — returns error string or null on success
	cd(inputPath) {
		const abs = this.resolve(inputPath);
		const node = this._navigate(abs);
		if (!node) return `cd: no such file or directory: ${inputPath}`;
		if (node.type === 'file') return `cd: not a directory: ${inputPath}`;
		this.cwd = abs;
		return null;
	}

	// Read file content
	read(inputPath) {
		const node = this.get(inputPath);
		if (!node) return { error: `no such file or directory: ${inputPath}` };
		if (node.type !== 'file') return { error: `${inputPath}: Is a directory` };
		return { content: node.content, blocks: node.blocks };
	}

	// Get display path (replace /home/user with ~)
	displayCwd() {
		return this.cwd.replace('/home/user', '~');
	}

	// Get completions for a partial path from cwd
	// Returns array of { completion, isDir } objects
	getCompletions(partial) {
		if (partial === '') {
			const entries = this.list('') || [];
			return entries.filter(e => !e.hidden).map(e => ({
				completion: e.name + (e.type === 'dir' ? '/' : ''),
				isDir: e.type === 'dir'
			}));
		}

		const lastSlash = partial.lastIndexOf('/');
		const dirPart  = lastSlash >= 0 ? partial.slice(0, lastSlash + 1) : '';
		const namePart = lastSlash >= 0 ? partial.slice(lastSlash + 1)    : partial;

		const entries = this.list(dirPart);
		if (!entries) return [];

		return entries
			.filter(e => e.name.startsWith(namePart) && !e.hidden)
			.map(e => ({
				completion: dirPart + e.name + (e.type === 'dir' ? '/' : ''),
				isDir: e.type === 'dir'
			}));
	}
}
