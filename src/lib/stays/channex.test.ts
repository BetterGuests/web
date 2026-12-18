import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	channexSummary,
	parseChannexConnection,
	parseChannexConnections,
	withConnection,
	type ChannexConnection
} from './channex.ts';
import { isCacheableRead } from '../api/readCachePolicy.ts';

const NOW = Date.parse('2026-12-18T12:00:00Z');

const waiting: ChannexConnection = {
	listingId: 'a',
	status: 'waiting',
	code: 'BG-AAAAA',
	testedAt: null,
	lastUpdateAt: null,
	problem: ''
};

void test('reads connections and skips ones it does not understand', () => {
	const raw = {
		connections: [
			{ listing_id: 'a', status: 'waiting', code: 'BG-AAAAA' },
			{ listing_id: 'b', status: 'something-new' },
			{ status: 'connected' }
		]
	};
	assert.deepEqual(parseChannexConnections(raw), [waiting]);
	assert.deepEqual(parseChannexConnections(null), []);
	assert.throws(() => parseChannexConnection({}));
});

void test('says where each listing stands', () => {
	const connected: ChannexConnection = {
		...waiting,
		status: 'connected',
		lastUpdateAt: '2026-12-18T11:59:00Z'
	};
	assert.equal(channexSummary(undefined, NOW), 'Not connected');
	assert.equal(channexSummary(waiting, NOW), 'Waiting for your property system');
	assert.match(channexSummary({ ...waiting, testedAt: '2026-12-18T11:00:00Z' }, NOW), /accepted/);
	assert.equal(channexSummary(connected, NOW), 'Updated 1 minute ago');
	assert.equal(
		channexSummary({ ...connected, lastUpdateAt: '2026-12-15T11:00:00Z' }, NOW),
		'Updated 3 days ago'
	);
	assert.equal(channexSummary({ ...connected, problem: 'Wrong currency' }, NOW), 'Needs attention');
	assert.match(channexSummary({ ...waiting, status: 'disconnected' }, NOW), /still closed/);
});

void test('a changed connection replaces the old one', () => {
	const replaced = withConnection([waiting], { ...waiting, code: 'BG-BBBBB' });
	assert.deepEqual(
		replaced.map((connection) => connection.code),
		['BG-BBBBB']
	);
});

void test('connection codes are never saved on the device', () => {
	assert.equal(isCacheableRead('GET', '/api/v1/hosting/channex'), false);
	assert.equal(isCacheableRead('GET', '/api/v1/hosting/listings'), true);
});
