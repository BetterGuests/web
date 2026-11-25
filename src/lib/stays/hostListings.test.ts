import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	markHostListingPublished,
	readHostListings,
	rememberHostListing,
	type HostListing
} from './hostListings.ts';

function memoryStorage() {
	const values = new Map<string, string>();
	return {
		values,
		getItem: (key: string) => values.get(key) ?? null,
		setItem: (key: string, value: string) => {
			values.set(key, value);
		}
	};
}

const draft = (id: string): HostListing => ({
	id,
	title: `Place ${id}`,
	city: 'Portland',
	published: false
});

void test('the newest listing comes first and is never duplicated', () => {
	const storage = memoryStorage();
	rememberHostListing('host', draft('a'), storage);
	rememberHostListing('host', draft('b'), storage);
	rememberHostListing('host', draft('a'), storage);
	assert.deepEqual(
		readHostListings('host', storage).map((entry) => entry.id),
		['a', 'b']
	);
});

void test('one account never sees another account listings on a shared device', () => {
	const storage = memoryStorage();
	rememberHostListing('host', draft('a'), storage);
	assert.deepEqual(readHostListings('someone-else', storage), []);
});

void test('publishing marks only that listing', () => {
	const storage = memoryStorage();
	rememberHostListing('host', draft('a'), storage);
	rememberHostListing('host', draft('b'), storage);
	markHostListingPublished('host', 'a', storage);
	assert.deepEqual(
		readHostListings('host', storage).map((entry) => entry.published),
		[false, true]
	);
});

void test('broken or blocked storage reads as no listings', () => {
	const storage = memoryStorage();
	storage.setItem('bg.host-listings.v1:host', '{broken');
	assert.deepEqual(readHostListings('host', storage), []);
	storage.setItem('bg.host-listings.v1:host', '[{"id":1},null]');
	assert.deepEqual(readHostListings('host', storage), []);
	const blocked = {
		getItem: (): string => {
			throw new Error('blocked');
		},
		setItem: () => {
			throw new Error('blocked');
		}
	};
	assert.deepEqual(readHostListings('host', blocked), []);
	assert.doesNotThrow(() => {
		rememberHostListing('host', draft('a'), blocked);
	});
});
