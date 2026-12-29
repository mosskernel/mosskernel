// Window controls in the titlebar: ─ minimise to a bar, □ maximise, ✕ close.

export function initWindow(win, { onClose = () => {}, onRestore = () => {} } = {}) {
	const bar = win.querySelector('.titlebar');
	win.querySelectorAll('[data-win]').forEach(btn => {
		btn.addEventListener('click', e => {
			e.stopPropagation();
			switch (btn.dataset.win) {
				case 'min':
					win.classList.toggle('min');
					win.classList.remove('max');
					break;
				case 'max':
					win.classList.toggle('max');
					win.classList.remove('min');
					break;
				case 'close':
					win.classList.remove('min');
					onClose();
					break;
			}
			if (!win.classList.contains('min')) onRestore();
		});
	});
	bar.addEventListener('click', () => {
		if (win.classList.contains('min')) {
			win.classList.remove('min');
			onRestore();
		}
	});
	bar.addEventListener('dblclick', e => {
		if (e.target.closest('[data-win]') || win.classList.contains('min')) return;
		win.classList.toggle('max');
	});
}
