import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deviceFor } from './device.ts';

void test('a mouse or trackpad means desktop, however small the screen', () => {
	assert.equal(deviceFor({ finePointer: true, width: 500, height: 400 }), 'desktop');
});

void test('touch screens split into phone and tablet by their short side', () => {
	assert.equal(deviceFor({ finePointer: false, width: 390, height: 844 }), 'phone');
	assert.equal(deviceFor({ finePointer: false, width: 932, height: 430 }), 'phone');
	assert.equal(deviceFor({ finePointer: false, width: 744, height: 1133 }), 'tablet');
	assert.equal(deviceFor({ finePointer: false, width: 1366, height: 1024 }), 'tablet');
});
