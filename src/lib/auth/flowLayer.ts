import type { PersonaClient } from './types.ts';

const LAYER_STYLE = [
	'position:fixed',
	'inset:0',
	'width:100%',
	'height:100%',
	'max-width:none',
	'max-height:none',
	'margin:0',
	'padding:0',
	'border:0',
	'background:transparent'
].join(';');

export interface FlowLayer {
	element: HTMLDialogElement;
	show: () => void;
	hide: () => void;
	remove: () => void;
}

export function createFlowLayer(page: Document): FlowLayer {
	const element = page.createElement('dialog');
	element.setAttribute('aria-label', 'ID check');
	element.style.cssText = LAYER_STYLE;
	element.addEventListener('cancel', (event) => {
		event.preventDefault();
	});
	page.body.append(element);
	return {
		element,
		show() {
			if (!element.open) element.showModal();
		},
		hide() {
			if (element.open) element.close();
		},
		remove() {
			element.remove();
		}
	};
}

export function readyDeadline(waitMs: number, onMissed: () => void) {
	let missed = false;
	const timer = setTimeout(() => {
		missed = true;
		onMissed();
	}, waitMs);
	return {
		arrived(): boolean {
			clearTimeout(timer);
			return !missed;
		}
	};
}

export function identityFlow(
	widget: PersonaClient,
	layer: Pick<FlowLayer, 'show' | 'remove'>
): PersonaClient {
	let closed = false;
	return {
		open() {
			if (closed) return;
			layer.show();
			widget.open();
		},
		destroy() {
			if (closed) return;
			closed = true;
			try {
				widget.destroy();
			} catch (failure) {
				console.warn('The ID check window was already closed', failure);
			}
			layer.remove();
		}
	};
}
