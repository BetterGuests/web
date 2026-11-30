import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listingShareCard } from './shareCard.ts';

const origins = { site: 'https://better-guests.com', api: 'https://api.better-guests.com/' };
const stay = {
	id: 'abc',
	title: 'Beach Breeze Inn',
	location: 'Destin, FL',
	quickTake: 'Steps from the sand.',
	photos: ['https://storage.test/0.jpg?sig=1'],
	photoAlts: ['Front porch']
};

void test('a shared listing shows its own name, place, words and cover photo', () => {
	assert.deepEqual(listingShareCard(stay, origins), {
		title: 'Beach Breeze Inn · Destin, FL',
		description: 'Steps from the sand.',
		url: 'https://better-guests.com/stays/abc',
		image: 'https://api.better-guests.com/api/v1/listings/abc/cover',
		imageAlt: 'Front porch'
	});
});

void test('the shared image never uses a signed photo link that expires', () => {
	assert.equal(listingShareCard(stay, origins).image.includes('sig='), false);
});

void test('a listing without photos falls back to the site banner', () => {
	const card = listingShareCard({ ...stay, photos: [], photoAlts: [] }, origins);
	assert.equal(card.image, 'https://better-guests.com/social-banner.jpg');
	assert.equal(card.imageAlt, 'Beach Breeze Inn');
});

void test('a long description is cut at a word and flattened to one line', () => {
	const quickTake = `Quiet\n\n${'porch '.repeat(60)}`;
	const { description } = listingShareCard({ ...stay, quickTake }, origins);
	assert.equal(description.startsWith('Quiet porch '), true);
	assert.equal(description.endsWith('porch…'), true);
	assert.equal(description.length <= 201, true);
});
