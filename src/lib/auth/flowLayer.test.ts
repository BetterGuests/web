import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFlowLayer } from './flowLayer.ts';

function fakePage() {
	const attached: unknown[] = [];
	const handlers = new Map<string, (event: { preventDefault: () => void }) => void>();
	let opened = 0;
	const element = {
		open: false,
		style: { cssText: '' },
		setAttribute: () => undefined,
		addEventListener(name: string, handler: (event: { preventDefault: () => void }) => void) {
			handlers.set(name, handler);
		},
		showModal() {
			opened += 1;
			element.open = true;
		},
		close() {
			element.open = false;
		},
		remove() {
			attached.length = 0;
		}
	};
	const page = {
		createElement: () => element,
		body: { append: (child: unknown) => attached.push(child) }
	} as unknown as Document;
	return { page, element, attached, handlers, opened: () => opened };
}

void test('the id check opens as a modal layer so it sits above other dialogs', () => {
	const fake = fakePage();
	const layer = createFlowLayer(fake.page);
	assert.equal(fake.attached.length, 1);
	assert.equal(fake.element.open, false);
	layer.show();
	layer.show();
	assert.equal(fake.element.open, true);
	assert.equal(fake.opened(), 1);
});

void test('closing the id check releases the page and it can open again', () => {
	const fake = fakePage();
	const layer = createFlowLayer(fake.page);
	layer.show();
	layer.hide();
	assert.equal(fake.element.open, false);
	layer.show();
	assert.equal(fake.element.open, true);
	layer.remove();
	assert.equal(fake.attached.length, 0);
});

void test('escape does not drop the layer while the id check is running', () => {
	const fake = fakePage();
	createFlowLayer(fake.page);
	let prevented = false;
	fake.handlers.get('cancel')?.({
		preventDefault: () => {
			prevented = true;
		}
	});
	assert.equal(prevented, true);
});
