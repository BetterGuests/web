import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { identityFlow, readyDeadline } from '#lib/auth/flowLayer.ts';

function fakes() {
	const calls: string[] = [];
	let attached = true;
	const widget = {
		open: () => {
			calls.push('widget open');
		},
		destroy: () => {
			if (!attached) throw new Error('The node to be removed is not a child of this node.');
			attached = false;
			calls.push('widget destroy');
		}
	};
	const layer = {
		show: () => {
			calls.push('layer show');
		},
		remove: () => {
			calls.push('layer remove');
		}
	};
	return { calls, widget, layer };
}

void test('closing a finished check a second time does nothing', () => {
	const { calls, widget, layer } = fakes();
	const flow = identityFlow(widget, layer);

	flow.destroy();
	flow.destroy();

	assert.deepEqual(calls, ['widget destroy', 'layer remove']);
});

void test('a finished check cannot be reopened', () => {
	const { calls, widget, layer } = fakes();
	const flow = identityFlow(widget, layer);

	flow.destroy();
	flow.open();

	assert.deepEqual(calls, ['widget destroy', 'layer remove']);
});

void test('the layer is removed even when the provider window fails to close', () => {
	const { calls, layer } = fakes();
	const flow = identityFlow(
		{
			open: () => undefined,
			destroy: () => {
				throw new Error('already gone');
			}
		},
		layer
	);

	flow.destroy();

	assert.deepEqual(calls, ['layer remove']);
});

void test('an open check shows its layer before the window', () => {
	const { calls, widget, layer } = fakes();

	identityFlow(widget, layer).open();

	assert.deepEqual(calls, ['layer show', 'widget open']);
});

void test('a window that never becomes ready is reported', () => {
	mock.timers.enable({ apis: ['setTimeout'] });
	let missed = 0;
	const deadline = readyDeadline(100, () => (missed += 1));

	mock.timers.tick(100);

	assert.equal(missed, 1);
	assert.equal(deadline.arrived(), false);
	mock.timers.reset();
});

void test('a window that is ready or closed in time is not reported', () => {
	mock.timers.enable({ apis: ['setTimeout'] });
	let missed = 0;
	const deadline = readyDeadline(100, () => (missed += 1));

	assert.equal(deadline.arrived(), true);
	mock.timers.tick(100);

	assert.equal(missed, 0);
	mock.timers.reset();
});
