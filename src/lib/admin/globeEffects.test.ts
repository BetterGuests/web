import assert from 'node:assert/strict';
import { test } from 'node:test';
import { greatCircle } from './globeEffects.ts';

void test('an arc starts and ends at its two places', () => {
	const arc = greatCircle({ lat: 30.27, lon: -97.74 }, { lat: 26.24, lon: -80.12 });
	const first = arc[0];
	const last = arc.at(-1);
	assert.ok(first && last);
	assert.ok(Math.abs(first[0] + 97.74) < 1e-6 && Math.abs(first[1] - 30.27) < 1e-6);
	assert.ok(Math.abs(last[0] + 80.12) < 1e-6 && Math.abs(last[1] - 26.24) < 1e-6);
});

void test('an arc across the date line never jumps the long way round', () => {
	const arc = greatCircle({ lat: 35.68, lon: 139.69 }, { lat: 21.3, lon: -157.86 });
	for (let index = 1; index < arc.length; index++) {
		const step = Math.abs((arc[index]?.[0] ?? 0) - (arc[index - 1]?.[0] ?? 0));
		assert.ok(step < 10, `jumped ${step} degrees`);
	}
});

void test('an arc to the same place stays put', () => {
	const arc = greatCircle({ lat: 10, lon: 10 }, { lat: 10, lon: 10 }, 4);
	assert.equal(arc.length, 5);
	assert.ok(arc.every(([lon, lat]) => Math.abs(lon - 10) < 1e-6 && Math.abs(lat - 10) < 1e-6));
});
