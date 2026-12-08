import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIRST_LISTING_HEADLINE, LIVE_HEADLINE, publishedHeadline } from './publishedHeadline.ts';

const listing = (id: string, published: boolean) => ({ id, title: id, city: 'Mesa', published });

void test('the only published listing is called the first one, even with drafts around', () => {
	const listings = [listing('new', true), listing('draft', false)];
	assert.equal(publishedHeadline(listings, 'new'), FIRST_LISTING_HEADLINE);
});

void test('a host with another live listing is not told this is their first', () => {
	const listings = [listing('new', true), listing('older', true)];
	assert.equal(publishedHeadline(listings, 'new'), LIVE_HEADLINE);
});
