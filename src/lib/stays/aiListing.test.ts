import assert from 'node:assert/strict';
import test from 'node:test';
import { LISTING_PROMPT, assistantUrl, parseAiListing } from './aiListing.ts';

const reply = `Here you go!

\`\`\`
BETTERGUESTS LISTING
property_type: Cabin
space: entire place
guests: 6 guests
bedrooms: 3
beds: 4
bathrooms: 2.5
title: "Creekside cabin with a hot tub"
description:
Wake up to the creek.

Three bedrooms, a big porch and a hot tub under the pines.
END LISTING
\`\`\`
Want any changes?`;

void test('a pasted reply fills the listing fields', () => {
	assert.deepEqual(parseAiListing(reply), {
		propertyType: 'cabin',
		type: 'entire_place',
		maxGuests: '6',
		bedrooms: '3',
		beds: '4',
		bathrooms: '2.5',
		title: 'Creekside cabin with a hot tub',
		description:
			'Wake up to the creek.\n\nThree bedrooms, a big porch and a hot tub under the pines.'
	});
});

void test('markdown bullets and bold labels still parse', () => {
	const fields = parseAiListing(
		'BETTERGUESTS LISTING\n- **property_type:** apartment\n- **space:** private room\nEND LISTING'
	);
	assert.deepEqual(fields, { propertyType: 'apartment', type: 'private_room' });
});

void test('text without the block, or with unknown values, fills nothing', () => {
	assert.equal(parseAiListing('Sure, tell me about your place.'), null);
	assert.equal(parseAiListing('BETTERGUESTS LISTING\nproperty_type: castle\nEND LISTING'), null);
});

void test('each assistant opens with the prompt filled in', () => {
	const claude = new URL(assistantUrl('claude'));
	assert.equal(claude.origin, 'https://claude.ai');
	assert.equal(claude.searchParams.get('q'), LISTING_PROMPT);
	const chatgpt = new URL(assistantUrl('chatgpt'));
	assert.equal(chatgpt.origin, 'https://chatgpt.com');
	assert.equal(chatgpt.searchParams.get('q'), LISTING_PROMPT);
});

void test('Grok gets the prompt in the link, Gemini and Muse open plain', () => {
	assert.equal(new URL(assistantUrl('grok')).searchParams.get('q'), LISTING_PROMPT);
	assert.equal(assistantUrl('gemini'), 'https://gemini.google.com/app');
	assert.equal(assistantUrl('muse'), 'https://www.meta.ai/');
});
